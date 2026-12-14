import type {
    CustomerProfileCommercialPotential,
    CustomerProfileExternalContent,
    CustomerProfileInternalContent,
    CustomerProfileLinkType,
    CustomerProfileStatus,
    CustomerProfileTaxonomyOption,
    CustomerProfileTriState,
} from "./types";

/** Normalize pre-multiselect values stored as a single string. */
export function marketSelectionValues(value: unknown): string[] {
    if (typeof value === "string") return value.trim() ? [value.trim()] : [];
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((item): item is string => typeof item === "string")
        .map((item) => item.trim()).filter(Boolean))];
}

export function emptyInternalProfile(): CustomerProfileInternalContent {
    return {
        identity: { macroSector: null, microSector: null, specializations: [] },
        market: { targetCustomer: [], servedMarket: [] },
        products: {
            productLines: [],
            foceldaFocusBrands: [],
            otherFoceldaBrands: [],
            nonFoceldaBrands: [],
            certifications: [],
            companyCertifications: [],
            partnerships: [],
        },
        businessUnits: { server: null, audioVideo: null, cybersecurity: null },
        size: { employeeCount: null, technicianCount: null },
        links: { linkedCustomerIds: [], linkType: null },
        assessment: { registrationPotential: null, commercialPotential: null, note: null },
        source: null,
    };
}

export function cloneInternalProfile(
    value: CustomerProfileInternalContent | null | undefined
): CustomerProfileInternalContent {
    if (!value) return emptyInternalProfile();
    return {
        identity: {
            macroSector: value.identity?.macroSector ?? null,
            microSector: value.identity?.microSector ?? null,
            specializations: [...(value.identity?.specializations ?? [])],
        },
        market: {
            targetCustomer: marketSelectionValues(value.market?.targetCustomer),
            servedMarket: marketSelectionValues(value.market?.servedMarket),
        },
        products: {
            productLines: [...(value.products?.productLines ?? [])],
            foceldaFocusBrands: [...(value.products?.foceldaFocusBrands ?? [])],
            otherFoceldaBrands: [...(value.products?.otherFoceldaBrands ?? [])],
            nonFoceldaBrands: [...(value.products?.nonFoceldaBrands ?? [])],
            certifications: [...(value.products?.certifications ?? [])],
            companyCertifications: [...(value.products?.companyCertifications ?? [])],
            partnerships: [...(value.products?.partnerships ?? [])],
        },
        businessUnits: {
            server: normalizeTriState(value.businessUnits?.server),
            audioVideo: normalizeTriState(value.businessUnits?.audioVideo),
            cybersecurity: normalizeTriState(value.businessUnits?.cybersecurity),
        },
        size: {
            employeeCount: normalizeNullableNumber(value.size?.employeeCount),
            technicianCount: normalizeNullableNumber(value.size?.technicianCount),
        },
        links: {
            linkedCustomerIds: Array.isArray(value.links?.linkedCustomerIds)
                ? Array.from(new Set(value.links.linkedCustomerIds.map(String).filter(Boolean)))
                : value.links?.linkedCustomerId
                    ? [String(value.links.linkedCustomerId)]
                    : [],
            linkType: normalizeLinkType(value.links?.linkType),
        },
        assessment: {
            registrationPotential: normalizePotential(value.assessment?.registrationPotential),
            commercialPotential: normalizePotential(value.assessment?.commercialPotential),
            note: value.assessment?.note ?? null,
        },
        source: value.source ?? null,
    };
}

export function emptyExternalProfile(): CustomerProfileExternalContent {
    return {
        general: { note: null },
        visit: {
            visitedAt: null,
            classification: null,
            outcome: null,
            contactName: null,
            contactRole: null,
            nextAction: null,
            nextActionAt: null,
            note: null,
        },
    };
}

export function cloneExternalProfile(
    value: CustomerProfileExternalContent | null | undefined
): CustomerProfileExternalContent {
    if (!value) return emptyExternalProfile();
    return {
        general: {
            note: normalizeNullableText(value.general?.note),
        },
        visit: {
            visitedAt: normalizeNullableDateLike(value.visit?.visitedAt),
            classification: normalizeNullableText(value.visit?.classification),
            outcome: normalizeNullableText(value.visit?.outcome),
            contactName: normalizeNullableText(value.visit?.contactName),
            contactRole: normalizeNullableText(value.visit?.contactRole),
            nextAction: normalizeNullableText(value.visit?.nextAction),
            nextActionAt: normalizeNullableDateLike(value.visit?.nextActionAt),
            note: normalizeNullableText(value.visit?.note),
        },
    };
}

function normalizeNullableText(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim().replace(/\s+/g, " ");
    return normalized || null;
}

function normalizeNullableDateLike(value: unknown): string | Date | null {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value !== "string") return null;
    const normalized = value.trim();
    return normalized || null;
}

export function isSameExternalProfile(
    a: CustomerProfileExternalContent,
    b: CustomerProfileExternalContent
): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

export function toDateTimeLocalValue(value: string | Date | null | undefined): string {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (part: number) => String(part).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string | null {
    const normalized = value.trim();
    if (!normalized) return null;
    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Formatta una data della profilazione per la sola consultazione.
 * Mantiene il valore testuale originale come fallback se un dato legacy non è
 * interpretabile come Date, evitando di nascondere informazioni persistite.
 */
export function formatProfileDateTime(
    value: string | Date | null | undefined
): string | null {
    if (!value) return null;

    const raw = value instanceof Date ? null : String(value).trim();
    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return raw || null;
    }

    return new Intl.DateTimeFormat("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

function normalizeTriState(value: unknown): CustomerProfileTriState {
    return value === "YES" || value === "NO" || value === "NOT_ASKED" ? value : null;
}

function normalizeLinkType(value: unknown): CustomerProfileLinkType {
    return value === "SUBENTRO" || value === "GRUPPO" ? value : null;
}

function normalizePotential(value: unknown): CustomerProfileCommercialPotential {
    return value === "BASSO" || value === "MEDIO" || value === "ALTO" || value === "MOLTO_ALTO"
        ? value
        : null;
}

function normalizeNullableNumber(value: unknown): number | null {
    if (value == null || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function splitTags(value: string): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of value.split(/[;,\n]/g)) {
        const normalized = raw.trim().replace(/\s+/g, " ");
        if (!normalized) continue;
        const key = normalized.toLocaleLowerCase("it");
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(normalized);
    }
    return out;
}

export function joinTags(values: string[] | null | undefined): string {
    return (values ?? []).join(", ");
}

export function isSameProfile(a: CustomerProfileInternalContent, b: CustomerProfileInternalContent): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

export function profileStatusLabel(status: CustomerProfileStatus | null | undefined): string {
    switch (status) {
        case "PROFILATO": return "Profilato";
        case "IN_CORSO": return "In corso";
        case "DA_RIVEDERE": return "Da rivedere";
        default: return "Da profilare";
    }
}

export function profileStatusTone(status: CustomerProfileStatus | null | undefined): "ok" | "warn" | "neutral" {
    if (status === "PROFILATO") return "ok";
    if (status === "IN_CORSO" || status === "DA_RIVEDERE") return "warn";
    return "neutral";
}

export function profileStatusDescription(status: CustomerProfileStatus | null | undefined): string {
    switch (status) {
        case "IN_CORSO": return "Sono presenti dati, ma la scheda non è ancora stata chiusa.";
        case "PROFILATO": return "Scheda compilata e chiusa dal commerciale responsabile.";
        case "DA_RIVEDERE": return "La scheda deve essere verificata perché è scaduta o i dati non sono più attendibili.";
        default: return "Nessun dato di profilazione è stato ancora salvato.";
    }
}

export function profileStatusDotClass(status: CustomerProfileStatus | null | undefined): string {
    if (status === "PROFILATO") return "nex-op-profile-success-dot";
    if (status === "DA_RIVEDERE") return "nex-op-profile-warning-dot";
    if (status === "IN_CORSO") return "nex-op-info-dot";
    return "nex-op-profile-neutral-dot";
}

export function normalizePercentage(value: unknown): number | null {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return null;
    return Math.max(0, Math.min(100, Math.round(parsed)));
}


/**
 * Normalizza le tassonomie restituite dal Registry mantenendo compatibilità
 * con il contratto legacy `string[]` e con il contratto strutturato
 * `{ value, label }[]`. Il valore tecnico resta sempre una stringa canonica;
 * la label è soltanto presentazionale.
 */
export function normalizeTaxonomyOptions(
    values: readonly unknown[] | null | undefined
): CustomerProfileTaxonomyOption[] {
    const seen = new Set<string>();
    const result: CustomerProfileTaxonomyOption[] = [];

    for (const entry of values ?? []) {
        let value = "";
        let label = "";

        if (typeof entry === "string") {
            value = entry.trim().replace(/\s+/g, " ");
            label = value;
        } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
            const candidate = entry as Record<string, unknown>;
            if (typeof candidate.value === "string") {
                value = candidate.value.trim().replace(/\s+/g, " ");
            }
            if (typeof candidate.label === "string") {
                label = candidate.label.trim().replace(/\s+/g, " ");
            }
        }

        if (!value) continue;
        if (!label) label = value;

        const key = value.toLocaleLowerCase("it");
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({ value, label });
    }

    return result;
}

/**
 * Solo presentazione: riconosce le descrizioni legacy come equivalenti ai codici MAS.
 * Non modifica i dati persistiti; il salvataggio dell'intervista proietta WZ/SC.
 */
export function canonicalProfileMacroSector(value: string | null | undefined): string | null {
    if (typeof value !== "string" || !value.trim()) return null;
    const trimmed = value.trim();
    const upper = trimmed.toLocaleUpperCase("it-IT").replace(/\s+/g, " ");
    if (["CASH AND CARRY", "WZ - CASH AND CARRY"].includes(upper)) return "WZ";
    if (["SUPPORTO COMM/AGENTE", "SC - SUPPORTO COMM/AGENTE"].includes(upper)) return "SC";
    return trimmed;
}

export function resolveTaxonomyLabel(
    options: readonly CustomerProfileTaxonomyOption[] | null | undefined,
    value: string | null | undefined
): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim();
    if (!normalized) return null;

    const match = (options ?? []).find(
        (option) => option.value.toLocaleLowerCase("it") === normalized.toLocaleLowerCase("it")
    );

    return match?.label?.trim() || normalized;
}

export function resolveTaxonomyLabels(
    options: readonly CustomerProfileTaxonomyOption[] | null | undefined,
    values: readonly string[] | null | undefined
): string[] {
    return (values ?? [])
        .map((value) => resolveTaxonomyLabel(options, value))
        .filter((value): value is string => Boolean(value));
}

export function newRequestId(prefix = "customer-profile"): string {
    const uuid = typeof globalThis.crypto?.randomUUID === "function"
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    return `${prefix}:${uuid}`;
}
