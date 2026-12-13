/**
 * Contratti UI delle sostituzioni temporanee.
 *
 * `principal` = titolare/assente; `delegate` = collega che lo sostituisce.
 * `principalType` distingue AGENT da BUYER senza duplicare il dominio.
 * ACTIVE/UPCOMING/EXPIRED sono stati temporali restituiti/derivati dalla policy, mentre REVOKED rappresenta
 * una revoca esplicita. La UI usa questi dati per rappresentazione e pre-check UX: il backend resta canonico.
 */

/**
 * Stato visuale della delega.
 * ACTIVE/UPCOMING/EXPIRED dipendono dal tempo corrente; REVOKED deriva da un'esplicita decisione amministrativa.
 */
export type DelegationStatus = "ACTIVE" | "UPCOMING" | "EXPIRED" | "REVOKED";

/**
 * Tipo di principal sostituito. AGENT e BUYER condividono storage/API ma applicano policy operative differenti.
 */
export type DelegationPrincipalType = "AGENT" | "BUYER";

export interface DelegationCandidate {
    userId: string;
    displayName: string;
    username?: string | null;
    /** Codice canonico del principal type selezionato. */
    code: string;
    /** Compatibilità con la prima release AGENT. */
    agentCode?: string;
    /** Presente quando principalType === BUYER. */
    buyerCode?: string;
}

export interface UserDelegationDTO {
    _id: string;
    scope: "QUOTATIONS";
    principalType: DelegationPrincipalType;
    policyKey: string;
    policyVersion: number;
    principalUserId: string;
    delegateUserId: string;
    principalCode: string;
    principalCodes?: string[];
    delegateCode?: string | null;
    delegateCodes?: string[];
    principal: {
        userId: string;
        displayName: string;
        username?: string | null;
        code: string;
    };
    delegate: {
        userId: string;
        displayName: string;
        username?: string | null;
        code: string;
    };
    validFrom: string;
    validTo: string;
    reason?: string | null;
    /** Stato derivato alla data della response, usato per tab/calendario. */
    status: DelegationStatus;
    /** Stato realmente persistito: non contiene UPCOMING/EXPIRED perché non richiedono job di aggiornamento. */
    persistedStatus: "ACTIVE" | "REVOKED";
    version: number;
    createdAt: string;
    updatedAt: string;
    revokedAt?: string | null;
}

export interface DelegationsResponse {
    data: UserDelegationDTO[];
    candidates: DelegationCandidate[];
    meta: {
        scope: "QUOTATIONS";
        principalType: DelegationPrincipalType;
        policyKey: string;
        policyVersion: number;
        allowedPrincipalTypes?: DelegationPrincipalType[];
    };
}
