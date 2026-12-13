import type { UserPerformanceProfile, UserPerformanceSummary } from './types';

/** Resolve only image assets under the configured Users service. Never attach credentials. */
export function profileImageUrl(value: unknown, configuredBase: string, pageOrigin: string): string | undefined {
    if (typeof value !== 'string' || !value || value.length > 2048 || value !== value.trim() || /[\\%?#\s\x00-\x1f\x7f]/.test(value) || value.startsWith('//')) return undefined;
    if (!configuredBase || /[\\%?#\s]/.test(configuredBase) || !/^(?:https?:\/\/|\/(?!\/))/i.test(configuredBase)) return undefined;
    try {
        const page = new URL(pageOrigin), base = new URL(configuredBase, page.origin);
        if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || (page.protocol === 'https:' && base.protocol !== 'https:')) return undefined;
        const path = value.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '');
        if (!path || path.split('/').some(s => !s || s === '.' || s === '..' || !/^[a-zA-Z0-9._~-]+$/.test(s))) return undefined;
        if (!/\.(?:png|jpe?g|webp|gif|avif)$/i.test(path)) return undefined;
        const prefix = base.pathname.replace(/\/+$/, '') + '/';
        const absolute = /^[a-z][a-z0-9+.-]*:/i.test(value);
        const url = absolute ? new URL(value) : new URL(prefix + path, base.origin);
        if (url.origin !== base.origin || url.username || url.password || !url.pathname.startsWith(prefix) || url.search || url.hash) return undefined;
        return url.href;
    } catch { return undefined; }
}
export function profileEmail(value: unknown): string | undefined {
    return typeof value === 'string' && value.length <= 254 && /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value) ? `mailto:${value}` : undefined;
}
export function agentOptions(profile: UserPerformanceProfile) {
    return [...(profile.primaryAgentCode ? [{code: profile.primaryAgentCode, label: 'Codice agente'}] : []),
        ...profile.additionalAgentCodes.map((code, index) => ({code, label: `Ulteriore agente${profile.additionalAgentCodes.length > 1 ? ` ${index + 1}` : ''}`}))];
}
export type ComparisonRow = { index: number; current: number | null; previous: number | null; currentDate: string | null; previousDate: string | null };
/** Align by elapsed civil day/month, not by raw array index. Missing points stay unknown. */
export function comparisonRows(summary: UserPerformanceSummary): ComparisonRow[] | null {
    const context = summary.context, data = summary.analytics?.series;
    if (!context || !data || context.granularity !== data.granularity) return null;
    const granularity = data.granularity;
    const civil = (raw: string, monthOnly = false): number | null => {
        const m = /^(\d{4})-?(\d{2})(?:-?(\d{2}))?(?:T.*)?$/.exec(raw);
        if (!m || (!monthOnly && !m[3])) return null;
        const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3] ?? 1);
        if (y < 1900 || y > 2200) return null;
        const t = Date.UTC(y, mo - 1, d), dt = new Date(t);
        if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
        return granularity === 'month' ? y * 12 + mo - 1 : t / 86400000;
    };
    const rows = new Map<number, ComparisonRow>();
    const add = (points: Array<{x:string;y:number}>, from: string, to: string, lane: 'current'|'previous') => {
        const start = civil(from), end = civil(to);
        if (start === null || end === null || end < start || end - start >= 400) return false;
        const seen = new Set<number>();
        for (const p of points) {
            const x = civil(p.x, granularity === 'month');
            if (x === null || x < start || x > end || seen.has(x) || !Number.isFinite(p.y)) return false;
            seen.add(x); const index = x - start;
            const row = rows.get(index) ?? {index, current:null, previous:null, currentDate:null, previousDate:null};
            if (lane === 'current') { row.current=p.y; row.currentDate=p.x; } else {row.previous=p.y; row.previousDate=p.x;}
            rows.set(index,row);
        }
        // Missing dates must break a plotted line rather than silently join two nonadjacent points.
        for (let index=0; index<=end-start; index++) if (!rows.has(index)) rows.set(index,{index,current:null,previous:null,currentDate:null,previousDate:null});
        return true;
    };
    if (!data.current.length && !data.previous.length) return [];
    if (!add(data.current,context.from,context.to,'current') || !add(data.previous,context.comparisonFrom,context.comparisonTo,'previous')) return null;
    return [...rows.values()].sort((a,b)=>a.index-b.index);
}
