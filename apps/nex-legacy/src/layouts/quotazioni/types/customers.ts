/**
 * Estensioni del contratto cliente usate dalla creazione Quotazione.
 *
 * Quando una ricerca avviene in sostituzione Commerciale, il payload può indicare che il cliente appartiene
 * al titolare della delega. Questi metadati servono a spiegare la provenienza in UI e a inviare il riferimento
 * della delega; non rappresentano un'autorizzazione client-side.
 */

export type Customer = {
    CodiceCliente: {
        "Focelda": string | null;
        "IOT": string | null;
    };
    CodiceFiscale: string;
    PartitaIVA: string;
    RagioneSociale: string;
    CanaleVendita?: string;
    Email?: string;
    NumCell?: string;
    Pagamento?: string;
    Pec?: string;
    [k: string]: any;
};

export interface CustomerQuickDetailsDTO {
    id: string;
    codiceCliente: string;
    ragioneSociale: string;
    partitaIVA?: string | null;
    codiceFiscale?: string | null;
    fido?: {
        fidoTotale: number;
        saldoCliente: number;
        aScadere: number;
        scaduto: number;
        fuoriFido: number;
        insoluti: number;
        valoreFB: number;
        valoreOC: number;
        totaleMovimenti: number;
    } | null;
    accessContext?: {
        mode: "OWN" | "DELEGATED";
        delegationId?: string;
        principalUserId?: string;
        principalAgentCode?: string;
        principalDisplayName?: string | null;
        validTo?: string;
    };
};