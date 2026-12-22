type BudgetState<T> = { buyerId: string | null; rows: T[]; status: string };
/** Rows were already authorized and filtered by the server for this exact buyer id. */
export function visibleContributionBudgets<T>(
    state: BudgetState<T> | null | undefined, ownScope: boolean, canSelect: boolean, selectedId?: string
): T[] {
    if (state?.status !== "ready" || !Array.isArray(state.rows)) return [];
    if (ownScope) return state.buyerId === null ? state.rows : [];
    if (!canSelect || !selectedId || state.buyerId !== selectedId) return [];
    return state.rows;
}
