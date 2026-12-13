export const TENDER_WIZARD_DOCUMENT_LOCK_PHASES = ["upload", "ingestion", "prefill"] as const;

export type TenderWizardDocumentLockPhase = typeof TENDER_WIZARD_DOCUMENT_LOCK_PHASES[number];

/**
 * The document set must stay immutable from the instant preprocessing starts
 * until ingestion and FORM_PREFILL finish. Final workspace creation is not a
 * document-selection phase, therefore it intentionally does not lock this
 * control (the wizard is already on a later step by then).
 */
export function isTenderWizardDocumentSelectionLocked(loading: string | null): boolean {
    return TENDER_WIZARD_DOCUMENT_LOCK_PHASES.includes(loading as TenderWizardDocumentLockPhase);
}
