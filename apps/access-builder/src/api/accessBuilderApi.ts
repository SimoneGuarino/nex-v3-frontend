import { authenticatedFetch, isApiHttpError, isAuthInvalidationError } from "@nex/shared-platform";
import { accessBuilderFixture } from "../fixtures/accessBuilderFixture";
import type { AccessBuilderSnapshot, BuilderCanvasWorkspaceType, CanvasPoint, EffectiveAccessPreview, ObjectIdString, PendingChange, UserCreatePayload, UserProfile, UserProfilePatch, UserSummary } from "../model/types";

const ADMIN_BASE = normalizeBase(import.meta.env.VITE_API_ADMIN ?? "");
const AUTH_BASE = normalizeBase(import.meta.env.VITE_AUTH_API_ENDPOINT ?? import.meta.env.VITE_API_AUTH ?? "");
const ACCESS_BASE = normalizeBase(import.meta.env.VITE_API_ACCESS_BUILDER ?? ADMIN_BASE);
const USE_MOCK_FALLBACK = (import.meta.env.VITE_ACCESS_BUILDER_MOCK_FALLBACK ?? "true") !== "false";


export class AccessBuilderConflictError extends Error {
    readonly conflict: Record<string, unknown>;

    constructor(message: string, conflict: Record<string, unknown>) {
        super(message);
        this.name = "AccessBuilderConflictError";
        this.conflict = conflict;
    }
}

function normalizeConflictError(error: unknown): never {
    if (isApiHttpError(error) && error.status === 409) {
        const body = error.body && typeof error.body === "object" ? error.body as Record<string, unknown> : {};
        const conflict = body.conflict && typeof body.conflict === "object" ? body.conflict as Record<string, unknown> : body;
        throw new AccessBuilderConflictError(error.message || "Access Builder modificato da un altro utente", conflict);
    }

    throw error;
}

export function isAccessBuilderConflictError(error: unknown): error is AccessBuilderConflictError {
    return error instanceof AccessBuilderConflictError;
}

function normalizeBase(value: string): string {
    if (!value) return "";
    return value.endsWith("/") ? value : `${value}/`;
}

function joinUrl(base: string, path: string): string {
    if (!base) return path.startsWith("/") ? path : `/${path}`;
    const cleanPath = path.startsWith("/") ? path.slice(1) : path;
    return `${base}${cleanPath}`;
}

function accessUrl(path: string): string {
    const base = ACCESS_BASE;
    const normalized = path.startsWith("/") ? path : `/${path}`;

    // services/admin mounts admin requests under /requests. If VITE_API_ACCESS_BUILDER
    // already points directly to /requests, do not duplicate the segment.
    if (base.endsWith("/requests/") || base.endsWith("/requests")) {
        return joinUrl(base, normalized.replace(/^\/requests\//, ""));
    }

    return joinUrl(base, normalized.startsWith("/requests/") ? normalized : `/requests${normalized}`);
}

function authUrl(path: string): string {
    return joinUrl(AUTH_BASE, path);
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers ?? {});
    if (!headers.has("Content-Type") && init?.body) {
        headers.set("Content-Type", "application/json");
    }

    const res = await authenticatedFetch(url, {
        ...init,
        headers,
    }, { source: "access-builder" });

    const data = (await res.json()) as unknown;
    return unwrapApiEnvelope<T>(data);
}

function unwrapApiEnvelope<T>(data: unknown): T {
    if (data && typeof data === "object") {
        const maybe = data as Record<string, unknown>;
        if ("payload" in maybe) return maybe.payload as T;
        if ("data" in maybe && Object.keys(maybe).length <= 3) return maybe.data as T;
    }

    return data as T;
}

function withMockFallback<T>(operation: () => Promise<T>, fallback: () => T): Promise<T> {
    if (!USE_MOCK_FALLBACK) return operation();
    return operation().catch((error) => {
        if (isAuthInvalidationError(error) || isAccessBuilderConflictError(error)) {
            throw error;
        }

        console.warn("[access-builder] API non disponibile, uso fixture locale", error);
        return fallback();
    });
}

export async function getAccessBuilderSnapshot(tenant = "Focelda", requireLive = false): Promise<AccessBuilderSnapshot> {
    const load = () => requestJson<AccessBuilderSnapshot>(accessUrl(`/access-builder/snapshot?tenant=${encodeURIComponent(tenant)}`));
    return requireLive ? load() : withMockFallback(load, () => accessBuilderFixture);
}

export async function getEffectiveAccessPreview(args: { userId: ObjectIdString; actorRole: number; tenant?: string }): Promise<EffectiveAccessPreview> {
    const tenant = args.tenant ?? "Focelda";
    return requestJson<EffectiveAccessPreview>(authUrl(`/entitlements/preview?tenant=${encodeURIComponent(tenant)}&userId=${encodeURIComponent(args.userId)}&actorRole=${args.actorRole}`));
}

// Directory reads never use snapshot fixtures. Pages are bounded and strictly advance by ObjectId.
export async function getIdentityDirectory(tenant: string, signal: AbortSignal): Promise<UserSummary[]> {
    const users: UserSummary[] = [];
    let after: string | null = null;
    do {
        const params = new URLSearchParams({ tenant });
        if (after) params.set("after", after);
        const page: { users: UserSummary[]; nextCursor: string | null } = await requestJson(accessUrl(`/access-builder/users/directory?${params}`), { signal });
        if (!page || !Array.isArray(page.users) || page.users.length > 200 || !("nextCursor" in page)) throw new Error("Risposta directory non valida");
        let previous = after ?? "";
        for (const user of page.users) {
            if (!user || typeof user._id !== "string" || !/^[0-9a-f]{24}$/.test(user._id) || user._id <= previous || typeof user.username !== "string") throw new Error("Pagina directory non valida");
            previous = user._id;
            users.push(user);
        }
        if (page.nextCursor !== null && (page.users.length !== 200 || page.nextCursor !== previous || page.nextCursor === after)) throw new Error("Cursore directory non valido");
        after = page.nextCursor;
    } while (after !== null);
    return users;
}

export async function getAccessBuilderUserProfile(userId: ObjectIdString, tenant = "Focelda"): Promise<UserProfile> {
    const profile = await requestJson<UserProfile>(accessUrl(`/access-builder/users/${encodeURIComponent(userId)}?tenant=${encodeURIComponent(tenant)}`));
    if (!profile || profile._id !== userId) throw new Error("Profilo utente non disponibile.");
    return profile;
}

export async function updateAccessBuilderUserProfile(userId: ObjectIdString, patch: UserProfilePatch, tenant = "Focelda", baseRevision?: string): Promise<UserProfile> {
    const profile = await requestJson<UserProfile>(accessUrl(`/access-builder/users/${encodeURIComponent(userId)}`), {
        method: "PATCH",
        body: JSON.stringify({ tenant, patch, baseRevision }),
    }).catch(normalizeConflictError);
    if (!profile || profile._id !== userId) throw new Error("Salvataggio profilo non confermato.");
    return profile;
}

export async function createAccessBuilderUser(payload: UserCreatePayload, tenant = "Focelda", baseRevision?: string): Promise<UserProfile> {
    const profile = await requestJson<UserProfile>(accessUrl("/access-builder/users"), {
        method: "POST",
        body: JSON.stringify({ tenant, user: payload, baseRevision }),
    }).catch(normalizeConflictError);
    if (!profile || typeof profile._id !== "string" || !profile._id.trim() || profile._id.startsWith("draft:") || typeof profile.username !== "string" || profile.username.trim().toLowerCase() !== payload.username.trim().toLowerCase()) {
        throw new Error("Creazione non confermata: verifica l’elenco utenti prima di riprovare.");
    }
    return profile;
}

export async function publishAccessBuilderChanges(changes: PendingChange[], tenant = "Focelda", baseRevision?: string): Promise<{ ok: true; applied: number; revision?: string }> {
    if (!baseRevision || !baseRevision.trim()) throw new Error("Snapshot reale con revisione obbligatorio per pubblicare.");
    const result = await requestJson<{ ok: true; applied: number; revision?: string; results?: Array<{ type?: string; status?: string; id?: string; groupsDeleted?: number }> }>(accessUrl("/access-builder/publish"), {
        method: "POST",
        body: JSON.stringify({ tenant, changes, baseRevision }),
    }).catch(normalizeConflictError);
    if (!result || result.ok !== true || result.applied !== changes.length || typeof result.revision !== "string" || !result.revision.trim()) {
        throw new Error("Risposta di pubblicazione non verificabile: aggiorna lo snapshot prima di riprovare.");
    }
    // A group deletion must be acknowledged explicitly, not just by the total operation count.
    for (const [index, change] of changes.entries()) {
        if (change.type !== "GROUP_DELETE") continue;
        const ids = (change.payload as { groupIds: string[] }).groupIds;
        const ack = result.results?.[index];
        if (ack?.type !== "GROUP_DELETE" || ack.status !== "DELETED" || ack.groupsDeleted !== ids.length || typeof ack.id !== "string" || ack.id.split(",").sort().join(",") !== [...ids].sort().join(",")) {
            throw new Error("Cancellazione gruppi non verificabile: aggiorna lo snapshot prima di riprovare.");
        }
    }
    return result;
}

export function buildBuilderCanvasLayoutChange(workspace: BuilderCanvasWorkspaceType, positions: Record<ObjectIdString, CanvasPoint>): PendingChange {
    const labelByWorkspace: Record<BuilderCanvasWorkspaceType, string> = {
        access: "Aggiorna posizioni canvas Accessi",
        route: "Aggiorna posizioni canvas Route",
        config: "Aggiorna posizioni canvas Config",
    };

    return {
        id: `draft:BUILDER_CANVAS_LAYOUT_UPDATE:${workspace}:${Date.now()}`,
        type: "BUILDER_CANVAS_LAYOUT_UPDATE",
        label: labelByWorkspace[workspace],
        payload: { workspace, positions },
        createdAt: new Date().toISOString(),
    };
}

export function buildCanvasLayoutChange(positions: Record<ObjectIdString, CanvasPoint>): PendingChange {
    return buildBuilderCanvasLayoutChange("access", positions);
}

export function buildNavigationCanvasLayoutChange(positions: Record<ObjectIdString, CanvasPoint>): PendingChange {
    return buildBuilderCanvasLayoutChange("route", positions);
}
