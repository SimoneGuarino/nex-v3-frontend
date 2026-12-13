// cookie JSON
export function readRecent(name: string): string[] {
    const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    if (!m) return [];
    try {
        return JSON.parse(decodeURIComponent(m[1])) as string[];
    } catch {
        return [];
    }
}

export function writeRecent(name: string, arr: string[]) {
    const v = encodeURIComponent(JSON.stringify(arr));
    document.cookie = `${name}=${v}; max-age=${60 * 60 * 24 * 180}; path=/; SameSite=Lax`;
}

export function pushRecent(list: string[], q: string, limit: number) {
    const t = q.trim();
    if (!t) return list;
    const next = [t, ...list.filter((s) => s.toLowerCase() !== t.toLowerCase())];
    return next.slice(0, limit);
}
