/**
 * Client HTTP minimale per `userDelegations` nel perimetro Quotazioni.
 *
 * Il modulo non applica policy locali: invia il principalType richiesto e lascia a Orders la verifica di
 * capability, utenti candidati, overlap e revoca. Centralizzare queste chiamate evita HTTP diretto nei componenti
 * e rende semplice sostituire transport/caching senza cambiare la UI di gestione.
 */

import { FetchData } from "examples/Fetch";
import type {
    DelegationPrincipalType,
    DelegationsResponse,
    UserDelegationDTO,
} from "layouts/quotazioni/types/delegations";

const baseUrl = () => import.meta.env.VITE_API_ORDER ?? "";

/** Recupera deleghe + candidati per AGENT/BUYER; la response include il principalType realmente autorizzato dal server. */
export async function getQuotationDelegations(
    principalType: DelegationPrincipalType,
    abortController: AbortController,
): Promise<DelegationsResponse> {
    const url = new URL(`${baseUrl()}quotations/delegations`);
    url.searchParams.set("principalType", principalType);
    return FetchData<DelegationsResponse>(url.toString(), "GET", null, abortController);
}

/** Crea una delega; eventuali 409 per overlap/catene devono essere presentati come conflitti di dominio, non ritentati automaticamente. */
export async function createQuotationDelegation(
    payload: {
        principalUserId: string;
        delegateUserId: string;
        validFrom: string;
        validTo: string;
        reason?: string;
        principalType: DelegationPrincipalType;
    },
    abortController: AbortController,
): Promise<{ data: UserDelegationDTO; msg: string }> {
    const url = new URL(`${baseUrl()}quotations/delegations`);
    return FetchData(url.toString(), "POST", payload, abortController);
}

/** Revoca esplicitamente una delega esistente; non elimina lo storico. */
export async function revokeQuotationDelegation(
    delegationId: string,
    abortController: AbortController,
): Promise<{ data: UserDelegationDTO; msg: string }> {
    const url = new URL(`${baseUrl()}quotations/delegations/${encodeURIComponent(delegationId)}/revoke`);
    return FetchData(url.toString(), "PATCH", {}, abortController);
}
