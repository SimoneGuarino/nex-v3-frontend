export type DirectoryUser = { _id: string; nome: string; cognome: string; username?: string };
export type DirectoryPage<T extends DirectoryUser> = { users: T[]; hasMore: boolean };
export type DirectoryFetch<T extends DirectoryUser> = (query: string, page: number, controller: AbortController) => Promise<DirectoryPage<T>>;
export function directoryId(value: unknown): string | null {
    return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value) ? value.toLowerCase() : null;
}
export function mergeDirectoryPage<T extends DirectoryUser>(previous: readonly T[], result: DirectoryPage<T>): DirectoryPage<T> {
    if (!result || !Array.isArray(result.users) || typeof result.hasMore !== 'boolean' || result.users.length > 200) throw new Error('Invalid directory page');
    const merged = [...previous];
    const seen = new Set(previous.map(u => directoryId(u._id)));
    for (const user of result.users) {
        const id = directoryId(user?._id);
        if (!id || typeof user.nome !== 'string' || typeof user.cognome !== 'string' || user.nome.length > 200 || user.cognome.length > 200 || (user.username !== undefined && (typeof user.username !== 'string' || user.username.length > 200))) throw new Error('Invalid directory user');
        if (!seen.has(id)) { seen.add(id); merged.push(user); }
    }
    if (merged.length > 2000 || (result.hasMore && merged.length === previous.length)) throw new Error('Invalid directory pagination');
    return { users: merged, hasMore: result.hasMore };
}
