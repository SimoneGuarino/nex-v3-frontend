import type { UserState } from "types/UserContext";

/** A directory result must not survive a change of actor or active group. */
export function directoryScopeKey(user: UserState | null | undefined): string {
    const details = user?.details;
    const authz = details?.authz;
    const actor = details?._id ?? details?.id;
    if (!user?.token || !actor || !authz?.tenant || !authz.activeGroupId) return "";
    return JSON.stringify([actor, authz.tenant, authz.activeGroupId, authz.version ?? null]);
}
