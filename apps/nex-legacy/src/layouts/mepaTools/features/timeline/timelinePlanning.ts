import type { MepaTimelineExperienceEvent, MepaTimelineExperienceReadModel, MepaTemporalPlanInput, MepaTemporalPlanSubmission } from "../../domain/timeline.types";

export function isTimelinePlanEligible(event: MepaTimelineExperienceEvent) {
    const semantics = event.temporalSemantics;
    return event.semanticStatus === "CURRENT" && event.semanticKey !== "SUBMISSION_DEADLINE" && event.eventType !== "SUBMISSION_DEADLINE" && !event.manual && !event.reviewCandidate && event.origin !== "REVIEW_REQUIRED" && Boolean(semantics?.duration && semantics.itemKind !== "MILESTONE" && semantics.anchor.relation && (semantics.anchor.anchorKey || semantics.anchor.expectedAnchorKeys[0])) && (Boolean(event.planning) || ["WAITING_FOR_ANCHOR", "WAITING_FOR_ANCHOR_PRECISION", "WAITING_FOR_CALENDAR_POLICY"].includes(event.calendarization?.status ?? ""));
}
export function getTimelinePlanReferenceEvents(event: MepaTimelineExperienceEvent, events: MepaTimelineExperienceEvent[]) {
    const keys = [event.temporalSemantics?.anchor.anchorKey, ...(event.temporalSemantics?.anchor.expectedAnchorKeys ?? [])];
    return events.filter(e => e.eventId !== event.eventId && e.semanticStatus === "CURRENT" && !e.planning && Boolean(e.startsAt) && !e.endsAt && e.calendarization?.status === "NOT_REQUIRED" && (Boolean(e.manual) || keys.includes(e.semanticKey)));
}
export function buildTimelinePlanSubmission(timeline: MepaTimelineExperienceReadModel, event: MepaTimelineExperienceEvent, plan: MepaTemporalPlanInput): MepaTemporalPlanSubmission | null {
    if (timeline.planningAvailable !== true || !timeline.snapshotId || !timeline.publicationHash || !timeline.projectionHash || timeline.humanReviewAccess?.allowed !== true || !timeline.consumerSafe || !timeline.coverage.consumerSafe || timeline.coverage.status === "BLOCKED" || !isTimelinePlanEligible(event) || plan.eventId !== event.eventId || plan.expectedRevision !== (event.planningRevision ?? 0)) return null;
    if (plan.action === "REMOVE") return event.planning ? { snapshotId:timeline.snapshotId, publicationHash:timeline.publicationHash, projectionHash:timeline.projectionHash, plan } : null;
    if (!plan.note?.trim() || plan.note.length > 2000 || !plan.referenceCertainty || (event.temporalSemantics?.applicability.conditional && !plan.conditionAcknowledged)) return null;
    if (plan.referenceType === "DATE" ? !plan.referenceDate : plan.referenceType === "EVENT" ? !getTimelinePlanReferenceEvents(event,timeline.currentEvents).some(e=>e.eventId===plan.referenceEventId) : true) return null;
    const duration=event.temporalSemantics?.duration;
    if (duration?.calendar === "UNSPECIFIED" && duration.unit === "DAY" && !plan.calendar) return null;
    return {snapshotId:timeline.snapshotId,publicationHash:timeline.publicationHash,projectionHash:timeline.projectionHash,plan};
}
