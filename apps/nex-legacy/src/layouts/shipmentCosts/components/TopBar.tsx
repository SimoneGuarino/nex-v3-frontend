import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import FiltersMenu from "./menus/FiltersMenu";
import { FDSwitch } from "@nex/fd-ui";
import { ShipmentCostsFilters } from "../filters";
import type { ShipmentCostsTab } from "../types/ui";
import { CloseReason } from "..";

import { LuLayoutPanelTop } from "react-icons/lu";
import { MdGridView, MdViewAgenda, MdFilterList, MdDownload } from "react-icons/md";
import { HiOutlineLink, HiOutlineLinkSlash } from "react-icons/hi2";
import { RiListCheck } from "react-icons/ri";

const MatchedIcon = HiOutlineLink as React.FC<{ size?: number; className?: string }>;
const UnmatchedIcon = HiOutlineLinkSlash as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TopBarProps {
    tab: ShipmentCostsTab;
    setTab: (tab: ShipmentCostsTab) => void;
    hasCap: boolean;
    isReady: boolean;
    draftFilters: ShipmentCostsFilters;
    setDraftFilters: (
        updater: ShipmentCostsFilters | ((prev: ShipmentCostsFilters) => ShipmentCostsFilters)
    ) => void;
    onApplyFilters: () => void;
    onResetFilters: () => void;
    onDownloadMatchedTable?: () => void;
    downloadingMatchedTable?: boolean;
    // onDownloadInternalUnmatchedTable scarica tutti gli Ordini interni AS400 filtrati.
    onDownloadInternalUnmatchedTable?: () => void;
    // downloadingInternalUnmatchedTable aggiorna soltanto la label della relativa azione.
    downloadingInternalUnmatchedTable?: boolean;
    // onDownloadOrphanUnmatchedTable scarica la vista tecnica Righe corriere.
    onDownloadOrphanUnmatchedTable?: () => void;
    // downloadingOrphanUnmatchedTable impedisce invii ripetuti durante la richiesta.
    downloadingOrphanUnmatchedTable?: boolean;
    onDownloadAgentList?: () => void;
    downloadingAgentList?: boolean;
    shouldIgnoreClose: (reason?: CloseReason | undefined) => boolean
    openFilter: boolean;
    setOpenFilter: (openFilters: boolean) => void
    openLayout: boolean;
    setOpenLayout: (openLayout: boolean) => void
    unmatchedLayout: "grid" | "column";
    setUnmatchedLayout: (layout: "grid" | "column") => void;
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function TopBar({
    tab,
    setTab,
    hasCap,
    isReady,
    draftFilters,
    setDraftFilters,
    onApplyFilters,
    onResetFilters,
    onDownloadMatchedTable,
    downloadingMatchedTable = false,
    // Il callback AS400 viene fornito dall'hook centralizzato della pagina.
    onDownloadInternalUnmatchedTable,
    // false mantiene interattiva la voce quando nessun download è in corso.
    downloadingInternalUnmatchedTable = false,
    // Il callback orphan resta opzionale per preservare la riusabilità della TopBar.
    onDownloadOrphanUnmatchedTable,
    // false è il valore sicuro prima dell'inizializzazione dell'hook.
    downloadingOrphanUnmatchedTable = false,
    onDownloadAgentList,
    downloadingAgentList = false,
    shouldIgnoreClose,
    openFilter, setOpenFilter,
    openLayout, setOpenLayout,
    unmatchedLayout,
    setUnmatchedLayout,
}: TopBarProps) {
    const contextMenuPosRef = useRef<HTMLButtonElement | null>(null);//ref per posizionamento menu contestuale (non più usato, da rimuovere)



    const [openDownload, setOpenDownload] = useState(false);//state per apertura menu download

    const isTabUnMatched = tab === "UNMATCHED";
    // Un unico stato aggregato mantiene visibile il feedback anche dopo la chiusura del menu in portal.
    const isDownloading = downloadingMatchedTable
        || downloadingInternalUnmatchedTable
        || downloadingOrphanUnmatchedTable
        || downloadingAgentList;

    const closeContextMenus = useCallback(() => {
        setOpenDownload(false);
        setOpenFilter(false);
        setOpenLayout(false);
        // Le funzioni ricevute dal contenitore partecipano alle dipendenze per evitare closure obsolete.
    }, [setOpenFilter, setOpenLayout, setOpenDownload]);

    const filterTooltipContent = useMemo(() => (`
        ${draftFilters.orderNumber ? `Numero Ordine: ${draftFilters.orderNumber}` : ""}
        ${draftFilters.month ? `Mese: ${draftFilters.month}` : ""}
        ${draftFilters.year ? `Anno: ${draftFilters.year}` : ""}
        ${draftFilters.supplier ? `Corriere: ${draftFilters.supplier}` : ""}
        ${draftFilters.agentCode ? `Commerciale: ${draftFilters.agentCode}` : ""}
    `), [draftFilters]);

    const menuButtons = useMemo(() => {
        if (openDownload) {
            return [
                {
                    // La label esplicita evita di confondere il file con la tab attualmente selezionata.
                    title: downloadingMatchedTable ? "Scaricamento Matched..." : "Tabella Matched",
                    icon: MdDownload({}),
                    // La voce non può essere inviata di nuovo mentre il file è in preparazione.
                    disabled: downloadingMatchedTable,
                    onClick: () => {
                        if (downloadingMatchedTable) return;
                        onDownloadMatchedTable?.();
                    },
                },
                {
                    // La voce padre raggruppa i due dataset che compongono la modalità Unmatched.
                    title: "Unmatched",
                    // L'icona comunica che il gruppo riguarda i record ancora non associati.
                    icon: UnmatchedIcon({ size: 18 }),
                    // Il sottomenu evita quattro azioni piatte e rende esplicita la doppia scelta richiesta.
                    childrenMenu: [{
                        // Un solo contenitore mantiene le due azioni ordinate verticalmente anche su schermi stretti.
                        component: (
                            // La larghezza minima rende leggibili entrambe le etichette senza tagliarle.
                            <div className="flex min-w-[250px] flex-col gap-1">
                                {/* Questa azione scarica tutti gli Ordini interni AS400 compatibili con i filtri applicati. */}
                                <FDButton
                                    // button evita qualsiasi comportamento submit se la TopBar viene riusata dentro un form.
                                    type="button"
                                    // Lo stile ghost integra il comando nel pannello scuro del ContextMenu.
                                    variant="ghost"
                                    // Il sottomenu vive in un portal sempre scuro: il colore dark mantiene testo e icona leggibili.
                                    color="dark"
                                    // L'icona distingue l'azione da una semplice navigazione.
                                    icon={MdDownload({})}
                                    // La larghezza piena rende cliccabile tutta la riga e facilita l'uso touch.
                                    className="w-full justify-start !px-3 !py-2 hover:!bg-[#2e2e2e] focus:!bg-[#2e2e2e] focus:!outline-none"
                                    // FDButton mostra la rotella e impedisce un secondo invio durante il download.
                                    loading={downloadingInternalUnmatchedTable}
                                    // Il click chiude il menu e avvia il download con i filtri già applicati.
                                    onClick={() => {
                                        // Il menu viene chiuso subito per restituire un feedback chiaro all'utente.
                                        setOpenDownload(false);
                                        // Il callback centralizzato conserva gestione errori, filtri e nome file.
                                        onDownloadInternalUnmatchedTable?.();
                                    }}
                                >
                                    {/* La label cambia durante la richiesta senza modificare la destinazione dell'azione. */}
                                    <span className="text-sm">{downloadingInternalUnmatchedTable ? "Scaricamento Ordini AS400..." : "Ordini AS400 senza riga corriere"}</span>
                                </FDButton>
                                {/* Righe corriere resta una vista tecnica disponibile soltanto agli utenti avanzati. */}
                                {hasCap && (
                                    // Il secondo pulsante compare nello stesso gruppo senza esporre dati a utenti non autorizzati.
                                    <FDButton
                                        // button impedisce submit involontari in eventuali contenitori form.
                                        type="button"
                                        // Lo stile ghost mantiene coerente la seconda voce con la prima.
                                        variant="ghost"
                                        // Il sottomenu vive in un portal sempre scuro: il colore dark mantiene testo e icona leggibili.
                                        color="dark"
                                        // La stessa icona chiarisce che anche questa scelta produce un file.
                                        icon={MdDownload({})}
                                        // La riga intera resta raggiungibile con mouse, tastiera e touch.
                                        className="w-full justify-start !px-3 !py-2 hover:!bg-[#2e2e2e] focus:!bg-[#2e2e2e] focus:!outline-none"
                                        // FDButton mostra la rotella e resta inattivo finché la richiesta non termina.
                                        loading={downloadingOrphanUnmatchedTable}
                                        // Il click chiude il menu e demanda l'autorizzazione finale anche al backend.
                                        onClick={() => {
                                            // La chiusura evita che il sottomenu rimanga sopra la pagina durante il download.
                                            setOpenDownload(false);
                                            // Il callback invia esclusivamente i filtri applicabili alle righe corriere.
                                            onDownloadOrphanUnmatchedTable?.();
                                        }}
                                    >
                                        {/* La label di caricamento rende visibile quale dei due file è in preparazione. */}
                                        <span className="text-sm">{downloadingOrphanUnmatchedTable ? "Scaricamento Righe corriere senza ordine AS400..." : "Righe corriere senza ordine AS400"}</span>
                                    </FDButton>
                                )}
                            </div>
                        ),
                    }],
                },
                {
                    // La Lista agenti resta una scelta autonoma perché non appartiene alle tabelle Unmatched.
                    title: downloadingAgentList ? "Scaricamento Lista Agenti..." : "Lista agenti",
                    // L'icona lista distingue il riepilogo agenti dagli export tabellari.
                    icon: RiListCheck({}),
                    // Anche l'export agenti espone lo stato di preparazione al ContextMenu.
                    disabled: downloadingAgentList,
                    // La capability conserva la visibilità già applicata prima del raggruppamento.
                    hide: !hasCap,
                    // Il click mantiene la protezione dal doppio invio esistente.
                    onClick: () => {
                        // Una richiesta già attiva non deve essere duplicata.
                        if (downloadingAgentList) return;
                        // Il callback esistente genera la lista usando i filtri applicati.
                        onDownloadAgentList?.();
                    },
                },
            ];
        }

        return undefined;
    }, [
        downloadingAgentList,
        downloadingMatchedTable,
        // Lo stato interno aggiorna la voce Ordini AS400.
        downloadingInternalUnmatchedTable,
        // Lo stato orphan aggiorna la voce Righe corriere.
        downloadingOrphanUnmatchedTable,
        hasCap,
        onDownloadAgentList,
        onDownloadMatchedTable,
        // Il callback interno partecipa alla memoizzazione del menu.
        onDownloadInternalUnmatchedTable,
        // Il callback orphan partecipa alla memoizzazione del menu.
        onDownloadOrphanUnmatchedTable,
        openDownload,
    ]);


    const layoutMenuButtons = useMemo(() => {
        return [
            {
                // La label esplicita evita di confondere il file con la tab attualmente selezionata.
                title: "Vista a Griglia",
                icon: MdGridView({}),
                // La voce non può essere inviata di nuovo mentre il file è in preparazione.
                disabled: unmatchedLayout === "grid",
                onClick: () => {
                    if (unmatchedLayout === "grid") return;
                    setUnmatchedLayout("grid");
                },
            },
            {
                // La label esplicita evita di confondere il file con la tab attualmente selezionata.
                title: "Vista a Colonna",
                icon: MdViewAgenda({}),
                // La voce non può essere inviata di nuovo mentre il file è in preparazione.
                disabled: unmatchedLayout === "column",
                onClick: () => {
                    if (unmatchedLayout === "column") return;
                    setUnmatchedLayout("column");
                },
            },
        ]
    }, [unmatchedLayout, setUnmatchedLayout]);


    return (
        <>
            {/* La barra resta ancorata al contenitore scrollabile della pagina Logistica e non alla finestra del browser. */}
            {/* Lo z-index 20 la mantiene sopra le tabelle virtualizzate, che usano z-index 10 per le colonne bloccate. */}
            <FDBox data-tour="shipment-topbar" variant="gradient" border={true} radius="md" pad="sm" className="sticky top-0 z-20 shrink-0 flex flex-col md:flex-row gap-2 md:justify-between md:items-center w-full">
                {/* switch per cambiare tab matched/unmatched */}
                <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" className="flex items-center gap-4 w-max text-[0.8em]">
                    <span
                        className={`text-sm font-medium ${tab === "MATCHED" ? "text-neutral-800 dark:text-neutral-200" : "text-neutral-500"
                            }`}
                    >
                        Matched
                    </span>
                    <FDSwitch
                        // La posizione visuale deriva dalla stessa tab che determina il contenuto mostrato.
                        checked={isTabUnMatched}
                        // Ogni interazione inverte direttamente la tab, senza mantenere un secondo stato disallineabile.
                        onChange={() => setTab(isTabUnMatched ? "MATCHED" : "UNMATCHED")}
                        data-tour="shipment-topbar-switch"
                    />
                    <span
                        className={`text-sm font-medium ${isTabUnMatched
                            ? "text-neutral-900 dark:text-neutral-200"
                            : "text-neutral-500"
                            }`}
                    >
                        Unmatched
                    </span>
                </FDBox>

                {/* Elementi presenti sulla destra della Top-Bar: Filtri e Download. */}
                <div className="flex justify-end gap-2 items-center w-full md:w-auto">
                    {(tab === "UNMATCHED" && hasCap) && <FDButton
                        radius="md"
                        variant="outline"
                        size="small"
                        color="neutral"
                        rightIcon={LuLayoutPanelTop({})}
                        onClick={(e) => {
                            setOpenLayout(true);
                            contextMenuPosRef.current = e.currentTarget;
                        }}
                        dataTooltipId="shipment-costs-tooltip"
                        dataTooltipContent={"Cambia layout di visualizzazione delle tabelle unmatched, scegliendo tra griglia e colonna. Attualmente è impostata su " + (unmatchedLayout === "grid" ? "griglia" : "colonna") + "."}
                        dataTour="shipment-topbar-filters"
                        data-tooltip-place="left"
                    >
                        Layout
                    </FDButton>}
                    <FDButton
                        radius="md"
                        variant="outline"
                        size="small"
                        color="neutral"
                        rightIcon={MdFilterList({})}
                        onClick={(e) => {
                            setOpenFilter(true);
                            contextMenuPosRef.current = e.currentTarget;
                        }}
                        dataTooltipId="shipment-costs-tooltip"
                        dataTooltipContent={filterTooltipContent}
                        dataTour="shipment-topbar-filters"
                    >
                        Filtri
                    </FDButton>
                    <FDButton
                        radius="md"
                        variant="outline"
                        size="small"
                        color="neutral"
                        // La rotella resta visibile nella TopBar dopo la chiusura automatica del menu.
                        loading={isDownloading}
                        rightIcon={isDownloading ? undefined : MdDownload({})}
                        onClick={(e) => {
                            setOpenDownload(true);
                            contextMenuPosRef.current = e.currentTarget;
                        }}
                        dataTour="shipment-topbar-export"
                    >
                        {isDownloading ? "Download in corso..." : "Download"}
                    </FDButton>
                </div >
            </FDBox >

            <ContextMenu
                openFor={openDownload || openFilter || openLayout}
                // onClose={closeContextMenus}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    closeContextMenus();
                }}
                pos={contextMenuPosRef}
                placement="bottom-end"
                menuButtons={openLayout ? layoutMenuButtons : menuButtons}
                panel={openFilter ?
                    <FiltersMenu
                        hasCap={hasCap}
                        isReady={isReady}
                        filters={draftFilters}
                        setFilters={setDraftFilters}
                        onResetFilters={onResetFilters}
                        onApplyFilters={() => {
                            onApplyFilters();
                            setOpenFilter(false);
                        }}
                    />
                    : undefined}
            />
        </>
    )
}

export default memo(TopBar);
