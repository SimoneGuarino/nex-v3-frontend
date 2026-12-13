import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { format, startOfYear } from "date-fns";
import { enqueueSnackbar } from "components/MessageBox";

import {
    FATTURATI_FORBIDDEN_MESSAGE,
    hasCustomerOwnershipFilter,
    notifyFatturatiApiError,
    serializeFatturatiApiError,
    type CompareMode,
    type Dimension,
    type FatturatiBusinessFilters,
    type Granularity,
} from "./fetchdata/common";
import {
    FatturatiSeriesDataAPI,
    type FatturatiSeriesResponse,
} from "./fetchdata/series";
import {
    FatturatiBreakdownDataAPI,
    extractBreakdownRevenueYearKeys,
    type FatturatiBreakdownResponse,
    type RevenueYearKey,
} from "./fetchdata/breakdown";
import { FatturatiExportDataAPI } from "./fetchdata/export";

import LineChart, { type LineChartPublicStats } from "./components/charts/LineChart";
import BreakdownBarChart, { type BreakdownTotals } from "./components/charts/BarChart";
import TopBar from "./components/TopBar";

import { useUserContext } from "context/UserContext";

import { Tooltip } from "react-tooltip";
import type { FDSelectOption } from "@nex/fd-ui";

import { CheckAdminPermissions } from "utils/checkAdminPermissions";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";

import type { BrandFiltersOut } from "./components/BrandsPanel";
import {
    emptyBrandFilterSelection,
    type BrandFilterSelection,
} from "./components/brandFilterSelection";

import TablePanel, { type HeaderSortPayload } from "./components/TablePanel";
import StatsPanels from "./components/StatsPanels";
//tour
import { useSectionTour } from "tour/useSectionTour";
import { Role } from "tour/types";
import { ChangeLoadStatusArgs, LoadStatus } from "./types/load";
import { CustomerOption } from "types/customers";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type SysInfo = "FOCELDA" | "ADJ";


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
const COMPARE_OPTIONS: FDSelectOption[] = [
    { value: "none", label: "nessuno" },
    { value: "yoy", label: "anno su anno" },
    { value: "custom", label: "intervallo personalizzato" },
];

const VALID_DIMENSIONS: Dimension[] = [
    "AGENT",
    "CLIENT",
    "CAPO",
    "CNV",
    "BUY",
    "PRF",
    "LIP",
    "GRU",
    "FAM",
    "ARG",
];

const PANEL_KEY = "fatturati";
const BREAKDOWN_PAGE_SIZE = 50;
const BREAKDOWN_SORT_FIELD_BY_COLUMN_KEY: Record<string, string> = {
    code: "code",
    label: "label",
    qta: "qta",
    revenue: "revenue",
    profit: "profit",
    marginPct: "marginPct",
};
const BREAKDOWN_EXPORT_BASE_COLUMNS = [
    "code",
    "label",
    "qta",
    "revenue",
    "profit",
    "marginPct",
] as const;

function normalizeBreakdownSort(
    sort: HeaderSortPayload,
    canViewMargins = true
): string | undefined {
    const field = BREAKDOWN_SORT_FIELD_BY_COLUMN_KEY[String(sort.columnKey || "").trim()];
    if (!field) return undefined;

    if (!canViewMargins && (field === "profit" || field === "marginPct")) {
        return "-revenue";
    }

    if (sort.sortDirection === 1) return field;
    if (sort.sortDirection === 2) return `-${field}`;

    return undefined;
}

function buildBreakdownExportColumns(
    yearKeys: RevenueYearKey[],
    dimension: Dimension,
    canViewMargins: boolean
): string[] {
    const baseColumns =
        dimension === "CLIENT"
            ? [
                "code",
                "label",
                "agentCode",
                "agentCodes",
                "qta",
                "revenue",
                "profit",
                "marginPct",
            ]
            : [...BREAKDOWN_EXPORT_BASE_COLUMNS];
    const effectiveBaseColumns = canViewMargins
        ? baseColumns
        : baseColumns.filter((column) => column !== "profit" && column !== "marginPct");
    const revenueIndex = effectiveBaseColumns.indexOf("revenue");
    if (revenueIndex < 0 || yearKeys.length === 0) {
        return effectiveBaseColumns;
    }

    return [
        ...effectiveBaseColumns.slice(0, revenueIndex + 1),
        ...yearKeys,
        ...effectiveBaseColumns.slice(revenueIndex + 1),
    ];
}

function normalizeInitialCliFilters(searchParams: URLSearchParams): CustomerOption[] {
    const values = searchParams
        .getAll("CLI")
        .flatMap((value) => String(value ?? "").split(","))
        .map((value) => value.trim())
        .filter((value) => {
            const normalized = value.toLowerCase();
            return value !== "" && normalized !== "undefined" && normalized !== "null";
        });

    return Array.from(new Set(values)).map((code) => ({
        codiceCliente: code,
        ragioneSociale: code,
    }));
}

function cloneBrandFilters(filters: BrandFiltersOut): BrandFiltersOut {
    return {
        ...(filters.PRF?.length ? { PRF: [...filters.PRF] } : {}),
        ...(filters.LIP?.length ? { LIP: [...filters.LIP] } : {}),
        ...(filters.GRU?.length ? { GRU: [...filters.GRU] } : {}),
        ...(filters.FAM?.length ? { FAM: [...filters.FAM] } : {}),
    };
}

function buildBusinessFilters(args: {
    capo: string[];
    cli: CustomerOption[];
    mag: string[];
    cnv: string[];
    arg: string[];
    cca: string[];
    age: string[];
    buy: string[];
    brandFilters: BrandFiltersOut;
}): FatturatiBusinessFilters {
    const { capo, cli, mag, cnv, arg, cca, age, buy, brandFilters } = args;

    return {
        ...(capo.length ? { CAPO: capo } : {}),
        ...(cli.length ? { CLI: cli.map((customer) => customer.codiceCliente) } : {}),
        ...(mag.length ? { MAG: mag } : {}),
        ...(cnv.length ? { CNV: cnv } : {}),
        ...(arg.length ? { ARG: arg } : {}),
        ...(cca.length ? { CCA: cca } : {}),
        ...(age.length ? { AGE: age } : {}),
        ...(buy.length ? { BUY: buy } : {}),
        ...(brandFilters.PRF?.length ? { PRF: brandFilters.PRF } : {}),
        ...(brandFilters.LIP?.length ? { LIP: brandFilters.LIP } : {}),
        ...(brandFilters.GRU?.length ? { GRU: brandFilters.GRU } : {}),
        ...(brandFilters.FAM?.length ? { FAM: brandFilters.FAM } : {}),
    };
}


/**
 * Risolve l'etichetta del ruolo a partire dal valore (numero/stringa) usando la mappa in env
 * @param rawRole
 * @returns
 */
function resolveRoleLabel(rawRole: unknown): string {
    try {
        const map = JSON.parse(
            String(import.meta.env.VITE_ROLES || "{}")
        ) as Record<string, string>;

        if (typeof rawRole === "number") return map[String(rawRole)] ?? String(rawRole);

        if (typeof rawRole === "string") {
            const n = Number(rawRole);
            if (!Number.isNaN(n) && map[String(n)]) return map[String(n)];
            return rawRole;
        }
    } catch {
    }
    return "";
};

/**
 * Verifica se l'utente può impersonare (modalità admin) per il pannello corrente
 * @param userState
 * @returns
 */
function canImpersonateForPanel(userState: any): boolean {
    const roleLabel = resolveRoleLabel(userState?.details?.ruolo);
    const permissions = userState?.details?.permissions;

    const hasPanelAdmin = CheckAdminPermissions({
        userRole: roleLabel,
        permissions,
        panelToCheck: PANEL_KEY,
        where: 0,
    });

    return (
        hasPanelAdmin ||
        roleLabel === "Amministrativo" ||
        roleLabel === "Admin" ||
        roleLabel === "Dev"
    );
};

/**
 * Determina la modalità (admin/agent) in base a ruolo e permessi
 * @param userState
 * @returns
 */


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Pagina Fatturati: gestisce filtri, fetch serie temporale, breakdown, export e visualizzazione
 * @returns
 */
export function Fatturati() {
    const [userState] = useUserContext();
    const [userContext] = useUserContext() as any;
    const { hasCap, isReady: authzReady } = useAuthz();
    const authzAvailable = Boolean(userState?.details?.authz);
    const hasMarginMaskCap =
        authzReady && authzAvailable && hasCap(CAPS.FATTURATI_MARGIN_MASK);

    const today = new Date();
    const defaultFrom = format(startOfYear(today), "yyyy-MM-dd");
    const defaultTo = format(today, "yyyy-MM-dd");

    const searchParams = useMemo(() => {
        if (typeof window === "undefined") return new URLSearchParams("");
        return new URLSearchParams(window.location.search);
    }, []);

    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const sysInfoParam = searchParams.get("sysInfo") as SysInfo | null;
    const dimensionParamRaw = searchParams.get("dimension");

    const initialDimension: Dimension =
        dimensionParamRaw && VALID_DIMENSIONS.includes(dimensionParamRaw as Dimension)
            ? (dimensionParamRaw as Dimension)
            : "CLIENT";

    const initialSysInfo: SysInfo | string =
        sysInfoParam && (sysInfoParam === "FOCELDA" || sysInfoParam === "ADJ")
            ? sysInfoParam
            : "FOCELDA";

    const initialCliFilter = normalizeInitialCliFilters(searchParams);

    const [from, setFrom] = useState<string>(fromParam || defaultFrom); //date applicate (BE + grafici)
    const [to, setTo] = useState<string>(toParam || defaultTo); //date applicate (BE + grafici)
    const [granularity, setGranularity] = useState<Granularity>("month"); //granularità serie

    const [compareMode, setCompareMode] = useState<CompareMode>("none"); //modalità confronto applicata
    const [compareFrom, setCompareFrom] = useState<string>(""); //inizio confronto custom applicato
    const [compareTo, setCompareTo] = useState<string>(""); //fine confronto custom applicato

    const [uiFrom, setUiFrom] = useState<string>(fromParam || defaultFrom); //date UI (bozza)
    const [uiTo, setUiTo] = useState<string>(toParam || defaultTo); //date UI (bozza)
    const [uiCompareMode, setUiCompareMode] = useState<CompareMode>("none"); //modalità confronto UI (bozza)
    const [uiCompareFrom, setUiCompareFrom] = useState<string>(""); //inizio confronto custom UI
    const [uiCompareTo, setUiCompareTo] = useState<string>(""); //fine confronto custom UI

    const [capo, setCapo] = useState<string[]>([]); //Filtro cash and carry 
    const [cli, setCli] = useState<CustomerOption[]>(initialCliFilter); //Filtro clienti
    const [mag, setMag] = useState<string[]>([]); //Filtro magazzino
    const [cnv, setCnv] = useState<string[]>([]); //Filtro canale di vendita
    const [arg, setArg] = useState<string[]>([]); //Filtro area geografica
    const [cca, setCca] = useState<string[]>([]); //Filtro causale di vendita
    const [age, setAge] = useState<string[]>([]); //Filtro agente (ADMIN)
    const [buy, setBuy] = useState<string[]>([]); //Filtro buyer (ADMIN)
    const [assignedCustomersOnly, setAssignedCustomersOnly] = useState<boolean>(false);
    const [splitByAgent, setSplitByAgent] = useState<boolean>(false);
    const [brandFilters, setBrandFilters] = useState<BrandFiltersOut>({}); //filtri brand applicati
    const [uiCapo, setUiCapo] = useState<string[]>([]);
    const [uiCli, setUiCli] = useState<CustomerOption[]>(initialCliFilter);
    const [uiMag, setUiMag] = useState<string[]>([]);
    const [uiCnv, setUiCnv] = useState<string[]>([]);
    const [uiArg, setUiArg] = useState<string[]>([]);
    const [uiCca, setUiCca] = useState<string[]>([]);
    const [uiAge, setUiAge] = useState<string[]>([]);
    const [uiBuy, setUiBuy] = useState<string[]>([]);
    const [uiAssignedCustomersOnly, setUiAssignedCustomersOnly] = useState<boolean>(false);
    const [uiSplitByAgent, setUiSplitByAgent] = useState<boolean>(false);
    const [uiBrandFilters, setUiBrandFilters] = useState<BrandFiltersOut>({});
    const [uiBrandSelection, setUiBrandSelection] = useState<BrandFilterSelection>(emptyBrandFilterSelection);

    const [sysInfo, setSysInfo] = useState<SysInfo | string>(initialSysInfo); //sorgente dati (FOCELDA | ADJ)
    const [dimension, setDimension] = useState<Dimension>(initialDimension); //dimensione breakdown/tab

    const [data, setData] = useState<FatturatiSeriesResponse | null>(null); //risposta serie temporale
    const [breakdown, setBreakdown] = useState<FatturatiBreakdownResponse | null>(null); //risposta breakdown

    // Il backend resta la fonte di verità per la protezione del dato.
    // Il fallback su metadata evita che uno snapshot authz FE non ancora aggiornato
    // faccia comparire colonne vuote (0) quando profit/marginPct sono già mascherati lato API.
    const marginMaskedByBackend = Boolean(
        breakdown?.metadata?.marginMasked ?? data?.metadata?.marginMasked
    );
    const canViewMargins =
        authzReady &&
        authzAvailable &&
        !hasMarginMaskCap &&
        !marginMaskedByBackend;

    /** Stato di caricamento per le serie temporali e il breakdown */
    const [seriesLoading, setSeriesLoading] = useState<boolean>(false); //loading serie
    const [breakdownLoading, setBreakdownLoading] = useState<boolean>(false); //loading breakdown
    /** load status (export + altre azioni che richiedono feedback) */
    const [loadStatus, setLoadStatus] = useState<LoadStatus>({
        export_data: false, // export CSV
    });
    /** Funzione per cambiare lo stato di caricamento */
    const ChangeLoadStatus = ({ from, bool }: ChangeLoadStatusArgs) => {
        setLoadStatus((prev: LoadStatus) => ({ ...prev, [from]: bool !== undefined ? bool : !prev[from] }));
    };

    //const [refreshKey, setRefreshKey] = useState(0); //chiave per forzare reload
    const [lineStats, setLineStats] = useState<LineChartPublicStats | null>(null); //statistiche esposte dal grafico
    const [showCharts, setShowCharts] = useState<boolean>(true); //toggle visibilità grafici

    //stati per le action del tour
    const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [ctxOpenFor, setCtxOpenFor] = useState(false);

    //stato sort server-side della tabella breakdown
    const [breakdownSortState, setBreakdownSortState] = useState<HeaderSortPayload>({
        columnKey: "",
        sortDirection: 0,
    });

    const canImpersonate = useMemo(() => canImpersonateForPanel(userState), [userState]); //stato per definire se l'utente puo impersonare un agente

    const roleLabel = useMemo(
        () => resolveRoleLabel(userState?.details?.ruolo),
        [userState?.details?.ruolo]
    );

    const isAgentOnly = useMemo(
        () => roleLabel === "Commerciale" && !canImpersonate,
        [roleLabel, canImpersonate]
    );
    const disableAssignedCustomersOnly = useMemo(
        () => canImpersonate && uiAge.length === 0,
        [canImpersonate, uiAge.length]
    );

    const effectiveDimension: Dimension = useMemo(() => {
        if (isAgentOnly && (dimension === "AGENT" || dimension === "BUY")) return "CLIENT";
        return dimension;
    }, [isAgentOnly, dimension]);


    const businessFilters = useMemo<FatturatiBusinessFilters>(
        () =>
            buildBusinessFilters({
                capo,
                cli,
                mag,
                cnv,
                arg,
                cca,
                age,
                buy,
                brandFilters,
            }),
        [age, arg, brandFilters, buy, capo, cca, cli, cnv, mag]
    );

    useEffect(() => {
        if (isAgentOnly && (dimension === "AGENT" || dimension === "BUY")) {
            setDimension("CLIENT");
        }
    }, [dimension, isAgentOnly]);

    useEffect(() => {
        if (disableAssignedCustomersOnly && uiAssignedCustomersOnly) {
            setUiAssignedCustomersOnly(false);
        }
    }, [disableAssignedCustomersOnly, uiAssignedCustomersOnly]);

    const clearLoadedData = useCallback(() => {
        setData(null);
        setBreakdown(null);
        setLineStats(null);
    }, []);

    const clearCliSearchParam = useCallback(() => {
        if (typeof window === "undefined") return;

        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete("CLI");

        const nextSearch = nextUrl.searchParams.toString();
        const nextHref = `${nextUrl.pathname}${nextSearch ? `?${nextSearch}` : ""}${nextUrl.hash}`;

        window.history.replaceState(window.history.state, "", nextHref);
    }, []);

    const handleFatturatiError = useCallback(
        (
            errorState: unknown,
            fallbackMessage: string,
            options?: { hasOwnershipCliFilter?: boolean; silent?: boolean }
        ) =>
            notifyFatturatiApiError(errorState, fallbackMessage, {
                silent: options?.silent,
                forbiddenMessage: options?.hasOwnershipCliFilter
                    ? FATTURATI_FORBIDDEN_MESSAGE
                    : undefined,
            }),
        []
    );

    const ensureAssignedCustomersOnlyRequirements = useCallback((args: {
        assignedCustomersOnly: boolean;
        age: string[];
    }) => {
        if (!(canImpersonate && args.assignedCustomersOnly && args.age.length === 0)) {
            return true;
        }

        enqueueSnackbar("Seleziona almeno un agente per usare il filtro solo clienti assegnati.", {
            title: "Attenzione",
            type: "warning",
        });
        return false;
    }, [canImpersonate]);

    /* TOUR SYSTEM  */
    // trick per aprire e chiudere il pannello filtri in base al ruolo commerciale o admin/amministrativo/dev
    // l'amministrativo ha uno step in più rispetto al commerciale perciò definisco i ruoli autorizzati
    // creo openFiltersStep e closeFiltersStep per gestire apertura e chiusura del pannello filtri in base al ruolo definito prima
    // chiamo openFiltersStep e closeFiltersStep direttamente dalle actions del tour
    const role = (userContext?.details?.ruolo as Role) ?? "Tester";
    const isAuthorized = role === "Admin" || role === "Dev" || role === "Amministrativo";
    const openFiltersStep = isAuthorized ? 8 : 7;
    const closeFiltersStep = isAuthorized ? 9 : 8;
    const openCtxStep = isAuthorized ? 17 : 16;
    const closeCtxStep = isAuthorized ? 16 : 17;

    useSectionTour({
        id: "nex_v2_fatturati",
        version: "2.0.0",
        user: {
            id: userContext?.details?._id ?? "",
            role: (userContext?.details?.ruolo as Role) ?? "Tester",
        },
        keys: "fatturati",
        actions: {
            2: () => { setCalendarMenuOpen(false); },
            3: () => { setCalendarMenuOpen(true); },
            4: () => { setCalendarMenuOpen(false); setFiltersOpen(false) },
            5: () => { setFiltersOpen(true) },
            [openFiltersStep]: () => { setFiltersOpen(true) },
            [closeFiltersStep]: () => { setFiltersOpen(false) },
            15: () => { setCtxOpenFor(false) },
            [openCtxStep]: () => { setCtxOpenFor(true) },
            [closeCtxStep]: () => { setCtxOpenFor(false) },
            18: () => { setCtxOpenFor(false) },
            // 6: () => setPreviewOpen(false),
            // 10: () => {
            //     const firstCategory = dataRef.current?.[0];
            //     const firstFile = firstCategory?.files?.[0] ?? null;

            //     if (firstCategory?.categoria) setPreviewCategoria(firstCategory.categoria);
            //     if (firstFile) setPreviewFile(firstFile);

            //     setPreviewOpen(true);
            // },
            // 11: () => setPreviewOpen(false),
        },
    });

    /**
     * Caricamento dati (serie + breakdown) in base ai filtri applicati
     * @param overrides Possibili override di granularità e dimensione
     * @return {Promise<void>} 
     */
    const loadData = useCallback(async (overrides?: {
        granularity?: Granularity;
        dimensionOverride?: Dimension;
        onlySeries?: boolean;
        // FIX BUG (doppio click su cerca per aggiornare i dati da intervallo date) 
        // Override dei parametri "applicati" (range + confronto) perché loadData viene chiamata nello stesso tick dei setState;
        // in React lo state non è immediatamente aggiornato, quindi senza override loadData leggerebbe ancora i valori precedenti "stale" (React applica i setState in modo asincrono).
        from?: string;
        to?: string;
        compareMode?: CompareMode;
        compareFrom?: string;
        compareTo?: string;
        // FIX BUG (Stesso problema di intervallo date->cerca: reset + loadData nello stesso tick)
        // Stessa logica applicata per intervallo date -> cerca
        sysInfo?: SysInfo | string;
        filters?: FatturatiBusinessFilters;
        assignedCustomersOnly?: boolean;
        splitByAgent?: boolean;
        onlyBreakdown?: boolean;
        breakdownSortOverride?: string;
        allowCliFallbackOnForbidden?: boolean;
    }) => {
        const ac = new AbortController();
        const onlySeries = overrides?.onlySeries === true;
        const onlyBreakdown = overrides?.onlyBreakdown === true;
        const breakdownSortValue =
            overrides?.breakdownSortOverride ??
            normalizeBreakdownSort(breakdownSortState, canViewMargins);

        setLineStats(null);
        if (!onlySeries) setBreakdown(null);

        let dim: Dimension = overrides?.dimensionOverride ?? dimension;

        if (isAgentOnly && (dim === "AGENT" || dim === "BUY")) {
            dim = "CLIENT";
        };

        if (dim !== dimension) {
            setDimension(dim);
        };

        const effectiveGran = overrides?.granularity ?? granularity;

        // Valori effettivi usati nelle chiamate API.
        // Se arrivano override (es. da "Cerca"), usiamo quelli; altrimenti lo stato attuale.
        const effectiveFrom = overrides?.from ?? from;
        const effectiveTo = overrides?.to ?? to;

        const effectiveCompareMode = overrides?.compareMode ?? compareMode;
        const effectiveCompareFrom = overrides?.compareFrom ?? compareFrom;
        const effectiveCompareTo = overrides?.compareTo ?? compareTo;

        const effectiveSysInfo = overrides?.sysInfo ?? sysInfo;
        const effectiveBusinessFilters = overrides?.filters ?? businessFilters;
        const effectiveAssignedCustomersOnly =
            overrides?.assignedCustomersOnly ?? assignedCustomersOnly;
        const requestedSplitByAgent = overrides?.splitByAgent ?? splitByAgent;
        const effectiveSplitByAgent = dim === "CLIENT" ? requestedSplitByAgent : undefined;
        const hasOwnershipCliFilter =
            isAgentOnly && hasCustomerOwnershipFilter(effectiveBusinessFilters);

        const retryWithoutCliOnForbidden = async () => {
            if (!overrides?.allowCliFallbackOnForbidden || !hasOwnershipCliFilter) {
                return false;
            }

            const fallbackFilters = { ...effectiveBusinessFilters };
            delete fallbackFilters.CLI;

            setCli([]);
            setUiCli([]);
            clearCliSearchParam();

            await loadData({
                ...overrides,
                filters: fallbackFilters,
                allowCliFallbackOnForbidden: false,
            });

            return true;
        };

        // Base params riutilizzabili per evitare duplicazioni.
        // In questo modo, se in futuro aggiungiamo/ritocchiamo un parametro del range, lo facciamo in un solo punto.
        // invece di aggiornare 10 fetch mano a mano, centralizziamo il range in 1 posto e poi nelle fetch cambiamo la riga params
        const seriesBaseParams = {
            from: effectiveFrom,
            to: effectiveTo,
            granularity: effectiveGran,
            compareMode: effectiveCompareMode,
            ...(effectiveCompareMode === "custom" && effectiveCompareFrom && effectiveCompareTo
                ? { compareFrom: effectiveCompareFrom, compareTo: effectiveCompareTo }
                : {}),
            sysInfo: effectiveSysInfo,
            dimension: dim,
            assignedCustomersOnly: effectiveAssignedCustomersOnly,
            splitByAgent: effectiveSplitByAgent,
            filters: effectiveBusinessFilters,
        };

        const breakdownBaseParams = {
            from: effectiveFrom,
            to: effectiveTo,
            sysInfo: effectiveSysInfo,
            dimension: dim,
            compareMode: effectiveCompareMode,
            compareFrom: effectiveCompareFrom,
            compareTo: effectiveCompareTo,
            page: 1,
            pageSize: BREAKDOWN_PAGE_SIZE,
            sort: breakdownSortValue,
            assignedCustomersOnly: effectiveAssignedCustomersOnly,
            splitByAgent: effectiveSplitByAgent,
            filters: effectiveBusinessFilters,
        };

        // La serie in modalità "agent" non passa dimension,
        // ma deve ereditare i filtri business applicati (es. CLI).
        if (onlySeries) {
            try {
                const response = await FatturatiSeriesDataAPI({
                    userContext: userState,
                    abortController: ac,
                    params: seriesBaseParams,
                    setStatus: (on) => setSeriesLoading(on),
                });
                setData(response);
            } catch (errorState: unknown) {
                const serialized = serializeFatturatiApiError(
                    errorState,
                    "Sembra che ci sia stato un problema nel recupero della serie temporale.",
                    {
                        forbiddenMessage: hasOwnershipCliFilter
                            ? FATTURATI_FORBIDDEN_MESSAGE
                            : undefined,
                    }
                );

                if (serialized.isForbidden) {
                    if (await retryWithoutCliOnForbidden()) return;

                    clearLoadedData();
                    handleFatturatiError(
                        errorState,
                        "Sembra che ci sia stato un problema nel recupero della serie temporale.",
                        { hasOwnershipCliFilter }
                    );
                    return;
                }

                setData(null);
                handleFatturatiError(
                    errorState,
                    "Sembra che ci sia stato un problema nel recupero della serie temporale."
                );
            }
            return;
        }

        if (onlyBreakdown) {
            try {
                const response = await FatturatiBreakdownDataAPI({
                    userContext: userState,
                    abortController: ac,
                    params: breakdownBaseParams,
                    setStatus: (on) => setBreakdownLoading(on),
                });
                setBreakdown(response);
            } catch (errorState: unknown) {
                const serialized = serializeFatturatiApiError(
                    errorState,
                    "Sembra che ci sia stato un problema nel recupero del breakdown.",
                    {
                        forbiddenMessage: hasOwnershipCliFilter
                            ? FATTURATI_FORBIDDEN_MESSAGE
                            : undefined,
                    }
                );

                if (serialized.isForbidden) {
                    if (await retryWithoutCliOnForbidden()) return;

                    clearLoadedData();
                    handleFatturatiError(
                        errorState,
                        "Sembra che ci sia stato un problema nel recupero del breakdown.",
                        { hasOwnershipCliFilter }
                    );
                    return;
                }

                setBreakdown(null);
                handleFatturatiError(
                    errorState,
                    "Sembra che ci sia stato un problema nel recupero del breakdown."
                );
            }
            return;
        }

        const [seriesResult, breakdownResult] = await Promise.allSettled([
            FatturatiSeriesDataAPI({
                userContext: userState,
                abortController: ac,
                params: seriesBaseParams,
                setStatus: (on) => setSeriesLoading(on),
            }),
            FatturatiBreakdownDataAPI({
                userContext: userState,
                abortController: ac,
                params: breakdownBaseParams,
                setStatus: (on) => setBreakdownLoading(on),
            }),
        ]);

        const rejectedResults = [
            seriesResult.status === "rejected"
                ? {
                    reason: seriesResult.reason,
                    fallback: "Sembra che ci sia stato un problema nel recupero della serie temporale.",
                }
                : null,
            breakdownResult.status === "rejected"
                ? {
                    reason: breakdownResult.reason,
                    fallback: "Sembra che ci sia stato un problema nel recupero del breakdown.",
                }
                : null,
        ].filter(Boolean) as Array<{ reason: unknown; fallback: string }>;

        const forbiddenResult = rejectedResults.find(({ reason, fallback }) =>
            serializeFatturatiApiError(reason, fallback, {
                forbiddenMessage: hasOwnershipCliFilter
                    ? FATTURATI_FORBIDDEN_MESSAGE
                    : undefined,
            }).isForbidden
        );

        if (forbiddenResult) {
            if (await retryWithoutCliOnForbidden()) return;

            clearLoadedData();
            handleFatturatiError(forbiddenResult.reason, forbiddenResult.fallback, {
                hasOwnershipCliFilter,
            });
            return;
        }

        if (seriesResult.status === "fulfilled") {
            setData(seriesResult.value);
        } else {
            setData(null);
            handleFatturatiError(
                seriesResult.reason,
                "Sembra che ci sia stato un problema nel recupero della serie temporale."
            );
        }

        if (breakdownResult.status === "fulfilled") {
            setBreakdown(breakdownResult.value);
        } else {
            setBreakdown(null);
            handleFatturatiError(
                breakdownResult.reason,
                "Sembra che ci sia stato un problema nel recupero del breakdown."
            );
        }
    }, [
        assignedCustomersOnly,
        breakdownSortState,
        businessFilters,
        canViewMargins,
        clearCliSearchParam,
        clearLoadedData,
        compareFrom,
        compareMode,
        compareTo,
        dimension,
        from,
        granularity,
        handleFatturatiError,
        isAgentOnly,
        splitByAgent,
        sysInfo,
        to,
        userState,
    ]);

    useEffect(() => {
        if (!userState?.token) return;
        void loadData({ allowCliFallbackOnForbidden: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userState?.token]);

    const canLoad = useMemo(() => {
        if (!uiFrom || !uiTo || !sysInfo) return false;
        if (uiCompareMode === "custom") return !!uiCompareFrom && !!uiCompareTo;
        return true;
    }, [uiFrom, uiTo, sysInfo, uiCompareMode, uiCompareFrom, uiCompareTo]);

    /**
     * Prepara le serie per il grafico a linee, cioè estrae solo le serie (senza metadata)
     * e determina la granularità effettiva da passare al grafico
     * @returns {InputSeries[]}
     */
    const chartSeries = useMemo(() => data?.series ?? [], [data]);
    const chartGran = useMemo(
        () =>
            data?.granularity === "day" || data?.granularity === "month" || data?.granularity === "week"
                ? data.granularity
                : granularity,
        [data, granularity]
    );
    const breakdownRevenueYearKeys = useMemo(
        () => extractBreakdownRevenueYearKeys(breakdown),
        [breakdown]
    );
    const breakdownExportColumns = useMemo(
        () => buildBreakdownExportColumns(
            breakdownRevenueYearKeys,
            effectiveDimension,
            canViewMargins
        ),
        [breakdownRevenueYearKeys, canViewMargins, effectiveDimension]
    );

    const tabLabelMap: Record<Dimension, string> = {
        AGENT: "Agenti",
        CLIENT: "Clienti",
        CAPO: "Cash & Carry",
        CNV: "Canali",
        BUY: "Buyers",
        PRF: "Brand",
        LIP: "Linee",
        GRU: "Gruppi",
        FAM: "Famiglie",
        ARG: "Area geografica",
    };

    const currentTabLabel = tabLabelMap[effectiveDimension];
    const mode = isAgentOnly ? "agent" : "admin";
    const agentCode = "";

    const chartTitle = useMemo(() => {
        const range = `${format(new Date(from), "dd/MM/yyyy")} → ${format(new Date(to), "dd/MM/yyyy")}`;
        const dimSuffix = currentTabLabel ? ` • ${currentTabLabel}` : "";
        if (mode === "agent") {
            return `Fatturato (Agente${agentCode ? ` ${agentCode}` : ""})${dimSuffix} – ${range}`;
        }
        return `Fatturato (Tutti i commerciali)${dimSuffix} – ${range}`;
    }, [mode, from, to, agentCode, currentTabLabel]);

    const resolvedChartTitle = useMemo(() => {
        const range = `${format(new Date(from), "dd/MM/yyyy")} -> ${format(new Date(to), "dd/MM/yyyy")}`;
        const dimSuffix = currentTabLabel ? ` - ${currentTabLabel}` : "";
        const scopeLabel = isAgentOnly ? "Perimetro commerciale" : "Tutti i commerciali";
        return `Fatturato (${scopeLabel})${dimSuffix} - ${range}`;
    }, [currentTabLabel, from, isAgentOnly, to]);

    const breakdownTitle = useMemo(() => {
        if (!currentTabLabel) return "Breakdown";
        return `Breakdown per ${currentTabLabel}`;
    }, [currentTabLabel]);


    // ——————————————————————————————————————————————————————————
    // FUNZIONI RESET
    // ——————————————————————————————————————————————————————————
    /** Reset UI dei filtri d'intervallo (cliccabile dal pannello intervallo "Reset") */
    const resetDatesUI = (t_?: Date, nextFrom?: string, nextTo?: string) => {
        const t = t_ || new Date();
        setUiFrom(nextFrom || format(startOfYear(t), "yyyy-MM-dd"));
        setUiTo(nextTo || format(t, "yyyy-MM-dd"));
        setUiCompareMode("none");
        setUiCompareFrom("");
        setUiCompareTo("");
    };

    /** Reset delle date applicate nei filtri d'intervallo */
    const resetDatesApplied = (t_?: Date, nextFrom?: string, nextTo?: string) => {
        const t = t_ || new Date();
        setFrom(nextFrom || format(startOfYear(t), "yyyy-MM-dd"));
        setTo(nextTo || format(t, "yyyy-MM-dd"));
        setCompareMode("none");
        setCompareFrom("");
        setCompareTo("");
    };

    /** Reset dei filtri business visibili nel pannello, senza toccare il dataset corrente */
    const resetUiBusinessFilters = () => {
        setUiCapo([]);
        setUiCli([]);
        setUiMag([]);
        setUiCnv([]);
        setUiArg([]);
        setUiCca([]);
        setUiAge([]);
        setUiBuy([]);
        setUiAssignedCustomersOnly(false);
        setUiSplitByAgent(false);
        setUiBrandFilters({});
        setUiBrandSelection(emptyBrandFilterSelection());
    };

    /** Reset dei filtri business applicati al dataset */
    const resetAppliedBusinessFilters = () => {
        setCapo([]);
        setCli([]);
        setMag([]);
        setCnv([]);
        setArg([]);
        setCca([]);
        setAge([]);
        setBuy([]);
        setAssignedCustomersOnly(false);
        setSplitByAgent(false);
        setBrandFilters({});
    };

    const resetAllFilters = () => {
        setSysInfo("FOCELDA");
        resetUiBusinessFilters();
        resetAppliedBusinessFilters();
    };

    /** Reset di tutti i filtri con reload dei dati */
    const resetAllAndReload = () => {
        const t = new Date();
        const nextFrom = format(startOfYear(t), "yyyy-MM-dd");
        const nextTo = format(t, "yyyy-MM-dd");

        // Reset applied range
        resetDatesUI(t, nextFrom, nextTo);
        resetDatesApplied(t, nextFrom, nextTo);
        resetAllFilters();

        // Override completo: evita qualsiasi valore "stale" (date + filtri + sysInfo)
        void loadData({
            // date/compare reset (coerente con resetDatesApplied)
            from: nextFrom,
            to: nextTo,
            compareMode: "none",
            compareFrom: "",
            compareTo: "",
            // sysInfo + filtri business resettati
            sysInfo: "FOCELDA",
            filters: {},
            assignedCustomersOnly: false,
            splitByAgent: false,
        });
    };


    // ——————————————————————————————————————————————————————————
    // HANDLER
    // ——————————————————————————————————————————————————————————
    /**
     * Gestione toggle granularità grafico
     * @param next Granularity
     */
    const handleChartToggleGranularity = (next: Granularity) => {
        setGranularity(next);
        void loadData({ granularity: next, onlySeries: true });
    };

    const handleTabChange = (next: Dimension) => {
        if (isAgentOnly && (next === "AGENT" || next === "BUY")) return;
        if (next === dimension) return;
        setDimension(next);
        void loadData({ dimensionOverride: next });
    };

    const applyFiltersAndSearch = () => {
        const nextCapo = [...uiCapo];
        const nextCli = [...uiCli];
        const nextMag = [...uiMag];
        const nextCnv = [...uiCnv];
        const nextArg = [...uiArg];
        const nextCca = [...uiCca];
        const nextAge = [...uiAge];
        const nextBuy = [...uiBuy];
        const nextAssignedCustomersOnly = uiAssignedCustomersOnly;
        const nextSplitByAgent = uiSplitByAgent;
        const nextBrandFilters = cloneBrandFilters(uiBrandFilters);
        const nextBusinessFilters = buildBusinessFilters({
            capo: nextCapo,
            cli: nextCli,
            mag: nextMag,
            cnv: nextCnv,
            arg: nextArg,
            cca: nextCca,
            age: nextAge,
            buy: nextBuy,
            brandFilters: nextBrandFilters,
        });

        if (!ensureAssignedCustomersOnlyRequirements({
            assignedCustomersOnly: nextAssignedCustomersOnly,
            age: nextAge,
        })) {
            return;
        }

        setFrom(uiFrom);
        setTo(uiTo);
        setCompareMode(uiCompareMode);
        setCompareFrom(uiCompareFrom);
        setCompareTo(uiCompareTo);
        setCapo(nextCapo);
        setCli(nextCli);
        setMag(nextMag);
        setCnv(nextCnv);
        setArg(nextArg);
        setCca(nextCca);
        setAge(nextAge);
        setBuy(nextBuy);
        setAssignedCustomersOnly(nextAssignedCustomersOnly);
        setSplitByAgent(nextSplitByAgent);
        setBrandFilters(nextBrandFilters);

        void loadData({
            from: uiFrom,
            to: uiTo,
            compareMode: uiCompareMode,
            compareFrom: uiCompareFrom,
            compareTo: uiCompareTo,
            sysInfo,
            filters: nextBusinessFilters,
            assignedCustomersOnly: nextAssignedCustomersOnly,
            splitByAgent: nextSplitByAgent,
            allowCliFallbackOnForbidden: true,
        });
    };

    const handleBreakdownSortChange = useCallback(
        ({ columnKey, sortDirection }: HeaderSortPayload) => {
            if (
                breakdownSortState.columnKey === columnKey &&
                breakdownSortState.sortDirection === sortDirection
            ) {
                return;
            }

            const nextSortState = { columnKey, sortDirection };
            setBreakdownSortState(nextSortState);

            void loadData({
                onlyBreakdown: true,
                breakdownSortOverride: normalizeBreakdownSort(nextSortState, canViewMargins),
            });
        },
        [breakdownSortState, canViewMargins, loadData]
    );

    /**
     * Gestione export CSV dei dati visualizzati
     * @returns void
     */
    const handleExport = () => {
        if (!breakdown) return;
        if (!ensureAssignedCustomersOnlyRequirements({ assignedCustomersOnly, age })) return;

        const ac = new AbortController();

        void FatturatiExportDataAPI({
            userContext: userState,
            abortController: ac,
            params: {
                from,
                to,
                sysInfo: String(sysInfo),
                dimension: effectiveDimension,
                compareMode,
                compareFrom,
                compareTo,
                sort: normalizeBreakdownSort(breakdownSortState, canViewMargins),
                assignedCustomersOnly,
                splitByAgent: effectiveDimension === "CLIENT" ? splitByAgent : undefined,
                filters: businessFilters,
                columns: breakdownExportColumns,
            },
            setStatus: (on) => ChangeLoadStatus({ from: "export_data", bool: on }),
        }).catch((errorState: unknown) => {
            const serialized = handleFatturatiError(
                errorState,
                "Sembra che ci sia stato un problema durante l'export, contatta un tecnico.",
                {
                    hasOwnershipCliFilter:
                        isAgentOnly && hasCustomerOwnershipFilter(businessFilters),
                }
            );

            if (serialized.isForbidden) {
                clearLoadedData();
            }
        });
    };

    const canExport = useMemo(() => !!breakdown && !breakdownLoading, [breakdown, breakdownLoading]);

    const { filtersCount, filtersTooltip } = useMemo(() => {
        const labels: string[] = [];

        capo.forEach((value) => labels.push(`Capo: ${value}`));
        cli.forEach((value) => labels.push(`Cliente: ${value.ragioneSociale}`));
        mag.forEach((value) => labels.push(`Magazzino: ${value}`));
        cnv.forEach((value) => labels.push(`Canale: ${value}`));
        arg.forEach((value) => labels.push(`Arg: ${value}`));
        cca.forEach((value) => labels.push(`C&C: ${value}`));
        age.forEach((value) => labels.push(`Agente: ${value}`));
        buy.forEach((value) => labels.push(`Buyer: ${value}`));
        if (assignedCustomersOnly) labels.push("Solo clienti assegnati");
        if (effectiveDimension === "CLIENT" && splitByAgent) labels.push("Dividi per agente");

        (brandFilters.PRF ?? []).forEach((value) => labels.push(`Brand: ${value}`));
        (brandFilters.LIP ?? []).forEach((value) => labels.push(`Linea: ${value}`));
        (brandFilters.GRU ?? []).forEach((value) => labels.push(`Gruppo: ${value}`));
        (brandFilters.FAM ?? []).forEach((value) => labels.push(`Famiglia: ${value}`));

        const count = labels.length;
        const tooltip = count
            ? `${count} filtr${count > 1 ? "i" : "o"} attiv${count > 1 ? "i" : "o"} - ${labels.join(", ")}`
            : "";

        return { filtersCount: count, filtersTooltip: tooltip };
    }, [
        age,
        arg,
        assignedCustomersOnly,
        brandFilters,
        buy,
        capo,
        cca,
        cli,
        cnv,
        effectiveDimension,
        mag,
        splitByAgent,
    ]);

    const breakdownTotals = useMemo<BreakdownTotals | null>(() => {
        const raw: any = (breakdown as any)?.totals;
        if (!raw) return null;
        return {
            qta: Number(raw.qta ?? raw.QTA ?? 0),
            revenue: Number(raw.revenue ?? raw.REVENUE ?? 0),
            profit: Number(raw.profit ?? raw.PROFIT ?? 0),
            marginPct: Number(raw.marginPct ?? raw.MARGINPCT ?? 0),
        };
    }, [breakdown]);


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <DashboardLayout>
            <div className="w-full h-full flex flex-col gap-4 p-2">
                <TopBar
                    calendarMenuOpen={calendarMenuOpen}
                    setCalendarMenuOpen={setCalendarMenuOpen}
                    filtersOpen={filtersOpen}
                    setFiltersOpen={setFiltersOpen}
                    dimension={effectiveDimension}
                    onChangeDimension={handleTabChange}
                    canImpersonate={canImpersonate}
                    loading={seriesLoading || breakdownLoading}
                    loadStatus={loadStatus}
                    canLoad={canLoad}
                    onSearch={applyFiltersAndSearch}
                    canExport={canExport}
                    onExport={handleExport}
                    from={uiFrom}
                    to={uiTo}
                    compareMode={uiCompareMode}
                    compareFrom={uiCompareFrom}
                    compareTo={uiCompareTo}
                    setRange={(v) => {
                        if (typeof v.from === "string") setUiFrom(v.from || "");
                        if (typeof v.to === "string") setUiTo(v.to || "");
                    }}
                    setCompareMode={(m) => setUiCompareMode(m)}
                    setCompareRange={(v) => {
                        setUiCompareFrom(v.from ?? "");
                        setUiCompareTo(v.to ?? "");
                    }}
                    compareOptions={COMPARE_OPTIONS}
                    onResetDates={resetDatesUI}
                    sysInfo={sysInfo as string} setSysInfo={(s) => setSysInfo(s)}

                    capo={uiCapo} setCapo={setUiCapo}

                    cli={uiCli} setCli={setUiCli}

                    mag={uiMag} setMag={setUiMag}
                    cnv={uiCnv} setCnv={setUiCnv}
                    arg={uiArg} setArg={setUiArg}
                    cca={uiCca} setCca={setUiCca}
                    age={uiAge} setAge={setUiAge}
                    buy={uiBuy} setBuy={setUiBuy}
                    assignedCustomersOnly={uiAssignedCustomersOnly}
                    setAssignedCustomersOnly={setUiAssignedCustomersOnly}
                    disableAssignedCustomersOnly={disableAssignedCustomersOnly}
                    splitByAgent={uiSplitByAgent}
                    setSplitByAgent={setUiSplitByAgent}
                    setBrandFilters={setUiBrandFilters}
                    brandSelection={uiBrandSelection}
                    setBrandSelection={setUiBrandSelection}
                    onResetFilters={resetUiBusinessFilters}
                    onResetAllAndReload={resetAllAndReload}
                    hiddenDimensions={isAgentOnly ? ["AGENT", "BUY"] : []}
                    filtersCount={filtersCount}
                    filtersTooltip={filtersTooltip}
                />

                <StatsPanels
                    loading={seriesLoading || breakdownLoading}
                    data={data}
                    breakdownTotals={breakdownTotals}
                    lineStats={lineStats}
                    granularity={chartGran}
                    compareMode={compareMode}
                    from={from}
                    to={to}
                    showCharts={showCharts}
                    onToggleCharts={() => setShowCharts((prev) => !prev)}
                    canViewMargins={canViewMargins}
                />

                {showCharts && (
                    <div className="w-full flex flex-col lg:flex-row lg:flex-wrap gap-4">
                        <div className="flex-1 min-w-[320px] flex">
                            {(!data || seriesLoading) ? (
                                <div className="w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse" />
                            ) : (
                                <LineChart
                                    ctxOpenFor={ctxOpenFor}
                                    setCtxOpenFor={setCtxOpenFor}
                                    series={chartSeries}
                                    granularity={chartGran}
                                    title={resolvedChartTitle || chartTitle}
                                    valueType="currency"
                                    onToggleGranularity={handleChartToggleGranularity}
                                    from={from}
                                    to={to}
                                    compareMode={compareMode}
                                    compareFrom={compareFrom}
                                    compareTo={compareTo}
                                    onStatsChange={setLineStats}
                                />
                            )}
                        </div>

                        <div className="flex-1 min-w-[320px] flex">
                            {(!breakdown || breakdownLoading) ? (
                                <div className="w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse" />
                            ) : (
                                <BreakdownBarChart
                                    items={(breakdown as any).items}
                                    totals={(breakdown as any).totals}
                                    title={breakdownTitle}
                                    maxItems={10}
                                    canViewMargins={canViewMargins}
                                />
                            )}
                        </div>
                    </div>
                )}

                {(!breakdown || breakdownLoading) ? (
                    <div className="w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse" />
                ) : (
                    <TablePanel
                        breakdown={breakdown}
                        loading={breakdownLoading}
                        canViewMargins={canViewMargins}
                        userState={userState}
                        dimension={effectiveDimension}
                        sysInfo={String(sysInfo)}
                        from={from}
                        to={to}
                        compareMode={compareMode}
                        compareFrom={compareFrom}
                        compareTo={compareTo}
                        businessFilters={businessFilters}
                        isAgentOnly={isAgentOnly}
                        assignedCustomersOnly={assignedCustomersOnly}
                        splitByAgent={splitByAgent}
                        breakdownSort={normalizeBreakdownSort(breakdownSortState, canViewMargins)}
                        sortState={breakdownSortState}
                        onSortChange={handleBreakdownSortChange}
                        onForbidden={clearLoadedData}
                    />
                )}
            </div>

            <Tooltip
                id="fatturati-tooltip"
                place="bottom"
                style={{
                    maxWidth: "15vw",
                    minWidth: 150,
                    fontSize: "0.87rem",
                    textAlign: "center",
                    zIndex: 999999,
                }}
            />
        </DashboardLayout>
    );
}

export default Fatturati;
