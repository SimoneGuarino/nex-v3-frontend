import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import { MdDownload, MdFilterList } from "react-icons/md";
import { IoAddOutline } from "react-icons/io5";
import { LuFileSpreadsheet, LuUpload } from "react-icons/lu";
import type { CofaceFiltersDraft } from "../types";
import { COFACE_EXPORT_FORMATS } from "../utils";
import CofaceFiltersMenu from "./CofaceFiltersMenu";
import { FDBox } from "@nex/fd-ui";
// tour system
import { useTour } from "tour/TourProvider";
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";


// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const IoAddOutlineIcon = IoAddOutline as React.FC<{ size?: number; className?: string }>;
const LuUploadIcon = LuUpload as React.FC<{ size?: number; className?: string }>;
const MdDownloadIcon = MdDownload as React.FC<{ size?: number; className?: string }>;
const LuFileSpreadsheetIcon = LuFileSpreadsheet as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type CofaceTopBarProps = {
    draftFilters: CofaceFiltersDraft;
    setDraftFilters: React.Dispatch<React.SetStateAction<CofaceFiltersDraft>>;
    filtersOpen: boolean;
    exportOpen: boolean;
    loading: boolean;
    filtersCount: number;
    filtersTooltip: string;
    customerLookupOptions: CustomerQuickDetailsDTO[];
    customerLookupLoading: boolean;
    onCustomerLookupSearch: (value: string) => void;
    onApplyFilters: () => void;
    onResetFilters: () => void;
    onOpenFilters: () => void;
    onCloseFilters: () => void;
    onOpenCreate: () => void;
    onOpenImport: () => void;
    onOpenExport: () => void;
    onCloseExport: () => void;
    onExport: (format: "csv" | "xlsx") => void;
    canCreate: boolean;
    canImport: boolean;
    canExport: boolean;
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Barra superiore del layout con azioni primarie, menu filtri e menu export.
 * @returns
 */
export function CofaceTopBar({
    draftFilters,
    setDraftFilters,
    filtersOpen,
    exportOpen,
    loading,
    filtersCount,
    filtersTooltip,
    customerLookupOptions,
    customerLookupLoading,
    onCustomerLookupSearch,
    onApplyFilters,
    onResetFilters,
    onOpenFilters,
    onCloseFilters,
    onOpenCreate,
    onOpenImport,
    onOpenExport,
    onCloseExport,
    onExport,
    canCreate,
    canImport,
    canExport,
}: CofaceTopBarProps) {
    // La navbar globale è sticky nello stesso scrollport. Misuriamo il suo
    // border-box reale: su viewport stretta può occupare più di una riga.
    const [navbarHeight, setNavbarHeight] = useState(0);
    useLayoutEffect(() => {
        const navbar = document.querySelector<HTMLElement>("header.nex-adaptive-topbar");
        if (!navbar) return;
        const sync = () => setNavbarHeight(navbar.getBoundingClientRect().height);
        sync();
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
        observer?.observe(navbar);
        window.addEventListener("resize", sync);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", sync);
        };
    }, []);

    // anchor imperative per i due context menu
    const filterAnchorRef = useRef<HTMLButtonElement | null>(null);
    const exportAnchorRef = useRef<HTMLButtonElement | null>(null);
    // stato apertura menu filtri ed export controllato dal parent tramite controller UI del tour
    // (`filtersOpen` e `exportOpen` non vivono più localmente in questo componente)
    // const [filtersOpen, setFiltersOpen] = useState(false);
    // const [exportOpen, setExportOpen] = useState(false);

    // etichetta pulsante filtri con count dinamico
    const activeFiltersLabel = useMemo(() => {
        if (filtersCount <= 0) return "Filtri";
        return `Filtri (${filtersCount})`;
    }, [filtersCount]);


    // ————————————————————————————————————————————————————————————————————
    // UTILITY PER TOUR SYSTEM (IGNORA CLICK FUORI MENU E LOCKINTERACTION)
    // ————————————————————————————————————————————————————————————————————
    // ignora click fuori menu durante il tour
    const tour = useTour();
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!tour.isOpen) return false;
        if (!reason) return false;
        return reason === "backdropClick" || reason === "clickAway" || reason === "escapeKeyDown";
    };

    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.exportPanel;

    return (
        <>
            <FDBox
                variant="gradient"
                border={true}
                radius="md"
                pad="sm"
                className="sticky z-[2] mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between space-x-2"
                style={{ top: navbarHeight }}
                data-tour="quotazioni-topbar-dett"
            >

                <div className="flex min-w-0 items-center justify-start">
                    {canCreate && (
                        <FDButton
                            variant="solid"
                            color="primary"
                            size="small"
                            rightIcon={<IoAddOutlineIcon />}
                            onClick={onOpenCreate}
                            disabled={loading}
                            // Selector dedicato al tour di creazione:
                            // lo teniamo distinto dal flusso modifica perché il punto
                            // d'ingresso e il testo guidato sono diversi.
                            data-tour="topbar-create"
                        >
                            Nuova pratica
                        </FDButton>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                    {canImport && (
                        <FDButton
                            variant="outline"
                            color="neutral"
                            size="small"
                            rightIcon={<LuUploadIcon />}
                            onClick={onOpenImport}
                            disabled={loading}
                        >
                            Importa
                        </FDButton>
                    )}

                    {canExport && (
                        <FDButton
                            ref={exportAnchorRef}
                            variant="outline"
                            color="neutral"
                            size="small"
                            rightIcon={<MdDownloadIcon />}
                            onClick={onOpenExport}
                            disabled={loading}
                            data-tour="topbar-export"
                        >
                            Esporta
                        </FDButton>
                    )}

                    <FDButton
                        ref={filterAnchorRef}
                        variant="outline"
                        color="neutral"
                        size="small"
                        rightIcon={<MdFilterListIcon />}
                        onClick={onOpenFilters}
                        dataTooltipId="coface-general-tooltip"
                        dataTooltipContent={filtersTooltip}
                        disabled={loading}
                        data-tour="topbar-filters"
                    >
                        {activeFiltersLabel}
                    </FDButton>
                </div>
            </FDBox>

            <CofaceFiltersMenu
                open={filtersOpen}
                anchorRef={filterAnchorRef}
                draftFilters={draftFilters}
                setDraftFilters={setDraftFilters}
                customerLookupOptions={customerLookupOptions}
                customerLookupLoading={customerLookupLoading}
                onCustomerLookupSearch={onCustomerLookupSearch}
                onApply={onApplyFilters}
                onReset={onResetFilters}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    onCloseFilters();
                }}
            />

            <ContextMenu
                openFor={exportOpen}
                pos={exportAnchorRef}
                // onClose={onCloseExport}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    onCloseExport();
                }}
                placement="bottom-end"
                data-tour="export-panel"
                menuButtons={COFACE_EXPORT_FORMATS.map((format) => ({
                    title: `Esporta ${format.label}`,
                    icon: <LuFileSpreadsheetIcon />,
                    disabled: lockInteractions,
                    onClick: () => {
                        onExport(format.value);
                        onCloseExport();
                    },
                }))}
            />
        </>
    );
}

export default CofaceTopBar;
