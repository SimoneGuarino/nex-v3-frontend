/**
 * BUG DI SCROLL NEL DETTAGLIO QUOTAZIONE (quotazione prodotti)
 *
 * Bug nella vista lista di "Quotazione Prodotti":
 * quando il numero di righe diventava alto, durante lo scroll le righe potevano
 * sparire, riapparire in ritardo oppure scomparire tornando verso l'alto.
 *
 * La causa era la virtualizzazione custom della lista, che in questo contesto
 * non era abbastanza affidabile: le righe hanno altezza variabile, possono
 * espandersi/collassarsi e contengono contenuti dinamici. Questo rendeva facile
 * perdere la sincronizzazione tra posizione reale dello scroll, altezza stimata
 * delle righe e finestra virtuale renderizzata.
 *
 * Per risolvere il problema in modo stabile, la virtualizzazione è stata rimossa
 * SOLO per la vista lista del dettaglio quotazione. Le righe vengono quindi
 * renderizzate tutte normalmente, privilegiando la correttezza dello scroll e
 * la stabilità della UI rispetto a un'ottimizzazione aggressiva.
 *
 * La virtualizzazione resta invece nella vista grid, dove il layout è più
 * prevedibile e il comportamento è stabile.
 */

import React, { memo, useEffect, useRef, useState } from "react";
import { FDBox } from "@nex/fd-ui";
import SkeletonLoader from "../../SkeletonLoader";
import { useMeasure } from "layouts/quotazioni/hook/useMeasure";
import { useVirtualWindow } from "layouts/quotazioni/hook/useVirtualWindow";
import type { CartProductDTO, ProductDoc, TextRequestCartDTO } from "layouts/quotazioni/types/qts_product";

export type ViewMode = "grid" | "list";

type Props = {
    items: ProductDoc[] | CartProductDTO[];
    view: ViewMode;

    // renderer
    renderCard: (item: ProductDoc, index: number) => React.ReactNode; // grid
    renderRow: (item: CartProductDTO | TextRequestCartDTO, index: number) => React.ReactNode; // list

    loading: boolean;

    // layout
    cardHeight?: number;   // grid card fixed height
    itemHeight?: number;   // list *collapsed* min height (es. 64–72)
    minColWidth?: number;
    gapX?: number;
    gapY?: number;
    overscan?: number;
    className?: string;

    scope: string;

    // infinite scroll
    onEndReached?: () => void;
    endReachedDisabled?: boolean;
    loadingMore?: boolean;
    endOffsetPx?: number;
    highlightedItemId: string[];
};

const DocumentsVirtualView: React.FC<Props> = ({
    items,
    view,
    renderCard,
    renderRow,
    loading,
    cardHeight = 160,
    itemHeight,          // default realistico per QuotationCard collapsed (64–72)
    minColWidth = 320,
    gapX = 16,
    gapY = 16,
    overscan = 4,
    className = "",
    scope,
    onEndReached,
    endReachedDisabled = false,
    loadingMore = false,
    endOffsetPx = 800,
    highlightedItemId,
}) => {
    const { ref: rootSizerRef, rect } = useMeasure<HTMLDivElement>(); // container size (vh/vw) :contentReference[oaicite:1]{index=1}
    const count = items.length;

    // In vista lista usiamo un ref dedicato al contenitore che realmente scrolla.
    // Questo evita desincronizzazioni tra scroll reale e logica del componente.
    const listScrollRef = useRef<HTMLDivElement | null>(null);
    // GRID virtualizer (immutato)
    const vGrid = useVirtualWindow({
        count,
        containerHeight: rect.height,
        containerWidth: rect.width,
        itemHeight: cardHeight,
        minColWidth,
        gapX,
        gapY,
        overscan,
    });

    const activeScrollRef = view === "grid" ? vGrid.scrollRef : listScrollRef;
    const hasUserScrolledRef = useRef(false);
    const [scrollTop, setScrollTop] = useState(0);
    const rafRef = useRef<number | null>(null);

    useEffect(() => {
        const sc = activeScrollRef.current;
        if (!sc) return;

        const onScroll = () => {
            if (rafRef.current != null) return;

            rafRef.current = requestAnimationFrame(() => {
                rafRef.current = null;
                setScrollTop(sc.scrollTop);

                if (sc.scrollTop > 0 && !hasUserScrolledRef.current) {
                    hasUserScrolledRef.current = true;
                }
            });
        };

        sc.addEventListener("scroll", onScroll, { passive: true });
        onScroll();

        return () => {
            sc.removeEventListener("scroll", onScroll);
            if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        };
    }, [activeScrollRef, view]);

    // SENTINEL per infinite scroll
    const endRef = useRef<HTMLDivElement | null>(null);
    const loadMoreLockRef = useRef(false);

    useEffect(() => {
        if (!onEndReached || endReachedDisabled) return;

        // Anche l'infinite scroll deve osservare il contenitore realmente scrollato.
        // Se leggiamo il ref sbagliato, la lista non capisce più quando siamo vicini
        // al fondo e il rendering virtuale può diventare incoerente.
        const sc = activeScrollRef.current;
        if (!sc) return;
        if (!hasUserScrolledRef.current) return;

        const remaining = sc.scrollHeight - (sc.scrollTop + sc.clientHeight);
        if (remaining > endOffsetPx) return;
        if (loadMoreLockRef.current) return;

        loadMoreLockRef.current = true;

        Promise.resolve(onEndReached()).finally(() => {
            requestAnimationFrame(() => {
                loadMoreLockRef.current = false;
            });
        });
    }, [activeScrollRef, endOffsetPx, endReachedDisabled, onEndReached, rect.height, rect.width, scrollTop]);

    useEffect(() => {
        // reset lock quando cambi tab/view
        loadMoreLockRef.current = false;
    }, [scope, view]);

    let listContent: React.ReactNode = null;
    if (view === "list") {
        const list = items as Array<CartProductDTO | TextRequestCartDTO>;

        listContent = (
            <div className="flex flex-col w-full p-0.5 gap-2">
                {/*
                 * Correzione bug scroll:
                 * per il dettaglio quotazione la vista lista non usa più
                 * la virtualizzazione. Le righe hanno altezza variabile,
                 * possono espandersi e cambiano spesso struttura visiva.
                 *
                 * In questo scenario la finestra virtuale causava sparizioni
                 * delle righe mentre si tornava verso l'alto con lo scroll.
                 * Qui privilegiamo quindi uno scroll stabile e prevedibile.
                 */}
                {list.map((it, globalIndex) => {
                    const key = (it as any)._id as string;
                    const highlighted = highlightedItemId.includes((it as any).product_id ?? (it as any)._id);

                    return (
                        <FDBox
                            key={key}
                            variant={it.kind === "TEXT_REQUEST" ? "ghost" : "gradient"}
                            className={`flex flex-col gap-2 ${highlighted ? "border-2 border-blue-300 dark:border-blue-300/40 !bg-blue-100 dark:!bg-blue-300/10" : ""}`}
                        >
                            {renderRow(it, globalIndex)}
                        </FDBox>
                    );
                })}

                {onEndReached && <div ref={endRef} style={{ height: 1 }} />}

                {onEndReached && loadingMore && (
                    <div className="w-full py-3 text-center text-xs text-neutral-500">
                        Carico altri documenti…
                    </div>
                )}
            </div>
        );
    }

    let gridContent: React.ReactNode = null;
    if (view === "grid") {
        const slice = items as ProductDoc[];

        gridContent = (
            <div className="flex flex-wrap p-0.5 w-full" style={{ rowGap: `${gapY}px`, columnGap: `${gapX}px` }}>
                {loading ? (
                    <SkeletonLoader count={16} />
                ) : (
                    slice.map((it, i) => (
                        <React.Fragment key={it._id}>
                            <FDBox
                                variant="gradient"
                                radius="2xl"
                                shadow="sm"
                                pad="md"
                                border
                                className="w-full md:w-[calc((100%-16px)/2)] xl:w-[calc((100%-64px)/4)] h-full flex flex-col dark:bg-neutral-800"
                                style={{ height: cardHeight }}
                                role="option"
                                onClick={() => { }}
                            >
                                {renderCard(it, i)}
                            </FDBox>
                        </React.Fragment>
                    ))
                )}

                {onEndReached && (
                    <>
                        <div ref={endRef} style={{ height: 1 }} />
                        {loadingMore && (
                            <div className="w-full py-3 text-center text-xs text-neutral-500">
                                Carico altri documenti...
                            </div>
                        )}
                    </>
                )}
            </div>
        );
    }

    return (
        <div ref={activeScrollRef} className={`relative w-full h-full overflow-auto ${className}`}>
            <div ref={rootSizerRef} className="relative w-full h-full">
                {view === "grid" ? gridContent : listContent}
            </div>
        </div>
    );
};

export default memo(DocumentsVirtualView);