import { directoryId, type DirectoryUser } from './userSearchPage';
function recipientLimit(allowMulti: boolean, maximum: number): number {
    return !allowMulti ? 1 : Number.isSafeInteger(maximum) && maximum > 0 ? Math.min(maximum, 2000) : 0;
}
export function toggleShareTarget<T extends DirectoryUser>(previous: T[], target: T, allowMulti: boolean, maximum: number): T[] {
    const id = directoryId(target?._id);
    if (!id) return previous;
    if (previous.some(u => directoryId(u._id) === id)) return previous.filter(u => directoryId(u._id) !== id);
    const limit = recipientLimit(allowMulti, maximum);
    if (!limit) return previous;
    return !allowMulti ? [target] : previous.length < limit ? [...previous, target] : previous;
}
export function canSubmitShare(selected: readonly DirectoryUser[], allowMulti: boolean, maximum: number): boolean {
    const ids = selected.map(u => directoryId(u?._id));
    return ids.length > 0 && ids.length <= recipientLimit(allowMulti, maximum) && ids.every(Boolean) && new Set(ids).size === ids.length;
}
