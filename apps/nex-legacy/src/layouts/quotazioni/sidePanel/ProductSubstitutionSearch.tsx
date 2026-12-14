import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FDBox } from "@nex/fd-ui";
import { MdDone } from "react-icons/md";
import { FiChevronRight } from "react-icons/fi";
import { CartProductDTO } from "../types/qts_product";


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const MdDoneIcon = MdDone as React.FC<{ className?: string }>;
const FiChevronRightIcon = FiChevronRight as React.FC<{ className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
export type SubstitutionSearchMode = "COMMERCIAL_SUGGESTION" | "BUYER_COUNTERPROPOSAL";

type SubstitutionResultView = {
    id: string;
    title: string;
    subtitle?: string;
    code?: string;
    priceLabel?: string;
    badge?: string;
    thumbnailUrl?: string;
};

export type ProductSubstitutionSearchProps<T = CartProductDTO> = {
    /** Apertura / chiusura della modalità sostituzione */
    open: boolean;
    onClose: () => void;

    mode?: SubstitutionSearchMode;

    /** Dati del prodotto originale (quello da sostituire) */
    baseProductTitle?: string;
    baseProductMeta?: string;

    /** Stato di ricerca (useDetailsQuotation) */
    query: string;
    onQueryChange: (value: string) => void;
    results: CartProductDTO[];
    loading: { [key: string]: boolean | Map<string, boolean> };

    /** Mapping da risultato grezzo → dati per la UI */
    mapResultToView: (item: CartProductDTO) => SubstitutionResultView;

    /** Azione quando scegli un prodotto come controproposta */
    onSelectProduct: (item: CartProductDTO) => void;
    /** Apre la scheda prodotto del risultato selezionato */
    onOpenProductDetails?: (item: CartProductDTO) => void;
    /** Lista degli id selezionati */
    selectedIds: string[];
    /**
     * Se true il pulsante "Chiudi ricerca" resta disabilitato.
     * Utile durante alcuni step tour per guidare il flusso.
     */
    closeDisabled?: boolean;
    /**
     * Se true blocca tutta l'interazione del pannello ricerca.
     */
    lockInteractions?: boolean;
};

function useIsMobile(breakpoint = 768) {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const mql = window.matchMedia(`(max-width: ${breakpoint}px)`);
        const update = (event: MediaQueryListEvent | MediaQueryList) => {
            // @ts-expect-error compat
            const matches = "matches" in event ? event.matches : event.matches;
            setIsMobile(!!matches);
        };

        update(mql);
        // @ts-ignore vecchi browser
        mql.addEventListener ? mql.addEventListener("change", update) : mql.addListener(update);
        return () => {
            // @ts-ignore vecchi browser
            mql.removeEventListener ? mql.removeEventListener("change", update) : mql.removeListener(update);
        };
    }, [breakpoint]);

    return isMobile;
}


// ——————————————————————————————————————————————————————————
// COMPONENT
// ——————————————————————————————————————————————————————————
export function ProductSubstitutionSearch<T>({
    open,
    onClose,
    mode = "BUYER_COUNTERPROPOSAL",
    baseProductTitle,
    baseProductMeta,
    query,
    onQueryChange,
    results,
    loading,
    mapResultToView,
    selectedIds,
    onSelectProduct,
    onOpenProductDetails,
    closeDisabled = false,
    lockInteractions = false,
}: ProductSubstitutionSearchProps<T>) {
    const isMobile = useIsMobile();

    const panelTitle = mode === "COMMERCIAL_SUGGESTION" ? "Suggerisci alternativa commerciale" : "Proponi prodotto in sostituzione";
    const panelDescription = mode === "COMMERCIAL_SUGGESTION"
        ? "Seleziona i prodotti che il commerciale desidera proporre come alternativa in BOZZA."
        : "Seleziona il prodotto che il buyer desidera usare come controproposta.";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onQueryChange(e.target.value);
    };

    const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
        };
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ x: 32, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 32, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 26 }}
                    className="flex-1 h-full min-w-0"
                    onKeyDown={handleKeyDown}
                    role="group"
                    aria-label={panelTitle}
                >
                    <FDBox
                        data-tour="quotazioni-product-sost-2"
                        radius={isMobile ? "lg" : "2xl"}
                        pad="lg"
                        shadow="xl"
                        variant="gradient"
                        border
                        className="relative flex h-full flex-col nex-op-neg-translucent border nex-op-border nex-op-neg-search-shadow backdrop-blur-xl"
                    >
                        {lockInteractions && (
                            /**
                             * Overlay lock tour:
                             * in alcuni step il popover deve solo "mostrare"
                             * il pannello senza permettere click sugli elementi.
                             */
                            <div
                                aria-hidden="true"
                                style={{ position: "absolute", inset: 0, zIndex: 25, pointerEvents: "auto" }}
                                onClickCapture={(e) => e.stopPropagation()}
                            />
                        )}
                        {/* HEADER */}
                        <div className="flex items-start justify-between gap-3 pb-3 border-b nex-op-border">
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] nex-op-muted">
                                    {panelTitle}
                                </p>
                                <p className="mt-1 text-sm font-medium nex-op-text line-clamp-2">
                                    {baseProductTitle ?? panelDescription}
                                </p>
                                {baseProductMeta && (
                                    <p className="mt-0.5 text-[11px] nex-op-muted truncate">
                                        {baseProductMeta}
                                    </p>
                                )}
                            </div>

                            <button
                                data-tour="quotazioni-product-sost-close"
                                type="button"
                                onClick={() => {
                                    /**
                                     * Guard tour:
                                     * durante gli step guidati evitiamo la chiusura anticipata
                                     * del pannello ricerca.
                                     */
                                    if (closeDisabled) return;
                                    onClose();
                                }}
                                disabled={closeDisabled}
                                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium cursor-pointer nex-op-panel-subtle nex-op-hover nex-op-secondary border nex-op-border transition"
                            >
                                <span className="h-1.5 w-1.5 rounded-full nex-op-neg-neutral-dot" />
                                <span>Chiudi ricerca</span>
                            </button>
                        </div>

                        {/* SEARCH INPUT */}
                        <div className="mt-3">
                            <div
                                className="flex items-center gap-2 rounded-xl border nex-op-border nex-op-panel-subtle px-3 py-2 nex-op-neg-focus focus-within:ring-2 transition"
                            >
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full nex-op-panel-translucent nex-op-muted shadow-sm">
                                    <span className="block h-2.5 w-2.5 rounded-full border nex-op-panel-border-strong border-t-transparent" />
                                </span>
                                <input
                                    type="text"
                                    /**
                                     * Input controllato:
                                     * nel tour vogliamo mostrare subito la query precompilata.
                                     */
                                    value={query ?? ""}
                                    onChange={handleChange}
                                    placeholder="Cerca tra i prodotti disponibili…"
                                    className="flex-1 bg-transparent outline-none text-[13px] nex-op-text nex-op-neg-placeholder"
                                />
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[11px] nex-op-muted">
                                <span>
                                    {loading.search_replace_products as boolean
                                        ? "Ricerca in corso…"
                                        : results.length
                                            ? `${results.length} risultati trovati`
                                            : query
                                                ? "Nessun risultato per questa ricerca"
                                                : "Inizia a digitare per cercare"}
                                </span>
                            </div>
                        </div>

                        {/* BODY: LISTA + DETTAGLIO */}
                        <div className="mt-4 flex flex-col flex-[1.6] min-w-0 min-h-0">
                            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 pb-2">
                                    {!loading.search_replace_products as boolean ? results.map((item: CartProductDTO) => {
                                        const view = mapResultToView(item);
                                        const isSelected = selectedIds.includes(view.id);
                                        const canOpenDetails = typeof onOpenProductDetails === "function";
                                        const _loading = !!(loading.agents_alternatives as Map<string, boolean>).get(item._id);

                                        return (
                                            <div
                                                key={view.id}
                                                data-tour={
                                                    /**
                                                     * Ancora dedicata al prodotto fake:
                                                     * serve al tour per guidare il click su
                                                     * un solo risultato controllato.
                                                     */
                                                    view.id === "__tour_substitution_product__"
                                                        ? "quotazioni-product-sost-fixed-item"
                                                        : undefined
                                                }
                                                onClick={() => {
                                                    !_loading && onSelectProduct(item)
                                                }}
                                                role="button"
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (e.target !== e.currentTarget) return;
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        !_loading && onSelectProduct(item);
                                                    }
                                                }}
                                                className={` group flex flex-col items-stretch rounded-2xl border nex-op-border cursor-pointer px-3 py-3 nex-op-neg-result-hover transition-colors text-left relative ${isSelected
                                                        ? "nex-op-neg-selected"
                                                        : "nex-op-panel-translucent "}
                                                    `}
                                            >
                                                {/* Overlay di loading per l'intera card quando si sta assegnando come alternativa (solo per commercial suggestion) */}
                                                {_loading && (
                                                    <div className="absolute inset-0 nex-op-panel-translucent flex items-center justify-center rounded-2xl">
                                                        <span className={`inline-flex items-center justify-center animate-spin h-4 w-4 border-2 border-t-transparent nex-op-panel-border-strong rounded-full`} />
                                                    </div>
                                                )}

                                                {isSelected && (
                                                    <MdDoneIcon className="absolute top-2 left-2 nex-op-neg-accent-text" />
                                                )}
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-xl nex-op-panel-surface shadow-inner flex items-center justify-center overflow-hidden">
                                                        {view.thumbnailUrl ? (
                                                            <img
                                                                src={view.thumbnailUrl}
                                                                alt={view.title}
                                                                className="h-full w-full object-contain"
                                                            />
                                                        ) : (
                                                            <span className="text-[11px] nex-op-muted">
                                                                IMG
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p data-tooltip-id="general-quotations-tooltip" data-tooltip-content={view.title}
                                                            className="text-xs font-medium nex-op-text line-clamp-2">
                                                            {view.title}
                                                        </p>
                                                        {view.subtitle && (
                                                            <p className="mt-0.5 text-[11px] nex-op-muted truncate">
                                                                {view.subtitle}
                                                            </p>
                                                        )}
                                                        {(view.code || view.badge) && (
                                                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                                                {view.code && (
                                                                    <span className="rounded-full nex-op-panel-subtle text-[10px] nex-op-secondary px-2 py-0.5">
                                                                        {view.code}
                                                                    </span>
                                                                )}
                                                                {view.badge && (
                                                                    <span className="rounded-full nex-op-panel-warning-bg text-[10px] nex-op-warning px-2 py-0.5">
                                                                        {view.badge}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {(view.priceLabel || canOpenDetails) && (
                                                    <div className="mt-2 flex items-center justify-between gap-2">
                                                        {view.priceLabel ? (
                                                            <p className="text-xs font-semibold nex-op-text">
                                                                {view.priceLabel}
                                                            </p>
                                                        ) : (
                                                            <span />
                                                        )}

                                                        {canOpenDetails && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    onOpenProductDetails?.(item);
                                                                }}
                                                                className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[10px] nex-op-panel-subtle border nex-op-border nex-op-secondary nex-op-hover transition"
                                                            >
                                                                <span>Dettagli</span>
                                                                <FiChevronRightIcon className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    }) : (
                                        /** Skeleton per il caricamento */
                                        Array.from({ length: 9 }).map((_, index) => (
                                            <div
                                                key={index}
                                                className="animate-pulse flex flex-col items-stretch rounded-2xl border nex-op-border px-3 py-3"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-xl nex-op-skeleton shadow-inner" />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="h-4 w-3/4 rounded nex-op-skeleton mb-1.5" />
                                                        <div className="h-3 w-1/2 rounded nex-op-skeleton" />
                                                        <div className="mt-2 h-3 w-1/4 rounded nex-op-skeleton" />
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </FDBox>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
