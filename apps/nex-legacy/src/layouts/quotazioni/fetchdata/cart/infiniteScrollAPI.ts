/**
 * Adapter di ricerca/paginazione prodotti usato dal modulo Quotazioni.
 *
 * Fa parte delle ottimizzazioni trasversali introdotte con l'architettura NEX V3: ricerca e caricamento vengono
 * eseguiti incrementalmente, rispettando abort/cursor/offset, per evitare dataset completi in memoria e mantenere
 * reattiva la ricerca sia per aggiunta al carrello sia per selezione di prodotti in controproposta.
 */

// src/layouts/quotazioni/agents/fetchdata/cart/infiniteScrollAPI.ts
import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import {
    type ProductsListResponseDTO,
} from "layouts/quotazioni/types/products_list";

/* tipologie locali */
type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export interface InfiniteScrollProps {
    quotationId: string;
    ofs: number; // offset assoluto (multipli di 50)
    abortController: AbortLike;
}

/**
 * Carica una pagina (50 elementi) dalla rotta:
 * GET /quotations/:id/products-list?ofs=<ofs>
 * NOTE: non tocca alcun loader globale, lascia gestire al caller.
 */
/**
 * Recupera una pagina di prodotti rispettando filtri e cancellation.
 * Le risposte vengono concatenate dal controller solo se appartengono alla query corrente, prevenendo race tra ricerche rapide.
 */
export async function InfiniteScrollAPI({
    quotationId,
    ofs,
    abortController,
}: InfiniteScrollProps): Promise<ProductsListResponseDTO> {

    if (!(typeof quotationId === "string" && /^[0-9a-fA-F]{24}$/.test(quotationId))) {
        throw new Error("id quotazione non valido.");
    };

    const base = import.meta.env.VITE_API_PRODUCTS;

    const url = new URL(`${base}quotations/${quotationId}/products-list`);
    url.searchParams.set("ofs", String(Math.max(0, ofs | 0)));


    // non toccare loadStatus qui: lasciamo la tabella montata
    const res = await FetchData<ProductsListResponseDTO>(
        url.toString(),
        "GET",
        null,
        abortController
    );

    if (!res?.success || !Array.isArray(res?.data)) {
        throw new Error("risposta non valida dal server durante il recupero prodotti.");
    }
    return res;
}