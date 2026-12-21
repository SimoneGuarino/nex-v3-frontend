/** Stable scope for search history; never use a group name or session token. */
export function rubricaHistoryScope(tenant: unknown, account: unknown, group: unknown): string | undefined {
    const parts = [tenant, account, group];
    if (!parts.every(value => typeof value === "string" && value.trim().length > 0)) return undefined;
    // Cookie names are also used as regular expressions by FDSearchPanel.
    return parts.map(value => String(value).split("").map(char =>
        char.charCodeAt(0).toString(16).padStart(4, "0")).join("")).join("_");
}

export function rubricaScopeKey(tenant: unknown, account: unknown, group: unknown, version: unknown, caps: readonly string[]): string {
    return JSON.stringify([tenant, account, group, version, [...caps].sort()]);
}
