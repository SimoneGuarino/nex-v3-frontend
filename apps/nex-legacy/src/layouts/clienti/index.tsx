import React, { useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { useUserContext } from "context/UserContext";
import { GeneralError } from "components/NoData/generalError";
import ErrorIMG from "assets/images/5203299_trasparent.webp";

import Topbar from "./components/TopBar";
import { viewsRegistry } from "./views/registry";
import type { ViewId, CommonFilters, SearchParams, ViewDefinition, CustomerOption } from "./types/view";
import { Tooltip } from "react-tooltip";

import { exportAnagraficaCSV } from "./fetchData/anagrafica/exportCSV";
import { buildBackordersBody, type BackordersSort } from "./fetchData/backorders/api";
import { exportBackordersCSV } from "./fetchData/backorders/exportCSV";
import { exportFidoCSV } from "./fetchData/fido/exportCSV";
import { exportReportNoteClientiCSV } from "./fetchData/reportProfilazione/noteClienti/exportCSV";
import { ChangeLoadStatusArgs, LoadStatus } from "./types/load";
import { useSectionTour } from "tour/useSectionTour";
import { useTour } from "tour/TourProvider";
import { canSelectCustomerAgents, scopeCustomerFilters } from "./scope";
import { buildCustomerTourSteps, buildCustomerTourActions } from "./tour";
import { CAPS } from "authz/caps";
import { useAuthz } from "authz/useAuthz";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type ViewHostProps = {
    def: ViewDefinition<any>; //definizione view corrente (component + filtri extra)
    userContext: any; //contesto utente (ruoli/permessi + info sessione)
    params: SearchParams<any>; //params applicati (common + extra) usati dalla view per fetch
    setCustomerOptions: React.Dispatch<React.SetStateAction<CustomerOption[]>>; //setter lista clienti condivisa (popolata dalle view)
    onNavigateToCustomerView?: ( //callback per navigazione cross-view su cliente specifico
        targetView: ViewId,
        customer: { codice: string; denominazione?: string }
    ) => void;
    loadStatus: LoadStatus; ChangeLoadStatus: ({ from, bool }: ChangeLoadStatusArgs) => void;
    customerOptionsMenuOpen: boolean;
    setCustomerOptionsMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
    canManageExternalAssignments: boolean;
    externalAssignmentModeActive: boolean;
    onExternalAssignmentModeChange: (active: boolean) => void;
    onBackordersExportSortChange?: (sort: BackordersSort) => void;
    onAnagraficaExportSortChange: (sort: { sortField?: string; sortDirection?: "asc" | "desc" }) => void;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Helper: build payload “common” per le rotte che usano parseCommonFilters lato BE.
 * Converte CommonFilters (UI) nel body atteso dalle fetch/export.
 * @param c
 * @returns body compatibile con parseCommonFilters
 */
const buildCommonBodyFromFilters = (c: CommonFilters) => {
    const body: any = {
        cmp: c.companySelected,
        piva: c.piva,
        ragsoc: c.ragSoc,
        statoCliente: c.statoCliente,
        statoCommerciale: c.statoCommerciale,
        microSettore: c.microSettore,
        macroSettore: c.macroSettore,
        canaleVendita: c.canaleVendita,
        areaGeografica: c.areaGeografica,
        categoriaSconto: c.categoriaSconto,
        brand: c.brand,
        partnership: c.partnership,
        linee: c.linee,
        gruppi: c.gruppi,
        province: c.province,
        microSettoreAgg: c.microSettoreAgg,
        clientelaRif: c.clientelaRif,
    };

    if (c.agentCodes?.length) body.agentCodes = c.agentCodes;

    // cliente singolo selezionato
    //if (c.customerSelected?.codice) body.ccli = c.customerSelected.codice;

    // filtro “lista clienti” (cst=1 + array ccli)
    if (c.clientFilterCodes?.length) {
        body.cst = 1;
        body.ccli = c.clientFilterCodes.map((customer) => ({
            codice: customer.codiceCliente,
        }));
    }

    return body;
};


// ——————————————————————————————————————————————————————————
// SUB COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * ViewHost:
 * wrapper memoized che istanzia il Component della view corrente,
 * passandogli i params applicati + helper per popolare la lista clienti condivisa.
 * @returns
 */
const ViewHost: React.FC<ViewHostProps> = React.memo(
    ({
        def,
        userContext,
        params,
        setCustomerOptions,
        onNavigateToCustomerView,
        loadStatus, ChangeLoadStatus,
        customerOptionsMenuOpen,
        setCustomerOptionsMenuOpen,
        canManageExternalAssignments,
        externalAssignmentModeActive,
        onExternalAssignmentModeChange,
        onAnagraficaExportSortChange,
        onBackordersExportSortChange,
    }) => {
        const { Component } = def as any;

        return (
            <Component
                userContext={userContext}
                params={params}
                onNavigateToCustomerView={onNavigateToCustomerView}
                setCustomerOptions={setCustomerOptions}
                loadStatus={loadStatus} ChangeLoadStatus={ChangeLoadStatus}
                customerOptionsMenuOpen={customerOptionsMenuOpen}
                setCustomerOptionsMenuOpen={setCustomerOptionsMenuOpen}
                canManageExternalAssignments={canManageExternalAssignments}
                externalAssignmentModeActive={externalAssignmentModeActive}
                onExternalAssignmentModeChange={onExternalAssignmentModeChange}
                onAnagraficaExportSortChange={onAnagraficaExportSortChange}
                onBackordersExportSortChange={onBackordersExportSortChange}
            />
        );
    }
);


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * CustomersSituation:
 * layout “Situazione Clienti” a tab (viewsRegistry) con:
 * - filtri condivisi (CommonFilters) + filtri extra per singola view
 * - stato “applicato” (searchParams) usato dalle view per fetch
 * - export CSV per la view corrente
 * - navigazione cross-view su cliente (es. da Backorders → Anagrafica/Fido)
 * @returns
 */
const CustomersSituation: React.FC = () => {
    const [userContext] = useUserContext();
    const details = userContext?.details;
    const authz = details?.authz;
    const scopeKey = JSON.stringify([authz?.tenant, details?._id ?? details?.id, authz?.activeGroupId, authz?.version, authz?.caps, authz?.denied]);
    const { isOpen, activeKeys, close } = useTour();
    const previousScope = React.useRef(scopeKey);
    const activeCustomerTour = React.useRef(false);
    activeCustomerTour.current = isOpen && !!activeKeys?.includes("clienti");
    React.useLayoutEffect(() => {
        if (previousScope.current !== scopeKey && activeCustomerTour.current) close();
        previousScope.current = scopeKey;
    }, [scopeKey, close]);
    React.useLayoutEffect(() => () => {
        if (activeCustomerTour.current) close();
    }, [close]);
    return <ScopedCustomersSituation key={scopeKey} />;
};

const ScopedCustomersSituation: React.FC = () => {
    const [userContext] = useUserContext(); //contesto utente loggato
    const { hasCap, isReady: authzReady } = useAuthz();
    const canManageExternalAssignments = authzReady
        && hasCap(CAPS.CUSTOMER_PROFILE_EXTERNAL_ASSIGNMENT_MANAGE_ALL);
    const [externalAssignmentModeActive, setExternalAssignmentModeActive] = React.useState(false);

    // tab corrente
    const [view, setView] = React.useState<ViewId>("anagrafica"); //view attiva (id)

    /** filtri condivisi (UI) */
    const [common, setCommon] = React.useState<CommonFilters>({
        companySelected: 0,
        agentIds: [],
        agentCodes: [],
        clientFilterCodes: [],
    }); //filtri comuni tra tutte le view
    // per-view extra filters payload (UI/grezzo)
    const [extraByView, setExtraByView] = React.useState<Record<ViewId, any>>(
        () => ({} as Record<ViewId, any>)
    ); //salva lo stato dei filtri extra per ogni tab
    // tipi fido (UI, sta qui ma viene copiato negli extra solo su "Cerca")
    const [fidoTypes, setFidoTypes] = React.useState<{ tp: number; val: string | null }>({
        tp: 0,
        val: null,
    }); //filtro speciale per la view Fido (tp/val)

    // params usati dalle view per fare fetch (stato "applicato")
    const [searchParams, setSearchParams] = React.useState<SearchParams>({
        view,
        common,
        extra: extraByView[view],
    }); //stato congelato (applicato) per le fetch delle view
    // ref per leggere sempre l’ultimo stato dentro callback “stabili” (export/jump)
    const commonRef = React.useRef<CommonFilters>(common); //ref ultimi filtri comuni
    const extraByViewRef = React.useRef<Record<ViewId, any>>(extraByView); //ref ultimi extra per view
    const fidoTypesRef = React.useRef<{ tp: number; val: string | null }>(fidoTypes); //ref ultimo filtro fido

    React.useEffect(() => {
        commonRef.current = common;
    }, [common]); //sincronizza ref common

    React.useEffect(() => {
        extraByViewRef.current = extraByView;
    }, [extraByView]); //sincronizza ref extraByView

    React.useEffect(() => {
        fidoTypesRef.current = fidoTypes;
    }, [fidoTypes]); //sincronizza ref fidoTypes

    // lista clienti condivisa + loading (usata da Topbar → FiltersMenu)
    const [customerOptions, setCustomerOptions] = React.useState<CustomerOption[]>([]); //opzioni clienti (popolate dalle view)

    /** load status (export + altre azioni che richiedono feedback) */
    const [loadStatus, setLoadStatus] = React.useState<LoadStatus>({
        search: false, // ricerca tabella
        search_customers: false, // ricerca clienti per select
        export_data: false, // export CSV
        infiniteScroll: false, // caricamento infinite scroll
    });
    /** Funzione per cambiare lo stato di caricamento */
    const ChangeLoadStatus = React.useCallback(({ from, bool }: ChangeLoadStatusArgs) => {
        setLoadStatus((prev: LoadStatus) => ({ ...prev, [from]: bool !== undefined ? bool : !prev[from] }));
    }, []);

    // ref per l'AbortController dell'export file
    const exportAbortRef = React.useRef<AbortController | null>(null); //abort export CSV
    React.useEffect(() => () => { exportAbortRef.current?.abort(); }, []);
    React.useLayoutEffect(() => {
        if (view !== "backorders") return;
        return () => { exportAbortRef.current?.abort(); };
    }, [view]);

    // filter menu state (controllato dal parent per il tour)
    const [filtersOpen, setFiltersOpen] = useState(false); //apertura menu filtri
    const [customerOptionsMenuOpen, setCustomerOptionsMenuOpen] = React.useState(false); //apertura menu shortcut cliente
    const { isOpen, activeKeys } = useTour();
    const isClientiTourOpen = isOpen && !!activeKeys?.includes("clienti");

    const canSelectAgentsForView = React.useCallback((target: ViewId) =>
        canSelectCustomerAgents(target, hasCap, authzReady), [hasCap, authzReady]);
    const canSelectAgents = canSelectAgentsForView(view);

    const currentDef = viewsRegistry.find((v) => v.id === view)! as ViewDefinition<any>; //definizione view corrente (registry)

    /**
     * Cambio tab:
     * - aggiorna view
     * - aggiorna searchParams (applicato) con gli extra già salvati per la view di destinazione
     * @param nextView
     */
    const handleChangeView = React.useCallback(
        (nextView: ViewId) => {
            if (isClientiTourOpen && nextView === view) return; //durante il toursystem clienti evita il remount della view quando si clicca la tab già attiva, per impedire remount e perdere focus/selector dello step.
            if (nextView !== "anagrafica") setExternalAssignmentModeActive(false);
            setView(nextView);
            const nextCommon = scopeCustomerFilters(common, canSelectAgentsForView(nextView));
            setCommon(nextCommon);

            const extraForView = extraByView[nextView];
            setSearchParams({
                view: nextView,
                common: nextCommon,
                extra: extraForView,
            });
        },
        [isClientiTourOpen, view, common, extraByView, canSelectAgentsForView]
    );

    /**
     * Click su "Cerca":
     * congela i filtri correnti (common + extraByView[view]) in searchParams.
     * Per la view Fido inietta anche fidoTypes (searchType).
     */
    const handleSearch = React.useCallback(() => {
        ChangeLoadStatus({ from: "search", bool: true });
        let nextExtra: any = extraByView[view];

        if (view === "fido") {
            nextExtra = { ...(nextExtra || {}), searchType: fidoTypes };
        } else {
            nextExtra = nextExtra ?? undefined;
        }

        // salvo gli extra "grezzi" per la view (UI)
        setExtraByView((prev) => ({
            ...prev,
            [view]: nextExtra,
        }));

        // aggiorno i params usati dalle view per la fetch (APPLICATI)
        const scopedCommon = scopeCustomerFilters(common, canSelectAgents);
        setCommon(scopedCommon);
        setSearchParams({
            view,
            common: scopedCommon,
            extra: nextExtra,
        });
    }, [view, common, extraByView, fidoTypes, canSelectAgents]);

    /**
     * Click su "Scarica CSV":
     * usa filtri UI correnti (common + extra) e chiama la fetch di export corretta per view.
     */
    const backordersExportSort = React.useRef<BackordersSort>({});
    const onBackordersExportSortChange = React.useCallback((sort: BackordersSort) => { backordersExportSort.current = sort; }, []);
    const anagraficaExportSort = React.useRef<{ sortField?: string; sortDirection?: "asc" | "desc" }>({});
    const onAnagraficaExportSortChange = React.useCallback((sort: { sortField?: string; sortDirection?: "asc" | "desc" }) => {
        anagraficaExportSort.current = sort;
    }, []);
    const handleExport = React.useCallback((kind: "table" | "profiling" = "table") => {
        if (!userContext) return;
        ChangeLoadStatus({ from: "export_data", bool: true });

        const c = commonRef.current;
        const extraAll = extraByViewRef.current;
        const fidoSearch = fidoTypesRef.current;

        const commonBody = buildCommonBodyFromFilters(scopeCustomerFilters(
            kind === "profiling" && view === "anagrafica" ? searchParams.common : c, canSelectAgents));
        if (kind === "profiling" && view === "anagrafica") Object.assign(commonBody, anagraficaExportSort.current);

        switch (view) {
            case "anagrafica":
                exportAnagraficaCSV({
                    userContext,
                    abortController: exportAbortRef,
                    body: commonBody,
                    kind,
                    ChangeLoadStatus,
                    setErr: () => { },
                }).catch(() => { /* export helper already notifies the user */ });
                break;

            case "backorders":
                exportBackordersCSV({
                    userContext,
                    abortController: exportAbortRef,
                    body: buildBackordersBody(scopeCustomerFilters(searchParams.common, canSelectAgents), backordersExportSort.current),
                    ChangeLoadStatus,
                    setErr: () => { },
                });
                break;

            case "fido":
                // Fido: usa lo stesso contratto della lista: { tp: { val, flt? } }.
                // Evita il vecchio payload piatto tp/val, non interpretato da parseFidoFilters.
                const body: any = {
                    ...commonBody,
                };

                if (typeof fidoSearch?.tp === "number" && fidoSearch.tp !== 0) {
                    body.tp = { val: fidoSearch.tp };
                    if (
                        (fidoSearch.tp === 2 || fidoSearch.tp === 3) &&
                        fidoSearch.val != null &&
                        fidoSearch.val !== ""
                    ) {
                        body.tp.flt = fidoSearch.val;
                    }
                }

                const extraFido = extraAll["fido"];
                if (extraFido && typeof extraFido === "object") {
                    const { searchType: _searchType, ...restExtraFido } = extraFido as any;
                    Object.assign(body, restExtraFido);
                }

                exportFidoCSV({
                    userContext,
                    abortController: exportAbortRef,
                    body,
                    ChangeLoadStatus,
                    setErr: () => { },
                });
                break;

            // Report Profilazione – tutti parseCommonFilters


            case "reportNoteClienti":
                exportReportNoteClientiCSV({
                    userContext,
                    abortController: exportAbortRef,
                    body: commonBody,
                    ChangeLoadStatus,
                    setErr: () => { },
                });
                break;


            default:
                console.warn(`Export CSV non ancora implementato per la view "${view}"`);
                break;
        }
    }, [view, userContext, searchParams.common, canSelectAgents]);

    /**
     * Navigazione cross-view su cliente:
     * es. da Backorders → Anagrafica/Fido con customer già filtrato.
     * ⚠️ niente deps → identità stabile; usa i ref per gli stati più aggiornati.
     */
    const jumpToViewForCustomer = React.useCallback(
        (targetView: ViewId, customer: { codice: string; denominazione?: string }) => {
            const prevCommon = commonRef.current;
            const prevExtraByView = extraByViewRef.current;
            const currentFidoTypes = fidoTypesRef.current;

            // common aggiornato con filtro cliente
            const nextCommon: CommonFilters = {
                ...scopeCustomerFilters(prevCommon, canSelectAgentsForView(targetView)),
                clientFilterCodes: [{
                    codiceCliente: customer.codice,
                    ragioneSociale: customer.denominazione || ""
                }],
                /*customerSelected: {
                    codice: customer.codice,
                    denominazione: customer.denominazione ?? "",
                },*/
            };

            console.log("codiceCliente aggiunto al filtro common:", nextCommon.clientFilterCodes);

            // aggiorna la lista clienti condivisa (se non c’è già)
            setCustomerOptions((prev) => {
                // condizione di esistenza
                const exists = prev.find((c) => c.codiceCliente === customer.codice);
                if (exists) return prev;
                return [
                    ...prev,
                    {
                        codiceCliente: customer.codice,
                        ragioneSociale: customer.denominazione || "",
                    },
                ];
            });

            // extra per la view di destinazione
            let nextExtra: any = prevExtraByView[targetView];
            if (targetView === "fido") {
                nextExtra = { ...(nextExtra || {}), searchType: currentFidoTypes };
            } else {
                nextExtra = nextExtra ?? undefined;
            };

            // aggiorno stati UI
            setExternalAssignmentModeActive(false);
            setCommon(nextCommon);
            setView(targetView);
            setExtraByView((prev) => ({
                ...prev,
                [targetView]: nextExtra,
            }));

            // params applicati per la view di destinazione
            setSearchParams({
                view: targetView,
                common: nextCommon,
                extra: nextExtra,
            });
        }, [canSelectAgentsForView]
    );


    const content = !userContext?.details ? (
        <GeneralError img={ErrorIMG} />
    ) : (
        <div className="h-full flex flex-col gap-2" data-tour="clienti-welcome">
            <Topbar
                filtersOpen={filtersOpen}
                setFiltersOpen={setFiltersOpen}
                tabs={viewsRegistry.map((v) => ({ id: v.id, label: v.label }))}
                view={view}
                onChangeView={handleChangeView}
                common={common}
                onChangeCommon={setCommon}
                fidoTypes={fidoTypes}
                setFidoTypes={setFidoTypes}
                onSearch={handleSearch}
                onExport={handleExport}
                isAdmin={canSelectAgents}
                userContext={userContext}
                customerOptions={customerOptions} setCustomerOptions={setCustomerOptions}
                loadStatus={loadStatus} ChangeLoadStatus={ChangeLoadStatus}
                canManageExternalAssignments={canManageExternalAssignments}
                externalAssignmentModeActive={externalAssignmentModeActive}
                onExternalAssignmentModeChange={setExternalAssignmentModeActive}
            />

            <ViewHost
                key={view}
                def={currentDef}
                userContext={userContext}
                params={searchParams}
                setCustomerOptions={setCustomerOptions}
                onNavigateToCustomerView={jumpToViewForCustomer}
                loadStatus={loadStatus} ChangeLoadStatus={ChangeLoadStatus}
                customerOptionsMenuOpen={customerOptionsMenuOpen}
                setCustomerOptionsMenuOpen={setCustomerOptionsMenuOpen}
                canManageExternalAssignments={canManageExternalAssignments}
                externalAssignmentModeActive={externalAssignmentModeActive}
                onExternalAssignmentModeChange={setExternalAssignmentModeActive}
                onAnagraficaExportSortChange={onAnagraficaExportSortChange}
                onBackordersExportSortChange={onBackordersExportSortChange}
            />
        </div>
    );

    // Tour follows the actual Anagrafica capability, independent of legacy role.
    const steps = React.useMemo(() => buildCustomerTourSteps(canSelectAgentsForView("anagrafica")), [canSelectAgentsForView]);
    const changeViewRef = React.useRef(handleChangeView);
    changeViewRef.current = handleChangeView;
    const actions = React.useMemo(() => buildCustomerTourActions(steps, {
        showAnagrafica: () => changeViewRef.current("anagrafica"),
        showBackorders: () => changeViewRef.current("backorders"),
        setFiltersOpen,
        closeCustomerMenu: () => setCustomerOptionsMenuOpen(false),
    }), [steps]);
    useSectionTour({
        id: "nex_v2_clienti",
        version: "3.0.0",
        // Role is only a neutral compatibility value for the existing Tour API.
        user: { id: userContext?.details?._id ?? userContext?.details?.id ?? "", role: "Tester" },
        keys: "clienti",
        steps,
        actions,
    });
    React.useEffect(() => {
        if (!isClientiTourOpen) {
            setFiltersOpen(false);
            setCustomerOptionsMenuOpen(false);
        }
    }, [isClientiTourOpen]);
    return (
        <DashboardLayout>
            {content}
            <Tooltip
                id="customers-tooltip"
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
};

export default CustomersSituation;
