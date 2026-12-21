import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import TopBar, { type RubricaTabKey } from "./components/TopBar";

import RubricaSearch from "./components/advancedSearch/RubricaSearch";
import PaymentMethodsSearch from "./components/advancedSearch/PaymentMethodsSearch";
import MicrosettoriSearch from "./components/advancedSearch/MicrosettoriSearch";
import CondGaranziaSearch from "./components/advancedSearch/CondGaranziaSearch";

import {
    LoadRubricaAPI,
    type RubricaItem,
    type RubricaResponse,
} from "./fetchdatas/getRubricaData";
import {
    LoadPaymentMethodsAPI,
    type PaymentMethodItem,
    type PaymentMethodsResponse,
} from "./fetchdatas/getPaymentMethodsData";
import {
    LoadMicrosettoriAPI,
    type MicrosettoriItem,
    type MicrosettoriResponse,
} from "./fetchdatas/getMicrosettoriData";
import {
    LoadCondGaranziaAPI,
    type CondGaranziaItem,
    type CondGaranziaResponse,
} from "./fetchdatas/getCondGaranziaData";

import { Tooltip } from "react-tooltip";
import { viewsRegistry, type ViewDefinition } from "./views/registry";
import { useSectionTour } from "tour/useSectionTour";
import { useUserContext } from "context/UserContext";
import { useTour } from "tour/TourProvider";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { rubricaHistoryScope, rubricaScopeKey } from "./scope";
import { buildRubricaTourSteps, buildRubricaTourActions } from "./tour";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————
/**
 * Struttura risultati per tab: un singolo stato normalizzato.
 * Vantaggi:
 * - elimina 4 useState duplicati
 * - rende reset / tab change / close molto più semplici
 * - riduce la possibilità di inconsistenze tra stati paralleli
 */
type ResultsByMode = {
    rubrica: RubricaItem[];
    paymentMethods: PaymentMethodItem[];
    microsettori: MicrosettoriItem[];
    garanzia: CondGaranziaItem[];
};

/**
 * Struttura selected per tab: un singolo stato normalizzato.
 */
type SelectedByMode = {
    rubrica: RubricaItem | null;
    paymentMethods: PaymentMethodItem | null;
    microsettori: MicrosettoriItem | null;
    garanzia: CondGaranziaItem | null;
};

/**
 * Costanti “vuote” (immutabili) per reset rapido e consistente.
 * Nota: vengono copiate nello stato (non mutate) → safe.
 */
const EMPTY_RESULTS: ResultsByMode = {
    rubrica: [],
    paymentMethods: [],
    microsettori: [],
    garanzia: [],
};

const EMPTY_SELECTED: SelectedByMode = {
    rubrica: null,
    paymentMethods: null,
    microsettori: null,
    garanzia: null,
};

/**
 * Normalizza la query: trim
 */
function normalizeQuery(q: string): string {
    return q.trim();
};

/**
 * Esegue la chiamata di ricerca in base alla tab attiva.
 *
 * NOTE:
 * - questa funzione deve fare SOLO “IO” (fetch + callback risultati)
 * - la “business logic” (apertura/chiusura modale, reset selezioni, ecc.)
 *   deve rimanere nei command handler nel componente.
 */
function runSearchByMode(params: {
    mode: RubricaTabKey;
    q: string;
    controller: AbortController;
    setLoading: (v: boolean) => void;
    setResultsForMode: (mode: RubricaTabKey, items: unknown[]) => void;
}) {
    const { mode, q, controller, setLoading, setResultsForMode } = params;

    // Flag UI: search panel mostra loader mentre arriva la risposta
    setLoading(true);

    // Router di fetch per modalità
    switch (mode) {
        case "rubrica":
            LoadRubricaAPI({
                abortLike: controller,
                q,
                offset: 0,
                limit: 50,
                onComplete: (data: RubricaResponse | null) => {
                    if (controller.signal.aborted) return;
                    setLoading(false);
                    setResultsForMode("rubrica", Array.isArray(data?.items) ? data!.items : []);
                },
            });
            return;

        case "paymentMethods":
            LoadPaymentMethodsAPI({
                abortLike: controller,
                q,
                offset: 0,
                onComplete: (data: PaymentMethodsResponse | null) => {
                    if (controller.signal.aborted) return;
                    setLoading(false);
                    setResultsForMode("paymentMethods", Array.isArray(data?.items) ? data!.items : []);
                },
            });
            return;

        case "microsettori":
            LoadMicrosettoriAPI({
                abortLike: controller,
                q,
                offset: 0,
                onComplete: (data: MicrosettoriResponse | null) => {
                    if (controller.signal.aborted) return;
                    setLoading(false);
                    setResultsForMode("microsettori", Array.isArray(data?.items) ? data!.items : []);
                },
            });
            return;

        case "garanzia":
            LoadCondGaranziaAPI({
                abortLike: controller,
                q,
                offset: 0,
                onComplete: (data: CondGaranziaResponse | null) => {
                    if (controller.signal.aborted) return;
                    setLoading(false);
                    setResultsForMode("garanzia", Array.isArray(data?.items) ? data!.items : []);
                },
            });
            return;

        default:
            // Defensive: in caso di mode non previsto
            setLoading(false);
            return;
    };
};

/**
 * ViewHost:
 * wrapper memoized che istanzia il Component della view corrente.
 */
const ViewHost: React.FC<{
    def: ViewDefinition;
    selectedItem: any;
    resetToken: number;
    searchQuery: string;
    colSettingsOpen: boolean;
    setColSettingsOpen: (v: boolean) => void;
}> = React.memo(
    ({
        def,
        selectedItem,
        resetToken,
        searchQuery,
        colSettingsOpen,
        setColSettingsOpen,
    }) => {
        const { Component } = def;

        return (
            <Component
                selectedItem={selectedItem}
                resetToken={resetToken}
                searchQuery={searchQuery}
                footerSettings={{
                    showColSettings: true,
                    colSettingsOpen,
                    setColSettingsOpen,
                }}
            />
        );
    }
);

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function Rubrica() {
    const [userContext] = useUserContext();
    const details = userContext?.details;
    const authz = details?.authz;
    const account = details?._id ?? details?.id;
    const scopeKey = rubricaScopeKey(authz?.tenant, account, authz?.activeGroupId, authz?.version, authz?.caps ?? []);
    const recentScope = rubricaHistoryScope(authz?.tenant, account, authz?.activeGroupId);
    const { isOpen, activeKeys, close } = useTour();
    const previousScope = useRef(scopeKey);
    const activeRubricaTour = useRef(false);
    activeRubricaTour.current = isOpen && !!activeKeys?.includes("rubrica");
    useLayoutEffect(() => {
        if (previousScope.current !== scopeKey && activeRubricaTour.current) close();
        previousScope.current = scopeKey;
    }, [scopeKey, close]);
    useLayoutEffect(() => () => {
        if (activeRubricaTour.current) close();
    }, [close]);
    return <ScopedRubrica key={scopeKey} recentScope={recentScope} />;
}

function ScopedRubrica({ recentScope }: { recentScope?: string }) {
    // ——————————————————————————————————————————————
    // UI STATE (tab / modali)
    // ——————————————————————————————————————————————
    /**
     * Tab attiva del pannello Rubrica.
     * Cambiarla comporta reset coerente di search + selected + table.
     */
    const [mode, setMode] = useState<RubricaTabKey>("rubrica");

    /**
     * Flag modale ricerca avanzata aperta.
     * “Controlled” da TopBar.
     */
    const [searchOpen, setSearchOpen] = useState<boolean>(false);

    /**  Query digitata nella ricerca avanzata (controllata). */
    const [searchQuery, setSearchQuery] = useState<string>("");

    /**
     * Loader globale della modale di search (condiviso tra le tab).
     * Nota: è ok così perché la modale è unica e la UX è “una ricerca alla volta”.
     */
    const [searchLoading, setSearchLoading] = useState<boolean>(false);
    const [colSettingsOpen, setColSettingsOpen] = useState(false);

    // ——————————————————————————————————————————————
    // DATA STATE (normalizzato per mode)
    // ——————————————————————————————————————————————
    /** Risultati per mode (normalizzati): evita 4 useState duplicati. */
    const [resultsByMode, setResultsByMode] = useState<ResultsByMode>(EMPTY_RESULTS);

    /**
     * Selezione per mode: quando picki un item dalla search,
     * la tabella mostra la riga singola corrispondente.
     */
    const [selectedByMode, setSelectedByMode] = useState<SelectedByMode>(EMPTY_SELECTED);

    /**
     * Segnale “soft” di reset per componenti figli che hanno stato interno.
     * È migliore del remount dell’intero pannello: reset esplicito e tracciabile.
     */
    const [resetToken, setResetToken] = useState<number>(0);

    // ——————————————————————————————————————————————
    // DERIVED HELPERS (stable)
    // ——————————————————————————————————————————————
    /**
     * Setter “centralizzato” per i risultati in base al mode.
     * Tenere questa logica qui riduce coupling e ripetizioni.
     */
    const setResultsForMode = useCallback((m: RubricaTabKey, items: unknown[]) => {
        setResultsByMode((prev) => ({ ...prev, [m]: (items as any[]) ?? [] } as ResultsByMode));
    }, []);


    // ——————————————————————————————————————————————
    // COMMAND FUNCTIONS (event → command → state)
    // ——————————————————————————————————————————————
    /**
     * Reset “forte” del pannello:
     * - svuota query e risultati search
     * - resetta le selezioni
     * - incrementa resetToken per notificare i figli (tabella)
     *
     * Nota: non chiude forzatamente la search, perché la UX può scegliere:
     * qui la chiudiamo per evitare confusione.
     */
    const resetAll = useCallback(() => {
        setSearchOpen(false);
        setSearchQuery("");
        setSearchLoading(false);
        setResultsByMode(EMPTY_RESULTS);
        setSelectedByMode(EMPTY_SELECTED);

        // Notifica ai figli che devono resettare eventuale stato interno
        setResetToken((p) => p + 1);
    }, []);

    /**
     * Close della modale search:
     * - chiude modale
     * - svuota query
     * - svuota risultati della tab corrente (non tocchiamo selected)
     *
     * Motivazione: closing non è sinonimo di “reset totale”.
     * (“close should be lightweight”)
     */
    const closeSearch = useCallback(() => {
        setSearchOpen(false);
        setSearchQuery("");
        setSearchLoading(false);

        // Pulizia dei risultati SOLO della tab corrente (evitiamo cross-contamination)
        setResultsByMode((prev) => ({ ...prev, [mode]: [] } as ResultsByMode));
    }, [mode]);

    /**
     * Cambio tab:
     * - cambia mode
     * - chiude search
     * - resetta risultati e selezioni (coerenza UI)
     * - incrementa resetToken per tabella
     *
     * Invariante UX: cambiare tab equivale a “contesto nuovo”.
     */
    const changeTab = useCallback((tab: RubricaTabKey) => {
        setMode(tab);
        setSearchOpen(false);
        setSearchQuery("");
        setSearchLoading(false);
        setResultsByMode(EMPTY_RESULTS);
        setSelectedByMode(EMPTY_SELECTED);
        setResetToken((p) => p + 1);
    }, []);

    /**
     * Pick item dalla search:
     * - salva il selected coerente con la tab
     * - chiude la search
     * - pulisce query (evita che riapri e trovi input “sporco”)
     *
     * Nota: NON resettiamo la tabella manualmente: TablePanel legge activeSelectedItem.
     */
    const pickItem = useCallback(
        <T,>(tab: RubricaTabKey, item: T) => {
            setSelectedByMode((prev) => ({ ...prev, [tab]: item } as SelectedByMode));
            setSearchOpen(false);
            setSearchQuery("");
            setSearchLoading(false);
        },
        []
    );


    const [userContext] = useUserContext();
    const { hasCap, isReady } = useAuthz();
    const canEdit = isReady && hasCap(CAPS.RUBRICA_EDIT);
    const steps = useMemo(() => buildRubricaTourSteps(canEdit), [canEdit]);
    const actions = useMemo(() => buildRubricaTourActions(steps, { changeTab, setSearchOpen }), [steps, changeTab]);
    useSectionTour({
        id: "nex_v2_rubrica",
        version: "3.0.0",
        user: { id: userContext?.details?._id ?? "", role: "Tester" },
        keys: "rubrica",
        steps,
        actions,
    });

    useEffect(() => {
        const q = normalizeQuery(searchQuery);
        setResultsForMode(mode, []);
        if (!searchOpen || !q) {
            setSearchLoading(false);
            return;
        }
        const controller = new AbortController();
        setSearchLoading(true);
        const timer = setTimeout(() => {
            runSearchByMode({ mode, q, controller, setLoading: setSearchLoading, setResultsForMode });
        }, 300);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [searchOpen, searchQuery, mode, setResultsForMode]);

    // ——————————————————————————————————————————————
    // Render helpers: config per search panels
    // ——————————————————————————————————————————————
    /**
     * Config “data-driven” per rendere le 4 modali in modo coerente.
     * Riduce duplicazioni nel JSX e rende più facile aggiungere nuove tab.
     */
    const searchPanels = [
        {
            key: "rubrica" as const,
            isOpen: searchOpen && mode === "rubrica",
            Component: RubricaSearch,
            results: resultsByMode.rubrica,
            onPick: (it: RubricaItem) => pickItem("rubrica", it),
        },
        {
            key: "paymentMethods" as const,
            isOpen: searchOpen && mode === "paymentMethods",
            Component: PaymentMethodsSearch,
            results: resultsByMode.paymentMethods,
            onPick: (it: PaymentMethodItem) => pickItem("paymentMethods", it),
        },
        {
            key: "microsettori" as const,
            isOpen: searchOpen && mode === "microsettori",
            Component: MicrosettoriSearch,
            results: resultsByMode.microsettori,
            onPick: (it: MicrosettoriItem) => pickItem("microsettori", it),
        },
        {
            key: "garanzia" as const,
            isOpen: searchOpen && mode === "garanzia",
            Component: CondGaranziaSearch,
            results: resultsByMode.garanzia,
            onPick: (it: CondGaranziaItem) => pickItem("garanzia", it),
        },
    ];

    // Get view definition
    const viewDef = viewsRegistry.find((v) => v.id === mode);

    // Get selected item for current mode
    const activeSelectedItem = selectedByMode[mode];

    // ——————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————
    return (
        <DashboardLayout>
            <TopBar
                activeTab={mode}
                onTabChange={changeTab}
                onResetClick={resetAll}
                searchOpen={searchOpen}
                setSearchOpen={setSearchOpen}
            />

            {/* Views: render based on current mode */}
            {viewDef && (
                <ViewHost
                    def={viewDef}
                    selectedItem={activeSelectedItem}
                    resetToken={resetToken}
                    searchQuery={searchQuery}
                    colSettingsOpen={colSettingsOpen}
                    setColSettingsOpen={setColSettingsOpen}
                />
            )}

            {/* Search Panels: render data-driven */}
            {searchPanels.map(({ key, isOpen, Component, results, onPick }) => (
                <Component
                    key={key}
                    recentScope={recentScope}
                    open={isOpen}
                    onClose={closeSearch}
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    results={results as any}
                    loading={searchLoading}
                    onPick={onPick as any}
                />
            ))}

            <Tooltip
                id="general-rubrica-tooltip"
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

export default Rubrica;
