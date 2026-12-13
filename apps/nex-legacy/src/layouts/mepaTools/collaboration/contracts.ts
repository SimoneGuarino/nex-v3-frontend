import type { MepaTenderEconomicSummary } from "../types";

/** NEX Gare collaboration — DTOs follow M2 / M3; none of these values grants permissions. */
export type PortfolioView = 'MY' | 'DEPARTMENT' | 'ALL';
export type PortfolioCoverage = 'DIRECT_MEMBERSHIPS_ONLY_M5_PENDING' | 'COMPLETE';
export type TeamInitialization = 'PERSISTED' | 'VIRTUAL_LEGACY_UNASSIGNED';
/** Optional for rolling deployments: names from users, avatar/cover/bio from user_details. */
export interface TenderMemberProfile {
    userId: string;
    nome: string;
    cognome: string;
    displayName: string;
    avatar: string | null;
    cover: string | null;
    bio: string | null;
}
export type TenderMemberProfiles = Record<string, TenderMemberProfile>;

/** Display only; these records never confer access. */
export interface PortfolioSubstitution {
    principalUserId: string;
    delegateUserId: string;
    status: 'ACTIVE' | 'UPCOMING';
    validFrom: string;
    validTo: string;
}
export type PortfolioExecutionStatus = 'PROCESSING' | 'READY' | 'NOT_STARTED' | 'FAILED' | 'UPDATE_REQUIRED' | 'UNKNOWN';
export interface PortfolioExecution { status: PortfolioExecutionStatus; hasWarnings: boolean }
export interface PortfolioTender {
    tenderId: string;
    progNum: number | null;
    title: string | null;
    ente: string | null;
    status: string;
    deadlineAt: string | null;
    cig?: string | null;
    rdo?: string | null;
    execution?: PortfolioExecution;
    economicSummary?: MepaTenderEconomicSummary | null;
    updatedAt: string;
    departmentId: string | null;
    responsibleUserId: string | null;
    participantUserIds: string[];
    assignmentRevision: number;
    teamInitialization: TeamInitialization;
    /** Display-only context from the authorized MY portfolio. */
    delegatedPrincipalUserIds?: string[];
    substitutions?: PortfolioSubstitution[];
}
/** Query values are strings for URL serialization; empty means no restriction. */
export interface PortfolioFilters {
    execution?: PortfolioExecutionStatus;
    minValue?: string; maxValue?: string; valuePresence?: 'KNOWN' | 'UNKNOWN';
    deadlineFrom?: string; deadlineTo?: string; deadlinePresence?: 'KNOWN' | 'UNKNOWN';
    responsibleId?: string; participantId?: string; participants?: 'WITH' | 'WITHOUT';
    converted?: 'YES' | 'NO';
}
export interface PortfolioDashboard {
    contract: 'nex-mepa-portfolio-dashboard-v1';
    total: number; states: Record<PortfolioExecutionStatus,number>; converted: number;
    responsibles: {id:string;label:string}[]; participants: {id:string;label:string}[];
}
export interface PortfolioPage {
    contractVersion: 'nex-mepa-tender-portfolio-m3-v1';
    view: PortfolioView;
    coverage: PortfolioCoverage;
    items: PortfolioTender[];
    total: number;
    limit: number;
    nextCursor: string | null;
    memberProfiles?: TenderMemberProfiles;
    dashboard?: PortfolioDashboard;
}
export interface PortfolioAccess {
    views: Record<PortfolioView, boolean>;
    myCoverage: PortfolioCoverage;
}
export interface TenderTeam {
    tenderId: string;
    departmentId: string | null;
    responsibleUserId: string | null;
    participantUserIds: string[];
    assignmentRevision: number;
    initialization: TeamInitialization;
}
export interface TenderTeamResponse {
    state: TenderTeam;
    effectiveAccess: { view: boolean; manageTeam: boolean; accessMode: string };
    memberProfiles?: TenderMemberProfiles;
}
export interface TeamEvent {
    _id: string;
    tenderId: string;
    assignmentRevision: number;
    action: 'INITIALIZED_UNASSIGNED' | 'TEAM_CHANGED';
    actorId: string;
    reason: string;
    at: string;
    before: Pick<TenderTeam, 'departmentId' | 'responsibleUserId' | 'participantUserIds'> | null;
    after: Pick<TenderTeam, 'departmentId' | 'responsibleUserId' | 'participantUserIds'>;
}
export interface TeamChangeReceipt { state: TenderTeam; replayed: boolean }
export interface TeamChangeBase { expectedAssignmentRevision: number; idempotencyKey: string; reason?: string }
export type TenderUserCandidate = { userId: string; displayName: string; username?: string };

/** M5 canonical API contract. All permissions and selected scopes remain server-owned. */
export type TenderDelegationStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'REVOKED';
export type TenderDelegationScope = 'ALL_ASSIGNED' | 'SELECTED_TENDERS';
export interface TenderDelegation {
    _id: string;
    principalUserId: string;
    delegateUserId: string;
    departmentId: string;
    principalDisplayName: string;
    delegateDisplayName: string;
    scope: TenderDelegationScope;
    tenderIds: string[];
    validFrom: string;
    validTo: string;
    reason: string;
    revokedAt: string | null;
    status: TenderDelegationStatus;
    revision: number;
    createdAt: string;
    allowedActions: Array<'EDIT' | 'UPLOAD' | 'RUN_AI'>;
}
export interface TenderDelegationPage {
    contractVersion: 'nex-mepa-tender-delegations-m5-v1';
    items: TenderDelegation[];
    total: number;
    nextCursor: string | null;
}
export interface TenderDelegationDepartments {
    contractVersion: 'nex-mepa-tender-delegations-m5-v1';
    departments: string[];
}
export interface TenderDelegationCreatePayload {
    departmentId: string;
    principalUserId: string;
    delegateUserId: string;
    scope: TenderDelegationScope;
    tenderIds: string[];
    validFrom: string;
    validTo: string;
    reason: string;
    idempotencyKey: string;
}
export interface TenderDelegationReceipt { delegation: TenderDelegation; replayed: boolean }
export interface TenderDelegationRevokePayload {
    departmentId: string;
    expectedRevision: number;
    reason: string;
    idempotencyKey: string;
}
