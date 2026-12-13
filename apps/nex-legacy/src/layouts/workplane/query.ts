/** Workplane list contract: only keys accepted by Logistics parseTaskFilters are serialized. */
export const WORKPLANE_PAGE_SIZE = 25;
export const WORKPLANE_MAX_PAGE = 100;
export const WORKPLANE_SORT_FIELDS = ["updatedAt", "createdAt", "title"] as const;

export type TaskSort = (typeof WORKPLANE_SORT_FIELDS)[number];
export type TaskFilters = {
    q: string;
    projectId: string;
    priority: string;
    context: string;
    visibility: string;
    status: string;
    assignmentStatus: string;
    createdBy: string;
    ownerId: string;
    sort: TaskSort;
};

export const EMPTY_TASK_FILTERS: Readonly<TaskFilters> = Object.freeze({
    q: "", projectId: "", priority: "", context: "", visibility: "",
    status: "", assignmentStatus: "", createdBy: "", ownerId: "", sort: "updatedAt",
});

const ALLOWED_FILTERS = [
    "q", "projectId", "priority", "context", "visibility", "status", "assignmentStatus", "createdBy", "ownerId",
] as const;

/** Whitelist prevents a new frontend filter from silently breaking strict backend validation. */
export function buildTaskQuery(filters: Partial<TaskFilters>, requestedPage: number): URLSearchParams {
    const params = new URLSearchParams();
    for (const name of ALLOWED_FILTERS) {
        const value = filters[name];
        if (typeof value === "string" && value.trim()) params.set(name, value.trim());
    }
    const sort = filters.sort;
    if (typeof sort === "string" && (WORKPLANE_SORT_FIELDS as readonly string[]).includes(sort)) params.set("sort", sort);
    const page = Number.isSafeInteger(requestedPage) ? requestedPage : 1;
    params.set("page", String(Math.min(WORKPLANE_MAX_PAGE, Math.max(1, page))));
    params.set("limit", String(WORKPLANE_PAGE_SIZE));
    return params;
}

/** Error display is independent of network wrapper and never renders arbitrary server objects. */
export function normalizeWorkplaneError(error: unknown): string {
    const candidate = error as { message?: unknown; status?: unknown; name?: unknown } | null;
    const raw = candidate?.message;
    const envelope = raw as { error?: { message?: unknown } } | null;
    const message = envelope && typeof envelope === "object" ? envelope.error?.message : raw;
    if (typeof message === "string" && message.trim()) return message.slice(0, 300);
    return "Errore di comunicazione con Workplane. Riprova.";
}
