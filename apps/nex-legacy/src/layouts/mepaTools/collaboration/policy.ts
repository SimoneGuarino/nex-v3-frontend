import type { PortfolioAccess, PortfolioPage, PortfolioSubstitution, PortfolioTender, PortfolioView, TenderDelegation, TenderDelegationStatus, TenderTeam } from './contracts';

export const VIEWS: ReadonlyArray<{ key: PortfolioView; label: string }> = [
    { key: 'MY', label: 'Le mie gare' },
    { key: 'DEPARTMENT', label: 'Gare del reparto' },
    { key: 'ALL', label: 'Tutte le gare' },
];
export function allowedPortfolioViews(access: PortfolioAccess): PortfolioView[] {
    return VIEWS.filter(({ key }) => access.views[key] === true).map(({ key }) => key);
}
export function isM3PortfolioPage(value: unknown): value is PortfolioPage {
    if (!value || typeof value !== 'object') return false;
    const item = value as Partial<PortfolioPage>;
    return item.contractVersion === 'nex-mepa-tender-portfolio-m3-v1'
        && ['MY', 'DEPARTMENT', 'ALL'].includes(String(item.view))
        && Array.isArray(item.items)
        && Number.isSafeInteger(item.total)
        && (item.nextCursor === null || typeof item.nextCursor === 'string');
}
export function isPersistedEditableTeam(team: TenderTeam, manageTeam: boolean): boolean {
    return manageTeam && team.initialization === 'PERSISTED' && Number.isSafeInteger(team.assignmentRevision);
}
export function readableMemberId(value: string | null): string {
    return value ? `${value.slice(0, 6)}…${value.slice(-4)}` : 'Non assegnato';
}
export function getDelegationStatus(record: TenderDelegation, nowMs: number): TenderDelegationStatus {
    if (record.revokedAt) return 'REVOKED';
    const from = Date.parse(record.validFrom);
    const to = Date.parse(record.validTo);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return 'EXPIRED';
    if (nowMs < from) return 'UPCOMING';
    if (nowMs >= to) return 'EXPIRED';
    return 'ACTIVE';
}
/** Mirrors M5 m5ValidateCreate time boundaries; server clock remains authoritative. */
export function validateDelegationPeriod(validFrom: string, validTo: string, nowMs = Date.now()): string | null {
    const from = Date.parse(validFrom), to = Date.parse(validTo);
    const day = 86400000;
    if (!Number.isFinite(from) || !Number.isFinite(to)) return 'Indica una data e un orario di inizio e fine validi.';
    if (to <= from) return 'La fine deve essere successiva all’inizio.';
    if (to <= nowMs) return 'La fine della sostituzione deve essere futura.';
    if (from < nowMs - day) return 'L’inizio non può essere retroattivo di oltre 24 ore. Seleziona una data più recente.';
    if (from > nowMs + 365 * day) return 'L’inizio non può essere programmato oltre 365 giorni da oggi.';
    if (to - from > 90 * day) return 'La durata massima della sostituzione è di 90 giorni.';
    return null;
}
/** UI validation only: server decides assignee eligibility, overlap, scope and authorization. */
export function validateDelegationDraft(input: {
    principalUserId: string; delegateUserId: string; validFrom: string; validTo: string;
    reason: string; scope: 'ALL_ASSIGNED' | 'SELECTED_TENDERS'; tenderIds: string[];
}, nowMs = Date.now()): string | null {
    if (!input.principalUserId || !input.delegateUserId || input.principalUserId === input.delegateUserId)
        return 'Seleziona due utenti diversi.';
    const periodError = validateDelegationPeriod(input.validFrom, input.validTo, nowMs);
    if (periodError) return periodError;
    if (input.reason.trim().length < 5) return 'Inserisci una motivazione di almeno cinque caratteri.';
    if (input.scope === 'SELECTED_TENDERS' && input.tenderIds.length === 0) return 'Seleziona almeno una gara.';
    return null;
}
/** Old servers omit the field. Never infer a substitution from the responsible alone. */
export function portfolioDelegatedPrincipals(tender: PortfolioTender): string[] {
    const members = new Set([tender.responsibleUserId, ...tender.participantUserIds]);
    return Array.isArray(tender.delegatedPrincipalUserIds)
        ? [...new Set(tender.delegatedPrincipalUserIds.filter(id => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id) && members.has(id)))]
        : [];
}
export function portfolioTenderToLegacyRow(tender: PortfolioTender) {
    // M3 provides intentionally compact fields; never invent GO/NO-GO or extracted item counts.
    return {
        _id: tender.tenderId,
        prog_num: tender.progNum ?? undefined,
        title: tender.title ?? 'Gara senza titolo',
        ente: tender.ente ?? undefined,
        cig: tender.cig ?? undefined,
        rdo: tender.rdo ?? undefined,
        economicSummary: tender.economicSummary ?? null,
        status: tender.status,
        deadlineAt: tender.deadlineAt ?? undefined,
        responsibleUserId: tender.responsibleUserId,
        participantCount: tender.participantUserIds.length,
        assignmentRevision: tender.assignmentRevision,
    };
}

/** M5 presentation only: older servers return an ObjectId as displayName. */
export function delegationPersonName(value: unknown): string {
    const name = typeof value === 'string' ? value.trim() : '';
    return name && !/^[a-f0-9]{24}$/i.test(name) ? name : 'Profilo non disponibile';
}

/** Missing means old/unavailable display projection. Empty means no substitutions. */
export function portfolioSubstitutions(tender: PortfolioTender): PortfolioSubstitution[] | undefined {
    if (!Array.isArray(tender.substitutions)) return undefined;
    const members = new Set([tender.responsibleUserId, ...tender.participantUserIds]);
    const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id);
    const seen = new Set<string>();
    return tender.substitutions.filter(d => {
        if (!d || !validId(d.principalUserId) || !validId(d.delegateUserId) || !members.has(d.principalUserId)
            || d.principalUserId === d.delegateUserId || !['ACTIVE', 'UPCOMING'].includes(d.status)
            || typeof d.validFrom !== 'string' || typeof d.validTo !== 'string'
            || !Number.isFinite(Date.parse(d.validFrom)) || !Number.isFinite(Date.parse(d.validTo))
            || Date.parse(d.validFrom) >= Date.parse(d.validTo)) return false;
        const key = [d.principalUserId, d.delegateUserId, d.validFrom, d.validTo].join(':');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
