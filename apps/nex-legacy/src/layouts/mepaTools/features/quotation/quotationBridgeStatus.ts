import { getCartData } from "layouts/quotazioni/fetchdata/cart/getCartData";
import { getOwnQuotationDetailsData } from "layouts/quotazioni/fetchdata/get/getOwnQuotationDetailsData";
import type { QuotationCartRowDTO } from "layouts/quotazioni/types/qts_product";
import type { QuotazioneDTO, Stato } from "layouts/quotazioni/types/quotations";

export type LinkedQuotationStatusPresentation = {
    normalizedStatus: string;
    label: string;
    cardClassName: string;
    titleClassName: string;
    mutedTextClassName: string;
    progressTrackClassName: string;
    progressBarClassName: string;
};

type StatusTone = "slate" | "blue" | "amber" | "emerald" | "red";

const STATUS_TONE_CLASSES: Record<StatusTone, Pick<
    LinkedQuotationStatusPresentation,
    "cardClassName" | "titleClassName" | "mutedTextClassName" | "progressTrackClassName" | "progressBarClassName"
>> = {
    slate: {
        cardClassName: "nex-op-status-neutral",
        titleClassName: "nex-op-secondary",
        mutedTextClassName: "nex-op-muted",
        progressTrackClassName: "nex-op-progress-track",
        progressBarClassName: "nex-op-status-bar-neutral",
    },
    blue: {
        cardClassName: "nex-op-status-info",
        titleClassName: "nex-op-info",
        mutedTextClassName: "nex-op-muted",
        progressTrackClassName: "nex-op-progress-track",
        progressBarClassName: "nex-op-status-bar-info",
    },
    amber: {
        cardClassName: "nex-op-status-warning",
        titleClassName: "nex-op-warning",
        mutedTextClassName: "nex-op-muted",
        progressTrackClassName: "nex-op-progress-track",
        progressBarClassName: "nex-op-status-bar-warning",
    },
    emerald: {
        cardClassName: "nex-op-status-success",
        titleClassName: "nex-op-panel-success-text",
        mutedTextClassName: "nex-op-muted",
        progressTrackClassName: "nex-op-progress-track",
        progressBarClassName: "nex-op-status-bar-success",
    },
    red: {
        cardClassName: "nex-op-status-danger",
        titleClassName: "nex-op-danger",
        mutedTextClassName: "nex-op-muted",
        progressTrackClassName: "nex-op-progress-track",
        progressBarClassName: "nex-op-status-bar-danger",
    },
};

const STATUS_TONES: Record<Stato, StatusTone> = {
    BOZZA: "slate",
    VALIDAZIONE: "amber",
    APERTA: "blue",
    ANNULLATA: "red",
    DA_CHIUDERE: "amber",
    OK: "emerald",
    KO: "red",
};

function normalizeQuotationStatus(status?: string | null): string {
    return String(status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
}

function isQuotationStatus(status: string): status is Stato {
    return Object.prototype.hasOwnProperty.call(STATUS_TONES, status);
}

export function clampQuotationProgress(value?: number | null): number {
    const numericValue = Number(value ?? 0);
    if (!Number.isFinite(numericValue)) return 0;
    return Math.max(0, Math.min(100, numericValue));
}

/** Restituisce la presentazione MEPA coerente con la palette canonica Quotazioni. */
export function getLinkedQuotationStatusPresentation(status?: string | null): LinkedQuotationStatusPresentation {
    const normalizedStatus = normalizeQuotationStatus(status);

    if (isQuotationStatus(normalizedStatus)) {
        return {
            normalizedStatus,
            label: normalizedStatus,
            ...STATUS_TONE_CLASSES[STATUS_TONES[normalizedStatus]],
        };
    }

    if (normalizedStatus === "DA_CREARE") {
        return {
            normalizedStatus,
            label: "Da creare",
            ...STATUS_TONE_CLASSES.slate,
        };
    }

    if (normalizedStatus === "NON_DISPONIBILE") {
        return {
            normalizedStatus,
            label: "Non disponibile",
            ...STATUS_TONE_CLASSES.slate,
        };
    }

    return {
        normalizedStatus: normalizedStatus || "N_D",
        label: normalizedStatus === "CREATA" ? "CREATA" : (String(status ?? "").trim() || "N/D"),
        ...STATUS_TONE_CLASSES.slate,
    };
}

/**
 * Stati riga che, nel dominio Quotazioni, valgono come lavorazione completata.
 *
 * Manteniamo qui una copia locale esplicita per evitare di importare hook
 * pesanti della pagina Quotazioni dentro il layout MEPA.
 */
const DONE_QUOTATION_ROW_STATES = new Set<string>([
    "VALUTAZIONE_COMPLETATA",
    "VALUTAZIONE_RIFIUTATA",
    "CONTROPROPOSTA_ACCETTATA",
    "CONTROPROPOSTA_RIFIUTATA",
]);

/**
 * Stati finali di testata che, anche senza righe, raccontano una pratica chiusa.
 *
 * Questo ci evita di mostrare una barra apparentemente "ferma" quando la
 * quotazione è già stata chiusa con un esito finale.
 */
const DONE_QUOTATION_HEADER_STATES = new Set<string>(["OK", "KO", "ANNULLATA"]);

export type LinkedQuotationSyncState = {
    quotation: QuotazioneDTO | null;
    cart: QuotationCartRowDTO[];
    loading: boolean;
    error: string | null;
    syncedAt: string | null;
};

/**
 * Stato vuoto condiviso dal dettaglio gara MEPA.
 *
 * Tenerlo in una factory evita di riusare per sbaglio riferimenti vecchi tra
 * gare diverse o tra una quotazione collegata e la successiva.
 */
export function createEmptyLinkedQuotationSyncState(): LinkedQuotationSyncState {
    return {
        quotation: null,
        cart: [],
        loading: false,
        error: null,
        syncedAt: null,
    };
}

/**
 * Adatta il fetch dettagli Quotazioni a una Promise lineare.
 *
 * La funzione di Quotazioni usa callback per compatibilità storica; qui la
 * trasformiamo in una Promise, più semplice da coordinare nel dettaglio gara.
 */
export function loadLinkedQuotationDetails(
    quotationId: string,
    abortController: AbortController,
): Promise<QuotazioneDTO | null> {
    return new Promise((resolve, reject) => {
        void getOwnQuotationDetailsData({
            abortController,
            quotationId,
            HandleComplete: (payload) => resolve(payload?.data ?? null),
            HandleError: (errorMessage) => reject(new Error(errorMessage)),
        });
    });
}

/**
 * Adatta il fetch carrello Quotazioni a una Promise lineare.
 *
 * In questo modo il dettaglio gara puo mostrare un progresso vero della pratica
 * collegata senza dipendere da snapshot iniziali del bridge.
 */
export function loadLinkedQuotationCart(
    quotationId: string,
    abortController: AbortController,
): Promise<QuotationCartRowDTO[]> {
    return new Promise((resolve, reject) => {
        void getCartData({
            abortController,
            quotationId,
            HandleComplete: (payload) => resolve(payload?.data ?? []),
            HandleError: (errorMessage) => reject(new Error(errorMessage)),
        });
    });
}

/**
 * Calcola il progresso leggibile della quotazione collegata.
 *
 * La formula replica la semantica principale della pagina Quotazioni:
 * contiamo come completate le righe che hanno gia un esito finale operativo.
 */
export function calculateLinkedQuotationProgress(params: {
    cart: QuotationCartRowDTO[];
    quotationStatus?: string | null;
}) {
    const totalRows = params.cart.length;
    const normalizedHeaderStatus = String(params.quotationStatus ?? "").trim().toUpperCase();

    if (totalRows === 0) {
        return {
            percentage: DONE_QUOTATION_HEADER_STATES.has(normalizedHeaderStatus) ? 100 : 0,
            totalRows: 0,
            completedRows: 0,
        };
    }

    let completedRows = 0;

    for (let index = 0; index < params.cart.length; index += 1) {
        const rowStatus = String((params.cart[index] as any)?.quotazione?.stato ?? "").trim().toUpperCase();
        if (DONE_QUOTATION_ROW_STATES.has(rowStatus)) {
            completedRows += 1;
        }
    }

    return {
        percentage: Math.round((completedRows / totalRows) * 100),
        totalRows,
        completedRows,
    };
}
