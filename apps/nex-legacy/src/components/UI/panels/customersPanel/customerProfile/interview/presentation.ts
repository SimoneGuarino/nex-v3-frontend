import type { FDSelectOption } from "@nex/fd-ui";
import { CUSTOMER_PROFILE_SPECIALIZATION_LABEL } from "../fieldHelp";
import type { CustomerProfileInternalOptions, CustomerProfileTaxonomyOptionInput } from "../types";
import type {
    CustomerProfileInterview,
    CustomerProfileInterviewAnswer,
    CustomerProfileInterviewFieldDisposition,
    CustomerProfileInterviewFieldResponse,
    CustomerProfileInterviewSourceContext,
    CustomerProfileInterviewTargetDomain,
    CustomerProfileInterviewTargetField,
    CustomerProfileInterviewTemplate,
    CustomerProfileInterviewTemplateEntry,
    CustomerProfileInterviewTemplatePhase,
    CustomerProfileInterviewValue,
    CustomerProfileInterviewValueSource,
} from "./types";

export type InterviewQuestionRef = {
    phase: CustomerProfileInterviewTemplatePhase;
    entry: CustomerProfileInterviewTemplateEntry;
};

export const INTERVIEW_FIELD_LABELS: Record<string, string> = {
    INTERVIEW_AVAILABILITY: "Disponibilità del cliente",
    MARKETING_ORIGIN: "Come ci ha conosciuti",
    RAGIONE_SOCIALE: "Ragione sociale",
    PARTITA_IVA: "Partita IVA",
    COD_FISCALE: "Codice fiscale",
    INDIRIZZO: "Indirizzo sede operativa",
    LOCALITA: "Località",
    PROVINCIA: "Provincia",
    CRM_ORDER_CONTACT_NAME: "Referente ordini",
    CRM_ORDER_CONTACTS: "Referenti ordini",
    CRM_ADMIN_CONTACTS: "Referenti amministrativi",
    HAS_PREVIOUS_CUSTOMER_LINK: "Ha acquistato in passato",
    HAS_CUSTOMER_LINK: "Ha collegamenti con altri clienti",
    HAS_CORPORATE_GROUP_LINK: "Fa parte di un gruppo",
    CRM_ORDER_CONTACT_EMAIL: "Email referente ordini",
    CLIENTE_COLLEGATO: "Clienti collegati",
    TIPO_COLLEGAMENTO: "Tipo collegamento",
    DESCRIZIONE_MACROSETTORE: "Macrosettore",
    COMMERCIAL_SERVICE_MODE: "Modalità di servizio",
    CODICE_DIVISIONE: "Sede Cash and Carry",
    DESCRIZIONE_MICROSETTORE: "Microsettore",
    MICROSETTORI: CUSTOMER_PROFILE_SPECIALIZATION_LABEL,
    SERVICE_ASSEMBLY_RENTAL_CHOICE: "Attività di assistenza, assemblaggio e noleggio",
    CLIENTELA_RIFERIMENTO: "Clientela di riferimento",
    CLIENTELA_PA: "Tipologia pubblica amministrazione",
    HAS_STRONGEST_MARKET: "Esiste un settore prevalente",
    MERCATO_PREVALENTE: "Mercato servito prevalente",
    MERCATO_SERVITO: "Mercato servito",
    LINEE: "Linee prodotto",
    BRAND_FOCUS_FOCELDA: "Brand focus Focelda",
    BRAND_TRATTATI: "Brand trattati Focelda",
    BRAND_NON_FOCELDA: "Brand non Focelda",
    CERTIFICAZIONE_BRAND_CLIENTE: "Certificazioni brand",
    PARTNERSHIP: "Partnership",
    BU_AREAS: "Business Unit",
    BU_SERVER: "Server",
    BU_AUDIO_VIDEO: "Audio video",
    BU_CYBERSECURITY: "Cybersecurity",
    NUMERO_DIPENDENTI: "Numero dipendenti",
    NUMERO_TECNICI: "Numero tecnici",
    POTENZIALE_REGISTRAZIONE: "Potenziale registrazione",
    ORDER_FREQUENCY: "Frequenza ordini",
    HAS_UPCOMING_PROJECTS: "Progetti importanti previsti",
    HAS_OTHER_DISTRIBUTORS: "Altri distributori",
    OTHER_DISTRIBUTOR_ROWS: "Dettaglio distributori",
    POTENZIALE_COMMERCIALE: "Potenziale commerciale",
    NOTE_VALUTAZIONE: "Motivazione valutazione",
    FONTE_PROFILAZIONE: "Fonte profilazione",
    STATO_PROFILAZIONE: "Esito chiusura",
    DATA_ULTIMA_PROFILAZIONE: "Data ultima profilazione",
    PROFILATO_DA: "Profilato da",
};

export const INTERVIEW_SOURCE_LABELS: Record<CustomerProfileInterviewValueSource, string> = {
    CUSTOMER_MASTER: "Anagrafica NEX",
    PROFILE_INTERNAL: "Profilazione NEX",
    AS400: "AS400",
    CREDITSAFE: "CreditSafe",
    INTERVIEW: "Intervista",
    NONE: "Non disponibile",
};

export const INTERVIEW_STATUS_LABELS: Record<CustomerProfileInterview["status"], string> = {
    IN_PROGRESS: "In corso",
    PAUSED: "In pausa",
    COMPLETED: "Completata",
    CANCELLED: "Annullata",
};

export function fieldLabel(fieldKey: string): string {
    return INTERVIEW_FIELD_LABELS[fieldKey] ?? fieldKey.replace(/_/g, " ");
}

export function formatInterviewValue(value: CustomerProfileInterviewValue): string {
    if (Array.isArray(value)) return value.map((entry) => entry && typeof entry === "object" ? ("supplierName" in entry ? entry.supplierName : [entry.firstName, entry.lastName, entry.email].filter(Boolean).join(" ")) : String(entry ?? "")).filter(Boolean).join(", ");
    if (value === null || value === undefined || value === "") return "Non disponibile";
    if (typeof value === "boolean") return value ? "Sì" : "No";
    return String(value);
}

export function normalizeTaxonomyOptions(values: readonly CustomerProfileTaxonomyOptionInput[] | undefined): FDSelectOption<string>[] {
    return (values ?? []).map((entry) => typeof entry === "string"
        ? { value: entry, label: entry }
        : { value: entry.value, label: entry.label || entry.value });
}

export function taxonomyOptionsForField(
    field: CustomerProfileInterviewTargetField,
    internalOptions: CustomerProfileInternalOptions | null | undefined
): FDSelectOption<string>[] {
    const key = field.taxonomyKey;
    if (!key || !internalOptions?.values) return [];
    const values = (internalOptions.values as unknown as Record<string, unknown>)[key];
    if (!Array.isArray(values)) return [];
    return normalizeTaxonomyOptions(values as CustomerProfileTaxonomyOptionInput[]);
}

export function interviewQuestionRefs(
    template: CustomerProfileInterviewTemplate | null | undefined,
    applicableIds: readonly string[] | undefined
): InterviewQuestionRef[] {
    if (!template) return [];
    const applicable = new Set(applicableIds ?? []);
    const rows: InterviewQuestionRef[] = [];
    for (const phase of template.phases) {
        for (const entry of phase.entries) {
            if (entry.kind !== "QUESTION") continue;
            if (applicable.size > 0 && !applicable.has(entry.id)) continue;
            rows.push({ phase, entry });
        }
    }
    return rows.sort((a, b) => a.entry.order - b.entry.order);
}

export function interviewAnswerMap(interview: CustomerProfileInterview | null | undefined): Map<string, CustomerProfileInterviewAnswer> {
    return new Map((interview?.answers ?? []).map((answer) => [answer.questionId, answer]));
}

export function questionIndex(questionRefs: readonly InterviewQuestionRef[], questionId: string | null | undefined): number {
    if (!questionId) return questionRefs.length ? 0 : -1;
    const index = questionRefs.findIndex((item) => item.entry.id === questionId);
    return index >= 0 ? index : questionRefs.length ? 0 : -1;
}

export function inferDisposition(
    domain: CustomerProfileInterviewTargetDomain,
    currentValue: CustomerProfileInterviewValue,
    capturedValue: CustomerProfileInterviewValue
): CustomerProfileInterviewFieldDisposition {
    if (deepEqual(currentValue, capturedValue) && currentValue !== null && currentValue !== undefined && currentValue !== "") {
        return "CONFIRMED";
    }
    if (domain === "CUSTOMER_MASTER_PROPOSAL") return "CHANGED";
    if (domain === "PROFILE_INTERNAL" || domain === "PROFILE_LIFECYCLE") return "CLASSIFIED";
    return "CAPTURED";
}

/** I multiselettori di brand/certificazioni inviano sempre array, anche se vuoti. */
export function normalizeInterviewBrandMultiSelectForSave(
    fieldKey: string,
    value: CustomerProfileInterviewValue
): CustomerProfileInterviewValue {
    if (["BRAND_FOCUS_FOCELDA", "BRAND_TRATTATI", "BRAND_NON_FOCELDA", "CERTIFICAZIONE_BRAND_CLIENTE"].includes(fieldKey)
        && value == null) return [];
    return value;
}

export function buildFieldResponse({
    field,
    sourceContext,
    capturedValue,
    saved,
}: {
    field: CustomerProfileInterviewTargetField;
    sourceContext: CustomerProfileInterviewSourceContext;
    capturedValue: CustomerProfileInterviewValue;
    saved?: CustomerProfileInterviewFieldResponse | null;
}): CustomerProfileInterviewFieldResponse {
    const source = sourceContext.fields[field.fieldKey];
    const currentValue = saved?.currentValue ?? source?.currentValue ?? null;
    const valueSource = saved?.valueSource ?? source?.valueSource ?? "NONE";
    return {
        fieldKey: field.fieldKey,
        currentValue,
        capturedValue,
        disposition: inferDisposition(field.domain, currentValue, capturedValue),
        valueSource,
    };
}


export function latestInterviewFieldResponse(
    interview: CustomerProfileInterview | null | undefined,
    fieldKey: string,
    excludeQuestionId?: string | null
): CustomerProfileInterviewFieldResponse | null {
    const candidates = (interview?.answers ?? [])
        .filter((answer) => answer.questionId !== excludeQuestionId)
        .flatMap((answer) => (answer.fieldResponses ?? [])
            .filter((field) => field.fieldKey === fieldKey)
            .map((field) => ({ field, updatedAt: answer.updatedAt ? new Date(answer.updatedAt).getTime() : 0 })))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    return candidates[0]?.field ?? null;
}

export function initialCapturedValue(
    field: CustomerProfileInterviewTargetField,
    sourceContext: CustomerProfileInterviewSourceContext,
    savedAnswer: CustomerProfileInterviewAnswer | null | undefined,
    priorInterviewField?: CustomerProfileInterviewFieldResponse | null
): CustomerProfileInterviewValue {
    const saved = savedAnswer?.fieldResponses?.find((item) => item.fieldKey === field.fieldKey);
    if (saved) return saved.capturedValue;
    if (priorInterviewField) return priorInterviewField.capturedValue;
    return sourceContext.fields[field.fieldKey]?.currentValue ?? null;
}

export function valueIsEmpty(value: CustomerProfileInterviewValue): boolean {
    if (value === null || value === undefined || value === "") return true;
    return Array.isArray(value) ? value.length === 0 : false;
}

export function deepEqual(a: unknown, b: unknown): boolean {
    try {
        return JSON.stringify(a) === JSON.stringify(b);
    } catch {
        return a === b;
    }
}
