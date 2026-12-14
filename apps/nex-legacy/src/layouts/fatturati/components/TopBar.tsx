import React, { useEffect, useRef, useState } from "react";
import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import CalendarMenu from "./CalendarMenu";
import FiltersMenu from "./FiltersMenu";
import { IoCalendarNumberOutline, IoReloadOutline, IoSearch } from "react-icons/io5";
import { MdDownload, MdFilterList } from "react-icons/md";
import type { CompareMode, Dimension } from "../fetchdata/common";
import type { BrandFiltersOut } from "./BrandsPanel";
import type { BrandFilterSelection } from "./brandFilterSelection";
import { useTour } from "tour/TourProvider";
import { LoadStatus } from "../types/load";
import { CustomerOption } from "types/customers";
import { useUserContext } from "context/UserContext";
import { FilterListAsOptionsAPI } from "../fetchdata/filterlist";
import { BrandDoc } from "layouts/buyerAssistant/types/types";
import { GetCategoriesAPI } from "../fetchdata/getCategories";

const FilterIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const DownloadIcon = MdDownload as React.FC<{ size?: number; className?: string }>;
const CalendarIcon = IoCalendarNumberOutline as React.FC<{ size?: number; className?: string }>;
const SearchIcon = IoSearch as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type TopBarProps = {
    dimension: Dimension;
    onChangeDimension: (next: Dimension) => void;

    canImpersonate: boolean;

    loading: boolean;
    loadStatus: LoadStatus;
    canLoad: boolean;
    onSearch: () => void;

    canExport: boolean;
    onExport: () => void;

    from: string;
    to: string;
    compareMode: CompareMode;
    compareFrom: string;
    compareTo: string;
    setRange: (v: { from?: string; to?: string }) => void;
    setCompareMode: (m: CompareMode) => void;
    setCompareRange: (v: { from?: string; to?: string }) => void;
    compareOptions: FDSelectOption[];
    onResetDates: () => void;

    sysInfo: string;
    setSysInfo: (s: string) => void;
    capo: string[];
    setCapo: (v: string[]) => void;

    cli: CustomerOption[];
    setCli: (v: CustomerOption[]) => void;

    mag: string[];
    setMag: (v: string[]) => void;
    cnv: string[];
    setCnv: (v: string[]) => void;
    arg: string[];
    setArg: (v: string[]) => void;
    cca: string[];
    setCca: (v: string[]) => void;
    age?: string[];
    setAge: (v: string[]) => void;
    buy: string[];
    setBuy: (v: string[]) => void;
    assignedCustomersOnly: boolean;
    setAssignedCustomersOnly: (next: boolean) => void;
    disableAssignedCustomersOnly: boolean;
    splitByAgent: boolean;
    setSplitByAgent: (next: boolean) => void;

    setBrandFilters: (v: BrandFiltersOut) => void;
    brandSelection: BrandFilterSelection;
    setBrandSelection: React.Dispatch<React.SetStateAction<BrandFilterSelection>>;

    onResetFilters: () => void;
    onResetAllAndReload: () => void;

    hiddenDimensions?: Dimension[];

    filtersCount: number;
    filtersTooltip: string;
    calendarMenuOpen: boolean;
    setCalendarMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
    filtersOpen: boolean;
    setFiltersOpen: React.Dispatch<React.SetStateAction<boolean>>;

};


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const FILTERLIST_CACHE = new Map<string, FDSelectOption<string>[]>();
export const invalidateFilterCache = () => FILTERLIST_CACHE.clear();
let BRANDS_CACHE: BrandDoc[] | null = null;


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
const TABS: ReadonlyArray<{ key: Dimension; label: string }> = [
    { key: "AGENT", label: "Agenti" },
    { key: "CLIENT", label: "Clienti" },
    { key: "CAPO", label: "Cash & Carry" },
    { key: "CNV", label: "Canali" },
    { key: "BUY", label: "Buyers" },
    { key: "PRF", label: "Brand" },
    { key: "LIP", label: "Linea" },
    { key: "GRU", label: "Gruppo" },
    { key: "FAM", label: "Famiglia" },
    { key: "ARG", label: "Area geografica" },
];

/**
 * Hook con cache: carica e memorizza le opzioni per un filtro (per sysInfo e chiave filtro)
 * @param filterKey
 * @param sysInfo
 * @param userState
 * @param enabled
 * @returns
 */
function useFilterOptions(
    filterKey: "CAPO" | "CLI" | "MAG" | "CNV" | "ARG" | "CCA" | "AGE" | "BUY",
    sysInfo: string,
    userState?: any,
    enabled: boolean = true
) {
    const [options, setOptions] = useState<FDSelectOption<string>[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!enabled) return;

        const cacheKey = `${filterKey}|${sysInfo}`;

        const cached = FILTERLIST_CACHE.get(cacheKey);
        if (cached && cached.length > 0) {
            setOptions(cached);
            return;
        }

        let cancelled = false;
        const ac = new AbortController();

        (async () => {
            setLoading(true);
            try {
                const opts = await FilterListAsOptionsAPI({
                    userContext: userState,
                    abortController: ac,
                    params: {
                        filter: filterKey,
                        sysInfo: String(sysInfo),
                        page: 1,
                        pageSize: 200,
                        business: {},
                    },
                });

                FILTERLIST_CACHE.set(cacheKey, opts);

                if (!cancelled) {
                    setOptions(opts);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        })();

        return () => {
            cancelled = true;
            ac.abort();
        };
    }, [filterKey, sysInfo, userState, enabled]);

    return { options, loading };
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Barra superiore: gestione tab/dimensione, calendario, filtri, export e ricerca
 * @param props
 * @returns
 */
const TopBar: React.FC<TopBarProps> = ({
    dimension,
    onChangeDimension,
    canImpersonate,
    loading, loadStatus,
    canLoad,
    onSearch,
    canExport,
    onExport,
    from,
    to,
    compareMode,
    compareFrom,
    compareTo,
    setRange,
    setCompareMode,
    setCompareRange,
    compareOptions,
    onResetDates,
    sysInfo, setSysInfo,
    capo, setCapo,

    cli, setCli,

    mag, setMag,
    cnv, setCnv,
    arg, setArg,
    cca, setCca,
    age, setAge,
    buy, setBuy,
    assignedCustomersOnly,
    setAssignedCustomersOnly,
    disableAssignedCustomersOnly,
    splitByAgent,
    setSplitByAgent,
    onResetFilters,
    onResetAllAndReload,
    hiddenDimensions = [],
    setBrandFilters,
    brandSelection,
    setBrandSelection,
    filtersCount,
    filtersTooltip,
    calendarMenuOpen,
    setCalendarMenuOpen,
    filtersOpen,
    setFiltersOpen,
}) => {
    const [userState] = useUserContext();

    //const [calendarMenuOpen, setCalendarMenuOpen] = useState(false); // stato apertura menu calendario
    //const [filtersOpen, setFiltersOpen] = useState(false); // stato apertura menu filtri

    const [customerOptions, setCustomerOptions] = React.useState<CustomerOption[]>([]); //opzioni clienti (popolate dalle view)

    // Un solo ref per azione (mai duplicato su elementi hidden)
    const calendarBtnRef = useRef<HTMLDivElement | null>(null); // ref per ancorare il context menu calendario
    const filterBtnRef = useRef<HTMLDivElement | null>(null); // ref per ancorare il context menu filtri

    const visibleTabs = TABS.filter((t) => !hiddenDimensions.includes(t.key));

    const mobileTabOptions: FDSelectOption<Dimension>[] = visibleTabs.map((t) => ({
        value: t.key,
        label: t.label,
    }));

    const [brands, setBrands] = useState<BrandDoc[]>([]);
    const [brandsLoading, setBrandsLoading] = useState<boolean>(true);

    const { options: capoOptions, loading: capoLoading } = useFilterOptions(
        "CAPO",
        String(sysInfo),
        userState
    );
    const { options: magOptions, loading: magLoading } = useFilterOptions(
        "MAG",
        String(sysInfo),
        userState
    );
    const { options: cnvOptions, loading: cnvLoading } = useFilterOptions(
        "CNV",
        String(sysInfo),
        userState
    );
    const { options: argOptions, loading: argLoading } = useFilterOptions(
        "ARG",
        String(sysInfo),
        userState
    );
    const { options: ccaOptions, loading: ccaLoading } = useFilterOptions(
        "CCA",
        String(sysInfo),
        userState
    );
    const { options: ageOptions, loading: ageLoading } = useFilterOptions(
        "AGE",
        String(sysInfo),
        userState
    );
    const { options: buyOptions, loading: buyLoading } = useFilterOptions(
        "BUY",
        String(sysInfo),
        userState
    );


    const handleSelectTab = (next: Dimension) => {
        if (next === dimension) return;
        onChangeDimension(next);
    };


    /* TOUR SYSTEM */
    //const per blocco interazioni durante gli step del tour
    const { isOpen, index: tourIndex } = useTour();
    const lockInteractions = isOpen && (tourIndex === 1);

    //funzione per ignorare la chiusura dei menu contestuali durante il tour    
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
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

    useEffect(() => {
        let cancelled = false;

        if (BRANDS_CACHE) {
            setBrands(BRANDS_CACHE);
            setBrandsLoading(false);
            return;
        }

        setBrandsLoading(true);

        const ac = new AbortController();

        const ChangeLoadStatus = ({ bool }: { from: string; bool: boolean }) =>
            setBrandsLoading(bool);

        const setData = (res: any) => {
            const arr = Array.isArray(res) ? (res as BrandDoc[]) : [];
            BRANDS_CACHE = arr;
            if (!cancelled) {
                setBrands(arr);
            }
        };

        GetCategoriesAPI({
            abortController: ac,
            setData,
            ChangeLoadStatus,
        });

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <>
            {lockInteractions && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 10,
                        pointerEvents: "auto",
                    }}
                    onClickCapture={(e) => e.stopPropagation()}
                />
            )}

            <FDBox variant="gradient" border={true} radius="md" pad="sm"
                data-tour="fatturati-topbar"
                className="sticky top-0 sm:block md:flex flex-wrap justify-between gap-2 items-center space-x-2 px-6 z-1">
                <FDSelect
                    dataTour="fatturati-topbar-dimension"
                    options={mobileTabOptions}
                    value={dimension}
                    onChange={(v) => handleSelectTab(v as Dimension)}
                    className="min-w-[200px]"
                    size="sm"
                    radius="md"
                    clearable={false}
                />

                {/* ACTIONS: un solo container, i pulsanti switchano internamente (sm:hidden / hidden sm:inline-flex) */}
                <div className="flex gap-2 items-center justify-end mt-2 md:mt-0">
                    {/* RESET (stesso su mobile/desktop) */}
                    <FDIconButton
                        dataTour="fatturati-topbar-reset-filters"
                        icon={IoReloadOutline({ size: 18 })}
                        dataTooltipId="fatturati-tooltip"
                        dataTooltipContent="Reset di tutti i filtri"
                        disabled={loading || !canLoad}
                        onClick={onResetAllAndReload}
                    />

                    {/* INTERVALLO (mobile icon / desktop button) */}
                    <div
                        ref={calendarBtnRef}
                        className="flex items-center"
                        data-tour="fatturati-topbar-intervallo"
                    >
                        <div className="sm:hidden">
                            <FDIconButton
                                icon={IoCalendarNumberOutline({ size: 18 })}
                                dataTooltipId="fatturati-tooltip"
                                dataTooltipContent="Intervallo"
                                onClick={() => setCalendarMenuOpen(true)}
                            />
                        </div>

                        <div className="hidden sm:inline-flex">
                            <FDButton
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={() => setCalendarMenuOpen(true)}
                            >
                                <CalendarIcon className="mr-1.5" />
                                Intervallo
                            </FDButton>
                        </div>
                    </div>

                    {/* FILTRI (mobile icon / desktop button) */}
                    <div ref={filterBtnRef} className="flex items-center" data-tour="fatturati-topbar-filtri">
                        <div className="sm:hidden">
                            <FDIconButton
                                icon={MdFilterList({ size: 18 })}
                                dataTooltipId="fatturati-tooltip"
                                dataTooltipContent="Filtri"
                                onClick={() => setFiltersOpen(true)}
                            />
                        </div>

                        <div className="hidden sm:inline-flex">
                            <FDButton
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={() => setFiltersOpen(true)}
                                dataTooltipId="fatturati-tooltip"
                                dataTooltipContent={filtersTooltip}
                            >
                                <FilterIcon className="mr-1.5" />
                                Filtri
                                {filtersCount > 0 && (
                                    <span className="text-xs nex-op-accent ml-1 font-bold">
                                        ({filtersCount})
                                    </span>
                                )}
                            </FDButton>
                        </div>
                    </div>

                    {/* EXPORT (mobile icon / desktop button) */}
                    <div className="flex items-center">
                        <div className="sm:hidden">
                            <FDIconButton
                                icon={MdDownload({ size: 18 })}
                                dataTooltipId={canExport ? "fatturati-tooltip" : undefined}
                                dataTooltipContent={canExport ? "Download CSV" : undefined}
                                disabled={!canExport}
                                onClick={canExport ? onExport : undefined}
                            />
                        </div>

                        <div className="hidden sm:inline-flex" data-tour="fatturati-topbar-scaricaCSV">
                            <FDButton
                                variant="outline"
                                color="neutral"
                                size="small"
                                onClick={canExport ? onExport : undefined}
                                disabled={!canExport}
                                dataTooltipId="fatturati-tooltip"
                                dataTooltipContent="Prima cercare e poi scaricare"
                                icon={<DownloadIcon className="mr-1.5" />}
                                loading={loadStatus.export_data}
                            >
                                Scarica CSV
                            </FDButton>
                        </div>
                    </div>

                    {/* SEARCH (mobile icon / desktop button) */}
                    <div className="flex items-center">
                        <div className="sm:hidden">
                            <FDIconButton
                                icon={<SearchIcon size={18} />}
                                disabled={loading || !canLoad || loadStatus.export_data}
                                onClick={onSearch}
                                dataTooltipId={!loading && canLoad ? "fatturati-tooltip" : undefined}
                                dataTooltipContent="Cerca"
                                loading={loading}
                            />
                        </div>

                        <div className="hidden sm:inline-flex" data-tour="fatturati-topbar-cerca">
                            <FDButton
                                variant="solid"
                                color="primary"
                                size="small"
                                onClick={onSearch}
                                disabled={!canLoad || loadStatus.export_data}
                                loading={loading}
                                icon={<SearchIcon />}
                            >
                                Cerca
                            </FDButton>
                        </div>
                    </div>
                </div>
            </FDBox>

            <ContextMenu panelPresentation="adaptive"
                openFor={calendarMenuOpen}
                pos={calendarBtnRef}
                //onClose={() => setCalendarMenuOpen(false)}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    setCalendarMenuOpen(false);
                }}
                placement="auto"
                panel={
                    <CalendarMenu
                        from={from}
                        to={to}
                        setRange={setRange}
                        compareMode={compareMode}
                        setCompareMode={setCompareMode}
                        compareFrom={compareFrom}
                        compareTo={compareTo}
                        setCompareRange={setCompareRange}
                        compareOptions={compareOptions}
                        onResetAll={onResetDates}
                    />
                }
            />

            <ContextMenu panelPresentation="adaptive"
                openFor={filtersOpen}
                pos={filterBtnRef}
                //onClose={() => setFiltersOpen(false)}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    setFiltersOpen(false);
                }}
                placement="auto"
                panel={
                    <FiltersMenu
                        sysInfo={sysInfo} setSysInfo={setSysInfo}

                        cli={cli} setCli={setCli}
                        customerOptions={customerOptions} setCustomerOptions={setCustomerOptions}

                        brands={brands} brandsLoading={brandsLoading}

                        capo={capo} setCapo={setCapo} capoOptions={capoOptions} capoLoading={capoLoading}
                        mag={mag} setMag={setMag} magOptions={magOptions} magLoading={magLoading}
                        cnv={cnv} setCnv={setCnv} cnvOptions={cnvOptions} cnvLoading={cnvLoading}
                        arg={arg} setArg={setArg} argOptions={argOptions} argLoading={argLoading}
                        cca={cca} setCca={setCca} ccaOptions={ccaOptions} ccaLoading={ccaLoading}
                        age={age} setAge={setAge} ageOptions={ageOptions} ageLoading={ageLoading}
                        buy={buy} setBuy={setBuy} buyOptions={buyOptions} buyLoading={buyLoading}
                        assignedCustomersOnly={assignedCustomersOnly}
                        setAssignedCustomersOnly={setAssignedCustomersOnly}
                        disableAssignedCustomersOnly={disableAssignedCustomersOnly}
                        splitByAgent={splitByAgent}
                        setSplitByAgent={setSplitByAgent}
                        dimension={dimension}
                        onReset={onResetFilters}
                        canImpersonate={canImpersonate}
                        setBrandFilters={setBrandFilters}
                        brandSelection={brandSelection}
                        setBrandSelection={setBrandSelection}
                    />
                }
            />
        </>
    );
};

export default TopBar;
