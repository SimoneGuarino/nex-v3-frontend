/**
 * Toolbar interna del dettaglio Quotazione.
 *
 * Le azioni di ricerca/filtri/import e “Aggiungi richiesta descrittiva” sono presentazionali e delegano al
 * controller tutte le mutation. La richiesta descrittiva rappresenta un bisogno non risolvibile tramite catalogo;
 * non va confusa con la nota generale della testata, che descrive il contesto complessivo della Quotazione.
 */

import { memo } from "react";
import { ScopeTab } from "../../hook/useDetailsQuotation";

//components UI
import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";

//icons
import { MdSearch, MdFilterList, MdUpload } from 'react-icons/md';
import { VscTarget } from "react-icons/vsc";
import { useTour } from "tour/TourProvider";
import { useUserContext } from "context/UserContext";
import { resolveQuotationDetailMode } from "authz/policies/quotationDetailAccess";

const MdSearchIcon = MdSearch as React.FC<{ size?: number; className?: string }>;
const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const MdUploadIcon = MdUpload as React.FC<{ size?: number; className?: string }>;
const VscTargetIcon = VscTarget as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES AND INTERFACES
// ——————————————————————————————————————————————————————————
interface FiltersProps {
    menuRef: React.MutableRefObject<any>;
    chips: Array<any>;
    scope: ScopeTab;
    handleScopeChange: (s: ScopeTab) => void;
    isBozza: boolean;
    setOpenSearch: (open: boolean | { from: ScopeTab | "propose_qts_products"; bool: boolean }) => void;
    setOpenFilters: (open: boolean) => void;
    onImportFromFile: () => void;
    uploadingFromFile?: boolean;
    onOpenTextRequestDialog: () => void;
}

const HeaderBar: React.FC<FiltersProps> = ({
    menuRef,
    chips,
    isBozza,
    scope,
    handleScopeChange,
    setOpenSearch,
    setOpenFilters,
    onImportFromFile,
    uploadingFromFile = false,
    onOpenTextRequestDialog,
}) => {

    // ——————————————————————————————————————————————————————————
    // LOCK INTERACTION 
    // ——————————————————————————————————————————————————————————
    const { isOpen, index: tourIndex } = useTour();
    const [userContext] = useUserContext();
    const mode = resolveQuotationDetailMode(userContext);
    const isCad = mode === "AGENT" || mode === "ADMIN";
    const isBuyer = mode === "BUYER";

    const lockInteractions =
        isOpen && ((isCad && tourIndex === 35) || (isBuyer && tourIndex === 18));

    return (
        <FDBox
            variant="gradient"
            border={true}
            radius="md"
            pad="sm"
            className="flex flex-wrap items-center gap-4 space-x-2"
            data-tour="quotazioni-topbar-dett"
        >
            {lockInteractions && (
                <div
                    className="relative"
                    aria-hidden="true"
                    style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "auto" }}
                    onClickCapture={(e) => e.stopPropagation()}
                />
            )}
            <div className="flex">
                <FDButton
                    data-tour="quotazioni-product"
                    variant={scope === "quotazioni" ? "underline" : "ghost"}
                    color={scope === "quotazioni" ? "primary" : "neutral"}
                    radius="none"
                    onClick={() => {
                        handleScopeChange("quotazioni");
                    }}
                >
                    Quotazione Prodotti
                </FDButton>
                {isBozza && (
                    <FDButton
                        data-tour="quotazioni-list-products"
                        variant={scope === "prodotti" ? "underline" : "ghost"}
                        color={scope === "prodotti" ? "primary" : "neutral"}
                        radius="none"
                        onClick={() => {
                            handleScopeChange("prodotti");
                        }}
                    >
                        Lista Prodotti
                    </FDButton>
                )}
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
                {isBozza && (
                    <FDButton
                        variant="outline"
                        color="primary"
                        size="small"
                        data-tour="quotazioni-necessita"
                        data-tooltip-id="general-quotations-tooltip"
                        data-tooltip-content="Aggiungi una richiesta descrittiva quando il prodotto richiesto non è disponibile nella ricerca. Per il contesto generale usa la Nota generale della quotazione."
                        onClick={onOpenTextRequestDialog}
                    >
                        Aggiungi richiesta descrittiva
                    </FDButton>
                )}

                <FDIconButton
                    variant="text"
                    rounded="md"
                    data-tour="quotazioni-products-filters-1"
                    dataTooltipContent="Ricerca mirata globale prodotti"
                    dataTooltipId="general-quotations-tooltip"
                    size="small"
                    className="border nex-op-status-action-border"
                    onClick={() =>
                        setOpenSearch(
                            scope === "prodotti"
                                ? { from: "prodotti", bool: true }
                                : { from: "quotazioni", bool: true },
                        )
                    }
                    icon={
                        <>
                            <MdSearchIcon size={18} />
                            <VscTargetIcon size={18} />
                        </>
                    }
                />

                <div
                    className="relative"
                    onClick={(e: any) => {
                        menuRef.current = e.currentTarget;
                    }}
                    data-tooltip-id="general-quotations-tooltip"
                    data-tooltip-content="Filtri avanzati applicati in base al pannello corrente e alla ricerca mirata"
                >
                    <FDButton
                        data-tour="quotazioni-products-filters-2"
                        icon={<MdFilterListIcon />}
                        variant="outline"
                        color="neutral"
                        size="small"
                        onClick={() => setOpenFilters(true)}
                    >
                        Filtri{" "}
                        {chips.length > 0 && (
                            <span
                                data-tooltip-id="general-quotations-tooltip"
                                data-tooltip-content={`${chips.length} filtr${chips.length > 1 ? "i" : "o"} attiv${chips.length > 1 ? "i" : "o"} - ${chips.map((c) => c.label).join(", ")}`}
                                className="ml-1 text-xs font-bold nex-op-info"
                            >
                                ({chips.length})
                            </span>
                        )}
                    </FDButton>
                </div>

                {isBozza && (
                    <FDButton
                        data-tour="quotazioni-products-import"
                        icon={<MdUploadIcon />}
                        variant="outline"
                        color="neutral"
                        size="small"
                        data-tooltip-id="general-quotations-tooltip"
                        data-tooltip-content="Importa prodotti da CSV o Excel: guida, modello e anteprima prima di confermare"
                        onClick={onImportFromFile}
                        disabled={uploadingFromFile}
                    >
                        {uploadingFromFile ? "Importazione in corso..." : "Importa da file"}
                    </FDButton>
                )}
            </div>
        </FDBox>
    );
};

export default memo(HeaderBar);
