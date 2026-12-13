import { CUSTOMER_PROFILE_SPECIALIZATION_LABEL } from "./fieldHelp";

import type {
    CustomerProfileExternalAssignment,
    CustomerProfileExternalOptions,
    CustomerProfileHistoryChange,
    CustomerProfileHistoryItem,
    CustomerProfileLinkedCustomerRef,
    CustomerProfileInternalOptions,
    CustomerProfileTaxonomyOption,
} from "./types";
import {
    formatProfileDateTime,
    normalizeTaxonomyOptions,
    profileStatusLabel,
    resolveTaxonomyLabel,
    resolveTaxonomyLabels,
} from "./utils";

export type CustomerProfileHistoryDisplayChange = {
    path: string;
    label: string;
    before: string;
    after: string;
    kind: "ADDED" | "UPDATED" | "REMOVED";
};

export type CustomerProfileHistoryPresentationContext = {
    internalOptions?: CustomerProfileInternalOptions | null;
    externalOptions?: CustomerProfileExternalOptions | null;
    linkedCustomerRefs?: readonly CustomerProfileLinkedCustomerRef[];
};

const FIELD_LABELS: Record<string, string> = {
    "internal.identity.macroSector": "Macrosettore",
    "internal.identity.microSector": "Microsettore",
    "internal.identity.specializations": CUSTOMER_PROFILE_SPECIALIZATION_LABEL,
    "internal.market.targetCustomer": "Clientela di riferimento",
    "internal.market.servedMarket": "Mercato servito",
    "internal.products.productLines": "Linee di prodotto",
    "internal.products.foceldaFocusBrands": "Brand focus Focelda",
    "internal.products.otherFoceldaBrands": "Brand Focelda fuori focus",
    "internal.products.nonFoceldaBrands": "Brand non Focelda",
    "internal.products.certifications": "Certificazioni brand",
    "internal.products.companyCertifications": "Certificazioni",
    "internal.products.partnerships": "Partnership",
    "internal.products.partnershipVerification": "Verifica partnership",
    "internal.businessUnits.server": "BU Server",
    "internal.businessUnits.audioVideo": "BU Audio Video",
    "internal.businessUnits.cybersecurity": "BU Cybersecurity",
    "internal.size.employeeCount": "Numero dipendenti",
    "internal.size.technicianCount": "Numero tecnici",
    "internal.links.linkedCustomerIds": "Clienti collegati",
    "internal.links.linkedCustomerId": "Clienti collegati (legacy)",
    "internal.links.linkType": "Tipo collegamento",
    "internal.assessment.registrationPotential": "Potenziale registrazione",
    "internal.assessment.commercialPotential": "Potenziale commerciale",
    "internal.assessment.note": "Nota valutazione",
    "internal.source": "Fonte profilazione",
    status: "Stato profilazione",
    profiledAt: "Data ultima profilazione",
    profiledBy: "Profilato da",
    nextReviewAt: "Data revisione prevista",
    reviewReason: "Motivazione revisione",

    "external.general.note": "Nota generale",
    "external.visit.visitedAt": "Data visita",
    "external.visit.classification": "Classificazione visita",
    "external.visit.outcome": "Esito visita",
    "external.visit.contactName": "Referente incontrato",
    "external.visit.contactRole": "Ruolo referente",
    "external.visit.nextAction": "Prossima azione",
    "external.visit.nextActionAt": "Data prossima azione",
    "external.visit.note": "Nota visita",

    "registrationPotentialSnapshot.level": "Potenziale proposto da NEX",
    "registrationPotentialSnapshot.rulesVersion": "Versione regole potenziale",
    "registrationPotentialSnapshot.sourceUpdatedAt": "Aggiornamento dati potenziale",
    "registrationPotentialSnapshot.confirmedAt": "Conferma potenziale",
    "registrationPotentialSnapshot.confirmedBy": "Utente conferma potenziale",
    "registrationPotentialSnapshot.calculatedAt": "Calcolo potenziale",
    "registrationPotentialSnapshot.reasons": "Motivi del potenziale",
    "registrationPotentialSnapshot.verification": "Stato verifica potenziale",
    assignment: "Incarico esterno",
};

const OPERATION_LABELS: Record<string, string> = {
    CREATE_PROFILE: "Creazione profilazione",
    UPDATE_PROFILE: "Aggiornamento profilazione",
    VERIFY_PARTNERSHIP: "Partnership verificata",
    REOPEN_PROFILE: "Riapertura profilazione",
    CLOSE_PROFILE: "Chiusura profilazione",
    MARK_PROFILE_FOR_REVIEW: "Profilazione da rivedere",
    ASSIGN_EXTERNAL: "Assegnazione incarico esterno",
    REASSIGN_EXTERNAL: "Riassegnazione incarico esterno",
    REVOKE_EXTERNAL: "Revoca incarico esterno",
    CREATE_EXTERNAL_VISIT: "Registrazione visita commerciale",
    UPDATE_EXTERNAL_VISIT: "Aggiornamento visita commerciale",
    PROFILE_RECONCILE: "Riconciliazione versione intervista",
    REGISTRATION_POTENTIAL_EVALUATED: "Valutazione finale potenziale registrazione",
};


function decodeByteSequence(raw: unknown): string | null {
    let data: unknown[] | null = null;
    if (Array.isArray(raw)) data = raw;
    else if (raw && typeof raw === "object") {
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.data)) data = obj.data;
        else {
            const keys = Object.keys(obj);
            if (keys.length === 12 && keys.every((key) => /^(?:0|[1-9]\d*)$/.test(key))) {
                data = keys.sort((a, b) => Number(a) - Number(b)).map((key) => obj[key]);
            }
        }
    }
    if (!data || data.length !== 12 || !data.every((part) => typeof part === "number" && Number.isInteger(part) && part >= 0 && part <= 255)) return null;
    return data.map((part) => Number(part).toString(16).padStart(2, "0")).join("");
}

export function historyCustomerObjectId(value: unknown): string | null {
    if (typeof value === "string") return /^[0-9a-f]{24}$/i.test(value) ? value.toLowerCase() : null;
    if (!value || typeof value !== "object") return null;
    const raw = value as Record<string, unknown>;
    if (typeof raw.$oid === "string") return historyCustomerObjectId(raw.$oid);
    if (typeof raw.id === "string") return historyCustomerObjectId(raw.id);
    if ("buffer" in raw || "id" in raw) return decodeByteSequence(raw.buffer ?? raw.id);
    if (raw.type === "Buffer") return decodeByteSequence(raw.data);
    return null;
}

function linkedCustomerHistoryLabel(value: unknown, refs: readonly CustomerProfileLinkedCustomerRef[] | undefined): string {
    const values = Array.isArray(value) ? value : [value];
    const rendered = values.filter((part) => part != null && part !== "").map((part) => {
        const id = historyCustomerObjectId(part);
        if (!id) return "Identificativo storico non riconoscibile";
        const ref = refs?.find((entry) => entry.id.toLowerCase() === id);
        const code = ref?.code?.trim();
        const name = ref?.ragioneSociale?.trim();
        return code && name ? `${code} — ${name}` : name || code || `Cliente ${id}`;
    });
    return rendered.length ? rendered.join(", ") : "Non valorizzato";
}

function isLinkIdentifierPath(path: string): boolean {
    return path === "internal.links.linkedCustomerIds" || path === "internal.links.linkedCustomerId";
}

export type CustomerProfileHistoryActorGroup = {
    key: string;
    actorLabel: string;
    latestAt: string | Date | null;
    events: CustomerProfileHistoryItem[];
};

function historyTime(item: CustomerProfileHistoryItem): number {
    const time = item.createdAt ? new Date(item.createdAt).getTime() : 0;
    return Number.isFinite(time) ? time : 0;
}

/** One group per author, ordered by their most recent action; actions newest first. */
export function groupHistoryByActor(items: readonly CustomerProfileHistoryItem[]): CustomerProfileHistoryActorGroup[] {
    const sorted = [...items].sort((a, b) => historyTime(b) - historyTime(a)
        || b.versionTo - a.versionTo || b.id.localeCompare(a.id));
    const groups = new Map<string, CustomerProfileHistoryActorGroup>();
    for (const item of sorted) {
        // The immutable actor ID, rather than the display name, avoids merging users with identical names.
        const key = item.actor?.id || `unknown:${item.id}`;
        const existing = groups.get(key);
        if (existing) existing.events.push(item);
        else groups.set(key, { key, actorLabel: historyActorLabel(item), latestAt: item.createdAt, events: [item] });
    }
    return [...groups.values()];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);
}

function isEmptyValue(value: unknown): boolean {
    if (value == null || value === "") return true;
    if (Array.isArray(value)) return value.length === 0;
    if (isPlainObject(value)) return Object.keys(value).length === 0;
    return false;
}

function expandChange(change: CustomerProfileHistoryChange): CustomerProfileHistoryChange[] {
    const { path, before, after } = change;
    if (path === "assignment") return [change];

    const shouldExpand = !isLinkIdentifierPath(path) && (path === "internal"
        || path === "external"
        || path.startsWith("internal.")
        || path.startsWith("external."));

    if (shouldExpand && (isPlainObject(before) || isPlainObject(after))) {
        const left = isPlainObject(before) ? before : {};
        const right = isPlainObject(after) ? after : {};
        const keys = Array.from(new Set([...Object.keys(left), ...Object.keys(right)])).sort();
        return keys.flatMap((key) => expandChange({
            path: path ? `${path}.${key}` : key,
            before: left[key],
            after: right[key],
        }));
    }

    if (isEmptyValue(before) && isEmptyValue(after)) return [];
    return [change];
}

function internalTaxonomyForPath(
    path: string,
    options: CustomerProfileInternalOptions | null | undefined
): CustomerProfileTaxonomyOption[] | null {
    const values = options?.values;
    const sources: Record<string, readonly unknown[] | undefined> = {
        "internal.identity.macroSector": values?.macroSectors,
        "internal.identity.microSector": values?.microSectors,
        "internal.identity.specializations": values?.specializations,
        "internal.market.targetCustomer": values?.targetCustomers,
        "internal.market.servedMarket": values?.servedMarkets,
        "internal.products.productLines": values?.productLines,
        "internal.products.foceldaFocusBrands": values?.foceldaFocusBrands,
        "internal.products.otherFoceldaBrands": values?.otherFoceldaBrands,
        "internal.products.partnerships": values?.partnerships,
        "internal.products.companyCertifications": values?.companyCertifications,
        "internal.source": values?.sources,
    };
    const source = sources[path];
    return source ? normalizeTaxonomyOptions(source) : null;
}

function triStateLabel(value: unknown): string | null {
    if (value === "YES") return "Sì";
    if (value === "NO") return "No";
    if (value === "NOT_ASKED") return "Non chiesto";
    return null;
}

function enumLabel(path: string, value: unknown): string | null {
    if (value == null || value === "") return null;
    const raw = String(value);

    if (path.startsWith("internal.businessUnits.")) return triStateLabel(value) ?? raw;
    if (path === "internal.links.linkType") {
        if (raw === "SUBENTRO") return "Collegamenti";
        if (raw === "GRUPPO") return "Gruppo";
    }
    if (
        path === "internal.assessment.registrationPotential"
        || path === "internal.assessment.commercialPotential"
    ) {
        const labels: Record<string, string> = {
            BASSO: "Basso",
            MEDIO: "Medio",
            ALTO: "Alto",
            MOLTO_ALTO: "Molto alto",
        };
        return labels[raw] ?? raw;
    }
    return null;
}

function assignmentAssignees(value: unknown): string[] {
    if (!isPlainObject(value) || !Array.isArray(value.assignees)) return [];
    return value.assignees
        .map((entry) => {
            if (!isPlainObject(entry)) return null;
            const snapshot = isPlainObject(entry.snapshot) ? entry.snapshot : {};
            const fullName = [snapshot.nome, snapshot.cognome]
                .filter((part) => typeof part === "string" && part.trim())
                .map((part) => String(part).trim())
                .join(" ");
            const username = typeof snapshot.username === "string" ? snapshot.username.trim() : "";
            return fullName || username || (typeof entry.userId === "string" ? entry.userId : null);
        })
        .filter((value): value is string => Boolean(value));
}

function formatAssignment(value: unknown): string {
    if (!isPlainObject(value)) return "Nessun incarico";
    const status = value.status === "ACTIVE" ? "Attivo" : value.status === "REVOKED" ? "Revocato" : "Non definito";
    const assignees = assignmentAssignees(value);
    return assignees.length ? `${status} · ${assignees.join(", ")}` : status;
}

function fallbackValue(value: unknown): string {
    if (value == null || value === "") return "Non valorizzato";
    if (typeof value === "boolean") return value ? "Sì" : "No";
    if (Array.isArray(value)) {
        const rendered = value.map(fallbackValue).filter((entry) => entry !== "Non valorizzato");
        return rendered.length ? rendered.join(", ") : "Non valorizzato";
    }
    if (typeof value === "object") {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

export function historyFieldLabel(path: string): string {
    return FIELD_LABELS[path] ?? path
        .replace(/^internal\./, "")
        .replace(/^external\./, "")
        .split(".")
        .join(" · ");
}

export function historyOperationLabel(operation: string): string {
    return OPERATION_LABELS[operation] ?? operation.replace(/_/g, " ").toLocaleLowerCase("it");
}

export function historyActorLabel(item: Pick<CustomerProfileHistoryItem, "actor">): string {
    const actor = item.actor;
    const fullName = [actor?.nome, actor?.cognome]
        .filter((part) => typeof part === "string" && part.trim())
        .map((part) => String(part).trim())
        .join(" ");
    if (fullName && actor?.username) return `${fullName} (${actor.username})`;
    return fullName || actor?.username || (actor?.id ? `Utente ${actor.id}` : "Utente non disponibile");
}

export function formatHistoryValue(
    path: string,
    value: unknown,
    context: CustomerProfileHistoryPresentationContext = {}
): string {
    if (path === "assignment") return formatAssignment(value);
    if (isLinkIdentifierPath(path)) return linkedCustomerHistoryLabel(value, context.linkedCustomerRefs);
    if (path === "status") return profileStatusLabel(value as any);

    if (
        path === "profiledAt"
        || path === "nextReviewAt"
        || path === "external.visit.visitedAt"
        || path === "external.visit.nextActionAt"
    ) {
        return formatProfileDateTime(value as string | Date | null | undefined) ?? "Non valorizzato";
    }

    const enumValue = enumLabel(path, value);
    if (enumValue) return enumValue;

    const taxonomy = internalTaxonomyForPath(path, context.internalOptions);
    if (taxonomy) {
        if (Array.isArray(value)) {
            const labels = resolveTaxonomyLabels(
                taxonomy,
                value.filter((entry): entry is string => typeof entry === "string")
            );
            return labels.length ? labels.join(", ") : "Non valorizzato";
        }
        if (typeof value === "string") {
            return resolveTaxonomyLabel(taxonomy, value) ?? "Non valorizzato";
        }
    }

    return fallbackValue(value);
}

function historyChangeKind(change: CustomerProfileHistoryChange): CustomerProfileHistoryDisplayChange["kind"] {
    if (isEmptyValue(change.before) && !isEmptyValue(change.after)) return "ADDED";
    if (!isEmptyValue(change.before) && isEmptyValue(change.after)) return "REMOVED";
    return "UPDATED";
}

export function presentHistoryChanges(
    changes: readonly CustomerProfileHistoryChange[] | null | undefined,
    context: CustomerProfileHistoryPresentationContext = {}
): CustomerProfileHistoryDisplayChange[] {
    return (changes ?? [])
        .flatMap(expandChange)
        .map((change) => ({
            path: change.path,
            label: historyFieldLabel(change.path),
            before: formatHistoryValue(change.path, change.before, context),
            after: formatHistoryValue(change.path, change.after, context),
            kind: historyChangeKind(change),
        }))
        .filter((change) => change.before !== change.after);
}

export function assignmentSnapshotLabel(value: CustomerProfileExternalAssignment | null | undefined): string {
    return formatAssignment(value);
}
