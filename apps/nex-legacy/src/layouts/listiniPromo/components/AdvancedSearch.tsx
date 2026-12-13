// src/layouts/listiniPromo/components/AdvancedSearch.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { FDSearchPanel, type SearchItem } from "@nex/fd-ui";
import { fetchPromoSearch, type PromoSearchResultItem } from "../fetchdatas/promos/searchData";
import type { PromoPeriod } from "../fetchdatas/promos/detailsData";
import {
    fetchWarehouseSearch,
    type WarehouseSearchFilters,
    type WarehouseSearchProduct,
} from "../fetchdatas/promos/warehouseData";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Props = {
    open: boolean; //true se la modale/pannello ricerca è aperto
    // MODIFICA: aggiunto mode per usare lo stesso componente sia in PROMO che in WAREHOUSE.
    mode?: "PROMO" | "WAREHOUSE";
    promoCode: string | null; //promo selezionata (necessaria per la search BE in PROMO)
    from?: string;
    to?: string;
    period: PromoPeriod | null; //periodo attivo (necessario per la search BE in PROMO)
    // MODIFICA: aggiunti i filtri base warehouse per mantenere il contesto della ricerca magazzino.
    warehouseBaseFilters?: WarehouseSearchFilters;
    onlyAvailable?: boolean; // Filtro disponibilità realmente applicato ai risultati correnti.
    onClose: () => void; //callback chiusura pannello
    onProductPicked: (data: {
        productCode: string; //codice prodotto selezionato
        label: string; //label mostrata nel chip/filtro (es: "12345 - Nome")
        codiceListino?: string; //eventuale listino (non usato ora, ma previsto)
    }) => void; //callback selezione prodotto
};

// MODIFICA: tipo unificato per supportare risultati da due endpoint diversi.
type SearchResultItem =
    | (PromoSearchResultItem & { _source: "PROMO" })
    | (WarehouseSearchProduct & { _source: "WAREHOUSE" });

// MODIFICA: payload normalizzato per il pannello di ricerca (stesso formato per PROMO/WAREHOUSE).
type NormalizedSearchPayload = {
    productCode: string;
    denominazioneUscita: string;
    descrizioneArticolo: string;
    listiniLabels: string[];
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * AdvancedSearch (ListiniPromo):
 * pannello di ricerca mirata prodotti.
 *
 * Comportamento:
 * - PROMO: invariato rispetto allo storico (usa /products/promo/search con promoCode+period);
 * - WAREHOUSE: nuova estensione minima (usa /products/promo/warehouse/search).
 */
const AdvancedSearch: React.FC<Props> = ({
    open,
    mode = "PROMO",
    promoCode,
    period,
    from,
    to,
    warehouseBaseFilters,
    onlyAvailable,
    onClose,
    onProductPicked,
}) => {
    const searchAbortController = useRef<AbortController | null>(null); //abort controller per interrompere la fetch ricerca

    const [searchQuery, setSearchQuery] = useState(""); //query digitata dall'utente
    // MODIFICA: ora lo stato risultati supporta sia promo che warehouse.
    const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]); //risultati grezzi BE
    const [searchLoading, setSearchLoading] = useState(false); //loading ricerca
    const [searchRecent, setSearchRecent] = useState<string[]>([]); //recenti gestite dal FDSearchPanel

    // quando chiudo, resetto lo stato della ricerca
    useEffect(() => {
        if (!open) {
            setSearchQuery(""); //reset query
            setSearchResults([]); //reset risultati
        }
    }, [open]);

    // chiamata BE per la ricerca mirata
    useEffect(() => {
        if (!open) return;

        // INVARIATO (PROMO): serve sia promoCode che period per poter chiamare il BE promo.
        if (mode === "PROMO" && (!promoCode || !period)) {
            setSearchResults([]); //senza contesto, svuoto risultati
            return;
        }

        const q = searchQuery.trim();
        if (!q) {
            setSearchResults([]); //se query vuota, niente risultati
            return;
        }

        setSearchLoading(true); //start loading

        // abort ricerca precedente
        searchAbortController.current?.abort();
        searchAbortController.current = new AbortController();

        // MODIFICA: manteniamo il flusso PROMO com'è e aggiungiamo il ramo WAREHOUSE.
        const runSearch = async () => {
            if (mode === "PROMO") {
                // INVARIATO: fetch ricerca prodotto nella promo.
                const res = await fetchPromoSearch({
                  abortController: searchAbortController,
                  promoCode: promoCode as string,
                  period: period as PromoPeriod,
                  from,
                  to,
                  q,
                  limit: 50,
                  offset: 0,
                  onlyAvailable, // Mantiene la ricerca mirata coerente con la lista visualizzata.
                });

                setSearchResults((res.items ?? []).map((item) => ({ ...item, _source: "PROMO" })));
                return;
            }

            // MODIFICA (WAREHOUSE): estensione semplice.
            // 1) Prima tentiamo ricerca per descrizione (più naturale per testo libero).
            // 2) Se non torna risultati, facciamo fallback su productCode.
            const baseFilters: WarehouseSearchFilters = {
                ...(warehouseBaseFilters ?? {}),
                // Manteniamo il contesto tassonomico/promo se presente,
                // ma azzeriamo il criterio specifico che stiamo cercando qui.
                description: undefined,
                productCode: undefined,
            };

            const byDescription = await fetchWarehouseSearch({
                abortController: searchAbortController,
                filters: {
                    ...baseFilters,
                    description: q,
                },
                limit: 50,
                offset: 0,
            });

            let warehouseItems = byDescription.items ?? [];

            if (warehouseItems.length === 0) {
                const byProductCode = await fetchWarehouseSearch({
                    abortController: searchAbortController,
                    filters: {
                        ...baseFilters,
                        productCode: q,
                    },
                    limit: 50,
                    offset: 0,
                });
                warehouseItems = byProductCode.items ?? [];
            }

            setSearchResults(warehouseItems.map((item) => ({ ...item, _source: "WAREHOUSE" })));
        };

        runSearch()
            .catch((err: any) => {
                if (err?.name === "AbortError") return; //abort intenzionale
                console.error("[ListiniPromo] errore ricerca mirata", err);
            })
            .finally(() => {
                setSearchLoading(false); //stop loading
            });

        // cleanup
        return () => {
            searchAbortController.current?.abort();
        };
    }, [open, searchQuery, promoCode, period, from, to, mode, warehouseBaseFilters, onlyAvailable]);

    // mapping risultati -> SearchItem per FDSearchPanel
    // MODIFICA: deduplica per productCode sia per PROMO sia per WAREHOUSE.
    const searchItems: SearchItem<NormalizedSearchPayload>[] = useMemo(() => {
        const byProduct = new Map<string, NormalizedSearchPayload>();

        for (const r of searchResults) {
            const existing = byProduct.get(r.productCode);

            // MODIFICA: costruiamo labels listino in base alla sorgente.
            const listiniLabels =
                r._source === "PROMO"
                    ? [[r.codiceListino, r.descrizioneListino].filter(Boolean).join(" - ")].filter(Boolean)
                    : (r.listini ?? [])
                        .map((l) => [l.codiceListino, l.descrizioneListino].filter(Boolean).join(" - "))
                        .filter(Boolean);

            if (!existing) {
                byProduct.set(r.productCode, {
                    productCode: r.productCode,
                    denominazioneUscita: r.denominazioneUscita,
                    descrizioneArticolo: r.descrizioneArticolo,
                    listiniLabels,
                });
                continue;
            }

            // MODIFICA: merge dei listini mantenendo valori distinti.
            const merged = Array.from(new Set([...(existing.listiniLabels ?? []), ...listiniLabels]));
            byProduct.set(r.productCode, {
                ...existing,
                listiniLabels: merged,
            });
        }

        return Array.from(byProduct.values()).map((item) => ({
            id: item.productCode,
            title: `${item.productCode} - ${item.denominazioneUscita}`,
            subtitle: [
                item.descrizioneArticolo,
                item.listiniLabels.length > 0 ? `Listini: ${item.listiniLabels.join(" • ")}` : undefined,
            ]
                .filter(Boolean)
                .join(" • "),
            payload: item,
        }));
    }, [searchResults]);

    // MODIFICA: placeholder dinamico per modalità PROMO/WAREHOUSE.
    const placeholder =
        mode === "WAREHOUSE"
            ? "Cerca un prodotto in interrogazione magazzino..."
            : !period
                ? "Seleziona prima un periodo..."
                : !promoCode
                    ? "Seleziona prima una promozione..."
                    : "Cerca un prodotto nella promozione...";

    return (
        <FDSearchPanel<NormalizedSearchPayload>
            open={open}
            onClose={onClose}
            query={searchQuery}
            onQueryChange={setSearchQuery}
            items={searchItems}
            onSelect={(item) => {
                const p = item.payload!;
                const label = `${p.productCode} - ${p.denominazioneUscita}`;

                // passiamo solo il prodotto,
                // i listini verranno gestiti dopo tramite filtri
                onProductPicked({
                    productCode: p.productCode,
                    label,
                });
            }}
            placeholder={placeholder}
            highlight
            loading={searchLoading}
            recentSearch={{
                enabled: true,
                // MODIFICA: storico separato tra PROMO e WAREHOUSE.
                cookieName:
                    mode === "WAREHOUSE"
                        ? "fd_listiniPromo_recent_products_warehouse"
                        : "fd_listiniPromo_recent_products",
                limit: 10,
            }}
            customRecent={searchRecent}
            setCustomRecent={setSearchRecent}
            emptyLabel="Inizia a digitare per cercare un prodotto..."
            emptyNoResultsLabel="Nessun prodotto trovato per questa ricerca."
        />
    );
};

export default AdvancedSearch;
