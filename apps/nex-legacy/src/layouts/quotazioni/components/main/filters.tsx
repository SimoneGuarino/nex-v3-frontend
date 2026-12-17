import React, { memo, FC } from "react";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { filterStateOptions, filterTypeOptions } from "layouts/quotazioni/types/quotations";
import { useUserContext } from "context/UserContext";
import { resolveQuotationDetailMode } from "authz/policies/quotationDetailAccess";
import { useTour } from "tour/TourProvider";
import { RiArrowGoBackLine } from "react-icons/ri";
import { FiRotateCcw } from "react-icons/fi";
import { IoSearchSharp } from "react-icons/io5";
import { BsStars } from "react-icons/bs";
import { TbChevronDown } from "react-icons/tb";

import { AnalyticsFilterAccordion } from "../analytics/AnalyticsFiltersDrawer";

// La stessa icona indica apertura e chiusura senza introdurre asset specifici del menu Analytics.
const ChevronIcon = TbChevronDown as FC<{ size?: number; className?: string }>;
const StarIcon = BsStars as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
export type QuotationFilterValues = {
    dateFrom: string;
    dateTo: string;
    filterType: string;
    filterState: string;
    filterId: string;
    priceFrom: string;
    priceTo: string;
    filterBuyerCode: string;
    filterAgenteId: string;
};

type FiltersProps = QuotationFilterValues & {
    buyerOptions: FDSelectOption<string>[];
    agentOptions: FDSelectOption<string>[];
    draftFilters: QuotationFilterValues;
    setDraftFilters: React.Dispatch<React.SetStateAction<QuotationFilterValues>>;
    filtersDirty: boolean;
    resetDisabled: boolean;
    onApply: (filters: QuotationFilterValues) => void;
    onReset: () => void;
    setOpenSearch: React.Dispatch<React.SetStateAction<boolean>>;
    closeFilters: () => void;
};

const stateOptions: FDSelectOption<string>[] = [
    { value: "", label: "Tutti" },
    ...filterStateOptions.map((t) => ({ value: t, label: t })),
];

const typeOptions: FDSelectOption<string>[] = [
    { value: "", label: "Tutte" },
    ...filterTypeOptions.map((t) => ({ value: t, label: t })),
];


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
const Filters: React.FC<FiltersProps> = ({
    dateFrom,
    dateTo,
    filterType,
    filterState,
    filterId,
    priceFrom,
    priceTo,
    filterBuyerCode,
    filterAgenteId,
    buyerOptions,
    agentOptions,
    draftFilters,
    setDraftFilters,
    filtersDirty,
    resetDisabled,
    onApply,
    onReset,
    setOpenSearch,
    closeFilters
}) => {
    const [userContext] = useUserContext();
    const mode = resolveQuotationDetailMode(userContext);
    //Lock interazioni menu filtri durante il tour (differenziato per ruolo)
    const { isOpen, index: tourIndex } = useTour();

    const isCad = mode === "AGENT" || mode === "ADMIN";
    const isBuyer = mode === "BUYER";

    const lockInteractions =
        isOpen &&
        ((isCad && tourIndex === 7) || // step "quotazioni-filter-2" per Comm/Admin/Dev
            (isBuyer && tourIndex === 2)); // step "quotazioni-filter-2" per Buyer

    const updateDraftFilter = (key: keyof QuotationFilterValues, value: string) => {
        setDraftFilters((previous) => ({
            ...previous,
            [key]: value,
        }));
    };

    const discardDraftChanges = () => {
        setDraftFilters({
            dateFrom,
            dateTo,
            filterType,
            filterState,
            filterId,
            priceFrom,
            priceTo,
            filterBuyerCode,
            filterAgenteId,
        });
    };

    return (
        <div className="relative max-h-[calc(100dvh-32px)] w-[360px] max-w-full space-y-4 overflow-y-auto overscroll-contain p-2">
            {lockInteractions && (
                <div
                    aria-hidden="true"
                    style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "auto" }}
                    onClickCapture={(e) => e.stopPropagation()}
                />
            )}
            {/* Header */}
            <div className="text-sm font-medium">Filtri Quotazioni</div>

            {/* Date range */}
            <div>
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="opacity-80">Arco Temporale</span>
                    <button
                        className="text-xs nex-op-info hover:underline"
                        onClick={() => {
                            setDraftFilters((previous) => ({
                                ...previous,
                                dateFrom: "",
                                dateTo: "",
                            }));
                        }}
                    >
                        Cancella
                    </button>
                </div>
                <FDDate
                    className="!pl-2"
                    range
                    value={{
                        from: draftFilters.dateFrom || undefined,
                        to: draftFilters.dateTo || undefined,
                    }}
                    onChange={(value) => {
                        setDraftFilters((previous) => ({
                            ...previous,
                            ...(Object.prototype.hasOwnProperty.call(value, "from")
                                ? { dateFrom: value.from ?? "" }
                                : {}),
                            ...(Object.prototype.hasOwnProperty.call(value, "to")
                                ? { dateTo: value.to ?? "" }
                                : {}),
                        }));
                    }}
                    size="sm"
                    variant="outline"
                    radius="md"
                    color="dark"
                    fullWidth
                    fromLabel={draftFilters.dateFrom ? "Da" : ""}
                    toLabel={draftFilters.dateTo ? "A" : ""}
                />
            </div>

            {/* range prezzo */}
            <div>
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="opacity-80">Range Prezzo</span>
                    <button
                        className="text-xs nex-op-info hover:underline"
                        onClick={() => {
                            setDraftFilters((previous) => ({
                                ...previous,
                                priceFrom: "",
                                priceTo: "",
                            }));
                        }}
                    >
                        Cancella
                    </button>
                </div>
                <div className="w-full grid grid-cols-2 gap-2">
                    <FDInput
                        type="eur"
                        value={draftFilters.priceFrom}
                        onChange={(event) => updateDraftFilter("priceFrom", event.target.value)}
                        radius="md"
                        size="sm"
                        color="dark"
                        placeholder="Min"
                    />
                    <FDInput
                        type="eur"
                        value={draftFilters.priceTo}
                        onChange={(event) => updateDraftFilter("priceTo", event.target.value)}
                        radius="md"
                        size="sm"
                        color="dark"
                        placeholder="Max"
                    />
                </div>
            </div>

            {/* ID */}
            <div>
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="opacity-80">ID Quotazione</span>
                </div>
                <FDInput
                    value={draftFilters.filterId}
                    onChange={(event) => {
                        const onlyDigits = event.target.value.replace(/\D/g, "");
                        updateDraftFilter("filterId", onlyDigits);
                    }}
                    placeholder="Es. 0001"
                    size="sm"
                    variant="outline"
                    color="dark"
                    radius="md"
                    fullWidth
                />
            </div>

            {/* Stato */}
            <div>
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="opacity-80">Stato</span>
                </div>
                <FDSelect
                    options={stateOptions}
                    value={draftFilters.filterState}
                    onChange={(value) => updateDraftFilter("filterState", (value as string) ?? "")}
                    clearable={draftFilters.filterState !== ""}
                    placeholder="Tutti"
                    size="sm"
                    variant="outline"
                    color="dark"
                    radius="md"
                    fullWidth
                    searchable
                    menuMaxHeight={240}
                />
            </div>

            {/* Tipologia */}
            <div>
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="opacity-80">Tipologia</span>
                </div>
                <FDSelect
                    options={typeOptions}
                    value={draftFilters.filterType}
                    onChange={(value) => updateDraftFilter("filterType", (value as string) ?? "")}
                    clearable={draftFilters.filterType !== ""}
                    placeholder="Tutte"
                    size="sm"
                    variant="outline"
                    color="dark"
                    radius="md"
                    fullWidth
                    searchable
                    menuMaxHeight={240}
                />
            </div>

            {/* filtri agente/buyer */}
            {mode === "BUYER" ? (
                // filtro commerciali per buyers
                <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                        <span className="opacity-80">Agente</span>
                    </div>
                    <FDSelect
                        options={agentOptions}
                        value={draftFilters.filterAgenteId}
                        onChange={(value) => updateDraftFilter("filterAgenteId", (value as string) ?? "")}
                        clearable={draftFilters.filterAgenteId !== ""}
                        size="sm"
                        variant="outline"
                        color="dark"
                        radius="md"
                        fullWidth
                        searchable
                        menuMaxHeight={240}
                    />
                </div>
            ) : mode === "AGENT" ? (
                // filtro buyers per commerciali
                <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                        <span className="opacity-80">Buyer</span>
                    </div>
                    <FDSelect
                        options={buyerOptions}
                        value={draftFilters.filterBuyerCode}
                        onChange={(value) => updateDraftFilter("filterBuyerCode", (value as string) ?? "")}
                        clearable={draftFilters.filterBuyerCode !== ""}
                        size="sm"
                        variant="outline"
                        color="dark"
                        radius="md"
                        fullWidth
                        searchable
                        menuMaxHeight={240}
                        menuPlacement="bottom-start"
                    />
                </div>
            ) : mode === "ADMIN" ? (
                // Entrambi i filtri per la modalità amministrativa
                <>
                    <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                            <span className="opacity-80">Agente</span>
                        </div>
                        <FDSelect
                            options={agentOptions}
                            value={draftFilters.filterAgenteId}
                            onChange={(value) => updateDraftFilter("filterAgenteId", (value as string) ?? "")}
                            clearable={draftFilters.filterAgenteId !== ""}
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                            searchable
                            menuMaxHeight={240}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                            <span className="opacity-80">Buyer</span>
                        </div>
                        <FDSelect
                            options={buyerOptions}
                            value={draftFilters.filterBuyerCode}
                            onChange={(value) => updateDraftFilter("filterBuyerCode", (value as string) ?? "")}
                            clearable={draftFilters.filterBuyerCode !== ""}
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                            searchable
                            menuMaxHeight={240}
                            menuPlacement="bottom-start"
                        />
                    </div>
                </>
            ) : null}

            <AnalyticsFilterAccordion
                id="analytics-filters-agenti"
                title={<span className="flex items-center gap-1"><StarIcon size={20} /> Ricerca Avanzata</span>}
                description="Ricerca avanzata per filtrare le quotazioni, utilizzando criteri specifici come Cliente, Prodotto, Brand, ID o Titolo ecc.."
                onClickEvent={() => {
                    // Event handler for when the accordion is clicked
                    closeFilters();
                    setOpenSearch(true);
                }}
                accordionIcon={<ChevronIcon size={17} className={`nex-op-secondary -rotate-90`} />}
            ></AnalyticsFilterAccordion>

            {/* Footer actions */}
            <div className="flex items-center justify-between pt-1">
                <FDButton
                    size="sm"
                    radius="md"
                    variant="outline"
                    color="error"
                    rightIcon={FiRotateCcw({})}
                    disabled={lockInteractions || resetDisabled}
                    onClick={onReset}
                    dataTooltipId="general-quotations-tooltip"
                    dataTooltipContent="Ripristina i filtri iniziali e aggiorna la lista."
                    data-tooltip-place="bottom"
                >
                    Ripristina
                </FDButton>
                <div className="flex items-center gap-2">
                    <FDButton
                        size="sm"
                        radius="md"
                        variant="outline"
                        color="dark"
                        rightIcon={RiArrowGoBackLine({})}
                        disabled={lockInteractions || !filtersDirty}
                        onClick={discardDraftChanges}
                        dataTooltipId="general-quotations-tooltip"
                        dataTooltipContent="Annulla le modifiche ai filtri non ancora applicate."
                        data-tooltip-place="bottom"
                    >
                        Annulla
                    </FDButton>
                    <FDButton
                        size="sm"
                        radius="md"
                        variant="solid"
                        color="primary"
                        rightIcon={IoSearchSharp({})}
                        disabled={lockInteractions || !filtersDirty}
                        onClick={() => onApply(draftFilters)}
                        dataTooltipId="general-quotations-tooltip"
                        dataTooltipContent="Applica i filtri selezionati e aggiorna la lista."
                        data-tooltip-place="bottom"
                    >
                        Applica
                    </FDButton>
                </div>
            </div>
        </div>
    );
};

export default memo(Filters);
