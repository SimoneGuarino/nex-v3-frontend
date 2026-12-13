/**
 * NTA-101 (staged FE compatibility adapter).
 * A legacy M3.2 prefill can contain a UTC instant while the native wizard input
 * edits a Europe/Rome civil time. UTC is rendered deterministically but is NOT
 * considered source-timezone verified without a versioned backend contract.
 * This module must not use the browser's local timezone or Date.parse on naive values.
 */
export const TENDER_DEADLINE_DISPLAY_TIMEZONE = "Europe/Rome" as const;

export type TenderDeadlineIssue =
    | "INVALID"
    | "DST_GAP"
    | "DST_FOLD"
    | "OFFSET_MISMATCH"
    | "SECOND_PRECISION_UNSUPPORTED";

export type TenderDeadlineResolution = {
    civil: string;
    instantUtc: string;
    source: "LOCAL_CIVIL" | "UTC_LEGACY" | "EXPLICIT_OFFSET";
};

const civilPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const italianPattern = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/;
const offsetPattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)(Z|[+-]\d{2}:\d{2})$/i;
const romeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: TENDER_DEADLINE_DISPLAY_TIMEZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function normalizedCivil(value: string): string | null {
    const iso = civilPattern.exec(value);
    const it = italianPattern.exec(value);
    if (!iso && !it) return null;
    const [year, month, day, hour, minute, second] = iso
        ? [iso[1], iso[2], iso[3], iso[4], iso[5], iso[6] ?? "00"]
        : [it![3], it![2], it![1], it![4], it![5], it![6] ?? "00"];
    const y = Number(year), mo = Number(month), d = Number(day);
    const h = Number(hour), mi = Number(minute), s = Number(second);
    // Consistent with the source BE date parser's supported horizon.
    if (y < 2000 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
    const date = new Date(Date.UTC(y, mo - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
    return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
}

function romeCivil(utcMilliseconds: number): string {
    const parts: Record<string, string> = {};
    for (const part of romeFormatter.formatToParts(new Date(utcMilliseconds))) {
        if (part.type !== "literal") parts[part.type] = part.value;
    }
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

/** Do not invent a disambiguation for an Italian civil time during a DST fold. */
function localInstant(civil: string): { instant: string | null; issue: TenderDeadlineIssue | null } {
    const year = Number(civil.slice(0, 4)), month = Number(civil.slice(5, 7)), day = Number(civil.slice(8, 10));
    const hour = Number(civil.slice(11, 13)), minute = Number(civil.slice(14, 16)), second = Number(civil.slice(17, 19));
    const clockAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    // Europe/Rome modern dates have CET (+01) or CEST (+02). The backend
    // accepts years 2000-2200. Never use the host OS timezone.
    const candidates = [60, 120]
        .map(offsetMinutes => clockAsUtc - offsetMinutes * 60_000)
        .filter(candidate => romeCivil(candidate) === civil);
    if (!candidates.length) return { instant: null, issue: "DST_GAP" };
    if (candidates.length > 1) return { instant: null, issue: "DST_FOLD" };
    return { instant: new Date(candidates[0]).toISOString(), issue: null };
}

export function parseTenderDeadline(
    rawValue: string | null | undefined,
): { value: TenderDeadlineResolution | null; issue: TenderDeadlineIssue | null } {
    const raw = String(rawValue ?? "").trim();
    if (!raw) return { value: null, issue: null };
    const offsetMatch = offsetPattern.exec(raw);
    if (offsetMatch) {
        const fraction = /\.(\d{1,3})$/.exec(offsetMatch[1]);
        if (fraction && Number(fraction[1]) !== 0) return { value: null, issue: "SECOND_PRECISION_UNSUPPORTED" };
        const civilInput = normalizedCivil(offsetMatch[1].replace(/\.\d{1,3}$/, ""));
        if (!civilInput) return { value: null, issue: "INVALID" };
        const offset = offsetMatch[2].toUpperCase();
        const rawOffsetMinutes = offset === "Z" ? 0 :
            (offset.startsWith("-") ? -1 : 1) * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4, 6)));
        if (Math.abs(rawOffsetMinutes) > 14 * 60 || (offset !== "Z" && Number(offset.slice(4, 6)) > 59))
            return { value: null, issue: "INVALID" };
        const [y, mo, d, h, mi, s] = [civilInput.slice(0, 4), civilInput.slice(5, 7), civilInput.slice(8, 10), civilInput.slice(11, 13), civilInput.slice(14, 16), civilInput.slice(17, 19)].map(Number);
        const utcMilliseconds = Date.UTC(y, mo - 1, d, h, mi, s) - rawOffsetMinutes * 60_000;
        const civil = romeCivil(utcMilliseconds);
        if (Number(civil.slice(17, 19)) !== 0) return { value: null, issue: "SECOND_PRECISION_UNSUPPORTED" };
        if (offset !== "Z" && civil !== civilInput) return { value: null, issue: "OFFSET_MISMATCH" };
        // A UTC legacy instant is unambiguous, but its original civil timezone
        // is not established by the legacy payload alone.
        return {
            value: { civil, instantUtc: new Date(utcMilliseconds).toISOString(),
                source: offset === "Z" ? "UTC_LEGACY" : "EXPLICIT_OFFSET" }, issue: null,
        };
    }
    const civil = normalizedCivil(raw);
    if (!civil) return { value: null, issue: "INVALID" };
    if (Number(civil.slice(17, 19)) !== 0) return { value: null, issue: "SECOND_PRECISION_UNSUPPORTED" };
    const mapped = localInstant(civil);
    if (!mapped.instant) return { value: null, issue: mapped.issue };
    return { value: { civil, instantUtc: mapped.instant, source: "LOCAL_CIVIL" }, issue: null };
}

export function tenderDeadlineForFinalize(raw: string | null | undefined): string | null {
    const parsed = parseTenderDeadline(raw);
    if (!parsed.value) return null;
    // Preserve the backend-authored canonical UTC instant, rather than
    // performing a lossy civil-time round-trip through datetime-local.
    return parsed.value.source === "UTC_LEGACY" || parsed.value.source === "EXPLICIT_OFFSET"
        ? parsed.value.instantUtc : parsed.value.civil;
}

/** Equal means two valid instants, never two invalid/null parses. */
export function sameTenderDeadlineInstant(a: string, b: string): boolean {
    const left = parseTenderDeadline(a).value;
    const right = parseTenderDeadline(b).value;
    return Boolean(left && right && left.instantUtc === right.instantUtc);
}
