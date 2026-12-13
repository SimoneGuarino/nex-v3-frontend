/**
 * M3.1 wizard presentation / confirmation policy.
 * Pure UI logic: the AI proposal and its source attestations remain immutable;
 * a human edit does not inherit the verification of the original value.
 */
import type { MepaTenderPrefill } from "../types";
import { parseTenderDeadline, sameTenderDeadlineInstant, tenderDeadlineForFinalize } from "./tenderDeadlineAdapter";
import { tenderDeadlineContractStatus } from "./tenderDeadlineContractV2";

export const WIZARD_PROCEDURE_TYPES = [
    { value: "MEPA_RDO", label: "RdO MEPA (Acquistinrete)" },
    { value: "RDO_TELEMATICA", label: "RdO telematica / portale esterno" },
    { value: "AFFIDAMENTO_DIRETTO", label: "Affidamento diretto / trattativa diretta" },
    { value: "GARA_APERTA", label: "Procedura aperta" },
    { value: "CONFRONTO_COMPETITIVO", label: "Confronto competitivo (natura documentale)" },
] as const;

export type WizardMetadataKey = "title" | "ente" | "cig" | "cup" | "rdo" | "deadlineAt" | "procedureType";
export type WizardValueMap = Record<WizardMetadataKey, string>;
export type WizardEvidenceStatus = "VERIFIED" | "REVIEW_REQUIRED" | "EDITED" | "MISSING";

export const WIZARD_FIELD_LABELS: Record<WizardMetadataKey, string> = {
    title: "Titolo gara",
    ente: "Ente / Stazione appaltante",
    cig: "CIG",
    cup: "CUP",
    rdo: "RDO",
    deadlineAt: "Scadenza",
    procedureType: "Tipologia",
};

const META_KEYS = Object.keys(WIZARD_FIELD_LABELS) as WizardMetadataKey[];

export function knownProcedureType(value: string | null | undefined): boolean {
    return WIZARD_PROCEDURE_TYPES.some(item => item.value === value);
}

/** Mirrors services/mepa/formPrefill.ts requiredPrefillFieldsFor; keep both covered by contract tests. */
export function requiredWizardFields(procedureType: string | null | undefined): WizardMetadataKey[] {
    if (procedureType === "GARA_APERTA" || procedureType === "RDO_TELEMATICA" || procedureType === "CONFRONTO_COMPETITIVO") {
        return ["title", "ente", "deadlineAt", "procedureType"];
    }
    if (procedureType === "AFFIDAMENTO_DIRETTO") {
        return ["title", "ente", "procedureType"];
    }
    if (procedureType === "MEPA_RDO") {
        return ["title", "ente", "cig", "deadlineAt", "procedureType"];
    }
    // An unknown procedure MUST NOT silently inherit MEPA_RDO.
    return ["title", "ente", "procedureType"];
}

/** Formats a valid civil time, or displays a legacy UTC instant in Europe/Rome.
 * The latter is ALWAYS review-required until source timezone provenance is provided.
 */
export function normalizeTenderLocalDateTime(value: string | null | undefined): string | null {
    return parseTenderDeadline(value).value?.civil ?? null;
}

export function datetimeLocalInputValue(value: string | null | undefined): string {
    return normalizeTenderLocalDateTime(value)?.slice(0, 16) ?? "";
}

export function italianTenderDeadline(value: string | null | undefined): string | null {
    const iso = normalizeTenderLocalDateTime(value);
    if (!iso) return null;
    return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)} alle ${iso.slice(11, 16)}`;
}

function equalProposalValue(a: string, b: string, field: WizardMetadataKey): boolean {
    if (field === "deadlineAt") return sameTenderDeadlineInstant(a, b);
    return a.trim() === b.trim();
}

export function wizardFieldEvidenceStatus(
    prefill: MepaTenderPrefill | null,
    field: WizardMetadataKey,
    formValue: string,
): WizardEvidenceStatus {
    if (!formValue.trim()) return "MISSING";
    if (!prefill || !equalProposalValue(formValue, String(prefill[field] ?? ""), field)) return "EDITED";
    if (prefill.validity?.status === "STALE") return "REVIEW_REQUIRED";
    if (field === "deadlineAt" && prefill.deadlineV2) return "REVIEW_REQUIRED";
    // Legacy D4 emits UTC, but does not carry the document's authoritative
    // timezone. Correct visual conversion is not proof of semantic verification.
    if (field === "deadlineAt" && parseTenderDeadline(String(prefill.deadlineAt ?? "")).value?.source === "UTC_LEGACY")
        return "REVIEW_REQUIRED";
    const refs = (prefill.evidenceRefs ?? []).filter(ref => ref.field === field);
    // Old backend responses may omit verification flags. Absence is NOT verification.
    if (!refs.length || refs.some(ref =>
        ref.verificationStatus !== "VERIFIED" ||
        ref.semanticSupportStatus !== "SUPPORTED" ||
        ref.sourceIntegrityStatus !== "VERIFIED"
    )) return "REVIEW_REQUIRED";
    return "VERIFIED";
}

/** Verified fields only; NOT a model confidence probability. */
export function verifiedWizardPrefillCoverage(prefill: MepaTenderPrefill | null, form: WizardValueMap): {
    verified: number; total: number;
} {
    return {
        verified: META_KEYS.filter(field =>
            wizardFieldEvidenceStatus(prefill, field, String(form[field] ?? "")) === "VERIFIED"
        ).length,
        total: META_KEYS.length,
    };
}

export type WizardPrefillAssessment = {
    tone: "warning" | "partial" | "success";
    title: string;
    description: string;
    missing: WizardMetadataKey[];
    review: WizardMetadataKey[];
    optionalAbsent: WizardMetadataKey[];
};

export function assessWizardPrefill(prefill: MepaTenderPrefill | null, form: WizardValueMap): WizardPrefillAssessment {
    const missing = requiredWizardFields(form.procedureType).filter(field => !form[field].trim());
    const review = requiredWizardFields(form.procedureType)
        .filter(field => form[field].trim() && wizardFieldEvidenceStatus(prefill, field, form[field]) !== "VERIFIED");
    const optionalAbsent = META_KEYS.filter(field => !requiredWizardFields(form.procedureType).includes(field) && !form[field].trim());
    if (!prefill) return {
        tone: "warning", title: "Autocompilazione non disponibile",
        description: "Non è disponibile una proposta AI verificabile. Compila i campi richiesti e controlla i documenti prima di confermare.",
        missing, review, optionalAbsent,
    };
    if (missing.length) return {
        tone: "partial", title: "Dati principali da completare",
        description: "La proposta non contiene tutti i campi richiesti per questa tipologia. I dati mancanti vanno verificati e inseriti manualmente, senza inventare identificativi.",
        missing, review, optionalAbsent,
    };
    const coveragePartial = prefill.status !== "FORM_PREFILLED" ||
        Boolean(prefill.lineage?.reasonCodes?.length);
    if (review.length || coveragePartial) return {
        tone: "partial", title: "Campi principali compilati — revisione richiesta",
        description: "I campi richiesti sono compilati, ma alcune evidenze o la copertura documentale richiedono revisione. Il prefill non equivale alla validazione completa della gara.",
        missing, review, optionalAbsent,
    };
    return {
        tone: "success", title: "Campi principali compilati con evidenze verificate",
        description: "Le evidenze dei campi richiesti risultano verificate. La conferma e il controllo del contenuto restano responsabilità dell'utente.",
        missing, review, optionalAbsent,
    };
}

export function canFinalizeWizard(form: WizardValueMap, reviewed: boolean, prefill?: MepaTenderPrefill | null): boolean {
    if (!reviewed || !knownProcedureType(form.procedureType)) return false;
    // Incompatible backend V2 data cannot be finalized unchanged. Re-entering
    // a valid civil date explicitly turns the value into a manual correction.
    if (tenderDeadlineContractStatus(prefill ?? null) === "INVALID_V2" &&
        form.deadlineAt === prefill?.deadlineAt) return false;
    if (requiredWizardFields(form.procedureType).some(field => !form[field].trim())) return false;
    return !form.deadlineAt.trim() || tenderDeadlineForFinalize(form.deadlineAt) !== null;
}
