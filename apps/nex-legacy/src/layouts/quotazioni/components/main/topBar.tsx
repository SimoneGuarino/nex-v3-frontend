/**
 * Barra azioni della lista Quotazioni.
 *
 * I pulsanti manager (Analisi/Sostituzioni) vengono esposti sulla base delle capability risolte da AuthZ,
 * non tramite hard-code di singoli account. La presenza del pulsante è UX; ogni endpoint applica comunque
 * lo stesso controllo lato server.
 */

import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDSearchPanel, type FilterChip, type SearchItem } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import { CAPS } from "authz/caps";
import { useAuthz } from "authz/useAuthz";
import type { QuotationVisibilityMode, QuotazioneDTO } from "layouts/quotazioni/types/quotations";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { MdFilterList, MdSearch, MdOutlineSwapHoriz } from "react-icons/md";
import { IoAnalytics, IoEyeOutline, IoEyeOffOutline, IoDownloadOutline } from "react-icons/io5";
import { FiDownload } from "react-icons/fi";
import type { view } from "layouts/quotazioni/pages";
import type { AnalyticsExportScope } from "layouts/quotazioni/utils/analyticsExport";
import NavigationControlsBar from "../NavigationControlsBar";

const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const MdSearchIcon = MdSearch as React.FC<{ size?: number; className?: string }>;
const MdOutlineSwapHorizIcon = MdOutlineSwapHoriz as React.FC<{
    size?: number;
    className?: string;
}>;

const IoAnalyticsIcon = IoAnalytics as React.FC<{ size?: number; className?: string }>;
const IoEyeOutlineIcon = IoEyeOutline as React.FC<{ size?: number; className?: string }>;
const IoEyeOffOutlineIcon = IoEyeOffOutline as React.FC<{ size?: number; className?: string }>;
const IoDownloadOutlineIcon = IoDownloadOutline as React.FC<{ size?: number; className?: string }>;
const FiDownloadIcon = FiDownload as React.FC<{ size?: number; className?: string }>;

export interface AnalyticsTopBarControls {
    anyLoading: boolean;
    filtersActiveCount: number;
    filtersDirty: boolean;
    filtersTooltip: string;
    onOpenFilters: () => void;
    onRefresh: () => void;
    exportOptions?: Array<{ key: AnalyticsExportScope; label: string }>;
    exporting?: boolean;
    onExport?: (scope: AnalyticsExportScope) => void | Promise<void>;
}

interface TopBarProps {
    sticky?: boolean;
    loading: boolean;
    deletingId: string | null;
    creating: boolean;
    menuRef: React.MutableRefObject<any>;
    chips: FilterChip[];
    setCreateOpen: (o: boolean) => void;
    setOpenFilters: (o: boolean) => void;
    openSearch: boolean;
    setOpenSearch: (o: boolean) => void;
    advancedSearchQuery: string;
    advancedSearchRows: QuotazioneDTO[];
    advancedSearchLoading: boolean;
    onAdvancedSearchQueryChange: (query: string) => void;
    onStopAdvancedSearch: () => void;
    onSelectAdvancedQuotation: (progNum: number) => void;
    onOpenQuotationDetails: (quotationId: string) => void;
    isAgents: boolean;
    canUseCommercialSupervision?: boolean;
    visibilityMode: QuotationVisibilityMode;
    onVisibilityModeChange: (mode: QuotationVisibilityMode) => void;
    canManageDelegations?: boolean;
    onOpenDelegations?: () => void;
    view: view;
    setView: (view: view) => void;
    analyticsControls?: AnalyticsTopBarControls;
    filtersDirty: boolean;
    onRefreshList: () => void;
    exportingList: boolean;
    onExportList: (format: "CSV" | "XLSX") => void;
}

/**
 * Renderizza le azioni globali della lista senza contenere business logic: il parent fornisce boolean/callback già
 * risolti. In questo modo la barra resta riusabile e non duplica la matrice AuthZ di Quotazioni.
 */
const TopBar: React.FC<TopBarProps> = ({
    loading,
    deletingId,
    creating,
    menuRef,
    chips,
    isAgents,
    canUseCommercialSupervision = false,
    visibilityMode,
    onVisibilityModeChange,
    canManageDelegations = false,
    onOpenDelegations,
    setCreateOpen,
    setOpenFilters,
    openSearch,
    setOpenSearch,
    advancedSearchQuery,
    advancedSearchRows,
    advancedSearchLoading,
    onAdvancedSearchQueryChange,
    onStopAdvancedSearch,
    onSelectAdvancedQuotation,
    onOpenQuotationDetails,
    view,
    setView,
    analyticsControls,
    sticky = false,
    filtersDirty,
    onRefreshList,
    exportingList,
    onExportList,
}) => {
    const listExportAnchorRef = useRef<HTMLDivElement | null>(null);
    const [listExportOpen, setListExportOpen] = useState(false);
    const analyticsExportAnchorRef = useRef<HTMLDivElement | null>(null);
    const [analyticsExportMenuOpen, setAnalyticsExportMenuOpen] = useState(false);

    const analyticsExportMenuButtons = useMemo(
        () =>
            (analyticsControls?.exportOptions ?? []).map((option, index) => ({
                title: option.label,
                icon: <FiDownloadIcon size={16} />,
                separator: index === 1,
                disabled: Boolean(analyticsControls?.exporting),
                onClick: () => {
                    setAnalyticsExportMenuOpen(false);
                    void analyticsControls?.onExport?.(option.key);
                },
            })),
        [analyticsControls?.exportOptions, analyticsControls?.exporting, analyticsControls?.onExport]
    );

    const formatProgNum = useCallback((progNum?: number) => {
        if (typeof progNum !== "number" || !Number.isFinite(progNum)) return "-";
        return String(progNum).padStart(4, "0");
    }, []);

    const searchItems = useMemo<SearchItem<QuotazioneDTO>[]>(() => {
        return advancedSearchRows.map((row) => {
            const clienteValue =
                typeof row?.cliente === "string"
                    ? row.cliente
                    : ((row as any)?.cliente?.ragione_sociale ??
                        (row as any)?.cliente?.codice?.Focelda ??
                        "");

            const subtitle = [
                `ID ${formatProgNum(row?.prog_num)}`,
                row?.tipologia ?? "",
                row?.stato ?? "",
                clienteValue || (row?.tipologia === "BID_PASSIVO" ? "Cliente non ancora registrato" : "-"),
            ]
                .filter(Boolean)
                .join(" - ");

            return {
                id: row?._id ?? `${row?.prog_num ?? "N/A"}-${row?.titolo ?? ""}`,
                title: row?.titolo?.trim() || `Quotazione ${formatProgNum(row?.prog_num)}`,
                subtitle,
                payload: row,
                actions: [
                    {
                        label: "Apri Dettagli",
                        icon: <IoEyeOutlineIcon size={18} />,
                        onAction: (q: QuotazioneDTO) => {
                            const quotationId = String(q?._id ?? "").trim();
                            if (!quotationId) {
                                enqueueSnackbar("Impossibile aprire i dettagli: ID quotazione non valido.", {
                                    title: "Ops..",
                                    type: "error",
                                });
                                return;
                            }
                            onStopAdvancedSearch();
                            setOpenSearch(false);
                            onOpenQuotationDetails(quotationId);
                        },
                    },
                ],
            };
        });
    }, [
        advancedSearchRows,
        formatProgNum,
        onOpenQuotationDetails,
        onStopAdvancedSearch,
        setOpenSearch,
    ]);

    const handleSelectSearchItem = useCallback(
        (item: SearchItem<QuotazioneDTO>) => {
            const row = item?.payload as QuotazioneDTO | undefined;
            const progNum = Number(row?.prog_num);

            if (!Number.isFinite(progNum) || progNum <= 0) {
                enqueueSnackbar(
                    "Impossibile aprire la quotazione selezionata: ID progressivo non valido.",
                    {
                        title: "Ops..",
                        type: "error",
                    }
                );
                return;
            }

            onSelectAdvancedQuotation(progNum);
            onStopAdvancedSearch();
            setOpenSearch(false);
        },
        [onSelectAdvancedQuotation, onStopAdvancedSearch, setOpenSearch]
    );

    const { hasCap, isReady } = useAuthz();
    const buyerManager = isReady && hasCap(CAPS.QUOTAZIONI_MANAGER_BUYER);
    const agentManager = isReady && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);
    const showMainActions = view === "main";

    const filterOrder: Record<string, number> = {
        daterange: 0,
        priceRange: 1,
        filterId: 2,
        filterState: 3,
        filterType: 4,
        filterAgenteId: 5,
        filterBuyerCode: 6,
    };

    const filtersTooltip = filtersDirty
        ? "Ci sono modifiche ai filtri non applicate"
        : chips.length > 0
            ? [...chips]
                .sort(
                    (first, second) =>
                        (filterOrder[first.key] ?? Number.MAX_SAFE_INTEGER) -
                        (filterOrder[second.key] ?? Number.MAX_SAFE_INTEGER)
                )
                .map((chip) => `${chip.label ?? chip.key}: ${chip.value ?? "-"}`)
                .join("\n")
            : "Nessun filtro attivo";

    return (
        <>
            {showMainActions ? (
                <NavigationControlsBar
                    sticky={sticky}
                    loading={loading}
                    onRefresh={onRefreshList}
                    refreshTooltip={
                        visibilityMode === "SUPERVISION"
                            ? "Aggiorna le quotazioni in supervisione"
                            : "Aggiorna le quotazioni"
                    }
                    leftActions={
                        <>
                            {(agentManager || buyerManager) && (
                                <FDButton
                                    size="small"
                                    color="success"
                                    variant="solid"
                                    radius="md"
                                    icon={<IoAnalyticsIcon size={18} />}
                                    onClick={() => setView("analisi")}
                                    dataTooltipId="general-quotations-tooltip"
                                    dataTooltipContent="Passa alla vista Analisi"
                                >
                                    Analisi
                                </FDButton>
                            )}

                            {canUseCommercialSupervision && (
                                <FDButton
                                    size="small"
                                    radius="md"
                                    color={visibilityMode === "SUPERVISION" ? "warning" : "neutral"}
                                    variant={visibilityMode === "SUPERVISION" ? "solid" : "outline"}
                                    className=""
                                    icon={
                                        visibilityMode === "OPERATIONAL" ? (
                                            <IoEyeOffOutlineIcon size={18} />
                                        ) : (
                                            <IoEyeOutlineIcon size={18} />
                                        )
                                    }
                                    onClick={() =>
                                        onVisibilityModeChange(
                                            visibilityMode === "OPERATIONAL" ? "SUPERVISION" : "OPERATIONAL"
                                        )
                                    }
                                    dataTooltipId="general-quotations-tooltip"
                                    dataTooltipContent={
                                        visibilityMode === "OPERATIONAL"
                                            ? "Passa alla modalità supervisione"
                                            : "Torna alla modalità operativa"
                                    }
                                    aria-label={
                                        visibilityMode === "OPERATIONAL"
                                            ? "Passa alla modalità supervisione"
                                            : "Torna alla modalità operativa"
                                    }
                                >
                                    {visibilityMode === "OPERATIONAL"
                                        ? "Modalità operativa"
                                        : "Modalità supervisione"}
                                </FDButton>
                            )}
                        </>
                    }
                    rightActions={
                        <>
                            {isAgents && visibilityMode === "OPERATIONAL" && (
                                <FDButton
                                    data-tour="quotazioni-topbar-new"
                                    color="primary"
                                    size="small"
                                    dataTooltipContent="Crea una nuova quotazione"
                                    dataTooltipId="general-quotations-tooltip"
                                    disabled={loading || !!deletingId || creating}
                                    onClick={() => setCreateOpen(true)}
                                >
                                    Nuova Quotazione
                                </FDButton>
                            )}

                            {canManageDelegations && onOpenDelegations && (
                                <FDButton
                                    color="neutral"
                                    variant="outline"
                                    size="small"
                                    icon={<MdOutlineSwapHorizIcon size={18} />}
                                    dataTooltipContent="Gestisci le sostituzioni temporanee di Commerciali e Buyer"
                                    dataTooltipId="general-quotations-tooltip"
                                    onClick={onOpenDelegations}
                                >
                                    Sostituzioni
                                </FDButton>
                            )}

                            <div
                                className="relative flex items-center"
                                onClick={(event: React.MouseEvent<HTMLDivElement>) => {
                                    menuRef.current = event.currentTarget;
                                }}
                            >
                                <FDButton
                                    size="small"
                                    radius="lg"
                                    variant="outline"
                                    color={filtersDirty ? "warning" : "neutral"}
                                    icon={<MdFilterListIcon size={16} />}
                                    dataTooltipId="general-quotations-tooltip"
                                    dataTooltipContent={filtersTooltip}
                                    onClick={() => setOpenFilters(true)}
                                    data-tour="quotazioni-filter"
                                >
                                    <span className="flex items-center gap-2">
                                        <span>Filtri</span>

                                        {chips.length > 0 && (
                                            <span
                                                className={
                                                    filtersDirty
                                                        ? "mb-0.5 text-amber-700 dark:text-amber-300"
                                                        : "mb-0.5 text-sky-600 dark:text-sky-300"
                                                }
                                            >
                                                ({chips.length})
                                            </span>
                                        )}
                                    </span>
                                </FDButton>
                            </div>

                            <div ref={listExportAnchorRef} className="relative">
                                <FDButton
                                    color="neutral"
                                    variant="outline"
                                    size="small"
                                    icon={<IoDownloadOutlineIcon size={18} />}
                                    disabled={exportingList || loading}
                                    loading={exportingList}
                                    onClick={() => setListExportOpen((previous) => !previous)}
                                    dataTooltipId="general-quotations-tooltip"
                                    dataTooltipContent="Esporta quotazioni filtrate"
                                >Esporta</FDButton>
                                <ContextMenu
                                    openFor={listExportOpen}
                                    pos={listExportAnchorRef}
                                    placement="bottom-end"
                                    onClose={() => setListExportOpen(false)}
                                    menuButtons={([
                                        { title: "Scarica CSV", icon: <FiDownloadIcon size={16} />, disabled: exportingList, onClick: () => { setListExportOpen(false); onExportList("CSV"); } },
                                        { title: "Scarica Excel", icon: <FiDownloadIcon size={16} />, disabled: exportingList, onClick: () => { setListExportOpen(false); onExportList("XLSX"); } },
                                    ])}
                                />
                            </div>

                            <FDIconButton
                                variant="outline"
                                rounded="md"
                                data-tour="quotazioni-ricerca-mirata"
                                dataTooltipContent="Ricerca mirata - Filtra le quotazioni ricercando per Cliente, Prodotto, Brand, ID, Titolo o altri criteri.."
                                dataTooltipId="general-quotations-tooltip"
                                size="small"
                                onClick={() => setOpenSearch(true)}
                                icon={<MdSearchIcon size={18} />}
                            />
                        </>
                    }
                />
            ) : (
                <>
                    {/* Barra delle operazioni Analytics */}
                    <NavigationControlsBar
                        sticky={sticky}
                        loading={Boolean(analyticsControls?.anyLoading)}
                        onBack={() => setView("main")}
                        onRefresh={() => analyticsControls?.onRefresh()}
                        backTooltip="Torna alla lista delle quotazioni"
                        refreshTooltip="Aggiorna i dati Analytics"
                        rightActions={
                            <>
                                <div
                                    className="relative flex items-center"
                                    onClick={(event: React.MouseEvent<HTMLDivElement>) => {
                                        menuRef.current = event.currentTarget;
                                    }}
                                >
                                    <FDButton
                                        size="small"
                                        radius="lg"
                                        color={analyticsControls?.filtersDirty ? "warning" : "neutral"}
                                        variant="outline"
                                        icon={<MdFilterListIcon size={16} />}
                                        dataTooltipId="general-quotations-tooltip"
                                        dataTooltipContent={analyticsControls?.filtersTooltip}
                                        onClick={analyticsControls?.onOpenFilters}
                                    >
                                        <span className="flex items-center gap-2">
                                            <span>Filtri</span>

                                            {(analyticsControls?.filtersActiveCount ?? 0) > 0 && (
                                                <span
                                                    className={
                                                        analyticsControls?.filtersDirty
                                                            ? "mb-0.5 text-amber-700 dark:text-amber-300"
                                                            : "mb-0.5 text-sky-600 dark:text-sky-300"
                                                    }
                                                >
                                                    ({analyticsControls?.filtersActiveCount})
                                                </span>
                                            )}
                                        </span>
                                    </FDButton>
                                </div>

                                {(analyticsControls?.exportOptions?.length ?? 0) > 0 &&
                                    analyticsControls?.onExport && (
                                        <div ref={analyticsExportAnchorRef}>
                                            <FDIconButton
                                                size="small"
                                                rounded="md"
                                                variant="text"
                                                className="border border-neutral-200 dark:border-neutral-800"
                                                icon={<FiDownloadIcon size={17} />}
                                                disabled={Boolean(analyticsControls?.exporting)}
                                                onClick={() => setAnalyticsExportMenuOpen((current) => !current)}
                                                ariaLabel="Scarica dati Analytics"
                                                dataTooltipId="general-quotations-tooltip"
                                                dataTooltipContent="Scarica i dati Analytics in Excel"
                                            />
                                        </div>
                                    )}
                            </>
                        }
                    />
                </>
            )}

            <ContextMenu
                openFor={analyticsExportMenuOpen ? "analytics-export" : null}
                pos={analyticsExportAnchorRef}
                placement="bottom-end"
                onClose={() => setAnalyticsExportMenuOpen(false)}
                menuButtons={analyticsExportMenuButtons}
            />

            <FDSearchPanel
                open={showMainActions && openSearch}
                onClose={() => {
                    onStopAdvancedSearch();
                    setOpenSearch(false);
                }}
                query={advancedSearchQuery}
                onQueryChange={onAdvancedSearchQueryChange}
                loading={advancedSearchLoading}
                items={searchItems}
                onSelect={handleSelectSearchItem}
                placeholder="Ricerca avanzata quotazioni (cliente, prodotto, ID, titolo...)"
                emptyLabel="Inizia a digitare per cercare nelle quotazioni."
                emptyNoResultsLabel="Nessuna quotazione trovata per questa ricerca."
                appliedFilters={chips}
                recentSearch={{ enabled: true, cookieName: "quotazioni_advanced_recent", limit: 10 }}
            />
        </>
    );
};

export default memo(TopBar);