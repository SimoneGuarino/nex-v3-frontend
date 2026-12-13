import type { MepaTemporalReviewBatch, MepaTemporalReviewInput, MepaTimelineExperienceReadModel } from "../../domain/timeline.types";

type ReviewAccessParams = {
    timeline: Pick<MepaTimelineExperienceReadModel, "humanReviewAccess" | "snapshotId" | "publicationHash">;
    locked: boolean;
    queued: boolean;
    hasSubmitHandler: boolean;
    refreshing?: boolean;
    refreshFailed?: boolean;
};

/** A missing/malformed grant is not a denial, but never authorizes a write. */
export function isTimelineReviewAccessMissing(timeline: ReviewAccessParams["timeline"]): boolean {
    return typeof timeline.humanReviewAccess?.allowed !== "boolean";
}

/** Form input is not persisted until submit. Explicit denial and processing locks disable editing. */
export function canPrepareTimelineReview(params: ReviewAccessParams): boolean {
    const { timeline, locked, queued, hasSubmitHandler } = params;
    return !locked && !queued && hasSubmitHandler && Boolean(timeline.snapshotId && timeline.publicationHash)
        && timeline.humanReviewAccess?.allowed !== false;
}

/** Only a current, explicit backend grant permits submitting a review. */
export function getTimelineReviewBlockReason(params: ReviewAccessParams): string | null {
    const { timeline, locked, queued, hasSubmitHandler, refreshing, refreshFailed } = params;
    if (queued) return "Revisione già inviata. Attendi il completamento del salvataggio.";
    if (locked) return "Elaborazione in corso: la revisione sarà disponibile al termine.";
    if (refreshing) return "Aggiornamento delle autorizzazioni in corso.";
    if (refreshFailed) return "Impossibile verificare le autorizzazioni correnti. Aggiorna i dati prima di salvare la revisione.";
    if (isTimelineReviewAccessMissing(timeline)) return "Il servizio AI non ha restituito le autorizzazioni di revisione. Puoi compilare il modulo, ma per salvare aggiorna i dati e verifica la versione del backend.";
    if (timeline.humanReviewAccess?.allowed !== true) {
        switch (timeline.humanReviewAccess?.reasonCode) {
            case "ACTOR_MISSING": return "Identità operatore non disponibile. Accedi nuovamente.";
            case "ANALYSIS_RUN_FORBIDDEN": return "Permesso di esecuzione analisi non disponibile.";
            case "TENDER_TEAM_REQUIRED": return "La revisione è riservata al team della gara o agli utenti autorizzati su tutte le gare.";
            default: return "Revisione non autorizzata dal servizio AI.";
        }
    }
    if (!timeline.snapshotId || !timeline.publicationHash) return "Pubblicazione semantica non disponibile: aggiorna la Timeline prima della revisione.";
    if (!hasSubmitHandler) return "Invio delle revisioni non disponibile in questa vista.";
    return null;
}

/** Submit exactly the selected claim against the current, authorized publication. */
export function buildTimelineReviewSubmission(params: ReviewAccessParams, review: MepaTemporalReviewInput, selectedClaimId: string | undefined): MepaTemporalReviewBatch | null {
    const { timeline } = params;
    if (getTimelineReviewBlockReason(params) || !timeline.snapshotId || !timeline.publicationHash || !selectedClaimId || review.claimId !== selectedClaimId) return null;
    const note = review.note.trim();
    if (!note || note.length > 2000) return null;
    if (review.action === "CORRECT") {
        const validDate = typeof review.dateValue === "string" && Boolean(review.dateValue.trim());
        const validDuration = typeof review.numericValue === "number" && Number.isFinite(review.numericValue) && review.numericValue > 0 && review.numericValue <= 1000000;
        if (validDate === validDuration || (review.dateValue !== undefined && !validDate) || (review.numericValue !== undefined && !validDuration)) return null;
    }
    return { snapshotId: timeline.snapshotId, publicationHash: timeline.publicationHash, reviews: [{ ...review, note }] };
}
