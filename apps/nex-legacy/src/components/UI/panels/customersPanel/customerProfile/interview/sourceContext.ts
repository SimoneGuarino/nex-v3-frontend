import { selectedBusinessUnitCodes } from "../businessUnits";
import type { AnyRecord } from "../../types";
import type { CustomerAddressItem } from "../../../../../../layouts/clienti/fetchData/getCustomerAddresses";
import type { CustomerProfileInternalResponse } from "../types";
import type {
    CustomerProfileInterviewAddressCandidate,
    CustomerProfileInterviewSourceContext,
    CustomerProfileInterviewSourceField,
    CustomerProfileInterviewValue,
    CustomerProfileInterviewValueSource,
} from "./types";

type BuildSourceContextArgs = {
    customerCode: string | number;
    anagrafica?: AnyRecord | null;
    creditsProfile?: AnyRecord | null;
    creditSafe?: AnyRecord | null;
    internalProfile?: CustomerProfileInternalResponse | null;
    addresses?: CustomerAddressItem[] | null;
    now?: Date;
};

function normalizeText(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim().replace(/\s+/g, " ");
    return normalized || null;
}

function normalizeScalar(value: unknown): string | number | boolean | null {
    if (value == null) return null;
    if (typeof value === "string") return normalizeText(value);
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value === "boolean") return value;
    return null;
}

function normalizeValue(value: unknown): CustomerProfileInterviewValue {
    if (Array.isArray(value)) {
        return value
            .map(normalizeScalar)
            .filter((item): item is string | number | boolean => item !== null);
    }
    return normalizeScalar(value);
}

function hasValue(value: CustomerProfileInterviewValue): boolean {
    if (Array.isArray(value)) return value.length > 0;
    return value !== null && value !== "";
}

function valueLabel(value: CustomerProfileInterviewValue): string | null {
    if (!hasValue(value)) return null;
    if (Array.isArray(value)) return value.map(String).join(", ");
    if (typeof value === "boolean") return value ? "Sì" : "No";
    return String(value);
}

function readPath(root: unknown, path: string): unknown {
    if (!root || typeof root !== "object") return undefined;
    return path.split(".").reduce<unknown>((current, key) => {
        if (!current || typeof current !== "object" || Array.isArray(current)) return undefined;
        return (current as Record<string, unknown>)[key];
    }, root);
}

/** Employee counts are exact non-negative integers; missing data is not zero. */
function normalizeEmployeeCount(value: unknown): number | null {
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) return null;
        value = Number(trimmed);
    }
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
        ? value : null;
}

function firstValue(candidates: Array<{
    value: unknown;
    source: CustomerProfileInterviewValueSource;
    path: string;
}>): { value: CustomerProfileInterviewValue; source: CustomerProfileInterviewValueSource; path: string | null } {
    for (const candidate of candidates) {
        const value = normalizeValue(candidate.value);
        if (hasValue(value)) return { value, source: candidate.source, path: candidate.path };
    }
    return { value: null, source: "NONE", path: null };
}

function sourceField(
    fieldKey: string,
    candidates: Array<{
        value: unknown;
        source: CustomerProfileInterviewValueSource;
        path: string;
    }>,
    displayOverride?: string | null
): CustomerProfileInterviewSourceField {
    const resolved = firstValue(candidates);
    return {
        fieldKey,
        currentValue: resolved.value,
        displayValue: displayOverride ?? valueLabel(resolved.value),
        valueSource: resolved.source,
        sourcePath: resolved.path,
        availability: hasValue(resolved.value) ? "AVAILABLE" : "MISSING",
    };
}

function joinAddressParts(parts: Array<unknown>): string {
    return parts
        .map((part) => normalizeText(part))
        .filter((part): part is string => Boolean(part))
        .join(" · ");
}

export function normalizeInterviewAddressCandidates(
    addresses: CustomerAddressItem[] | null | undefined
): CustomerProfileInterviewAddressCandidate[] {
    if (!Array.isArray(addresses)) return [];
    return addresses.map((item, index) => {
        const code = normalizeText(item.CDNDD);
        const description = normalizeText(item.RA2ND);
        const businessName = normalizeText(item.RA1ND);
        const address = normalizeText(item.INEND);
        const postalCode = normalizeText(item.CAPND);
        const city = normalizeText(item.CITND);
        const province = normalizeText(item.PROND);
        const phone = normalizeText(item.TELND);
        const displayValue = joinAddressParts([
            description,
            address,
            [postalCode, city].filter(Boolean).join(" "),
            province,
        ]) || `Indirizzo ${index + 1}`;

        return {
            key: `${code ?? "address"}-${index}`,
            code,
            description,
            businessName,
            address,
            postalCode,
            city,
            province,
            phone,
            displayValue,
        };
    });
}

function linkedCustomerDisplay(internalProfile: CustomerProfileInternalResponse | null | undefined): string | null {
    const items = internalProfile?.linkedCustomers ?? [];
    if (!items.length) return null;
    return items
        .map((item) => [item.code, item.ragioneSociale].filter(Boolean).join(" · "))
        .filter(Boolean)
        .join(", ") || null;
}

export function buildCustomerProfileInterviewSourceContext({
    customerCode,
    anagrafica = null,
    creditsProfile = null,
    creditSafe = null,
    internalProfile = null,
    addresses = null,
    now = new Date(),
}: BuildSourceContextArgs): CustomerProfileInterviewSourceContext {
    const creditsAnagrafica = (creditsProfile?.Anagrafica ?? {}) as AnyRecord;
    const profile = internalProfile?.profile ?? null;
    const addressCandidates = normalizeInterviewAddressCandidates(addresses);
    const firstAddress = addressCandidates[0] ?? null;
    const channel = normalizeText(
        internalProfile?.customer?.canaleVendita
        ?? creditsAnagrafica.Canale
        ?? anagrafica?.CANALE_VENDITA
    );

    const fields: Record<string, CustomerProfileInterviewSourceField> = {};
    const put = (field: CustomerProfileInterviewSourceField) => { fields[field.fieldKey] = field; };

    put(sourceField("CODICE_CLIENTE", [
        { value: creditsAnagrafica.CodiceCliente, source: "AS400", path: "creditsProfile.Anagrafica.CodiceCliente" },
        { value: anagrafica?.CODICE_CLIENTE, source: "AS400", path: "anagrafica.CODICE_CLIENTE" },
        { value: customerCode, source: "CUSTOMER_MASTER", path: "customerCode" },
    ]));
    put(sourceField("RAGIONE_SOCIALE", [
        { value: creditsAnagrafica.RagioneSociale, source: "AS400", path: "creditsProfile.Anagrafica.RagioneSociale" },
        { value: anagrafica?.RAGIONE_SOCIALE, source: "AS400", path: "anagrafica.RAGIONE_SOCIALE" },
        { value: internalProfile?.customer?.ragioneSociale, source: "CUSTOMER_MASTER", path: "customerProfileInternal.customer.ragioneSociale" },
    ]));
    put(sourceField("PARTITA_IVA", [
        { value: creditsAnagrafica.PartitaIVA, source: "AS400", path: "creditsProfile.Anagrafica.PartitaIVA" },
        { value: anagrafica?.PARTITA_IVA, source: "AS400", path: "anagrafica.PARTITA_IVA" },
    ]));
    put(sourceField("COD_FISCALE", [
        { value: creditsAnagrafica.CodiceFiscale, source: "AS400", path: "creditsProfile.Anagrafica.CodiceFiscale" },
        { value: anagrafica?.CODICE_FISCALE, source: "AS400", path: "anagrafica.CODICE_FISCALE" },
    ]));
    put(sourceField("DESCRIZIONE_CANALE_VENDITA", [
        { value: channel, source: "CUSTOMER_MASTER", path: "customerProfileInternal.customer.canaleVendita" },
    ]));
    put(sourceField("INDIRIZZO", [
        { value: firstAddress?.address, source: "AS400", path: "customerAddresses[0].INEND" },
        { value: creditsAnagrafica.Indirizzo, source: "AS400", path: "creditsProfile.Anagrafica.Indirizzo" },
    ]));
    put(sourceField("LOCALITA", [
        { value: firstAddress?.city, source: "AS400", path: "customerAddresses[0].CITND" },
    ]));
    put(sourceField("PROVINCIA", [
        { value: firstAddress?.province, source: "AS400", path: "customerAddresses[0].PROND" },
        { value: creditsAnagrafica.Provincia, source: "AS400", path: "creditsProfile.Anagrafica.Provincia" },
    ]));
    // Nelle API allegate non è stato individuato un contratto stabile per CODICE_DIVISIONE.
    // Manteniamo quindi il campo esplicitamente MISSING invece di dedurlo da campi non documentati.
    put(sourceField("CODICE_DIVISIONE", []));

    put(sourceField("DESCRIZIONE_MACROSETTORE", [
        { value: profile?.identity?.macroSector, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.identity.macroSector" },
    ]));
    put(sourceField("DESCRIZIONE_MICROSETTORE", [
        { value: profile?.identity?.microSector, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.identity.microSector" },
    ]));
    put(sourceField("MICROSETTORI", [
        { value: profile?.identity?.specializations, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.identity.specializations" },
    ]));
    put(sourceField("CLIENTELA_RIFERIMENTO", [
        { value: profile?.market?.targetCustomer, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.market.targetCustomer" },
    ]));
    put(sourceField("MERCATO_SERVITO", [
        { value: profile?.market?.servedMarket, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.market.servedMarket" },
    ]));
    put(sourceField("LINEE", [
        { value: profile?.products?.productLines, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.productLines" },
    ]));
    put(sourceField("BRAND_FOCUS_FOCELDA", [
        { value: profile?.products?.foceldaFocusBrands, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.foceldaFocusBrands" },
    ]));
    put(sourceField("BRAND_TRATTATI", [
        { value: profile?.products?.otherFoceldaBrands, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.otherFoceldaBrands" },
    ]));
    put(sourceField("BRAND_NON_FOCELDA", [
        { value: profile?.products?.nonFoceldaBrands, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.nonFoceldaBrands" },
    ]));
    put(sourceField("CERTIFICAZIONE_BRAND_CLIENTE", [
        { value: profile?.products?.certifications, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.certifications" },
    ]));
    put(sourceField("PARTNERSHIP", [
        { value: profile?.products?.partnerships, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.products.partnerships" },
    ]));
    put(sourceField("BU_AREAS", [
        { value: [profile?.businessUnits?.server, profile?.businessUnits?.audioVideo, profile?.businessUnits?.cybersecurity]
            .some((value) => value === "YES" || value === "NO")
            ? selectedBusinessUnitCodes(profile?.businessUnits) : null,
            source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.businessUnits" },
    ]));
    put(sourceField("BU_SERVER", [
        { value: profile?.businessUnits?.server, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.businessUnits.server" },
    ]));
    put(sourceField("BU_AUDIO_VIDEO", [
        { value: profile?.businessUnits?.audioVideo, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.businessUnits.audioVideo" },
    ]));
    put(sourceField("BU_CYBERSECURITY", [
        { value: profile?.businessUnits?.cybersecurity, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.businessUnits.cybersecurity" },
    ]));
    put(sourceField("NUMERO_DIPENDENTI", [
        // Fido V2 exposes PascalCase sections. Keep the old raw report shape
        // as a compatibility fallback; saved interview answers still take precedence.
        { value: normalizeEmployeeCount(readPath(creditSafe, "AlternateSummary.numberOfEmployees")), source: "CREDITSAFE", path: "creditSafe.AlternateSummary.numberOfEmployees" },
        { value: normalizeEmployeeCount(readPath(creditSafe, "alternateSummary.numberOfEmployees")), source: "CREDITSAFE", path: "creditSafe.alternateSummary.numberOfEmployees" },
        { value: normalizeEmployeeCount(profile?.size?.employeeCount), source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.size.employeeCount" },
    ]));
    put(sourceField("NUMERO_TECNICI", [
        { value: profile?.size?.technicianCount, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.size.technicianCount" },
    ]));
    put(sourceField("CLIENTE_COLLEGATO", [
        { value: profile?.links?.linkedCustomerIds, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.links.linkedCustomerIds" },
    ], linkedCustomerDisplay(internalProfile)));
    put(sourceField("TIPO_COLLEGAMENTO", [
        { value: profile?.links?.linkType, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.links.linkType" },
    ]));
    put(sourceField("POTENZIALE_REGISTRAZIONE", [
        { value: profile?.assessment?.registrationPotential, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.assessment.registrationPotential" },
    ]));
    put(sourceField("POTENZIALE_COMMERCIALE", [
        { value: profile?.assessment?.commercialPotential, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.assessment.commercialPotential" },
    ]));
    put(sourceField("NOTE_VALUTAZIONE", [
        { value: profile?.assessment?.note, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.assessment.note" },
    ]));
    put(sourceField("FONTE_PROFILAZIONE", [
        { value: profile?.source, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profile.source" },
    ]));
    put(sourceField("STATO_PROFILAZIONE", [
        { value: internalProfile?.status, source: "PROFILE_INTERNAL", path: "customerProfileInternal.status" },
    ]));
    put(sourceField("DATA_ULTIMA_PROFILAZIONE", [
        { value: internalProfile?.profiledAt ? String(internalProfile.profiledAt) : null, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profiledAt" },
    ]));
    put(sourceField("PROFILATO_DA", [
        { value: internalProfile?.profiledBy, source: "PROFILE_INTERNAL", path: "customerProfileInternal.profiledBy" },
    ]));

    for (const fieldKey of [
        "INTERVIEW_AVAILABILITY",
        "MARKETING_ORIGIN",
        "CRM_ORDER_CONTACT_NAME",
        "CRM_ORDER_CONTACT_EMAIL",
    ]) {
        if (!fields[fieldKey]) put(sourceField(fieldKey, []));
    }

    return {
        customerCode: String(customerCode ?? "").trim(),
        customerChannel: channel,
        fields,
        addressCandidates,
        builtAt: now.toISOString(),
    };
}

export function sourceFieldFor(
    context: CustomerProfileInterviewSourceContext,
    fieldKey: string
): CustomerProfileInterviewSourceField {
    return context.fields[fieldKey] ?? sourceField(fieldKey, []);
}
