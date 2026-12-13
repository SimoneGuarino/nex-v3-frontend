import { formatEuro, scorePct } from "../../utils/formatters";
import type { ExtractedItemView, ProductMatchBucket, ProductProposalKind } from "./products.types";

const PRODUCT_ATTRIBUTE_LABELS: Record<string, string> = {
    cpv: "CPV",
    lot: "Lotto",
    lotto: "Lotto",
    lotCode: "Lotto",
    lotTitle: "Titolo lotto",
    cig: "CIG lotto",
    lotCig: "CIG lotto",
    lottoCig: "CIG lotto",
    cigLotto: "CIG lotto",
    cup: "CUP",
    budgetEuro: "Importo stimato",
    amount: "Importo stimato",
    estimatedAmount: "Importo stimato",
    includedItems: "Elementi inclusi",
    category: "Categoria",
    quantity: "Quantità",
    unit: "Unità di misura",
};

const PRODUCT_ATTRIBUTE_ORDER = ["cpv", "lot", "lotto", "lotCode", "lotCig", "lottoCig", "cigLotto", "cig", "cup", "budgetEuro", "estimatedAmount", "amount", "includedItems", "brand", "model", "productBlockAttributes"];
const PRODUCT_ATTRIBUTE_HIDDEN_KEYS = new Set([
    "aiReviewed",
    "aiReviewGateStatus",
    "requiresAiReview",
    "aiDecisionModel",
    "extractionKind",
    "extractionScore",
    "extractionSource",
    "productBlockAttributeCount",
    "productBlockGroup",
    "structuredTechnicalRequirements",
    "structuredTechnicalRequirementText",
    "structuredTechnicalRequirementPreview",
    "structuredTechnicalRequirementCount",
    "linkedServiceRequirements",
    "linkedServiceRequirementText",
    "linkedServiceRequirementPreview",
    "linkedServiceRequirementCount",
    "linkedTechnicalRequirementCount",
    "serviceRequirementMode",
    "serviceAggregatePolicy",
    "sourcePacketId",
    "sourceText",
    "decisionReason",
    "extractionBatchId",
    "extractionBatchLabel",
]);

/**
 * Converts technical attribute keys into labels readable by buyers.
 *
 * Known business fields use curated labels; unknown keys fall back to a generic
 * camelCase/snake_case humanization so new backend fields remain displayable.
 */
export function humanizeProductAttributeKey(key: string) {
    if (PRODUCT_ATTRIBUTE_LABELS[key]) return PRODUCT_ATTRIBUTE_LABELS[key];
    return key
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Formats mixed product attribute values for compact cards.
 *
 * The function keeps value formatting close to product-domain labels, avoiding
 * duplicated array/object/currency handling across multiple product components.
 */
export function formatProductAttributeValue(key: string, value: unknown) {
    if (value === null || value === undefined || value === "") return "n.d.";
    if (["budgetEuro", "amount", "estimatedAmount"].includes(key)) return formatEuro(value);
    if (Array.isArray(value)) return value.filter(Boolean).join(", ") || "n.d.";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
}

/**
 * Returns product attributes in a stable, buyer-friendly order.
 * Hidden AI/process metadata is filtered here so UI cards do not duplicate
 * filtering logic and do not accidentally expose internal pipeline fields.
 */
export function orderedProductAttributes(attributes: Record<string, any>) {
    const entries = Object.entries(attributes ?? {}).filter(([key, value]) => !PRODUCT_ATTRIBUTE_HIDDEN_KEYS.has(key) && value !== null && value !== undefined && String(value).trim() !== "");
    return entries.sort(([a], [b]) => {
        const ai = PRODUCT_ATTRIBUTE_ORDER.indexOf(a);
        const bi = PRODUCT_ATTRIBUTE_ORDER.indexOf(b);
        if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
        return a.localeCompare(b);
    });
}

/**
 * Reads the CIG associated with the item lot from all supported agent shapes.
 */
export function getItemLotCig(item: ExtractedItemView) {
    const attrs = item.match?.technicalAttributes && typeof item.match.technicalAttributes === "object" ? item.match.technicalAttributes as Record<string, any> : {};
    return item.match?.lotCig ?? item.match?.lottoCig ?? item.match?.cigLotto ?? item.match?.cig ?? attrs.lotCig ?? attrs.lottoCig ?? attrs.cigLotto ?? attrs.cig ?? null;
}

export type ProductTenderScopeKind = "LOT";

export type ProductTenderScope = {
    kind: ProductTenderScopeKind;
    value: string;
    label: string;
};

/**
 * Returns the first meaningful string from a list of possible backend fields.
 */
function firstNonEmptyProductScopeValue(...values: unknown[]): string | null {
    for (const value of values) {
        const normalized = String(value ?? "").trim();
        if (normalized && normalized.toLowerCase() !== "n.d." && normalized.toLowerCase() !== "null" && normalized.toLowerCase() !== "undefined") return normalized;
    }
    return null;
}

/**
 * Document section titles can look like a lot if the backend exposes them in
 * groupName/productBlockGroup. Keep them available in the detail drawer, but do
 * not render them as lot badges or lot filter values.
 */
function isDocumentSectionLikeValue(value: string | null): boolean {
    const text = String(value ?? "").trim();
    if (!text) return false;
    return /\b(?:digital|technology|operations|descrizione\s+fornitura|denominazione|prodotti\/licenze|q\.?t[àa]|allegato\s+tecnico|requisiti\s+funzionali|requisiti\s+tecnici|manutenzione|deliverable|milestone)\b/i.test(text);
}

/**
 * Filters explicit lot fields so section titles do not leak into the lot UI.
 */
function firstExplicitLotValue(...values: unknown[]): string | null {
    for (const value of values) {
        const normalized = firstNonEmptyProductScopeValue(value);
        if (!normalized) continue;
        if (isDocumentSectionLikeValue(normalized)) continue;
        return normalized;
    }
    return null;
}

/**
 * Normalizes the tender lot shown on extracted row cards.
 *
 * This helper intentionally reads only real lot fields. Document sections are
 * handled by getItemDocumentSection and are not used as a fallback for the lot,
 * otherwise the UI can incorrectly show labels such as "Sezione Digital,
 * Technology & Operations" where the business user expects the actual lotto.
 */
export function getItemTenderScope(item: ExtractedItemView): ProductTenderScope | null {
    const match = item.match && typeof item.match === "object" ? item.match as Record<string, any> : {};
    const attrs = match.technicalAttributes && typeof match.technicalAttributes === "object" ? match.technicalAttributes as Record<string, any> : {};

    const explicitLabel = firstExplicitLotValue(match.lotLabel, attrs.lotLabel, match.lotDisplayName, attrs.lotDisplayName);
    if (explicitLabel) return { kind: "LOT", value: explicitLabel, label: explicitLabel };

    const lotCode = firstExplicitLotValue(
        match.lotCode,
        match.lotto,
        match.lotNumber,
        attrs.lotCode,
        attrs.lotto,
        attrs.lotNumber,
    );
    const lotTitle = firstExplicitLotValue(match.lotTitle, attrs.lotTitle);
    const genericLot = firstExplicitLotValue(match.lot, attrs.lot);

    if (lotCode && lotTitle && compactComparableProductScopeText(lotCode) !== compactComparableProductScopeText(lotTitle)) {
        return { kind: "LOT", value: `${lotCode} · ${lotTitle}`, label: `Lotto ${lotCode} · ${lotTitle}` };
    }

    const value = lotCode ?? genericLot ?? lotTitle;
    if (!value) return null;

    const isAlreadyLottoLabel = /^lotto\b/i.test(value) || /^monolotto\b/i.test(value);
    return { kind: "LOT", value, label: isAlreadyLottoLabel ? value : `Lotto ${value}` };
}

/**
 * Returns the document section for technical traceability only.
 *
 * This is not a tender lot and must not be used by the lot filter or row badge.
 */
export function getItemDocumentSection(item: ExtractedItemView): string | null {
    const match = item.match && typeof item.match === "object" ? item.match as Record<string, any> : {};
    const attrs = match.technicalAttributes && typeof match.technicalAttributes === "object" ? match.technicalAttributes as Record<string, any> : {};
    return firstNonEmptyProductScopeValue(
        match.groupName,
        match.group,
        match.sectionTitle,
        attrs.groupName,
        attrs.productBlockGroup,
        attrs.sectionTitle,
        attrs.sectionHint,
        item.sourceEvidenceRefs?.[0]?.sectionTitle,
        item.evidenceRefs?.[0]?.sectionTitle,
    );
}

function compactComparableProductScopeText(value: string): string {
    return String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/gi, "");
}

/**
 * Returns true for technical/specification rows extracted from requirement
 * tables that are linked to a real product row. These rows are useful evidence,
 * but they must not be counted or rendered as independent products to quote.
 */
export function isLinkedTechnicalSpecificationRow(item: ExtractedItemView): boolean {
    const match = item.match && typeof item.match === "object" ? item.match as Record<string, any> : {};
    const attrs = match.technicalAttributes && typeof match.technicalAttributes === "object" ? match.technicalAttributes as Record<string, any> : {};
    const source = String(attrs.extractionSource ?? match.extractionSource ?? "").toUpperCase();
    const unit = String(item.unit ?? "").trim().toUpperCase();
    const mode = String(attrs.catalogMatchMode ?? match.matchMode ?? match.catalogMatchMode ?? "").toUpperCase();
    const policy = String(attrs.matchStatusPolicy ?? "").toUpperCase();
    const serviceAggregateMode = String(attrs.serviceRequirementMode ?? match.serviceRequirementMode ?? "").toUpperCase();
    const reviewScope = String(attrs.reviewScope ?? match.reviewScope ?? "").toUpperCase();
    if (serviceAggregateMode === "SERVICE_OR_SOLUTION_AGGREGATE" || reviewScope === "SERVICE_OR_SOLUTION_REQUIREMENT") return false;
    return source === "STRUCTURED_TABLE_NON_CATALOG_REQUIREMENT" && (unit === "REQ" || mode === "NON_CATALOG_REQUIREMENT" || policy === "SKIP_PRODUCT_CATALOG_MATCHING");
}

export function linkedTechnicalSpecificationLabel(count: number): string {
    if (count <= 0) return "Nessuna specifica tecnica separata";
    if (count === 1) return "1 requisito collegato";
    return `${count} requisiti collegati`;
}

function itemMatchAndAttributes(item: ExtractedItemView): { match: Record<string, any>; attrs: Record<string, any> } {
    const match = item.match && typeof item.match === "object" ? item.match as Record<string, any> : {};
    const attrs = match.technicalAttributes && typeof match.technicalAttributes === "object" ? match.technicalAttributes as Record<string, any> : {};
    return { match, attrs };
}

export function isServiceOrSolutionRequirementRow(item: ExtractedItemView): boolean {
    const { match, attrs } = itemMatchAndAttributes(item);
    const catalogMatchable = attrs.catalogMatchable ?? match.catalogMatchable;
    const mode = String(attrs.catalogMatchMode ?? match.matchMode ?? match.catalogMatchMode ?? "").toUpperCase();
    const requirementKind = String(attrs.requirementKind ?? match.requirementKind ?? match.categoryHint ?? "").toUpperCase();
    const aggregateMode = String(attrs.serviceRequirementMode ?? match.serviceRequirementMode ?? "").toUpperCase();
    if (aggregateMode === "SERVICE_OR_SOLUTION_AGGREGATE") return true;
    if (catalogMatchable === false || mode === "NON_CATALOG_REQUIREMENT" || String(match.status ?? "").toUpperCase() === "NOT_CATALOG_MATCHABLE") {
        return /(?:SERVICE|SOLUTION|SOFTWARE|INTEGRATION|DELIVERABLE|WARRANTY|MAINTENANCE|SLA|PLATFORM|LICENSE)/i.test(requirementKind);
    }
    return false;
}

export function getItemStructuredTechnicalRequirementCount(item: ExtractedItemView): number {
    const { match, attrs } = itemMatchAndAttributes(item);
    const explicitCount = Number(
        attrs.structuredTechnicalRequirementCount
        ?? match.structuredTechnicalRequirementCount
        ?? attrs.linkedServiceRequirementCount
        ?? match.linkedServiceRequirementCount
        ?? attrs.linkedTechnicalRequirementCount
        ?? match.linkedTechnicalRequirementCount,
    );
    if (Number.isFinite(explicitCount) && explicitCount > 0) return Math.trunc(explicitCount);
    const rows = Array.isArray(attrs.structuredTechnicalRequirements)
        ? attrs.structuredTechnicalRequirements
        : Array.isArray(match.structuredTechnicalRequirements)
            ? match.structuredTechnicalRequirements
            : Array.isArray(attrs.linkedServiceRequirements)
                ? attrs.linkedServiceRequirements
                : Array.isArray(match.linkedServiceRequirements)
                    ? match.linkedServiceRequirements
                    : [];
    return rows.length;
}

export function getItemStructuredTechnicalRequirementPreviews(item: ExtractedItemView): Array<Record<string, any>> {
    const { match, attrs } = itemMatchAndAttributes(item);
    const rows = Array.isArray(attrs.structuredTechnicalRequirements)
        ? attrs.structuredTechnicalRequirements
        : Array.isArray(match.structuredTechnicalRequirements)
            ? match.structuredTechnicalRequirements
            : Array.isArray(attrs.linkedServiceRequirements)
                ? attrs.linkedServiceRequirements
                : Array.isArray(match.linkedServiceRequirements)
                    ? match.linkedServiceRequirements
                    : [];
    if (rows.length) return rows;
    const preview = Array.isArray(attrs.structuredTechnicalRequirementPreview)
        ? attrs.structuredTechnicalRequirementPreview
        : Array.isArray(match.structuredTechnicalRequirementPreview)
            ? match.structuredTechnicalRequirementPreview
            : Array.isArray(attrs.linkedServiceRequirementPreview)
                ? attrs.linkedServiceRequirementPreview
                : Array.isArray(match.linkedServiceRequirementPreview)
                    ? match.linkedServiceRequirementPreview
                    : [];
    return preview.filter(Boolean).map((text: any, index: number) => ({ text: String(text), key: `Requisito ${index + 1}` }));
}

/**
 * Produces a stable React key/id for an extracted item.
 */
export function extractedItemId(item: ExtractedItemView, index = 0): string {
    return String(item._id ?? item.normalizedDescription ?? item.originalDescription ?? `item-${index}`);
}

/**
 * Returns the primary human-readable title for an extracted tender row.
 */
export function extractedItemTitle(item: ExtractedItemView): string {
    return String(item.normalizedDescription || item.originalDescription || "Riga prodotto senza descrizione");
}

/**
 * Normalizes evidence references across legacy and current payload names.
 */
export function getItemEvidenceRefs(item: ExtractedItemView) {
    return item.sourceEvidenceRefs ?? item.evidenceRefs ?? [];
}

/**
 * Returns best catalog matches from the matching read model.
 */
export function getItemBestMatches(item: ExtractedItemView): any[] {
    const bestMatches = item.match?.bestMatches;
    return Array.isArray(bestMatches) ? bestMatches : [];
}

/**
 * Returns substitute catalog proposals from the matching read model.
 */
export function getItemSubstitutes(item: ExtractedItemView): any[] {
    const substitutes = item.match?.substitutes;
    return Array.isArray(substitutes) ? substitutes : [];
}

/**
 * Returns the persisted manually selected catalog product, when present.
 */
export function getItemSelectedProduct(item: ExtractedItemView): any | null {
    return item.match?.selectedProduct && typeof item.match.selectedProduct === "object" ? item.match.selectedProduct : null;
}

/**
 * Returns all persisted manual selections if the backend exposes them, falling
 * back to the legacy single selectedProduct shape.
 */
export function getItemSelectedProducts(item: ExtractedItemView): any[] {
    const selectedProducts = item.match?.selectedProducts;
    const manualSelectedProducts = item.match?.manualSelectedProducts;
    const selectedManualProducts = item.match?.selectedManualProducts;
    const multiSelection =
        Array.isArray(selectedProducts) ? selectedProducts
            : Array.isArray(manualSelectedProducts) ? manualSelectedProducts
                : Array.isArray(selectedManualProducts) ? selectedManualProducts
                    : [];
    if (multiSelection.length) return multiSelection.filter(Boolean);
    const selectedProduct = getItemSelectedProduct(item);
    return selectedProduct ? [selectedProduct] : [];
}

/**
 * Selects the first actionable catalog candidate for summary UI.
 */
export function getTopProductCandidate(item: ExtractedItemView): any | null {
    const best = getItemBestMatches(item);
    const substitutes = getItemSubstitutes(item);
    return best[0] ?? substitutes[0] ?? null;
}

/**
 * Maps validation status codes to Italian buyer-facing labels.
 */
export function productReviewStatusLabel(status?: string) {
    const normalized = String(status ?? "PENDING_REVIEW").toUpperCase();
    if (normalized === "VALIDATED") return "Validata";
    if (normalized === "CORRECTED") return "Corretta";
    if (normalized === "REJECTED") return "Esclusa";
    return "Da revisionare";
}

/**
 * Maps validation status codes to Tailwind badge classes.
 */
export function productReviewStatusClass(status?: string) {
    const normalized = String(status ?? "PENDING_REVIEW").toUpperCase();
    if (normalized === "VALIDATED") return "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40";
    if (normalized === "CORRECTED") return "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900/40";
    if (normalized === "REJECTED") return "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900/40";
    return "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/40";
}

/**
 * Calcola il badge operativo mostrato nella lista righe.
 *
 * Il vecchio badge guardava solo `validationStatus`, ma nel bridge MEPA ->
 * Quotazioni l'utente può già aver scelto il prodotto o aver salvato una
 * richiesta descrittiva senza aver necessariamente corretto il dato sorgente.
 * Qui quindi distinguiamo lo stato tecnico della riga dallo stato operativo
 * della futura quotazione, cosi' la UI non resta bloccata su "Da revisionare"
 * quando la riga è già stata lavorata nel modo corretto.
 */
export function productOperationalStatus(item: ExtractedItemView, options?: { hasSavedDescriptiveRequest?: boolean }) {
    const normalizedValidationStatus = String(item.validationStatus ?? "PENDING_REVIEW").toUpperCase();
    const matchValidationStatus = String(item.match?.productMatchValidationStatus ?? "").toUpperCase();
    const hasSelectedProduct = getItemSelectedProducts(item).length > 0
        || matchValidationStatus === "MANUAL_OVERRIDE"
        || matchValidationStatus.startsWith("VALIDATE")
        || matchValidationStatus.startsWith("VALIDATED");
    const hasSavedDescriptiveRequest = Boolean(options?.hasSavedDescriptiveRequest);

    // Le esclusioni deliberate restano sempre prioritarie rispetto agli altri stati.
    if (normalizedValidationStatus === "REJECTED") {
        return {
            label: "Esclusa",
            className: productReviewStatusClass("REJECTED"),
        };
    }

    // Una richiesta descrittiva già salvata rende la riga pronta per la quotazione.
    if (hasSavedDescriptiveRequest) {
        return {
            label: "Richiesta pronta",
            className: "bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-950/30 dark:text-sky-200 dark:ring-sky-900/40",
        };
    }

    // Un prodotto già scelto rende la riga pronta anche senza una correzione del testo sorgente.
    if (hasSelectedProduct) {
        return {
            label: "Prodotto scelto",
            className: "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40",
        };
    }

    // Se il testo sorgente è stato corretto, manteniamo un badge esplicito per la tracciabilità.
    if (normalizedValidationStatus === "CORRECTED") {
        return {
            label: "Corretta",
            className: productReviewStatusClass("CORRECTED"),
        };
    }

    // La validazione tecnica piena resta visibile come stato distinto.
    if (normalizedValidationStatus === "VALIDATED") {
        return {
            label: "Validata",
            className: productReviewStatusClass("VALIDATED"),
        };
    }

    // In tutti gli altri casi la riga richiede ancora una decisione dell'operatore.
    return {
        label: "Da revisionare",
        className: productReviewStatusClass("PENDING_REVIEW"),
    };
}

/**
 * Classifies an extracted tender row into the review bucket used by KPIs,
 * badges and buyer worklists. Keep this as the single source of truth for
 * match-readiness decisions to avoid inconsistent UI counters.
 */
export function productMatchBucket(item: ExtractedItemView): ProductMatchBucket {
    const selectedProduct = getItemSelectedProduct(item);
    if (selectedProduct || String(item.match?.productMatchValidationStatus ?? "").toUpperCase() === "MANUAL_OVERRIDE") return "MANUAL";
    const top = getTopProductCandidate(item);
    if (!top) return "NO_MATCH";
    const usability = String(top?.quotationUsability?.status ?? "").toUpperCase();
    const confidence = String(top?.confidence ?? "").toUpperCase();
    const score = Number(top?.scores?.final ?? 0);
    if (usability === "USABLE" || confidence === "HIGH" || score >= 0.78) return "READY";
    return "BUYER_REVIEW";
}

/**
 * Classifies whether a product row has a manual selection, best match,
 * substitute proposal or no proposal.
 */
export function productProposalKind(item: ExtractedItemView): ProductProposalKind {
    const selectedProduct = getItemSelectedProduct(item);
    if (selectedProduct || String(item.match?.productMatchValidationStatus ?? "").toUpperCase() === "MANUAL_OVERRIDE") return "MANUAL";
    if (getItemBestMatches(item).length > 0) return "BEST";
    if (getItemSubstitutes(item).length > 0) return "SUBSTITUTE";
    return "NONE";
}

/**
 * Returns the short label for the proposal kind shown in product cards.
 */
export function productProposalLabel(item: ExtractedItemView): string {
    if (isServiceOrSolutionRequirementRow(item)) return "Servizio da validare";
    const kind = productProposalKind(item);
    if (kind === "MANUAL") return "Prodotto validato";
    if (kind === "BEST") return "Prodotto consigliato trovato";
    if (kind === "SUBSTITUTE") return "Sostituto proposto";
    return "Nessun prodotto trovato";
}

/**
 * Returns the badge style for the proposal kind.
 */
export function productProposalClass(item: ExtractedItemView): string {
    if (isServiceOrSolutionRequirementRow(item)) return "bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-200 dark:ring-violet-900/40";
    const kind = productProposalKind(item);
    if (kind === "MANUAL") return "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900/40";
    if (kind === "BEST") return "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40";
    if (kind === "SUBSTITUTE") return "bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-950/30 dark:text-sky-200 dark:ring-sky-900/40";
    return "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900/40";
}

/**
 * Returns the KPI/filter label for a match-readiness bucket.
 */
export function productMatchBucketLabel(item: ExtractedItemView): string {
    if (isServiceOrSolutionRequirementRow(item)) return "Non catalogabile";
    const bucket = productMatchBucket(item);
    if (bucket === "READY") return "Pronto";
    if (bucket === "BUYER_REVIEW") return "Da verificare";
    if (bucket === "MANUAL") return "Validato";
    return "Senza match";
}

/**
 * Returns the badge style for a match-readiness bucket.
 */
export function productMatchBucketClass(item: ExtractedItemView): string {
    if (isServiceOrSolutionRequirementRow(item)) return "bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-200 dark:ring-violet-900/40";
    const bucket = productMatchBucket(item);
    if (bucket === "READY") return "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40";
    if (bucket === "BUYER_REVIEW") return "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900/40";
    if (bucket === "MANUAL") return "bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-200 dark:ring-violet-900/40";
    return "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900/40";
}

/**
 * Picks the best available primary text for a catalog candidate.
 */
export function productCandidatePrimaryText(candidate: any): string {
    return String(candidate?.title ?? candidate?.description ?? candidate?.manufacturerCode ?? candidate?.productId ?? "Prodotto candidato");
}

/**
 * Builds compact manufacturer/code metadata for a catalog candidate.
 */
export function productCandidateMetaText(candidate: any): string {
    return [candidate?.brand, candidate?.manufacturerCode, candidate?.ean ? `EAN ${candidate.ean}` : "EAN n.d."].filter(Boolean).map((v) => String(v)).join(" · ");
}

/**
 * Extracts the product detail id used to deep-link into product details.
 */
export function productCandidateProductDetailsId(candidate: any): string | null {
    const value = candidate?.productId ?? candidate?.id_product ?? candidate?.product_id ?? candidate?._id ?? candidate?.id;
    const normalized = String(value ?? "").trim();
    return normalized || null;
}

/**
 * Returns catalog/recommendation notes that require buyer attention.
 */
export function productCheckNotes(candidate: any): string[] {
    const warnings = Array.isArray(candidate?.warnings) ? candidate.warnings : [];
    const verificationNotes = Array.isArray(candidate?.verificationNotes) ? candidate.verificationNotes : [];
    const usabilityReasons = Array.isArray(candidate?.quotationUsability?.reasons) ? candidate.quotationUsability.reasons : [];
    return [...verificationNotes, ...usabilityReasons, ...warnings].filter(Boolean).map((note) => String(note));
}

/**
 * Builds row-level catalog warnings from selected item and recommendation data.
 */
export function itemCatalogWarnings(item: ExtractedItemView): string[] {
    const catalogWarnings = item.match?.catalogWarnings;
    return Array.isArray(catalogWarnings) ? catalogWarnings.filter(Boolean).map((warning: any) => String(warning)) : [];
}

/**
 * Produces the short summary shown on product review cards.
 */
export function proposalSummaryText(item: ExtractedItemView): string {
    const candidate = getTopProductCandidate(item);
    if (!candidate) return "Nessun candidato catalogo associato alla riga. Serve ricerca manuale o supporto buyer.";
    const usability = quotationUsabilityLabel(candidate);
    return `${productCandidatePrimaryText(candidate)} · ${confidenceLabel(candidate)} · ${usability}`;
}

/**
 * Returns the best reference code for comparing candidate products.
 */
export function productCandidateRef(candidate: any): string {
    return `${String(candidate?.source ?? "UNKNOWN")}:${String(candidate?.productId ?? candidate?.icecatId ?? candidate?.id ?? "")}`;
}

type ProductCandidateGovernanceState = "CONFIRMED" | "REVIEW_REQUIRED" | "REJECTED" | "LEGACY_UNVERIFIED";

function productCandidateGovernanceState(candidate: any): ProductCandidateGovernanceState {
    const decision = String(candidate?.mepaCatalogMatchDecision?.status ?? "").toUpperCase();
    const positiveIdentity = candidate?.mepaCatalogMatchDecision?.positiveIdentityConfirmed === true;
    const semanticDecision = String(candidate?.mepaSemanticCompatibilityGuardrail?.decision?.decision ?? candidate?.mepaCatalogMatchDecision?.semanticDecision ?? "").toUpperCase();
    const usability = String(candidate?.quotationUsability?.status ?? "").toUpperCase();

    if (decision === "REJECTED" || semanticDecision === "INCOMPATIBLE" || usability === "NOT_RECOMMENDED") return "REJECTED";
    if (decision === "REVIEW_REQUIRED" || semanticDecision === "NEEDS_REVIEW" || usability === "USABLE_WITH_REVIEW") return "REVIEW_REQUIRED";
    if (decision === "CONFIRMED" && positiveIdentity && semanticDecision === "COMPATIBLE") return "CONFIRMED";
    return "LEGACY_UNVERIFIED";
}

/**
 * Labels a candidate according to the governed match decision. Ranking labels never
 * override REVIEW/REJECTED governance and legacy candidates remain explicitly unverified.
 */
export function productRecommendationLabel(candidate: any, kind?: "best" | "substitute"): string {
    const governance = productCandidateGovernanceState(candidate);
    if (governance === "REJECTED") return "Non compatibile";
    if (governance === "REVIEW_REQUIRED") return "Candidato da verificare";
    if (governance === "LEGACY_UNVERIFIED") return "Candidato non verificato";
    const recommendationType = String(candidate?.recommendationType ?? "").toUpperCase();
    if (kind === "best" || recommendationType === "BEST_MATCH") return "Prodotto consigliato";
    if (kind === "substitute" || recommendationType === "SUBSTITUTE") return "Sostituto";
    return "Candidato verificato";
}

/**
 * Returns the badge style for product recommendation usability.
 */
export function productRecommendationClass(candidate: any, kind?: "best" | "substitute"): string {
    const governance = productCandidateGovernanceState(candidate);
    if (governance === "REJECTED") return "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900/40";
    if (governance === "REVIEW_REQUIRED" || governance === "LEGACY_UNVERIFIED") return "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/40";
    if (kind === "best" || String(candidate?.recommendationType ?? "").toUpperCase() === "BEST_MATCH") return "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40";
    return "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900/40";
}

/**
 * Converts model confidence/final score into a readable confidence label.
 */
export function confidenceLabel(candidate: any): string {
    const confidence = String(candidate?.confidence ?? "").toUpperCase();
    if (confidence === "HIGH") return "Alta confidenza";
    if (confidence === "MEDIUM") return "Media confidenza";
    if (confidence === "LOW") return "Bassa confidenza";
    const score = Number(candidate?.scores?.final ?? 0);
    if (score >= 0.78) return "Alta confidenza";
    if (score >= 0.65) return "Media confidenza";
    return "Da verificare";
}

/**
 * Converts quotation usability status into a buyer-facing instruction.
 */
export function quotationUsabilityLabel(candidate: any): string {
    const governance = productCandidateGovernanceState(candidate);
    if (governance === "CONFIRMED") return "Identità compatibile · valida prima della quotazione";
    if (governance === "REVIEW_REQUIRED") return "Compatibilità da verificare · review buyer";
    if (governance === "REJECTED") return "Non consigliato per quotazione";
    return "Decisione catalogo da ricalcolare o validare";
}

/**
 * Labels the overall product recommendation pipeline status.
 */
export function recommendationStatusLabel(value: string): string {
    const status = String(value ?? "").toUpperCase();
    if (status === "MATCHED" || status === "AI_MATCHED") return "prodotto consigliato generato";
    if (status === "PARTIAL_MATCH") return "proposta parziale da verificare";
    if (status === "NO_MATCH") return "nessun prodotto consigliato";
    if (status === "FAILED") return "errore proposta prodotti";
    return "in attesa di proposta";
}

/**
 * Builds the compact confidence note shown near the top candidate.
 */
export function topConfidenceNote(item: ExtractedItemView): string | null {
    const top = getTopProductCandidate(item);
    if (!top) return null;
    return `${confidenceLabel(top)} · ${scorePct(Number(top?.scores?.final ?? 0))}`;
}
