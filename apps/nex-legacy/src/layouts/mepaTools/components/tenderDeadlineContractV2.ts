import type { MepaTenderPrefill } from '../types';
import { parseTenderDeadline } from './tenderDeadlineAdapter';

/**
 * Optional V2 annotation is untrusted API input. Compare it with the legacy
 * instant, citation metadata, and snapshot before exposing it as coherent.
 * A coherent DTO is still REVIEW_REQUIRED: document timezone is not attested.
 */
export type TenderDeadlineContractStatus = 'NO_DEADLINE' | 'LEGACY' | 'VALID_V2' | 'INVALID_V2';

export function tenderDeadlineContractStatus(prefill: MepaTenderPrefill | null): TenderDeadlineContractStatus {
    if (!prefill) return 'NO_DEADLINE';
    const v2 = prefill.deadlineV2;
    if (!v2) return prefill.deadlineAt ? 'LEGACY' : 'NO_DEADLINE';
    const parsed = parseTenderDeadline(prefill.deadlineAt);
    if (!parsed.value || parsed.value.source !== 'UTC_LEGACY') return 'INVALID_V2';
    const refCount = (prefill.evidenceRefs ?? []).filter(ref =>
        ref.field === 'deadlineAt' && ref.verificationStatus === 'VERIFIED' &&
        ref.sourceIntegrityStatus === 'VERIFIED' && ref.semanticSupportStatus === 'SUPPORTED').length;
    if (v2.contractVersion !== 'mepa-deadline-v2' ||
        v2.instantUtc !== prefill.deadlineAt ||
        v2.instantUtc !== parsed.value.instantUtc ||
        v2.localDateTime !== parsed.value.civil.slice(0, 16) ||
        v2.displayTimeZone !== 'Europe/Rome' || v2.precision !== 'MINUTE' ||
        v2.sourceTimeZone !== null || v2.sourceTimeZoneStatus !== 'NOT_ATTESTED' ||
        v2.disposition !== 'REVIEW_REQUIRED' || v2.origin !== 'M32_REATTESTED' ||
        typeof v2.snapshotId !== 'string' || !v2.snapshotId.trim() ||
        v2.snapshotId !== prefill.validity?.snapshotId || prefill.validity?.status !== 'CURRENT' ||
        !Number.isSafeInteger(v2.verifiedCitationCount) || v2.verifiedCitationCount < 1 ||
        v2.verifiedCitationCount !== refCount) return 'INVALID_V2';
    return 'VALID_V2';
}
