import { MutableRefObject } from "react";
import { UserState } from "types/UserContext";

type AbortLike = MutableRefObject<AbortController | null>;

export type AllowedFidoRequestStatus = 0 | 1 | 2 | 3;

export type AllowedRating = "A" | "B" | "C" | "D" | "E";

interface UserDTO {
    _id?: string | null;
    nome?: string | null;
    cognome?: string | null;
    immagini?: { cover?: string | null; avatar?: string | null } | null;
    biografia?: string | null;
}

export interface FidoUserDetailsDTO {
    ID?: string | null;
    NomeCompleto?: string | null;
    Utente?: UserDTO | null;
}

interface LocationDTO {
    Tipo?: string | null;
    Indirizzo?: string | null;
}

interface FidoDetailsDTO {
    Indicatori?: Record<string, unknown>;
    Amministratore?: {
        NomeAmministratore?: string | null;
        Eta?: number | null;
        DataNomina?: string | null;
    };
    Azienda?: {
        Nome?: string | null;
        codiceCliente?: string | null;
        coidceClienteIOT?: string | null;
        Sito?: string | null;
        Sede?: string | null;
        TipologieSedi?: LocationDTO[];
    };
    SocietaCorrelate?: unknown[];
    Fatturato?: {
        FatturatoPrevisto?: number | null;
        MetodoPagamento?: string | null;
    };
    FidoRichiesto?: number | null;
    DataRichiesta: string;
    NotaAggiuntiva?: string | null;
}

export interface ChronologyRecordDTO {
    stato: AllowedFidoRequestStatus;
    statoPrecedente?: AllowedFidoRequestStatus;
    data: string;
    commento?: string | null;
    amministrativo: {
        _id: string;
        username: string;
    };
    fido?: {
        valore: number;
        variazione: number;
    };
}

export interface FidoRequestDTO {
    _id: string;
    Stato: AllowedFidoRequestStatus;
    DettagliUtenteTaskInCarico?: FidoUserDetailsDTO;
    DettagliCommerciale?: FidoUserDetailsDTO;
    VotoRaiting?: AllowedRating;
    Dettagli?: FidoDetailsDTO;
    cronologia?: ChronologyRecordDTO[];
    messageExist: boolean;
}

export type FidoRequestEditingAction = "edit" | "save" | "reset" | "close";

export interface BaseFidoFetchParams {
    userContext: UserState | null;
    abortController: AbortLike;
}

export interface FidoListStateSetters {
    setFidoRequestList: React.Dispatch<React.SetStateAction<FidoRequestDTO[]>>;
    setLoadState: React.Dispatch<React.SetStateAction<boolean>>;
}

interface FidoRequestFilterPerson {
    _id: string;
    nome?: string;
    cognome?: string;
    [key: string]: unknown;
}

export interface FidoRequestFilterOptions {
    amministrativi: FidoRequestFilterPerson[];
    commerciali: FidoRequestFilterPerson[];
}

// ——————————————————————————————————————————————————————————
// API RESPONSE TYPES — forme verificate contro le route backend corrispondenti
// ——————————————————————————————————————————————————————————

/** Risposta di POST srh-dta (fidoManagement/searchData.js) */
export interface GetFilteredFidoRequestListResponse {
    data: FidoRequestDTO[];
    msg: boolean | string;
}

/** Risposta di POST csts-fdo (fidoManagement/changeStatus.js) */
export interface UpdateFidoRequestStatusResponse {
    msg: string;
}

/** Risposta di POST treq-fdo (customersFidoProfile/takeRequestFido.js) */
export interface TakeChargeOfFidoRequestResponse {
    msg: string;
}

/** Risposta di POST cfv-fdo (fidoManagement/changeFieldValue.js) */
export interface UpdateFidoRequestPropertyResponse {
    msg: string;
}

/** Risposta di POST req/gt-excel (fidoManagement/exportList o equivalente) */
export interface ExportExcelIndicatorsResponse {
    data: number[];
}
