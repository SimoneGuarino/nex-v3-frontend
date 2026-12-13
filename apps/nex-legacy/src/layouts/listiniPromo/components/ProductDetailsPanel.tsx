// src/layouts/listiniPromo/components/ProductDetailsPanel.tsx
import React, { MutableRefObject } from "react";
import { motion } from "framer-motion";
import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { IoSearch } from "react-icons/io5";
import { MdFilterList, MdDownload } from "react-icons/md";
import { BsViewStacked } from "react-icons/bs";
import type { PromoDetailsResponse } from "../fetchdatas/promos/detailsData";
import { formatDateIt } from "../utils/formatDate"
import type { WarehouseCustomerSelection } from "../fetchdatas/promos/warehouseData";

const BsViewStackedIcon = BsViewStacked as React.FC<{ size?: number; className?: string }>;
const IoSearchIcon = IoSearch as React.FC<{ size?: number; className?: string }>;
const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const MdDownloadIcon = MdDownload as React.FC<{ size?: number; className?: string }>;

// stesso easing usato altrove
const easeOutCurve = [0.25, 0.1, 0.25, 1] as const;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Props = {
    details: PromoDetailsResponse; //dettagli promo (header + meta + conteggi)
    activeFiltersLabels: string[]; //label/chip dei filtri attivi (per tooltip + counter)
    downloadBtnRef: MutableRefObject<HTMLDivElement | null>; //anchor ref del menu dei download
    filterBtnRef: MutableRefObject<HTMLDivElement | null>; //anchor ref menu filtri
    sortBtnRef: MutableRefObject<HTMLDivElement | null>; //anchor ref menu vista (grid/list)
    onOpenFilters: () => void; //apre il menu filtri
    onOpenSort: () => void; //apre il menu cambio vista
    onOpenAdvancedSearch: () => void; //apre la ricerca mirata prodotto
    onOpenDownloadMenu: () => void; //apre il menu dei download 
    exportLoading?: boolean; //loading dell'export selezionato
    actionsLoading: boolean;
    canExport: boolean;
    selectedCustomer: WarehouseCustomerSelection | null; // Cliente il cui prezzo è visualizzato nei risultati.
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * ProductDetailsPanel:
 * pannello “header” della promo selezionata con:
 * - info promo (codice/descrizione/date/classificazione/visibilità/num prodotti)
 * - azioni: export CSV, cambio vista, filtri, ricerca mirata
 * @returns
 */
const ProductDetailsPanel: React.FC<Props> = ({
    details,
    activeFiltersLabels,
    downloadBtnRef,
    filterBtnRef,
    sortBtnRef,
    onOpenFilters,
    onOpenSort,
    onOpenAdvancedSearch,
    onOpenDownloadMenu,
    exportLoading = false,
    actionsLoading,
    canExport,
    selectedCustomer
}) => {
    /**
     * Contesto bug :
     * alcune promo possono avere più valori di visibilità (campo WVIOF) nel backend.
     * In quel caso il backend non invia un solo valore "visibility", ma aggiunge
     * un warning strutturato in metadata.warnings con i valori trovati.
     *
     * Qui intercettiamo quel warning e mostriamo in UI "Visibilita: S, G" (esempio),
     * così l'utente vede subito il dato reale invece di un valore ambiguo.
     */
    const mixedVisibilityWarning = details.metadata?.warnings?.find(
        (warning) => warning?.code === "PROMO_MIXED_VISIBILITY"
    );
    /**
     * Dati letti dal BE:
     * - details.metadata.warnings[].details.visibilities = array di valori WVIOF.
     * Facciamo una normalizzazione minima (trim + filtro vuoti) per sicurezza.
     */
    const mixedVisibilityRaw = mixedVisibilityWarning?.details?.visibilities;

    const mixedVisibilityValues = Array.isArray(mixedVisibilityRaw)
        ? mixedVisibilityRaw
            .map((value) => String(value ?? "").trim())
            .filter((value) => value !== "")
        : [];
    /**
     * Regola di visualizzazione:
     * 1) se il warning c'è, mostriamo i valori multipli (es. "S, G");
     * 2) altrimenti usiamo il campo legacy details.visibility.
     *
     * Questo mantiene retrocompatibilità con tutte le promo "normali"
     * e risolve i casi con visibilità mista senza rompere il layout esistente.
     */
    const visibilityLabel =
        mixedVisibilityValues.length > 0
            ? mixedVisibilityValues.join(", ")
            : details.visibility;

    const filtersTooltip =
        activeFiltersLabels.length > 0
            ? `${activeFiltersLabels.length} filtr${activeFiltersLabels.length > 1 ? "i" : "o"
            } attiv${activeFiltersLabels.length > 1 ? "i" : "o"
            } - ${activeFiltersLabels.join(", ")}`
            : undefined; //tooltip dinamico filtri (con dettaglio)

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{
                duration: 0.25,
                ease: easeOutCurve,
            }}
            className="mt-2"
        >
            <FDBox pad="md" radius="lg" variant="gradient-simple" border={true}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    {/* info promo a sinistra */}
                    <div className="flex flex-col gap-1" data-tour="listiniPromo-details">
                        <div className="text-base flex gap-1 items-center font-semibold">
                            <span data-tooltip-id="ListiniPromo-tooltip" data-tooltip-content="Codice Promo">
                                {details.promoCode}
                            </span>
                            <span>-</span>
                            <span
                                data-tooltip-id="ListiniPromo-tooltip"
                                data-tooltip-content="Descrizione Promo"
                            >
                                {details.description}
                            </span>
                        </div>

                        <div className="text-sm flex flex-wrap gap-3 items-center">
                            {details.startDate && details.endDate && (
                                <span>
                                    Dal {formatDateIt(details.startDate)} al {formatDateIt(details.endDate)}
                                </span>
                            )}
                            {details.classification && <span>Classificazione: {details.classification}</span>}
                            {visibilityLabel && <span>Visibilità: {visibilityLabel}</span>}
                            <span>Prodotti: {details.productsCount}</span>
                            {selectedCustomer && (
                                <div>
                                    <span className="inline-flex rounded-md bg-sky-100 px-2 py-1 text-xs font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200">
                                        Cliente: {selectedCustomer.code}
                                        {selectedCustomer.name ? ` - ${selectedCustomer.name}` : ""}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* azioni a destra: export + vista + filtri + ricerca */}
                    <div className="flex items-center justify-end gap-2">
                        <div ref={downloadBtnRef} className="flex items-center">
                            <FDButton
                                data-tour="listiniPromo-download"
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={onOpenDownloadMenu}
                                disabled={exportLoading || actionsLoading || !canExport}
                                icon={<MdDownloadIcon size={18} />}
                            >
                                {exportLoading ? "Download..." : "Download"}
                            </FDButton>
                        </div>

                        <div ref={sortBtnRef} className="flex items-center">
                            <FDButton
                                data-tour="listiniPromo-vista"
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={onOpenSort}
                                icon={<BsViewStackedIcon size={16} />}
                            >
                                Vista
                            </FDButton>
                        </div>

                        <div ref={filterBtnRef} className="flex items-center">
                            <FDButton
                                data-tour="listiniPromo-filters"
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={onOpenFilters}
                                dataTooltipId="ListiniPromo-tooltip"
                                dataTooltipContent={filtersTooltip}
                                disabled={actionsLoading} // Impedisce di aprire e modificare i filtri mentre cambia il dataset.
                                icon={<MdFilterListIcon size={16} />}
                            >
                                <span className="flex items-center gap-2">
                                    <span className="hidden sm:inline">Filtri</span>

                                    {activeFiltersLabels.length > 0 && (
                                        <span className="mb-0.5 text-xs font-bold text-sky-500">
                                            ({activeFiltersLabels.length})
                                        </span>
                                    )}
                                </span>
                            </FDButton>
                        </div>

                        <FDButton
                            data-tour="listiniPromo-topbar-search"
                            variant="outline"
                            color="neutral"
                            size="small"
                            onClick={onOpenAdvancedSearch}
                            disabled={actionsLoading}
                            icon={<IoSearchIcon size={16} />}
                        >
                            Ricerca mirata
                        </FDButton>
                    </div>
                </div>
            </FDBox>
        </motion.div>
    );
};

export default ProductDetailsPanel;
