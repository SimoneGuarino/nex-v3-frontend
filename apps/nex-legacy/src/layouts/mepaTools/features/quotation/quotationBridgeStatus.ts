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
        cardClassName: "border-slate-200 bg-slate-50 dark:border-neutral-700 dark:bg-neutral-800",
        titleClassName: "text-slate-600 dark:text-neutral-300",
        mutedTextClassName: "text-slate-400",
        progressTrackClassName: "bg-slate-300 dark:bg-neutral-300",
        progressBarClassName: "bg-slate-500 dark:bg-neutral-500",
    },
    blue: {
        cardClassName: "border-blue-100 bg-blue-50/60 dark:border-blue-900/40 dark:bg-blue-950/30",
        titleClassName: "text-blue-700 dark:text-blue-200",
        mutedTextClassName: "text-slate-400",
        progressTrackClassName: "bg-blue-200 dark:bg-blue-800/30",
        progressBarClassName: "bg-blue-600 dark:bg-blue-600",
    },
    amber: {
        cardClassName: "border-amber-100 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/30",
        titleClassName: "text-amber-700 dark:text-amber-200",
        mutedTextClassName: "text-slate-400",
        progressTrackClassName: "bg-amber-200 dark:bg-amber-800/40",
        progressBarClassName: "bg-amber-500 dark:bg-amber-400",
    },
    emerald: {
        cardClassName: "border-emerald-100 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/30",
        titleClassName: "text-emerald-700 dark:text-emerald-200",
        mutedTextClassName: "text-slate-400",
        progressTrackClassName: "bg-emerald-200 dark:bg-emerald-800/40",
        progressBarClassName: "bg-emerald-600 dark:bg-emerald-400",
    },
    red: {
        cardClassName: "border-red-100 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/30",
        titleClassName: "text-red-700 dark:text-red-200",
        mutedTextClassName: "text-slate-400",
        progressTrackClassName: "bg-red-200 dark:bg-red-800/40",
        progressBarClassName: "bg-red-600 dark:bg-red-400",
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
