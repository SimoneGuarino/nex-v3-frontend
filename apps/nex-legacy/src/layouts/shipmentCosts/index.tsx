import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import TopBar from "./components/TopBar";
import MatchedTable from "./components/tables/MatchedTable";
import ThirdCard from "./components/kpis/ThirdCard";
import { memo, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import OrphanUnmatchedTable from "./components/tables/OrphanUnmatchedTable";
import SupplierUnmatchedTable from "./components/tables/SupplierUnmatchedTable";
import { CAPS } from "authz/caps";
import { useAuthz } from "authz/useAuthz";
import FirstCard from "./components/kpis/FirstCard";
import SecondCard from "./components/kpis/SecondCard";
// Il factory di reset mantiene sincronizzati campi visibili e risultati realmente filtrati.
import { createShipmentCostsFilterReset, DEFAULT_SHIPMENT_COSTS_FILTERS, ShipmentCostsFilters } from "./filters";
import { Tooltip } from "react-tooltip";
import { useShipmentCostsDownloads } from "./hooks/useShipmentCostsDownloads";
import { useTableOptionsMenuState } from "./hooks/useTableOptionsMenuState";
import TableOptionsMenu from "./components/menus/TableOptionsMenu";
import type { ShipmentCostsTab, ShipmentCostsUnmatchedType } from "./types/ui";
import { SHIPMENT_CONTAINED_REGION_STYLE, SHIPMENT_CONTENT_VISIBILITY_STYLE } from "./helpers/performance";
import { useSectionTour } from "tour/useSectionTour";
import { useTour } from "tour/TourProvider";
import { Role } from "tour/types";
import { useUserContext } from "context/UserContext";
import LockInteractions from "tour/components/LockInteractions";
import PhaseOneSummaryCard from "./components/kpis/PhaseOneSummaryCard";
// La funzione interpreta la feature flag frontend della Fase 2 in modo restrittivo.
import {
    getMatchedOriginPresentation,
    normalizeReadOnlyAs400Money,
    resolveManualCompletionMongoId,
} from "./helpers/manualCompletion";
import { isInternalAssociationBlocked, isInternalMonetaryCompletionBlocked } from "./helpers/internalWarnings";
// Il tipo della risposta consente di trasferire alla tabella la riconciliazione già aggiornata dal backend.
import type { ManualMonetaryCompletionResponse } from "./fetchdata/manualMonetaryCompletion";
// Il tipo della riga descrive i dati che possono essere aggiornati localmente nella tabella Matched.
import type { MatchedShippingCostItem } from "./fetchdata/matchedData";
import { FDButton } from "@nex/fd-ui";
import { MdGridView, MdViewAgenda } from "react-icons/md";

/**
 * permesso "admin" della pagina.
 * con questo permesso si possono vedere i dati di tutti i commerciali, visualizzare
 * la lista degli orphan unmatch (quelli che arrivano da report fornitore ma che
 * non hanno trovato match con AS400), estrapolare i dati divisi per commerciale,
 * effettuare associazzioni manuali
 */
const cap = CAPS.SHIPMENT_ADVANCED_AGENT_RESUME;

type ShipmentOptionsMenuRow = {
    // _id identifica la riconciliazione selezionata.
    _id?: unknown;
    // reconciliationId supporta eventuali read model che espongono un alias esplicito.
    reconciliationId?: unknown;
    orderNumber?: unknown;
    supplier?: string | null;
    unmatchedType?: unknown;
    warnings?: unknown;
    // manualMatch completa la classificazione delle origini legacy prive del warning esplicito.
    manualMatch?: unknown;
    // version alimenta il controllo ottimistico backend.
    version?: unknown;
    // competenceMonth viene presentato nel riepilogo non modificabile.
    competenceMonth?: unknown;
    // nolo resta un valore AS400 in sola lettura.
    nolo?: unknown;
    // ttras resta un valore AS400 in sola lettura.
    ttras?: unknown;
    // real precompila la correzione quando la riga proviene dalla tabella Matched.
    real?: unknown;
    // manualCompletion contiene l'ultima motivazione salvata nell'audit della compilazione monetaria.
    manualCompletion?: { reason?: unknown } | null;
};

type ShipmentOptionsMenuContext = {
    matched: boolean;
    unmatchedType?: ShipmentCostsUnmatchedType;
    associationDisabled?: boolean;
    monetaryCompletionDisabled?: boolean;
    // reconciliationId viene catturato insieme alla riga per evitare selezioni incoerenti.
    reconciliationId?: string;
    // reconciliationVersion rappresenta la versione letta prima dell'apertura.
    reconciliationVersion?: number;
    // competenceMonth completa il riepilogo del form monetario.
    competenceMonth?: string | null;
    // nolo conserva il valore AS400 visualizzato.
    nolo?: number | null;
    // ttras conserva il valore AS400 usato nella preview.
    ttras?: number | null;
    // real conserva il costo corrente da mostrare durante una correzione Matched.
    real?: number | null;
    // reason conserva l'ultima motivazione per riproporla quando la modifica viene riaperta.
    reason?: string;
};

export type TabKey = "ORDINE" | "REPORT" | "CLIENTE";

export type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";

const ShipmentKpiGrid = memo(function ShipmentKpiGrid({
    tab,
    extended,
    filters,
    hasCap,
    setExtended,
    commercialsOpen,
    setCommercialsOpen,
    statisticsRevision,
    phaseOneSummaryExpanded,
    setPhaseOneSummaryExpanded,
}: {
    tab: ShipmentCostsTab;
    extended: boolean;
    filters: ShipmentCostsFilters;
    hasCap: boolean;
    setExtended: (extended: boolean) => void;
    commercialsOpen: boolean
    setCommercialsOpen: (commercialsOpen: boolean) => void
    statisticsRevision: number;
    phaseOneSummaryExpanded: boolean;
    setPhaseOneSummaryExpanded: (isExpanded: boolean) => void;
}) {
    return (
        <div
            className="grid grid-cols-1 gap-1 w-full lg:grid-cols-2"
            style={SHIPMENT_CONTAINED_REGION_STYLE}
        >
            <PhaseOneSummaryCard
                filters={filters}
                refreshRevision={statisticsRevision}
                isExpanded={phaseOneSummaryExpanded}
                setIsExpanded={setPhaseOneSummaryExpanded}
            />
            <SecondCard extended={extended} filters={filters} refreshRevision={statisticsRevision} />
            {/* Agente e cliente restano montati per conservare i dati, ma sono visibili soltanto nella vista Matched. */}
            <div className={tab === "MATCHED" ? "contents" : "hidden"} aria-hidden={tab !== "MATCHED"}>
                <FirstCard extended={extended} filters={filters} refreshRevision={statisticsRevision} hasCap={hasCap} commercialsOpen={commercialsOpen} setCommercialsOpen={setCommercialsOpen} />
                <ThirdCard extended={extended} setExtended={setExtended} filters={filters} refreshRevision={statisticsRevision} />
            </div>
        </div>
    );
});

const ShipmentRowsRegion = memo(function ShipmentRowsRegion({
    tab,
    filters,
    hasCap,
    onOpenMatchedOptionsMenu,
    onOpenOrphanOptionsMenu,
    onOpenSupplierOptionsMenu,
    lockInteractions,
    statisticsRevision,
    matchedRowUpdate,
    unmatchedRowRemoval,
    unmatchedLayout,
    setUnmatchedLayout,
}: {
    tab: ShipmentCostsTab;
    filters: ShipmentCostsFilters;
    hasCap: boolean;
    onOpenMatchedOptionsMenu: (row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => void;
    onOpenOrphanOptionsMenu: (row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => void;
    onOpenSupplierOptionsMenu: (row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => void;
    lockInteractions: boolean;
    statisticsRevision: number;
    // matchedRowUpdate trasporta una sola modifica già confermata senza invalidare la pagina corrente.
    matchedRowUpdate?: { sequence: number; reconciliationId: string; reconciliation: MatchedShippingCostItem } | null;
    // unmatchedRowRemoval rimuove dalla lista locale l'ordine appena completato senza ricaricarla.
    unmatchedRowRemoval?: { sequence: number; reconciliationId: string } | null;
    unmatchedLayout: "grid" | "column";
    setUnmatchedLayout: (layout: any) => void;
}) {
    return (
        <>
            {/* La tabella Matched resta montata: il cambio tab non azzera righe, ordinamento o paginazione. */}
            <div className={tab === "MATCHED" ? "block" : "hidden"} aria-hidden={tab !== "MATCHED"} style={SHIPMENT_CONTENT_VISIBILITY_STYLE}>
                {/* La tabella riceve separatamente il refresh strutturale e l'aggiornamento puntuale di una riga. */}
                <MatchedTable filters={filters} refreshRevision={statisticsRevision} rowUpdate={matchedRowUpdate} hasCap={hasCap} onOpenOptionsMenu={onOpenMatchedOptionsMenu} lockInteractions={lockInteractions} />
            </div>
            {/* Le due fonti restano accessibili in entrambi i layout; la vista a colonna mette gli ordini AS400 per primi. */}
            {tab === "UNMATCHED" && (
                <div className="flex w-full flex-col gap-2">
                    <div className={`grid w-full grid-cols-1 items-start gap-2 ${hasCap && unmatchedLayout === "grid" ? "min-[1800px]:grid-cols-12" : ""}`}>
                        <div className={`min-w-0 ${hasCap && unmatchedLayout === "grid" ? "min-[1800px]:order-2 min-[1800px]:col-span-8" : ""}`}>
                            <SupplierUnmatchedTable filters={filters} hasCap={hasCap} onOpenOptionsMenu={onOpenSupplierOptionsMenu} lockInteractions={lockInteractions} rowRemoval={unmatchedRowRemoval} />
                        </div>
                        {hasCap && (
                            <div className={`min-w-0 ${unmatchedLayout === "grid" ? "min-[1800px]:order-1 min-[1800px]:col-span-4" : ""}`}>
                                <OrphanUnmatchedTable filters={filters} hasCap={hasCap} onOpenOptionsMenu={onOpenOrphanOptionsMenu} lockInteractions={lockInteractions} />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
});

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function ShipmentCosts() {
    const [userContext] = useUserContext();
    const [tab, setTab] = useState<ShipmentCostsTab>("MATCHED");//state per cambiare TAB
    const [extended, setExtended] = useState(true); //state per collassare i grafici nei pannelli KPI
    const [phaseOneSummaryExpanded, setPhaseOneSummaryExpanded] = useState(false); //state accordion riepilogo AS400
    const [draftFilters, setDraftFilters] = useState<ShipmentCostsFilters>(DEFAULT_SHIPMENT_COSTS_FILTERS);//state di preimpostazione filtri
    const [appliedFilters, setAppliedFilters] = useState<ShipmentCostsFilters>(DEFAULT_SHIPMENT_COSTS_FILTERS);//state di applicazione filtri
    const [commercialsOpen, setCommercialsOpen] = useState(false); //state per aprire la lista nel report per commerciali
    const { hasCap, isReady } = useAuthz();
    const canAccessAgentResume = hasCap(cap); //boolean che determina se l'utente ha o meno il PEX cap
    // La modalità monetaria richiede contemporaneamente capability dedicata e flag build-time.
    const canCompleteManualMonetary = hasCap(CAPS.SHIPMENT_MANUAL_MONETARY_COMPLETE);
    const { openMenu, setOpenMenu, closeMenu, menuBtnRef, orderNumber, setOrderNumber, carrier, openForRow } =
        useTableOptionsMenuState();
    const [optionsMenuContext, setOptionsMenuContext] = useState<ShipmentOptionsMenuContext>({ matched: true });
    // La revisione KPI mantiene aggiornati i riepiloghi senza obbligare la tabella a svuotare le righe visibili.
    const [statisticsRevision, setStatisticsRevision] = useState(0);
    // La revisione tabella viene usata soltanto quando cambia l'insieme delle righe, per esempio dopo un nuovo match.
    const [matchedTableRevision, setMatchedTableRevision] = useState(0);
    // matchedRowUpdate conserva l'ultima riconciliazione corretta per sostituire una sola riga in memoria.
    const [matchedRowUpdate, setMatchedRowUpdate] = useState<{ sequence: number; reconciliationId: string; reconciliation: MatchedShippingCostItem } | null>(null);
    // unmatchedRowRemoval conserva l'ultimo ordine completato da eliminare localmente dalla tabella interna.
    const [unmatchedRowRemoval, setUnmatchedRowRemoval] = useState<{ sequence: number; reconciliationId: string } | null>(null);
    const deferredAppliedFilters = useDeferredValue(appliedFilters);
    const [openDetails, setOpenDetails] = useState<boolean>(false); //state di apertura del dialog di details
    const [detailTab, setDetailTab] = useState<TabKey>("ORDINE");
    const [openFilter, setOpenFilter] = useState(false); //state apertura filtersmenu
    const [openAssociationPanel, setOpenAssociationPanel] = useState<boolean>(false); //state per aprire la sideshell di associazione manuale
    const [openPreviewPanel, setOpenPreviewPanel] = useState<boolean>(false); //state per aprire la sub sideshell di anteprima match
    const [openLayout, setOpenLayout] = useState(false); //state apertura filtersmenu
    // La scelta del layout resta locale alla sezione e non rimonta le tabelle quando cambia.
    const [unmatchedLayout, setUnmatchedLayout] = useState<"grid" | "column">("grid");

    // Durante il tour conserviamo la riga corriere sorgente per poter ricostruire il flusso anche tornando indietro dagli step AS400.
    const orphanTourSourceRef = useRef<{ row: ShipmentOptionsMenuRow; anchor: HTMLButtonElement } | null>(null);
    const {
        downloadingAgentList,
        downloadingMatchedTable,
        // Lo stato AS400 aggiorna la voce dedicata nel menu Download.
        downloadingInternalUnmatchedTable,
        // Lo stato orphan aggiorna la voce protetta Righe fornitore.
        downloadingOrphanUnmatchedTable,
        handleDownloadAgentList,
        handleDownloadMatchedTable,
        // Il callback scarica tutti gli ordini interni coerenti con i filtri applicati.
        handleDownloadInternalUnmatchedTable,
        // Il callback scarica le righe fornitore senza applicare filtri non disponibili nel dominio orphan.
        handleDownloadOrphanUnmatchedTable,
    } = useShipmentCostsDownloads({
        appliedFilters: deferredAppliedFilters,
        canAccessAgentResume,
    });

    const handleResetFilters = useCallback(() => {
        // Prima della correzione veniva azzerata soltanto la bozza: i campi risultavano vuoti ma le query restavano filtrate.
        const resetFilters = createShipmentCostsFilterReset();
        // La bozza viene aggiornata subito per dare un riscontro immediato nei controlli del menu.
        setDraftFilters(resetFilters.draftFilters);
        // Anche i filtri applicati devono tornare ai valori iniziali nello stesso gesto dell'utente.
        startTransition(() => {
            // Questo aggiornamento provoca il reload di KPI, tabelle e download senza richiedere un secondo click su Applica.
            setAppliedFilters(resetFilters.appliedFilters);
        });
    }, []);

    const handleApplyFilters = useCallback(() => {
        startTransition(() => {
            setAppliedFilters({ ...draftFilters });
        });
    }, [draftFilters]);

    const handleSetExtended = useCallback((nextExtended: boolean) => {
        startTransition(() => {
            setExtended(nextExtended);
        });
    }, []);

    const handleOpenOptionsMenu = useCallback((
        row: ShipmentOptionsMenuRow,
        anchor: HTMLButtonElement,
        context: ShipmentOptionsMenuContext,
    ) => {
        // I dati del form vengono fotografati al momento del click sulla riga.
        setOptionsMenuContext({
            // Il contesto chiamante conserva tipo e disponibilità della modalità storica.
            ...context,
            // Il path accetta soltanto l'ObjectId MongoDB e non il reconciliationId business della pipeline.
            reconciliationId: resolveManualCompletionMongoId(row),
            // Le riconciliazioni legacy senza versione partono correttamente da zero.
            reconciliationVersion: Number.isInteger(Number(row.version)) ? Number(row.version) : 0,
            // Il mese viene normalizzato senza inventare un periodo.
            competenceMonth: row.competenceMonth == null ? null : String(row.competenceMonth),
            // NOLO conserva anche lo zero autentico, ma non trasforma un valore assente in zero.
            nolo: normalizeReadOnlyAs400Money(row.nolo),
            // TTRAS segue la stessa distinzione perché alimenta anche la preview non autorevole.
            ttras: normalizeReadOnlyAs400Money(row.ttras),
            // REAL viene normalizzato con la stessa regola per precompilare soltanto valori realmente presenti.
            real: normalizeReadOnlyAs400Money(row.real),
            // Una motivazione assente resta vuota, mentre l'ultimo testo salvato viene mostrato senza inventare contenuti.
            reason: typeof row.manualCompletion?.reason === "string" ? row.manualCompletion.reason : "",
        });
        openForRow(row, anchor);
    }, [openForRow]);

    const handleOpenMatchedOptionsMenu = useCallback((row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => {
        // La presentazione condivisa evita di duplicare le regole che distinguono le tre origini Matched.
        const origin = getMatchedOriginPresentation(row.warnings, row.manualMatch).origin;
        // Il requisito abilita automatici e compilazioni monetarie, lasciando invariata l'associazione manuale tra righe.
        const monetaryCompletionDisabled = origin === "ROW_ASSOCIATION";
        // Il contesto Matched apre direttamente la stessa modale monetaria con i valori correnti.
        handleOpenOptionsMenu(row, anchor, { matched: true, monetaryCompletionDisabled });
    }, [handleOpenOptionsMenu]);

    /** Aggiorna soltanto le viste che non possono essere riallineate con la risposta ricevuta.*/
    const handleShipmentDataChanged = useCallback((response?: ManualMonetaryCompletionResponse, changedExistingMatched = false) => {
        // I KPI sono dati aggregati e devono essere ricalcolati dal backend dopo qualunque variazione monetaria.
        setStatisticsRevision((current) => current + 1);
        // Una riga già presente può essere aggiornata direttamente usando il read model restituito dal salvataggio.
        if (changedExistingMatched && response && optionsMenuContext.reconciliationId) {
            // La sequenza distingue salvataggi successivi e l'id individua con precisione la riga da sostituire.
            setMatchedRowUpdate((current) => ({
                // Il contatore cresce localmente senza introdurre un secondo stato dedicato.
                sequence: (current?.sequence ?? 0) + 1,
                // L'id fotografato all'apertura evita di aggiornare per errore un'altra riconciliazione.
                reconciliationId: optionsMenuContext.reconciliationId as string,
                // L'audit restituito separatamente viene unito alla riga per rendere subito disponibile l'ultima motivazione.
                reconciliation: {
                    // La riconciliazione contiene i valori definitivi, inclusi versione e differenza ricalcolata.
                    ...(response.reconciliation as MatchedShippingCostItem),
                    // manualCompletion sostituisce l'audit precedente anche quando la nuova motivazione è nulla.
                    manualCompletion: response.manualCompletion,
                },
            }));
        } else {
            // Un ordine proveniente da Unmatched cambia l'insieme dei Matched e ne richiede una nuova prima pagina nascosta.
            setMatchedTableRevision((current) => current + 1);
        }
        // La risposta è presente soltanto nella compilazione monetaria, mentre il tipo interno identifica la tabella da aggiornare.
        const completedInternalUnmatched = Boolean(response && !changedExistingMatched && optionsMenuContext.unmatchedType === "interno" && optionsMenuContext.reconciliationId);
        if (completedInternalUnmatched) {
            // L'evento elimina in memoria l'ordine concluso e lascia l'utente nella tabella Unmatched.
            setUnmatchedRowRemoval((current) => ({
                // La sequenza rende ogni salvataggio un evento distinto anche qualora l'id venisse riutilizzato.
                sequence: (current?.sequence ?? 0) + 1,
                // L'id proviene dalla riga selezionata e consente una rimozione precisa.
                reconciliationId: optionsMenuContext.reconciliationId as string,
            }));
        } else {
            // Correzioni Matched e associazioni tradizionali conservano il comportamento di navigazione esistente.
            setTab("MATCHED");
        }
        // Il contesto contiene l'id immutabile della riga selezionata al momento dell'apertura.
    }, [optionsMenuContext.reconciliationId, optionsMenuContext.unmatchedType]);

    const handleOpenOrphanOptionsMenu = useCallback((row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => {
        orphanTourSourceRef.current = { row, anchor };
        handleOpenOptionsMenu(row, anchor, { matched: false, unmatchedType: "fornitore" });
    }, [handleOpenOptionsMenu]);

    const handleOpenSupplierOptionsMenu = useCallback((row: ShipmentOptionsMenuRow, anchor: HTMLButtonElement) => {
        // Le policy server-side decidono se associazione e REAL manuale sono realmente applicabili.
        const associationDisabled = isInternalAssociationBlocked(row.unmatchedType, row.warnings);
        const monetaryCompletionDisabled = isInternalMonetaryCompletionBlocked(row.unmatchedType, row.warnings);
        handleOpenOptionsMenu(row, anchor, {
            matched: false,
            unmatchedType: "interno",
            associationDisabled,
            monetaryCompletionDisabled,
        });
    }, [handleOpenOptionsMenu]);

    const tooltipStyle = useMemo(() => ({
        maxWidth: "15vw",
        minWidth: 150,
        fontSize: "0.87rem",
        textAlign: "center" as const,
        zIndex: 999999,
        pointerEvents: "none" as const,
    }), []);

    // La finestra commerciali appartiene al KPI agente e non deve restare aperta fuori dalla vista Matched.
    useEffect(() => {
        if (tab !== "MATCHED" && commercialsOpen) {
            setCommercialsOpen(false);
        }
    }, [commercialsOpen, tab]);

    const { isOpen, index: tourIndex } = useTour();
    //funzione per ignorare la chiusura dei menu contestuali durante il tour    
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!isOpen) return false;
        // se chiudo da codice (no reason) → NON bloccare
        if (!reason) return false;
        // durante il tour: ignora solo click fuori ed ESC
        return (
            reason === "backdropClick" ||
            reason === "clickAway" ||
            reason === "escapeKeyDown" ||
            reason === "itemClick"
        );
    };

    type ShipmentTourAction = (currStep?: number, skip?: (to: number) => void, requestedFromBack?: boolean) => void;
    // La mappa esplicita evita che lo spread condizionale renda opzionali le callback agli occhi di TypeScript.
    const advancedMonetaryTourActions: Record<number, ShipmentTourAction> = canCompleteManualMonetary ? {
        51: () => { setOpenMenu(false); setOpenAssociationPanel(false) },
        52: () => { setOpenMenu(true); setOpenAssociationPanel(false) },
        53: () => { setOpenMenu(false); setOpenAssociationPanel(true) },
        54: () => { setOpenMenu(false); setOpenAssociationPanel(true) },
        55: () => { setOpenMenu(false); setOpenAssociationPanel(false) },
    } : {};
    const baseMonetaryTourActions: Record<number, ShipmentTourAction> = canCompleteManualMonetary ? {
        31: () => { setOpenMenu(false); setOpenAssociationPanel(false) },
        32: () => { setOpenMenu(true); setOpenAssociationPanel(false) },
        33: () => { setOpenMenu(false); setOpenAssociationPanel(true) },
        35: () => { setOpenMenu(false); setOpenAssociationPanel(false) },
    } : {};

    const lockInteractions = (isOpen && hasCap(CAPS.SHIPMENT_ADVANCED_AGENT_RESUME)) ? (
        tourIndex === 1 ||
        (tourIndex > 2 && tourIndex < 9) ||
        tourIndex === 11 ||
        (tourIndex > 12 && tourIndex < 16) ||
        (tourIndex > 16 && tourIndex < 20) ||
        (tourIndex > 20 && tourIndex < 23) ||
        (tourIndex > 24 && tourIndex < 27) ||
        tourIndex === 28 ||
        (tourIndex > 29 && tourIndex < 32) ||
        (tourIndex > 29 && tourIndex < 32) ||
        (tourIndex > 34 && tourIndex < 37) ||
        (tourIndex > 39 && tourIndex < 45) ||
        tourIndex === 46 ||
        (tourIndex > 47 && tourIndex < 50) ||
        (canCompleteManualMonetary && tourIndex === 54)
    ) : (isOpen && !hasCap(CAPS.SHIPMENT_ADVANCED_AGENT_RESUME)) ? (
        tourIndex === 1 ||
        (tourIndex > 2 && tourIndex < 9) ||
        (tourIndex > 10 && tourIndex < 15) ||
        (tourIndex > 15 && tourIndex < 18) ||
        (tourIndex > 19 && tourIndex < 22) ||
        tourIndex === 23 ||
        (tourIndex > 24 && tourIndex < 27) ||
        tourIndex === 30 ||
        (canCompleteManualMonetary && tourIndex === 34)
    ) : false;

    const tour = useSectionTour({
        id: 'nex_v2_clienti',
        version: '2.0.0',
        user: {
            id: userContext?.details?._id ?? '',
            role: (userContext?.details?.ruolo as Role) ?? 'Tester',
        },
        keys: 'shipmentCosts',
        actions: hasCap(CAPS.SHIPMENT_ADVANCED_AGENT_RESUME) ? ({
            // Il tour aggiorna la sola fonte di verità usata anche dallo switch.
            0: () => { setTab("MATCHED") },
            2: () => { setOpenFilter(false) },
            3: () => { setOpenFilter(true) },
            4: () => { setOpenFilter(true) },
            5: () => { setOpenFilter(true) },
            6: () => { setOpenFilter(true) },
            7: () => { setOpenFilter(false); setExtended(true) },
            8: () => { setPhaseOneSummaryExpanded(true) },
            12: () => { setCommercialsOpen(false) },
            13: () => { setCommercialsOpen(true) },
            16: () => { setCommercialsOpen(true) },
            17: () => { setCommercialsOpen(false) },
            23: () => { closeMenu() },
            24: () => { setOpenMenu(true); setOpenDetails(false) },
            25: () => { setOpenMenu(false); setOpenDetails(true); setDetailTab("ORDINE") },
            27: () => { setDetailTab("ORDINE") },
            29: () => { setDetailTab("REPORT") },
            32: () => { setOpenDetails(true); setDetailTab("CLIENTE") },
            // Il ritorno finale del tour riallinea contenuto e switch tramite tab.
            33: () => { setTab("MATCHED") },
            37: () => { setOpenMenu(false); setOpenAssociationPanel(false) },
            38: () => { setOpenMenu(true); setOpenAssociationPanel(false) },
            47: () => { setOpenPreviewPanel(false) },
            48: () => { setOpenPreviewPanel(true) },
            49: () => { setOpenPreviewPanel(false) },
            50: ((_currStep?: number, _skip?: (to: number) => void, requestedFromBack?: boolean) => {
                // Dopo gli step AS400 il contesto condiviso punta a un'altra riga: tornando indietro ripristiniamo la sorgente orphan.
                if (requestedFromBack && orphanTourSourceRef.current) {
                    const { row, anchor } = orphanTourSourceRef.current;
                    handleOpenOptionsMenu(row, anchor, { matched: false, unmatchedType: "fornitore" });
                    setOpenMenu(false);
                }
                setOpenPreviewPanel(false);
                setOpenAssociationPanel(true);
            }) as ShipmentTourAction,
            ...advancedMonetaryTourActions,
        }) : ({
            // Il tour base aggiorna la sola fonte di verità usata anche dallo switch.
            0: () => { setTab("MATCHED") },
            2: () => { setOpenFilter(false) },
            3: () => { setOpenFilter(true) },
            4: () => { setOpenFilter(true) },
            5: () => { setOpenFilter(true) },
            6: () => { setOpenFilter(true) },
            7: () => { setOpenFilter(false); setExtended(true) },
            8: () => { setPhaseOneSummaryExpanded(true) },
            18: () => { closeMenu() },
            19: () => { setOpenMenu(true); setOpenDetails(false) },
            20: () => { setOpenMenu(false); setOpenDetails(true); setDetailTab("ORDINE") },
            22: () => { setDetailTab("ORDINE") },
            24: () => { setDetailTab("REPORT") },
            27: () => { setOpenDetails(true); setDetailTab("CLIENTE") },
            // Il ritorno finale del tour base riallinea contenuto e switch tramite tab.
            28: () => { setTab("MATCHED") },
            ...baseMonetaryTourActions,
        })
    });

    return (
        <>
            {lockInteractions && (<LockInteractions />)}
            <DashboardLayout>
                {/* isolate crea un contesto locale: la TopBar può superare le tabelle senza coprire sidebar, pannelli o finestre globali. */}
                {/* shrink-0 impedisce al layout flex di accorciare questo contenitore al viewport mentre KPI e tabelle proseguono oltre il suo bordo. */}
                {/* In questo modo il limite verticale della TopBar sticky coincide con tutto il contenuto Logistica e non con la sola altezza iniziale dello schermo. */}
                <div className="isolate flex min-h-full shrink-0 w-full flex-col gap-2">
                    <TopBar
                        tab={tab}
                        setTab={setTab}
                        hasCap={canAccessAgentResume}
                        isReady={isReady}
                        draftFilters={draftFilters}
                        setDraftFilters={setDraftFilters}
                        onResetFilters={handleResetFilters}
                        onApplyFilters={handleApplyFilters}
                        onDownloadMatchedTable={handleDownloadMatchedTable}
                        downloadingMatchedTable={downloadingMatchedTable}
                        // Il download AS400 resta disponibile senza obbligare l'utente a cambiare tab.
                        onDownloadInternalUnmatchedTable={handleDownloadInternalUnmatchedTable}
                        // Il loading viene mostrato soltanto sulla voce Ordini interni AS400.
                        downloadingInternalUnmatchedTable={downloadingInternalUnmatchedTable}
                        // La TopBar nasconde questa azione se manca la capability avanzata.
                        onDownloadOrphanUnmatchedTable={handleDownloadOrphanUnmatchedTable}
                        // Il loading orphan non blocca Matched, AS400 o Lista agenti.
                        downloadingOrphanUnmatchedTable={downloadingOrphanUnmatchedTable}
                        onDownloadAgentList={handleDownloadAgentList}
                        downloadingAgentList={downloadingAgentList}
                        shouldIgnoreClose={shouldIgnoreClose}
                        openFilter={openFilter} setOpenFilter={setOpenFilter}
                        openLayout={openLayout} setOpenLayout={setOpenLayout}
                        unmatchedLayout={unmatchedLayout} setUnmatchedLayout={setUnmatchedLayout}
                    />
                    <ShipmentKpiGrid
                        tab={tab}
                        extended={extended}
                        filters={deferredAppliedFilters}
                        hasCap={canAccessAgentResume}
                        setExtended={handleSetExtended}
                        commercialsOpen={commercialsOpen}
                        setCommercialsOpen={setCommercialsOpen}
                        // I riepiloghi aggregati rileggono i valori perché non possono essere ricavati da una sola riga.
                        statisticsRevision={statisticsRevision}
                        phaseOneSummaryExpanded={phaseOneSummaryExpanded}
                        setPhaseOneSummaryExpanded={setPhaseOneSummaryExpanded}
                    />
                    <ShipmentRowsRegion
                        tab={tab}
                        filters={deferredAppliedFilters}
                        hasCap={canAccessAgentResume}
                        onOpenMatchedOptionsMenu={handleOpenMatchedOptionsMenu}
                        onOpenOrphanOptionsMenu={handleOpenOrphanOptionsMenu}
                        onOpenSupplierOptionsMenu={handleOpenSupplierOptionsMenu}
                        lockInteractions={lockInteractions}
                        // Solo le modifiche strutturali ricaricano la tabella; le correzioni Matched passano da rowUpdate.
                        statisticsRevision={matchedTableRevision}
                        // La riga aggiornata viene unita ai dati già visibili senza mostrare uno stato di caricamento globale.
                        matchedRowUpdate={matchedRowUpdate}
                        // La tabella interna riceve solo l'id da rimuovere, non una revisione che causerebbe un refetch.
                        unmatchedRowRemoval={unmatchedRowRemoval}
                        unmatchedLayout={unmatchedLayout}
                        setUnmatchedLayout={setUnmatchedLayout}
                    />
                </div>

                <TableOptionsMenu
                    openFor={openMenu}
                    onClose={closeMenu}
                    hasCap={canAccessAgentResume}
                    pos={menuBtnRef}
                    orderNumber={orderNumber}
                    setOrderNumber={setOrderNumber}
                    matched={optionsMenuContext.matched}
                    unmatchedType={optionsMenuContext.unmatchedType}
                    associationDisabled={optionsMenuContext.associationDisabled}
                    monetaryCompletionDisabled={optionsMenuContext.monetaryCompletionDisabled}
                    // Flag e capability vengono già combinati nel contenitore autorizzato.
                    canCompleteMonetary={canCompleteManualMonetary}
                    // L'id collega il form alla riconciliazione selezionata.
                    reconciliationId={optionsMenuContext.reconciliationId}
                    // La versione abilita il controllo di concorrenza.
                    reconciliationVersion={optionsMenuContext.reconciliationVersion}
                    // Il mese resta in sola lettura nel riepilogo.
                    competenceMonth={optionsMenuContext.competenceMonth}
                    // NOLO resta in sola lettura nel riepilogo.
                    nolo={optionsMenuContext.nolo}
                    // TTRAS precompila il campo editabile e alimenta la preview aggiornata.
                    ttras={optionsMenuContext.ttras}
                    // REAL resta vuoto sugli Unmatched e viene precompilato sulle correzioni Matched.
                    real={optionsMenuContext.real}
                    // La motivazione riparte dall'ultimo audit salvato quando il form Matched viene riaperto.
                    reason={optionsMenuContext.reason}
                    // Il callback aggiorna KPI e tabelle solo dopo un successo backend.
                    onDataChanged={handleShipmentDataChanged}
                    carrier={carrier}
                    shouldIgnoreClose={shouldIgnoreClose}
                    openDetails={openDetails}
                    setOpenDetails={setOpenDetails}
                    detailTab={detailTab}
                    setDetailTab={setDetailTab}
                    openAssociationPanel={openAssociationPanel}
                    setOpenAssociationPanel={setOpenAssociationPanel}
                    openPreviewPanel={openPreviewPanel}
                    setOpenPreviewPanel={setOpenPreviewPanel}
                    lockInteractions={lockInteractions}
                    isTourOpen={isOpen}
                    tourIndex={tourIndex}
                />

                <Tooltip
                    id="shipment-costs-tooltip"
                    place="bottom"
                    style={tooltipStyle}
                />
            </DashboardLayout>
        </>
    );
}

export default ShipmentCosts;
