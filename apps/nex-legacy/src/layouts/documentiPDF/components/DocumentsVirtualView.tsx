// src\layouts\documentiPDF\components\DocumentsVirtualView.tsx
// Lo stato dello scroll vive nel relativo hook; qui servono solo effetti, memo e riferimenti stabili.
import React, { memo, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
// internal components
import type { DocumentItemMapped } from '../types';
import { useMeasure } from '../hooks/useMeasure';
import { useVirtualWindow } from '../hooks/useVirtualWindow';

export type ViewMode = 'grid' | 'list';

type Props = {
    items: DocumentItemMapped[];
    view: ViewMode;

    // renderer
    renderCard: (item: DocumentItemMapped, index: number) => React.ReactNode;
    renderRow: (item: DocumentItemMapped, index: number) => React.ReactNode;

    // layout
    cardHeight?: number;
    itemHeight?: number;
    minColWidth?: number;
    gapX?: number;
    gapY?: number;
    overscan?: number;
    className?: string;

    // grouping (coerente con l'ordine in `items`)
    groupCounts?: number[];
    groupLabels?: string[];

    // tab attivo; la paginazione remota vive solo su "all"
    scope: string;

    // infinite scroll:
    // trigger comune a grid/list basato sulla distanza dal fondo del contenitore.
    onEndReached?: () => void | Promise<void>;
    endReachedDisabled?: boolean;
    // `hasMore` arriva dalla paginazione: `true` indica altre pagine, `false` indica la fine certa dei documenti.
    hasMore?: boolean;
    loadingMore?: boolean;
    endOffsetPx?: number;
};

const ROW_H_HEADER = 40; // altezza header piatto (non sticky)

/**
 * Strategia stile "Virtuoso":
 * - dentro la lista virtualizzata: solo elementi "piatti" (header + item fissi), no sticky
 * - un solo floating header sticky sopra la lista, che mostra il label del gruppo corrente
 * - infinite scroll comune a grid e list, attivato quando la distanza dal fondo
 *   del contenitore scende sotto `endOffsetPx`
 *
 * Note chiave:
 * 1) in GRID i groupStartPx sono calcolati a righe usando v.cols, cardHeight e gapY:
 *    il floating header cambia label esattamente al confine reale del gruppo.
 * 2) l'overlay e visibile solo dopo aver superato l'header piatto del gruppo corrente,
 *    evitando il doppio header in cima.
 * 3) il load more usa un lock locale e un reset coordinato su scope/view/count
 *    per evitare burst di richieste quando si resta vicini al fondo.
 */

const DocumentsVirtualView: React.FC<Props> = ({
    items,
    view,
    renderCard,
    renderRow,
    cardHeight = 160,
    itemHeight = 68,
    minColWidth = 320,
    gapX = 16,
    gapY = 16,
    overscan = 4,
    className = '',
    groupCounts,
    groupLabels,
    scope,
    onEndReached,
    endReachedDisabled = false,
    // Leggiamo lo stato della paginazione per distinguere una pausa di caricamento dalla fine reale dell'elenco.
    hasMore,
    loadingMore = false,
    endOffsetPx,
}) => {
    // Misuriamo la viewport con la scrollbar, non il contenuto che cambia durante la virtualizzazione.
    const { ref: setMeasuredViewportRef, rect } = useMeasure<HTMLDivElement>();
    const count = items.length;
    const isGrouped = !!(groupCounts && groupCounts.length);

    // Lock del load more:
    // evita richieste duplicate mentre il fondo resta entro la soglia di prefetch.
    const lockRef = useRef(false);

    // === Virtual window ===
    // Un solo virtualizer gestisce entrambe le modalita; cambia solo il layout.
    const v = useVirtualWindow({
        mode: view === 'grid' ? 'grid' : 'list',
        count,
        containerHeight: rect.height,
        itemHeight: view === 'grid' ? cardHeight : itemHeight,
        containerWidth: rect.width,
        minColWidth,
        gapX,
        gapY,
        overscan,
    });

    // Assegniamo lo stesso nodo sia al misuratore sia al virtualizzatore, evitando due contenitori discordanti.
    const setScrollViewportRef = React.useCallback((node: HTMLDivElement | null) => {
        // Il virtualizzatore usa questo riferimento per leggere la posizione della barra.
        v.scrollRef.current = node;
        // Il misuratore usa lo stesso riferimento per leggere solo larghezza e altezza visibili.
        setMeasuredViewportRef(node);
    }, [setMeasuredViewportRef, v.scrollRef]);

    // Tutti i calcoli locali usano lo stesso scrollTop già limitato a un aggiornamento per frame.
    const scrollTop = v.scrollTop;

    // === Prefix: indice del primo item per gruppo ===
    const itemIndexBase = useMemo(() => {
        if (!isGrouped) return null;
        const base: number[] = new Array(groupCounts!.length);
        let acc = 0;
        for (let i = 0; i < groupCounts!.length; i++) {
            base[i] = acc;
            acc += groupCounts![i];
        }
        return base;
    }, [isGrouped, groupCounts]);

    // Gli indici iniziali calcolati sopra bastano anche alla Grid e sostituiscono il vecchio secondo conteggio cumulativo.
    // GRID: calcolo groupStartPx in righe.
    // Ogni gruppo occupa: header + N righe di card + gap verticale.
    const groupStartPxGrid = useMemo(() => {
        if (!isGrouped) return null;
        const cols = Math.max(1, v.cols || 1);
        const starts: number[] = new Array(groupCounts!.length);
        let acc = 0;
        for (let i = 0; i < groupCounts!.length; i++) {
            starts[i] = acc;
            const rows = Math.ceil(groupCounts![i] / cols);
            // Header + tutte le righe del gruppo i.
            acc += ROW_H_HEADER + (rows > 0 ? (rows * cardHeight + rows * gapY) : 0);
        }
        return starts;
    }, [isGrouped, groupCounts, v.cols, cardHeight, gapY]);

    // LIST: calcolo groupStartPx a pixel.
    // Qui ogni riga ha altezza fissa, quindi basta header + itemHeight * count.
    const groupStartPxList = useMemo(() => {
        if (!isGrouped) return null;
        const starts: number[] = new Array(groupCounts!.length);
        let acc = 0;
        for (let i = 0; i < groupCounts!.length; i++) {
            starts[i] = acc;
            acc += ROW_H_HEADER + groupCounts![i] * itemHeight;
        }
        return starts;
    }, [isGrouped, groupCounts, itemHeight]);

    const groupStartPx = view === 'grid' ? groupStartPxGrid : groupStartPxList;

    // Calcoliamo l'header flottante direttamente dallo scroll, senza effetti che causano render intermedi.
    const floatingHeader = useMemo(() => {
        // Senza gruppi non esiste alcun header da mostrare sopra la lista.
        if (!isGrouped || !groupStartPx?.length) return { activeGroup: 0, pushY: 0, visible: false };
        // Partiamo dal primo gruppo e cerchiamo l'ultimo che inizia prima della posizione corrente.
        let activeGroup = 0;
        // La ricerca binaria evita di attraversare tutti i gruppi a ogni movimento della rotella.
        let low = 0;
        // L'ultimo indice disponibile delimita la parte alta della ricerca.
        let high = groupStartPx.length - 1;
        // Continuiamo finché rimane almeno un gruppo da controllare.
        while (low <= high) {
            // Controlliamo il gruppo centrale per dimezzare ogni volta l'intervallo.
            const middle = (low + high) >> 1;
            // Un gruppo già superato può essere quello attualmente visibile.
            if (groupStartPx[middle] <= scrollTop) {
                // Memorizziamo il candidato più vicino alla posizione corrente.
                activeGroup = middle;
                // Cerchiamo un eventuale gruppo successivo ancora più vicino.
                low = middle + 1;
            } else {
                // Se il gruppo è più in basso dello scroll, continuiamo nella metà precedente.
                high = middle - 1;
            }
        }
        // Il prossimo header serve a spingere gradualmente fuori quello corrente.
        const nextStart = groupStartPx[activeGroup + 1] ?? Number.POSITIVE_INFINITY;
        // La distanza diventa negativa soltanto durante la sovrapposizione tra i due header.
        const distanceFromNextHeader = nextStart - (scrollTop + ROW_H_HEADER);
        // Arrotondiamo il movimento per evitare tremolii dovuti ai mezzi pixel.
        const pushY = Math.round(Math.min(0, distanceFromNextHeader));
        // L'header flottante compare soltanto dopo che il primo header normale è stato superato.
        const visible = scrollTop >= ROW_H_HEADER;
        // Restituiamo insieme tutti i valori derivati dalla stessa fotografia dello scroll.
        return { activeGroup, pushY, visible };
    }, [isGrouped, groupStartPx, scrollTop]);

    // === Infinite scroll ===
    // Nessun sentinel: il trigger parte quando il fondo del contenitore entra
    // nella soglia di prefetch `(endOffsetPx ?? 800)`.
    useEffect(() => {
        if (scope !== 'all' || !onEndReached || endReachedDisabled) return;

        const sc = v.scrollRef.current;
        if (!sc) return;

        // Quanto spazio manca tra il viewport bottom e il contenuto totale.
        const remaining = sc.scrollHeight - (sc.scrollTop + sc.clientHeight);
        if (remaining > (endOffsetPx ?? 800)) return;

        if (lockRef.current) return;
        lockRef.current = true;

        Promise.resolve(onEndReached()).finally(() => {
            requestAnimationFrame(() => {
                lockRef.current = false;
            });
        });
    }, [scrollTop, count, rect.height, rect.width, scope, onEndReached, endReachedDisabled, endOffsetPx, v.scrollRef]);

    // Se cambiano view/scope/count, il prossimo passaggio vicino al fondo deve poter ritentare il load more.
    useEffect(() => {
        lockRef.current = false;
    }, [scope, view, count]);

    // L'altezza della Grid raggruppata dipende solo dai dati e dalle colonne, mai dalla posizione dello scroll.
    const groupedGridHeight = useMemo(() => {
        // Senza gruppi il normale virtualizzatore possiede già l'altezza totale corretta.
        if (!isGrouped || !groupCounts?.length || !groupStartPxGrid?.length) return 0;
        // L'ultimo gruppo permette di ricavare la fine esatta dell'intero contenuto.
        const lastGroupIndex = groupCounts.length - 1;
        // Ogni gruppo ricomincia da una nuova riga dopo il proprio titolo.
        const lastGroupRows = Math.ceil(groupCounts[lastGroupIndex] / Math.max(1, v.cols));
        // Manteniamo anche il gap finale previsto dal calcolo degli inizi dei gruppi.
        return groupStartPxGrid[lastGroupIndex] + ROW_H_HEADER + lastGroupRows * (cardHeight + gapY);
    }, [isGrouped, groupCounts, groupStartPxGrid, v.cols, cardHeight, gapY]);

    // Feedback di coda condiviso: se stiamo paginando in "all", il messaggio compare
    // sia in list sia in grid.
    const showLoadMoreFeedback = scope === 'all' && loadingMore;
    // Mostriamo la fine solo nel tab paginato "Tutti", quando il backend conferma che non esistono altre pagine.
    // Nascondiamo il messaggio durante un caricamento e quando non è presente alcun documento da mostrare.
    const showEndFeedback = scope === 'all' && hasMore === false && !loadingMore && count > 0;

    // ------------------------------------------------------------------
    // RENDER LIST
    // ------------------------------------------------------------------
    let listContent: React.ReactNode = null;
    if (view === 'list') {
        if (isGrouped && groupStartPxList && itemIndexBase) {
            // Finestra pixel-based: oltre alla virtualizzazione a item fissi
            // dobbiamo tenere conto anche degli header di gruppo.
            const totalHeightPx =
                groupCounts!.length * ROW_H_HEADER +
                (itemIndexBase[itemIndexBase.length - 1] + groupCounts![groupCounts!.length - 1]) * itemHeight;

            const overPx = overscan * itemHeight + ROW_H_HEADER;
            const winStart = Math.max(0, scrollTop - overPx);
            const winEnd = Math.min(totalHeightPx, scrollTop + rect.height + overPx);

            const nodes: React.ReactNode[] = [];
            let renderedTop = Number.POSITIVE_INFINITY;
            let renderedBottom = 0;

            // Primo gruppo visibile (binary search su groupStartPxList).
            let gi = 0;
            {
                let lo = 0;
                let hi = groupCounts!.length - 1;
                while (lo <= hi) {
                    const mid = (lo + hi) >> 1;
                    if (groupStartPxList[mid] <= winStart) {
                        gi = mid;
                        lo = mid + 1;
                    } else {
                        hi = mid - 1;
                    }
                }
            }

            for (; gi < groupCounts!.length; gi++) {
                const gStart = groupStartPxList[gi];
                if (gStart > winEnd) break;

                // Header piatto del gruppo.
                if (gStart + ROW_H_HEADER > winStart) {
                    renderedTop = Math.min(renderedTop, gStart);
                    renderedBottom = Math.max(renderedBottom, gStart + ROW_H_HEADER);
                    nodes.push(
                        <div
                            key={`h-${gi}`}
                            className="w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300"
                            style={{ height: ROW_H_HEADER }}
                        >
                            {groupLabels?.[gi] ?? ''}
                        </div>
                    );
                }

                // Item visibili del gruppo corrente.
                const base = itemIndexBase[gi];
                const itemsStartY = gStart + ROW_H_HEADER;
                const lastY = gStart + ROW_H_HEADER + groupCounts![gi] * itemHeight;
                if (itemsStartY > winEnd) break;

                const first = Math.max(0, Math.floor((winStart - itemsStartY) / itemHeight));
                const last = Math.min(groupCounts![gi], Math.ceil((winEnd - itemsStartY) / itemHeight));

                for (let j = first; j < last; j++) {
                    const idx = base + j;
                    const y = itemsStartY + j * itemHeight;
                    renderedTop = Math.min(renderedTop, y);
                    renderedBottom = Math.max(renderedBottom, Math.min(lastY, y + itemHeight));
                    nodes.push(
                        <div key={items[idx].id} style={{ height: itemHeight }} className="px-2">
                            {renderRow(items[idx], idx)}
                        </div>
                    );
                }
            }

            const paddingTopPx = Math.max(0, renderedTop === Number.POSITIVE_INFINITY ? 0 : renderedTop);
            const paddingBottomPx = Math.max(0, totalHeightPx - renderedBottom);

            listContent = (
                <>
                    <div style={{ height: paddingTopPx }} />
                    <div>{nodes}</div>
                    <div style={{ height: paddingBottomPx }} />
                    {showLoadMoreFeedback && (
                        <div className="w-full py-3 text-center text-xs text-neutral-500">
                            {/* Stesso feedback del grid: nessuna differenza di UX tra le due viste. */}
                            Carico altri documenti...
                        </div>
                    )}
                </>
            );
        } else {
            // LIST flat: delega la slice direttamente al virtualizer.
            const slice = items.slice(v.startIndex, v.endIndex);
            listContent = (
                <>
                    <div style={{ height: v.paddingTop }} />
                    <div className="flex flex-col w-full p-0.5">
                        {slice.map((it, i) => {
                            const index = v.startIndex + i;
                            return (
                                <div key={it.id} style={{ height: itemHeight }} className="px-2">
                                    {renderRow(it, index)}
                                </div>
                            );
                        })}
                    </div>
                    <div style={{ height: v.paddingBottom }} />
                    {showLoadMoreFeedback && (
                        <div className="w-full py-3 text-center text-xs text-neutral-500">
                            Carico altri documenti...
                        </div>
                    )}
                </>
            );
        }
    }

    // ------------------------------------------------------------------
    // RENDER GRID
    // ------------------------------------------------------------------
    let gridContent: React.ReactNode = null;
    if (view === 'grid') {
        // La Grid raggruppata usa coordinate assolute per non cambiare altezza durante lo scroll.
        if (isGrouped && groupCounts && groupStartPxGrid && itemIndexBase) {
            // L'overscan mantiene già pronte alcune righe sopra e sotto la parte visibile.
            const gridOverscanPx = overscan * (cardHeight + gapY) + ROW_H_HEADER;
            // Il limite superiore non può mai diventare negativo.
            const gridWindowStart = Math.max(0, scrollTop - gridOverscanPx);
            // Il limite inferiore non può superare l'altezza totale e stabile della Grid.
            const gridWindowEnd = Math.min(groupedGridHeight, scrollTop + rect.height + gridOverscanPx);
            // Raccogliamo soltanto header e righe che intersecano la finestra estesa.
            const groupedGridNodes: React.ReactNode[] = [];

            // Ogni gruppo conserva sempre le stesse coordinate, anche quando non è renderizzato.
            for (let groupIndex = 0; groupIndex < groupCounts.length; groupIndex++) {
                // Questa coordinata è calcolata una volta dai dati e non dipende dallo scroll corrente.
                const groupTop = groupStartPxGrid[groupIndex];
                // Il numero di righe riparte per ciascun gruppo, come avviene visivamente dopo un titolo.
                const groupRows = Math.ceil(groupCounts[groupIndex] / Math.max(1, v.cols));
                // La fine del gruppo permette di saltare subito quelli completamente fuori schermo.
                const groupBottom = groupTop + ROW_H_HEADER + groupRows * (cardHeight + gapY);
                // I gruppi terminati prima dell'overscan non hanno nodi utili da creare.
                if (groupBottom < gridWindowStart) continue;
                // I gruppi successivi sono ordinati più in basso, quindi possiamo terminare la scansione.
                if (groupTop > gridWindowEnd) break;

                // Il titolo normale viene creato solo quando è vicino alla viewport.
                if (groupTop + ROW_H_HEADER >= gridWindowStart) {
                    // L'header è assoluto e quindi non aggiunge o sottrae spazio durante lo scroll.
                    groupedGridNodes.push(
                        <div
                            // La chiave identifica stabilmente il titolo del gruppo.
                            key={`grid-header-${groupIndex}`}
                            // Il titolo occupa tutta la larghezza disponibile sopra le relative card.
                            className="absolute left-0 w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300"
                            // Top e altezza coincidono esattamente con quelli usati nei calcoli virtuali.
                            style={{ top: groupTop, height: ROW_H_HEADER }}
                        >
                            {/* Mostriamo la stessa etichetta usata dall'header flottante. */}
                            {groupLabels?.[groupIndex] ?? ''}
                        </div>
                    );
                }

                // La prima riga parte subito sotto il titolo del gruppo.
                const rowsTop = groupTop + ROW_H_HEADER;
                // Limitiamo l'indice iniziale alle righe realmente appartenenti al gruppo.
                const firstVisibleRow = Math.max(0, Math.floor((gridWindowStart - rowsTop) / (cardHeight + gapY)));
                // Includiamo l'ultima riga che interseca l'overscan, senza oltrepassare il gruppo.
                const lastVisibleRow = Math.min(groupRows, Math.ceil((gridWindowEnd - rowsTop) / (cardHeight + gapY)));

                // Renderizziamo una riga completa alla volta per mantenere colonne e spazi sempre coerenti.
                for (let rowIndex = firstVisibleRow; rowIndex < lastVisibleRow; rowIndex++) {
                    // L'indice globale collega la posizione virtuale all'elemento corretto dell'array piatto.
                    const rowStartIndex = itemIndexBase[groupIndex] + rowIndex * v.cols;
                    // L'ultima riga può contenere meno card del numero massimo di colonne.
                    const rowItems = items.slice(rowStartIndex, Math.min(rowStartIndex + v.cols, itemIndexBase[groupIndex] + groupCounts[groupIndex]));
                    // Ogni riga possiede una coordinata verticale immutabile.
                    const rowTop = rowsTop + rowIndex * (cardHeight + gapY);

                    // La riga assoluta preserva l'altezza totale senza padding che cambiano durante il movimento.
                    groupedGridNodes.push(
                        <div
                            // Gruppo e indice riga formano una chiave stabile anche quando arrivano nuovi documenti.
                            key={`grid-row-${groupIndex}-${rowIndex}`}
                            // Flex viene usato solo all'interno della riga e non decide più quante righe esistono.
                            className="absolute left-0 flex w-full"
                            // Posizione, altezza e gap corrispondono ai valori usati dal virtualizzatore.
                            style={{ top: rowTop, height: cardHeight, columnGap: `${gapX}px` }}
                        >
                            {/* Ogni card riceve la propria identità e il proprio indice globale. */}
                            {rowItems.map((item, columnIndex) => {
                                // L'indice globale rimane corretto anche nell'ultima riga incompleta.
                                const globalIndex = rowStartIndex + columnIndex;
                                // La card usa la stessa divisione in colonne adottata per calcolare le righe.
                                return (
                                    <div
                                        // L'id del documento impedisce a React di scambiare contenuti tra box diversi.
                                        key={item.id}
                                        // La card non può restringersi quando la riga viene aggiornata.
                                        className="shrink-0"
                                        // La larghezza sottrae tutti i gap prima di dividere lo spazio disponibile.
                                        style={{ width: `calc((100% - ${(v.cols - 1) * gapX}px) / ${v.cols})`, height: cardHeight }}
                                    >
                                        {/* Il renderer riceve sempre il documento associato a questa posizione stabile. */}
                                        {renderCard(item, globalIndex)}
                                    </div>
                                );
                            })}
                        </div>
                    );
                }
            }

            // Lo spacer conserva sempre la stessa altezza mentre cambiano soltanto i nodi al suo interno.
            gridContent = (
                <>
                    {/* Questo elemento rappresenta l'intera Grid e impedisce alla scrollbar di accorciarsi o allungarsi durante lo scroll. */}
                    <div className="relative w-full" style={{ height: groupedGridHeight }}>
                        {/* I nodi visibili vengono posizionati senza influenzare l'altezza dello spacer. */}
                        {groupedGridNodes}
                    </div>
                    {/* Il feedback viene aggiunto soltanto sotto l'altezza stabile dei documenti già caricati. */}
                    {showLoadMoreFeedback && <div className="w-full py-3 text-center text-xs text-neutral-500">Carico altri documenti...</div>}
                </>
            );
        } else {
            // La Grid senza gruppi può continuare a usare la finestra lineare del virtualizzatore.
            const slice = items.slice(v.startIndex, v.endIndex);
            // Il padding superiore rappresenta tutte le righe non montate sopra la finestra corrente.
            gridContent = (
                <>
                    {/* Questo spazio rimane coerente con la prima riga virtuale renderizzata. */}
                    <div style={{ height: v.paddingTop }} />
                    {/* Flex dispone le card usando lo stesso numero di colonne calcolato dal virtualizzatore. */}
                    <div className="flex flex-wrap w-full" style={{ rowGap: `${gapY}px`, columnGap: `${gapX}px` }}>
                        {/* Renderizziamo soltanto i documenti compresi nella finestra corrente. */}
                        {slice.map((item, sliceIndex) => {
                            // Sommiamo l'inizio della finestra per ottenere l'indice reale del documento.
                            const globalIndex = v.startIndex + sliceIndex;
                            // Ogni box mantiene una chiave legata al documento, non alla posizione visiva riciclata.
                            return (
                                <div
                                    // L'id stabile evita che titoli e anteprime vengano associati al box sbagliato.
                                    key={item.id}
                                    // Impediamo a Flex di modificare la larghezza calcolata.
                                    className="shrink-0"
                                    // Altezza e larghezza corrispondono esattamente ai calcoli della finestra virtuale.
                                    style={{ width: `calc((100% - ${(v.cols - 1) * gapX}px) / ${v.cols})`, height: cardHeight }}
                                >
                                    {/* Il renderer riceve il documento e il suo indice globale corretto. */}
                                    {renderCard(item, globalIndex)}
                                </div>
                            );
                        })}
                    </div>
                    {/* Questo spazio rappresenta tutte le righe non montate sotto la finestra corrente. */}
                    <div style={{ height: v.paddingBottom }} />
                    {/* Durante la paginazione rendiamo esplicito che il fondo non è ancora definitivo. */}
                    {showLoadMoreFeedback && <div className="w-full py-3 text-center text-xs text-neutral-500">Carico altri documenti...</div>}
                </>
            );
        }
    }

    // ------------------------------------------------------------------
    // Sanity checks
    // ------------------------------------------------------------------
    if (import.meta.env.MODE !== 'production' && isGrouped && groupCounts && items) {
        const sum = groupCounts.reduce((a, b) => a + b, 0);
        if (sum !== items.length) {
            console.warn('[DocumentsVirtualView] groupCounts sum != items.length', { sum, items: items.length });
        }
        if (groupLabels && groupLabels.length !== groupCounts.length) {
            console.warn('[DocumentsVirtualView] groupLabels length != groupCounts length', { labels: groupLabels.length, groups: groupCounts.length });
        }
    }

    // ------------------------------------------------------------------
    // Render finale
    // ------------------------------------------------------------------
    return (
        // Questo è l'unico contenitore con altezza stabile e l'unico proprietario dello scroll.
        <div
            // Lo stesso nodo continua a essere condiviso tra misura e gestione dello scroll.
            ref={setScrollViewportRef}
            // Altezza e overflow restano confinati alla viewport disponibile della pagina.
            className={`relative w-full h-full min-h-0 overflow-auto overscroll-contain ${className}`}
            // Disattiviamo la correzione automatica del browser perché la posizione è già gestita dal virtualizzatore.
            style={{ overflowAnchor: 'none' }}
        >
            {/* Floating header unico. Resta nascosto quando e visibile l'header piatto corrente. */}
            {isGrouped && groupLabels && groupStartPx && (
                // Il wrapper ha altezza zero: mostrare o nascondere l'overlay non sposta mai le card sottostanti.
                <div className="pointer-events-none sticky top-0 z-1 h-0 overflow-visible">
                    <AnimatePresence initial={false}>
                        {floatingHeader.visible && (
                            <motion.div
                                // Re-animate quando cambia gruppo attivo.
                                key={floatingHeader.activeGroup}
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                                // Anche il contenuto dell'overlay è assoluto e non può modificare l'altezza della lista.
                                className="absolute left-0 top-0 w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 bg-white/80 dark:bg-neutral-900/80"
                                style={{
                                    height: ROW_H_HEADER,
                                    // Push liscio, gia arrotondato a intero.
                                    transform: `translate3d(0, ${floatingHeader.pushY}px, 0)`,
                                }}
                            >
                                {groupLabels[floatingHeader.activeGroup] ?? ''}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* Contenuto virtualizzato: solo elementi piatti, nessun secondo sticky interno. */}
            {/* Il contenuto può crescere liberamente, ma non viene più usato per misurare la viewport. */}
            <div className="relative w-full min-h-full">
                {view === 'grid' ? gridContent : listContent}
                {/* Questa condizione evita di confondere il fondo momentaneo di un batch con la fine definitiva dell'elenco. */}
                {showEndFeedback && (
                    // Il messaggio resta dentro il contenitore scrollabile, subito dopo l'ultimo documento disponibile.
                    <p className="w-full py-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
                        Hai raggiunto la fine dei documenti.
                    </p>
                )}
            </div>
        </div>
    );
};

export default memo(DocumentsVirtualView);
