/** Strict M3 transport. Backend authorizes every request; client-side state is display-only. */
import { getAuthToken } from 'utils/auth/authToken';
import type {
    PortfolioAccess, PortfolioPage, PortfolioView, PortfolioFilters, TeamChangeBase,
    TeamChangeReceipt, TeamEvent, TenderTeamResponse,
    TenderDelegationPage, TenderDelegationReceipt, TenderDelegationDepartments,
    TenderDelegationCreatePayload, TenderDelegationRevokePayload,
} from '../collaboration/contracts';
import { isM3PortfolioPage } from '../collaboration/policy';

export class TenderCollaborationHttpError extends Error {
    constructor(readonly status: number, readonly code: string) {
        super(code); this.name = 'TenderCollaborationHttpError';
    }
}
/** Optional independent collaboration endpoint for an approved QA reverse proxy.
 * With no override, all requests use the normal Service AI URL. */
const baseUrl = () => {
    const configured = (import.meta.env.VITE_API_AI_COLLABORATION || import.meta.env.VITE_API_AI || '').trim();
    return configured ? `${configured.replace(/\/+$/, '')}/` : '/';
};
const path = (suffix: string) => `${baseUrl()}v1/mepa/tenders/${suffix}`;
const statusPath = () => `${baseUrl()}v1/mepa/collaboration/status`;
export interface TenderCollaborationRuntimeStatus {
    contractVersion: 'nex-mepa-collaboration-runtime-v1';
    mode: 'QA' | 'ENABLED' | 'PARTIAL' | 'DISABLED';
    teamApiRegistered: boolean;
    delegationApiRegistered: boolean;
    legacyObjectAuthorizationEnabled?: boolean;
    readinessReasons?: string[];
}


async function request<T>(url: string, method: 'GET' | 'PUT' | 'POST', signal?: AbortSignal, payload?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (payload !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(url, {
        method, headers, signal,
        ...(method === 'GET' ? { cache: 'no-store' as const } : {}),
        body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    const content = await response.json().catch(() => null) as { success?: boolean; data?: T; code?: string } | null;
    if (!response.ok || !content?.success) throw new TenderCollaborationHttpError(
        response.status, String(content?.code ?? `HTTP_${response.status}`),
    );
    if (content.data === undefined) throw new TenderCollaborationHttpError(502, 'M3_INVALID_RESPONSE');
    return content.data;
}
/** A 200 response means the target AI service supports status introspection;
 * readiness is reflected by the flags, NOT inferred from the presence of source files. */
export async function getTenderCollaborationRuntimeStatus(signal?: AbortSignal): Promise<TenderCollaborationRuntimeStatus> {
    const status = await request<TenderCollaborationRuntimeStatus>(statusPath(), 'GET', signal);
    if (status?.contractVersion !== 'nex-mepa-collaboration-runtime-v1' ||
        !['QA', 'ENABLED', 'PARTIAL', 'DISABLED'].includes(status.mode) ||
        typeof status.teamApiRegistered !== 'boolean' || typeof status.delegationApiRegistered !== 'boolean' ||
        (status.mode === 'DISABLED' && (status.teamApiRegistered || status.delegationApiRegistered)) ||
        (status.mode === 'PARTIAL' && !status.teamApiRegistered) ||
        (['QA', 'ENABLED'].includes(status.mode) && (!status.teamApiRegistered || !status.delegationApiRegistered)) ||
        (status.readinessReasons !== undefined && (!Array.isArray(status.readinessReasons) ||
            status.readinessReasons.length > 32 || status.readinessReasons.some(code => typeof code !== 'string' || code.length > 150)))) { 
        throw new TenderCollaborationHttpError(502, 'MEPA_COLLABORATION_STATUS_INVALID');
    }
    return status;
}
export function getTenderPortfolioAccess(signal?: AbortSignal) {
    return request<PortfolioAccess>(path('access/me'), 'GET', signal);
}
export async function getTenderPortfolio(input: {
    view: PortfolioView; query?: string; after?: string; limit?: number; signal?: AbortSignal; filters?: PortfolioFilters;
}): Promise<PortfolioPage> {
    const params = new URLSearchParams({ view: input.view, limit: String(input.limit ?? 50) });
    if (input.query) params.set('q', input.query);
    if (input.after) params.set('after', input.after);
    if (input.filters) {
        params.set('dashboard','1');
        for (const [key,value] of Object.entries(input.filters)) if (value) params.set(key,value);
    }
    const data = await request<PortfolioPage>(path(`portfolio?${params.toString()}`), 'GET', input.signal);
    if (!isM3PortfolioPage(data) || data.view !== input.view) throw new TenderCollaborationHttpError(502, 'M3_INVALID_RESPONSE');
    if(input.filters && (!data.dashboard || data.dashboard.contract!=='nex-mepa-portfolio-dashboard-v1')) throw new TenderCollaborationHttpError(502,'M3_DASHBOARD_UNAVAILABLE');
    return data;
}
export function getTenderTeam(tenderId: string, signal?: AbortSignal) {
    return request<TenderTeamResponse>(path(`${encodeURIComponent(tenderId)}/team`), 'GET', signal);
}
export function getTenderTeamHistory(tenderId: string, signal?: AbortSignal) {
    return request<TeamEvent[]>(path(`${encodeURIComponent(tenderId)}/team/history?limit=50`), 'GET', signal);
}
export function putTenderResponsible(tenderId: string, input: TeamChangeBase & { responsibleUserId: string | null }, signal?: AbortSignal) {
    return request<TeamChangeReceipt>(path(`${encodeURIComponent(tenderId)}/team/responsible`), 'PUT', signal, input);
}
/** First assignment: the backend chooses the sole Gare scope; department cannot be supplied by UI. */
export function putTenderInitialAssignment(tenderId: string, input: TeamChangeBase & {responsibleUserId: string}, signal?: AbortSignal){
    return request<TeamChangeReceipt>(path(`${encodeURIComponent(tenderId)}/team/initial-assignment`),'PUT',signal,input);
}
export function putTenderParticipants(tenderId: string, input: TeamChangeBase & { participantUserIds: string[] }, signal?: AbortSignal) {
    return request<TeamChangeReceipt>(path(`${encodeURIComponent(tenderId)}/team/participants`), 'PUT', signal, input);
}
/** M5: departments are computed from fresh service-auth grants and authoritative org scope. */
export async function getManagedTenderDelegationDepartments(signal?: AbortSignal): Promise<string[]> {
    const data=await request<TenderDelegationDepartments>(path('delegations/departments'), 'GET', signal);
    if (data.contractVersion!=='nex-mepa-tender-delegations-m5-v1' ||
        !Array.isArray(data.departments) || data.departments.length>256 ||
        data.departments.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9._:-]{1,100}$/.test(id)))
        throw new TenderCollaborationHttpError(502,'M5_INVALID_RESPONSE');
    return data.departments;
}
export async function getTenderDelegations(input: {
    departmentId:string;status:'ACTIVE'|'UPCOMING'|'HISTORY';after?:string;limit?:number;signal?:AbortSignal;
}):Promise<TenderDelegationPage> {
    const q=new URLSearchParams({departmentId:input.departmentId,status:input.status,limit:String(input.limit??30)});
    if(input.after)q.set('after',input.after);
    const page=await request<TenderDelegationPage>(path(`delegations?${q.toString()}`),'GET',input.signal);
    if(page.contractVersion!=='nex-mepa-tender-delegations-m5-v1'||!Array.isArray(page.items)||
       !Number.isSafeInteger(page.total)||!(page.nextCursor===null||typeof page.nextCursor==='string'))
        throw new TenderCollaborationHttpError(502,'M5_INVALID_RESPONSE');
    return page;
}
export function createTenderDelegation(input:TenderDelegationCreatePayload,signal?:AbortSignal){
    return request<TenderDelegationReceipt>(path('delegations'),'POST',signal,input);
}
export function revokeTenderDelegation(id:string,input:TenderDelegationRevokePayload,signal?:AbortSignal){
    return request<TenderDelegationReceipt>(path(`delegations/${encodeURIComponent(id)}/revoke`),'POST',signal,input);
}
export function collaborationErrorMessage(error: unknown): string {
    if (error instanceof TenderCollaborationHttpError) {
        if (error.code === 'M3_DASHBOARD_LIMIT') return 'Il perimetro supera 1000 gare: restringi la ricerca testuale o scegli Le mie gare. Azzera i filtri avanzati per consultare comunque la lista paginata.';
        if (error.code === 'M3_DASHBOARD_UNAVAILABLE') return 'Il servizio AI non supporta ancora il nuovo riepilogo e i filtri. Aggiorna il backend.';
        if (error.code === 'M3_INVALID_INPUT') return 'Filtri non validi. Verifica intervalli e selezioni.';
        if (error.status === 409) return 'Conflitto di revisione o sostituzione sovrapposta: aggiorna i dati prima di riprovare.';
        if (error.status === 401) return 'Sessione non valida: effettua nuovamente l’accesso.';
        if (error.status === 403) return 'Non sei autorizzato a gestire questa operazione.';
        if (error.status === 404) return 'Risorsa non disponibile o non accessibile.';
        if (error.status === 503) return 'Servizio autorizzativo non disponibile; nessuna modifica è stata eseguita.';
        if (error.code === 'M5_INVALID_INPUT') return 'Dati della sostituzione non validi. Verifica il periodo, la motivazione e il perimetro selezionato.';
        if (error.code === 'M5_USERS_NOT_ELIGIBLE') return 'Il titolare o il sostituto non è assegnabile nel reparto Gare.';
        if (error.code === 'M5_SCOPE_NOT_ELIGIBLE') return 'Una o più gare selezionate non sono assegnabili al titolare.';
        if (error.status === 422) return 'Dati non validi oppure utente non assegnabile. Verifica le selezioni.';
    }
    return 'Impossibile completare l’operazione. Riprova dopo aver aggiornato i dati.';
}
