/**
 * Question navigation follows the authoritative answers returned after the save.
 * SKIPPED counts as recorded (same rule as the Registry); entries pending a
 * template review remain outstanding even when they have a saved response.
 */
export type InterviewNavigationAnswer = {
    questionId: string;
    status: "ANSWERED" | "SKIPPED";
};

/** Skipping is only a way to leave an unanswered question, never to erase a saved answer. */
export function canSkipInterviewAnswer(answerStatus: InterviewNavigationAnswer["status"] | null | undefined): boolean {
    return answerStatus !== "ANSWERED";
}

export type InterviewNavigationProgress = {
    applicableQuestionCount: number;
    recordedCount: number;
};

export function pendingInterviewQuestionIds(
    applicableQuestionIds: readonly string[],
    answers: readonly InterviewNavigationAnswer[] | null | undefined,
    reviewRequiredIds: readonly string[] | null | undefined
): string[] {
    const reviewed = new Set(reviewRequiredIds ?? []);
    const recorded = new Set((answers ?? [])
        .filter((answer) => answer.status === "ANSWERED" || answer.status === "SKIPPED")
        .map((answer) => answer.questionId));
    return applicableQuestionIds.filter((id) => !recorded.has(id) || reviewed.has(id));
}

/** Find the first outstanding question AFTER the saved one, wrapping to the start. */
export function nextPendingInterviewQuestionId(
    applicableQuestionIds: readonly string[],
    answers: readonly InterviewNavigationAnswer[] | null | undefined,
    reviewRequiredIds: readonly string[] | null | undefined,
    savedQuestionId: string
): string | null {
    const pending = pendingInterviewQuestionIds(applicableQuestionIds, answers, reviewRequiredIds);
    if (!pending.length) return null;
    const after = applicableQuestionIds.indexOf(savedQuestionId);
    return pending.find((id) => applicableQuestionIds.indexOf(id) > after) ?? pending[0];
}

/** Forward traversal revisits skipped questions, but never loops over them at the end.
 * Formal completion still uses pendingInterviewQuestionIds / Registry recordedCount.
 */
export function nextIncompleteInterviewQuestionId(
    applicableQuestionIds: readonly string[],
    answers: readonly InterviewNavigationAnswer[] | null | undefined,
    reviewRequiredIds: readonly string[] | null | undefined,
    savedQuestionId: string
): string | null {
    const answered = new Set((answers ?? [])
        .filter((answer) => answer.status === "ANSWERED")
        .map((answer) => answer.questionId));
    const review = new Set(reviewRequiredIds ?? []);
    const currentIndex = applicableQuestionIds.indexOf(savedQuestionId);
    const forward = applicableQuestionIds.slice(currentIndex + 1)
        .find((id) => !answered.has(id) || review.has(id));
    if (forward) return forward;
    // At the end, revisit only genuinely outstanding entries, not explicit skips.
    return nextPendingInterviewQuestionId(applicableQuestionIds, answers, reviewRequiredIds, savedQuestionId);
}

/** Never infer a successful completion solely from the local visible questions. */
export function isInterviewReadyForCompletion(progress: InterviewNavigationProgress): boolean {
    return progress.applicableQuestionCount > 0
        && progress.recordedCount >= progress.applicableQuestionCount;
}

/** Data completeness is independent from navigation: SKIPPED is never answered.
 * Derive the displayed percentage from Registry counts, not a legacy percentage
 * that may still include skipped questions during a rolling deployment.
 */
export function interviewCompletionPercentage(progress: {
    answeredCount: number;
    applicableQuestionCount: number;
} | null | undefined): number {
    if (!progress || !Number.isFinite(progress.answeredCount)
        || !Number.isFinite(progress.applicableQuestionCount)
        || progress.applicableQuestionCount <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(
        (progress.answeredCount / progress.applicableQuestionCount) * 100
    )));
}

/** A read-only snapshot: pending excludes explicit skips, and percentage never includes them. */
export function interviewSummaryCounts(progress: {
    answeredCount: number;
    skippedCount: number;
    applicableQuestionCount: number;
}) {
    const { answeredCount, skippedCount, applicableQuestionCount } = progress;
    return {
        answeredCount,
        skippedCount,
        applicableQuestionCount,
        pendingCount: Math.max(0, applicableQuestionCount - answeredCount - skippedCount),
        percentage: interviewCompletionPercentage(progress),
    };
}
