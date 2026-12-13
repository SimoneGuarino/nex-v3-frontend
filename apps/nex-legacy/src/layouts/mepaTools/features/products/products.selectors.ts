import type { ExtractedItemView } from "./products.types";
import {
  getItemDocumentSection,
  getItemStructuredTechnicalRequirementCount,
  getItemStructuredTechnicalRequirementPreviews,
  getItemTenderScope,
  getTopProductCandidate,
  isLinkedTechnicalSpecificationRow,
  isServiceOrSolutionRequirementRow,
  productMatchBucket,
} from "./products.utils";

/**
 * Local UI filters applied to the extracted-product review grid.
 *
 * These filters intentionally stay client-side because they operate on the
 * already-loaded tender rows and must feel instant while the buyer reviews a
 * single gara. Large catalog searches remain server-side/RAG-driven and are not
 * mixed with this lightweight review filter model.
 */
export type ProductReviewFilters = {
  /** Validation status selected in the review toolbar, or ALL for no status narrowing. */
  statusFilter: string;
  /** Derived match bucket selected in the review toolbar, or ALL for no bucket narrowing. */
  matchFilter: string;
  /** Tender lot selected by the user, or ALL to keep the full gara perimeter visible. */
  lotFilter: string;
  /** Free-text query. Components should pass a deferred value to avoid typing jank. */
  search: string;
};

/**
 * KPI counters rendered above the product review grid.
 *
 * The counters are derived from the same source list used by the grid so the
 * user never sees mismatched totals between filters, badges and rows.
 */
export type ProductReviewStats = {
  /** Product/service rows that can become quotation rows. Technical specs are excluded. */
  total: number;
  /** Raw extracted rows loaded from the backend, including technical specification rows from tables. */
  rawTotal: number;
  /** Technical specification rows linked to product rows, not products to quote. */
  linkedTechnicalRequirements: number;
  /** Rows explicitly validated by the human/AI governance workflow. */
  validated: number;
  /** Rows corrected during review; still considered usable but tracked separately for audit. */
  corrected: number;
  /** Rows rejected because they are not relevant/actionable for quotation. */
  rejected: number;
  /** Rows still outside a terminal validation status and therefore requiring attention. */
  review: number;
  /** Rows representing services/solutions where catalog product matching is intentionally not applicable. */
  serviceRows: number;
  /** Rows representing catalog-product/fornitura lines. */
  catalogProductRows: number;
  /** Rows with a ready or manually selected catalog proposal. */
  ready: number;
  /** Rows with possible catalog proposals that still need buyer judgement. */
  buyerReview: number;
  /** Rows for which the product matching workflow did not find a usable candidate. */
  noMatch: number;
};

export type LinkedTechnicalRequirementPreview = {
  id: string;
  title: string;
  sourceItemTitle?: string;
  documentTitle?: string;
  page?: number | null;
};

/**
 * Computes buyer-facing product review counters from extracted tender rows.
 *
 * The selector is intentionally pure and deterministic: the same list always
 * produces the same KPI bucket values. Keeping these rules outside the React
 * component prevents KPI/filter drift when the product review UI evolves.
 */
export function getProductReviewItems(items: ExtractedItemView[]): ExtractedItemView[] {
  return items.filter((item) => !isLinkedTechnicalSpecificationRow(item));
}

/**
 * Stabilisce se l'insieme completo delle righe quotabili ha terminato la revisione.
 *
 * Non utilizziamo `validationSummary.total` perché quel totale può rappresentare
 * soltanto le validazioni già registrate: dopo la prima conferma potrebbe quindi
 * risultare 1/1 anche quando la gara contiene ancora altre righe da revisionare.
 */
export function areAllProductReviewItemsComplete(items: ExtractedItemView[]): boolean {
  // Riutilizziamo il filtro ufficiale per non contare le specifiche tecniche collegate come prodotti.
  const reviewItems = getProductReviewItems(items);

  // Un elenco vuoto non può rendere pronta una gara per la quotazione.
  if (reviewItems.length === 0) return false;

  // VALIDATED/CORRECTED entrano nell'handoff; REJECTED è terminale ma viene escluso esplicitamente.
  // Soltanto stati pending/needs-review/mancanti impediscono la chiusura della review.
  return reviewItems.every((item) => {
    const validationStatus = String(item.validationStatus ?? "").trim().toUpperCase();
    return ["VALIDATED", "CORRECTED", "REJECTED"].includes(validationStatus);
  });
}

export function getLinkedTechnicalRequirementItems(
  items: ExtractedItemView[]
): ExtractedItemView[] {
  return items.filter(isLinkedTechnicalSpecificationRow);
}

export function getLinkedTechnicalRequirementPreviews(
  items: ExtractedItemView[],
  max = 8
): LinkedTechnicalRequirementPreview[] {
  const previews: LinkedTechnicalRequirementPreview[] = [];

  getLinkedTechnicalRequirementItems(items).forEach((item, index) => {
    previews.push({
      id: String(item._id ?? `linked-row-${index}`),
      title: String(
        item.normalizedDescription ?? item.originalDescription ?? "Specifica tecnica collegata"
      ),
    });
  });

  getProductReviewItems(items).forEach((item, itemIndex) => {
    const sourceItemTitle = String(
      item.normalizedDescription ?? item.originalDescription ?? "Riga fornitura"
    );
    getItemStructuredTechnicalRequirementPreviews(item).forEach((req, reqIndex) => {
      const title = String(
        req.text ?? [req.key, req.value].filter(Boolean).join(": ") ?? "Specifica tecnica collegata"
      ).trim();
      if (!title) return;
      previews.push({
        id: `${String(item._id ?? `item-${itemIndex}`)}-nested-spec-${reqIndex}`,
        title,
        sourceItemTitle,
        documentTitle: req.documentTitle ?? null,
        page: typeof req.page === "number" ? req.page : null,
      });
    });
  });

  return previews.slice(0, max);
}

function normalizedTechnicalRequirementKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 480);
}

function technicalRequirementTextFromNestedRow(row: Record<string, any>): string {
  const text = row.text ?? row.description ?? row.sourceText;
  if (text) return String(text);
  return [row.key, row.value].filter(Boolean).join(": ");
}

function countLinkedTechnicalRequirements(
  items: ExtractedItemView[],
  reviewItems: ExtractedItemView[]
): number {
  const keys = new Set<string>();

  getLinkedTechnicalRequirementItems(items).forEach((item) => {
    const key = normalizedTechnicalRequirementKey(
      item.normalizedDescription ?? item.originalDescription
    );
    if (key) keys.add(key);
  });

  reviewItems.forEach((item) => {
    getItemStructuredTechnicalRequirementPreviews(item).forEach((row) => {
      const key = normalizedTechnicalRequirementKey(technicalRequirementTextFromNestedRow(row));
      if (key) keys.add(key);
    });
  });

  return keys.size;
}

export function getProductReviewStats(items: ExtractedItemView[]): ProductReviewStats {
  // Status counts are based on validationStatus because they describe the
  // human/AI governance lifecycle, not the catalog-matching outcome. Technical
  // specification rows extracted from requirement tables are not quotation rows:
  // keep them visible as linked specs, but do not count them as products.
  const reviewItems = getProductReviewItems(items);
  const total = reviewItems.length;
  const rawTotal = items.length;
  const linkedTechnicalRequirements = countLinkedTechnicalRequirements(items, reviewItems);
  const serviceRows = reviewItems.filter(isServiceOrSolutionRequirementRow).length;
  const catalogProductRows = Math.max(0, total - serviceRows);
  const statuses = reviewItems.map((item) => String(item.validationStatus ?? "").toUpperCase());
  const validated = statuses.filter((status) => status === "VALIDATED").length;
  const corrected = statuses.filter((status) => status === "CORRECTED").length;
  const rejected = statuses.filter((status) => status === "REJECTED").length;
  const review = statuses.filter(
    (status) => !["VALIDATED", "CORRECTED", "REJECTED"].includes(status)
  ).length;
  // Match-readiness KPIs are meaningful only for catalog product rows. Service/software
  // rows are intentionally not catalog-matchable and must not inflate "Senza match".
  const catalogReviewItems = reviewItems.filter((item) => !isServiceOrSolutionRequirementRow(item));
  const buckets = catalogReviewItems.map(productMatchBucket);
  const ready = buckets.filter((bucket) => bucket === "READY" || bucket === "MANUAL").length;
  const buyerReview = buckets.filter((bucket) => bucket === "BUYER_REVIEW").length;
  const noMatch = buckets.filter((bucket) => bucket === "NO_MATCH").length;
  return {
    total,
    rawTotal,
    linkedTechnicalRequirements,
    validated,
    corrected,
    rejected,
    review,
    serviceRows,
    catalogProductRows,
    ready,
    buyerReview,
    noMatch,
  };
}

/**
 * Returns the normalized lot list used by the filter select.
 *
 * Lots can arrive from different agent payload fields, therefore this selector
 * centralizes explicit-lot logic and keeps rendering code focused on UI only.
 * Document sections are intentionally excluded because they are traceability data,
 * not tender lots.
 */
export function getProductLots(items: ExtractedItemView[]): string[] {
  // Use only explicit lot values from product/service rows. Section titles such as
  // "Digital, Technology & Operations" are traceability data, and technical specs
  // linked to a product must not create additional lot filter options.
  return Array.from(
    new Set(
      getProductReviewItems(items)
        .map((item) => getItemTenderScope(item)?.label)
        .filter(Boolean) as string[]
    )
  ).sort();
}

/**
 * Filters extracted products using UI-safe criteria only.
 *
 * Expensive work is bounded to one normalized haystack per item. Components can
 * pass a deferred search value to avoid blocking input typing on low-end devices.
 */
export function filterProductReviewItems(
  items: ExtractedItemView[],
  filters: ProductReviewFilters
): ExtractedItemView[] {
  // Normalize the query once. This selector can be called often while typing,
  // so avoid repeated trim/lowercase work inside each searchable field.
  const q = filters.search.trim().toLowerCase();
  return getProductReviewItems(items).filter((item) => {
    const status = String(item.validationStatus ?? "PENDING_REVIEW").toUpperCase();
    if (filters.statusFilter !== "ALL" && status !== filters.statusFilter) return false;

    const bucket = productMatchBucket(item);
    if (filters.matchFilter !== "ALL" && bucket !== filters.matchFilter) return false;

    const scope = getItemTenderScope(item);
    if (filters.lotFilter !== "ALL" && scope?.label !== filters.lotFilter) return false;

    const documentSection = getItemDocumentSection(item);

    if (!q) return true;

    // Search only through fields that are meaningful to buyers. Avoid dumping
    // entire match/evidence objects into the haystack: that would be slower,
    // leak diagnostics into UX search and produce hard-to-explain matches.
    const candidate = getTopProductCandidate(item);
    const certificationsSource = item.match?.certifications;
    const certifications = Array.isArray(certificationsSource) ? certificationsSource : [];
    const haystack = [
      item.originalDescription,
      item.normalizedDescription,
      item.unit,
      scope?.label,
      scope?.value,
      item.match?.lot,
      item.match?.lotCode,
      item.match?.lotto,
      item.match?.technicalAttributes?.lot,
      item.match?.technicalAttributes?.lotCode,
      item.match?.technicalAttributes?.lotto,
      documentSection,
      item.match?.categoryHint,
      item.match?.technicalAttributes?.brand,
      item.match?.technicalAttributes?.model,
      candidate?.title,
      candidate?.manufacturerCode,
      ...certifications,
    ]
      .map((value) => String(value ?? "").toLowerCase())
      .join(" ");

    return haystack.includes(q);
  });
}
