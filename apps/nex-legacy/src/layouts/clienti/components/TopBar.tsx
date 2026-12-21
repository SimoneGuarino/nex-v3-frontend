import React, { useContext, useEffect, useMemo, useRef, useState } from "react";

import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { IoSearch } from "react-icons/io5";
import { MdFilterList, MdDownload } from "react-icons/md";
import { FiMoreHorizontal, FiUserPlus, FiX } from "react-icons/fi";

import { useGeneralDataContext } from "context/GeneralDataContext";
import { UserContext } from "context/UserContext";

import { getFilters, FidoFiltersOptions } from "../fetchData/getFilters";
import FiltersMenu from "./FiltersMenu";

import type { ViewId, CommonFilters, CustomerOption } from "../types/view";
import { ContextMenu } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { ChangeLoadStatusArgs, LoadStatus } from "../types/load";
import { useTour } from "tour/TourProvider";
import { isCustomerFilterTourStep } from "../tour";

const IoSearchIcon = IoSearch as React.FC<{ size?: number; className?: string }>;
const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;
const MdDownloadIcon = MdDownload as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type TabItem = { id: ViewId; label: string }; //tab disponibile nella topbar (id view + label UI)
type SearchTypeState = { tp: number; val: string | null }; //tipo ricerca Fido (UI): tp=codice filtro, val=valore eventuale

interface TopbarProps {
    // tabs e routing
    tabs: TabItem[]; //lista tab disponibili (arriva dal registry nel layout)
    view: ViewId; //tab corrente
    onChangeView: (v: ViewId) => void; //cambio view (index aggiorna view + params)

    // filtri condivisi gestiti da index
    common: CommonFilters; //filtri comuni condivisi fra tutte le view
    onChangeCommon: (next: CommonFilters) => void; //setter filtri comuni

    // stato dei filtri specifici fido (restano nel FiltersMenu)
    fidoTypes: SearchTypeState; //filtro specifico fido (tipo/valore)
    setFidoTypes: React.Dispatch<React.SetStateAction<SearchTypeState>>; //setter filtro fido

    // azione cerca (index aggiorna i params e le views fetchano)
    onSearch: () => void; //applica i filtri correnti (common + extra) e triggera fetch in view

    // azione export CSV (usa gli stessi filtri UI di "Cerca")
    onExport: (kind?: "table" | "profiling") => void; //export CSV con filtri correnti UI

    // contesto/permessi
    isAdmin: boolean; //true se utente ha permessi avanzati (es. filtro agente)
    userContext?: any; //userContext passato dal layout (fallback su contesto globale)

    // lista clienti + stato loading (arrivano dalle view, via index)
    customerOptions: CustomerOption[]; //opzioni clienti (popolate dalla view)
    setCustomerOptions: React.Dispatch<React.SetStateAction<CustomerOption[]>>; //setter opzioni clienti (popolate dalla view)

    loadStatus: LoadStatus; //stato di caricamento per azioni come export
    ChangeLoadStatus: ({ from, bool }: ChangeLoadStatusArgs) => void; //funzione per cambiare lo stato di caricamento

    //stati utili per l'apertura e la chiusura dei menu durante il tour
    filtersOpen: boolean;
    setFiltersOpen: React.Dispatch<React.SetStateAction<boolean>>;

    // azioni contestuali della view Anagrafica
    canManageExternalAssignments: boolean;
    externalAssignmentModeActive: boolean;
    onExternalAssignmentModeChange: (active: boolean) => void;
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Topbar Customer Situation:
 * - mostra le viste operative clienti, incluse le Note cliente, senza dipendenze dai report legacy AS400
 * - gestisce selezione company, apertura menu filtri, e azioni "Cerca" / "Scarica CSV"
 * - carica le opzioni dei filtri (getFilters) e le passa al FiltersMenu
 * - calcola badge + tooltip dei filtri attivi a partire da CommonFilters
 * @returns
 */
const Topbar: React.FC<TopbarProps> = ({
    tabs,
    view,
    onChangeView,
    common,
    onChangeCommon,
    fidoTypes,
    setFidoTypes,
    onSearch,
    onExport,
    isAdmin,
    userContext,
    filtersOpen,
    setFiltersOpen,
    customerOptions, setCustomerOptions,
    loadStatus, ChangeLoadStatus,
    canManageExternalAssignments,
    externalAssignmentModeActive,
    onExternalAssignmentModeChange,
}) => {
    const { globalData } = useGeneralDataContext(); //dati globali (es. lista agenti)
    const [appUser] = useContext(UserContext) as any; //fallback se userContext non arriva da props
    const auth = userContext ?? appUser; //contesto auth usato per le chiamate (token)

    // *** SPLIT TABS: prime 3 in topbar, report nel menu ***
    const primaryTabsIds: ViewId[] = ["anagrafica", "fido", "backorders", "reportNoteClienti"]; // viste operative sempre visibili

    // opzioni menu filtri (arrivano da getFilters)
    // cataloghi di opzioni per le select nel FiltersMenu
    const [filtersOptions, setFiltersOptions] = useState<FidoFiltersOptions>({
        statoCliente: [],
        statoCommerciale: [],
        microSettore: [],
        macroSettore: [],
        canaleVendita: [],
        areaGeografica: [],
        categoriaSconto: [],
        brand: [],
        partnership: [],
        linee: [],
        gruppi: [],
        province: [],
        microSettoreAgg: [],
        clientelaRif: [],
    });
    const [loadingFilters, setLoadingFilters] = useState(false); //loading getFilters

    // pannello filtri + menu azioni compatte
    // const [filtersOpen, setFiltersOpen] = useState(false); //apertura menu filtri
    const filterBtnRef = useRef<HTMLDivElement | null>(null); //anchor menu filtri
    const extraActionsBtnRef = useRef<HTMLDivElement | null>(null); //anchor menu azioni Anagrafica
    const [extraActionsOpen, setExtraActionsOpen] = useState(false);
    const exportBtnRef = useRef<HTMLDivElement | null>(null);
    const [exportOpen, setExportOpen] = useState(false);
    useEffect(() => { setExportOpen(false); }, [view]);
    // Each filters request owns its controller; never reuse an aborted signal.

    //opzioni tipo ricerca fido
    const searchTypeOptions = [
        { label: "Tutti", value: 0 },
        { label: "Fuori fido", value: 1 },
        { label: "Scadenze fido", value: 2 },
        { label: "Fido parzialmente utilizzato", value: 3 },
    ];

    /* TOUR SYSTEM */
    //const per blocco interazioni durante gli step del tour
    const { isOpen, activeKeys, activeStepSelector } = useTour();
    const lockFilterMenu = isOpen && !!activeKeys?.includes("clienti") && isCustomerFilterTourStep(activeStepSelector);


    // ——————————————————————————————————————————————————————————
    // USE EFFECTS
    // ——————————————————————————————————————————————————————————
    // load opzioni filtri (una volta disponibile il token)
    useEffect(() => {
        if (!auth?.token) return;

        setLoadingFilters(true);
        const controller = new AbortController();
        getFilters({
            userContext: auth,
            abortController: controller,
            setData: (opts) => {
                if (controller.signal.aborted) return;
                setFiltersOptions(opts);
                setLoadingFilters(false);
            },
            setErr: () => { if (!controller.signal.aborted) setLoadingFilters(false); },
            ChangeLoadStatus: () => { },
        });
        return () => controller.abort();
    }, [auth?.token]);


    // ——————————————————————————————————————————————————————————
    // MEMO
    // ——————————————————————————————————————————————————————————
    // badge filtri attivi + tooltip riepilogo
    const { filtersCount, filtersTooltip } = useMemo(() => {
        let count = 0;
        const labels: string[] = [];

        const add = (c: boolean, l: string) => {
            if (c) {
                count += 1;
                labels.push(l);
            }
        };

        add(!!common.piva?.trim(), "Partita IVA");
        add(!!common.ragSoc?.trim(), "Ragione sociale");
        add(!!common.statoCliente?.length, `Stato amm. (${common.statoCliente?.length ?? 0})`);
        add(
            !!common.statoCommerciale?.length,
            `Stato comm. (${common.statoCommerciale?.length ?? 0})`
        );
        add(
            !!common.clientFilterCodes?.length,
            `Clienti (${common.clientFilterCodes?.length ?? 0})`
        );
        add(
            !!common.microSettore?.length,
            `Microsettore (${common.microSettore?.length ?? 0})`
        );
        add(
            !!common.macroSettore?.length,
            `Macrosettore (${common.macroSettore?.length ?? 0})`
        );
        add(
            !!common.canaleVendita?.length,
            `Canale vendita (${common.canaleVendita?.length ?? 0})`
        );
        add(
            !!common.areaGeografica?.length,
            `Area geo. (${common.areaGeografica?.length ?? 0})`
        );
        add(
            !!common.categoriaSconto?.length,
            `Cat. sconto (${common.categoriaSconto?.length ?? 0})`
        );
        add(!!common.province?.length, `Province (${common.province?.length ?? 0})`);
        add(!!common.brand?.length, `Brand (${common.brand?.length ?? 0})`);
        add(!!common.partnership?.length, `Partnership (${common.partnership?.length ?? 0})`);
        add(!!common.linee?.length, `Linee (${common.linee?.length ?? 0})`);
        add(!!common.gruppi?.length, `Gruppi (${common.gruppi?.length ?? 0})`);
        add(
            !!common.microSettoreAgg?.length,
            `Microsettore agg. (${common.microSettoreAgg?.length ?? 0})`
        );
        add(
            !!common.clientelaRif?.length,
            `Clientela rif. (${common.clientelaRif?.length ?? 0})`
        );

        if (isAdmin && common.agentIds?.length) {
            add(true, `Commerciali (${common.agentIds.length})`);
        }

        if (view === "fido" && fidoTypes.tp !== 0) {
            const selectedType = searchTypeOptions.find((option) => option.value === fidoTypes.tp);
            const suffix =
                (fidoTypes.tp === 2 || fidoTypes.tp === 3) && fidoTypes.val
                    ? ` (${fidoTypes.val}${fidoTypes.tp === 3 ? "%" : ""})`
                    : "";
            add(true, `${selectedType?.label ?? "Filtro Fido"}${suffix}`);
        }

        return {
            filtersCount: count,
            filtersTooltip: count
                ? `Filtri attivi: ${labels.join(" · ")}`
                : "Nessun filtro aggiuntivo attivo",
        };
    }, [common, isAdmin, view, fidoTypes]);

    // options commerciali (admin). Ogni utente espone tutti i suoi codici agente
    // così la selezione di una persona può tradursi in un filtro SQL IN (...) completo.
    const agentOptions = useMemo(() => {
        return (globalData?.agents ?? []).flatMap((agent, index) => {
            const primaryCode = String(agent?.codici?.agente ?? "").trim().toUpperCase();
            const additionalCodes = Array.isArray(agent?.codici?.ulterioriAgente)
                ? agent.codici.ulterioriAgente
                    .map((code) => String(code ?? "").trim().toUpperCase())
                    .filter(Boolean)
                : [];

            const codes = Array.from(
                new Set([primaryCode, ...additionalCodes].filter(Boolean))
            );
            if (!codes.length) return [];

            const id = String(agent?._id ?? "").trim() || `agent:${primaryCode}:${index}`;
            const fullName = [agent?.nome, agent?.cognome].filter(Boolean).join(" ").trim();
            const displayCode = primaryCode || codes[0];

            return [{
                value: id,
                label: fullName ? `${displayCode} - ${fullName}` : displayCode,
                codes,
            }];
        });
    }, [globalData?.agents]); //opzioni agenti per filtro admin

    const primaryTabs = useMemo(
        () => tabs.filter((t) => primaryTabsIds.includes(t.id)),
        [tabs]
    ); //tabs principali renderizzati come bottoni

    // opzioni statiche company 
    // lista aziende selezionabili
    const companyOptions = useMemo(
        () => [
            { label: "Focelda", value: 0 },
            { label: "IOT", value: 1 },
        ],
        []
    );


    // ——————————————————————————————————————————————————————————
    // FUNCTIONS & HANDLERS
    // ——————————————————————————————————————————————————————————
    // handlers
    const handleCompanySelectChange = (selected: any) => {
        const raw =
            typeof selected === "number" ? selected : selected?.value ?? selected?.id ?? 0;
        const nextCompany = Number(raw);
        if (nextCompany !== common.companySelected && view === "anagrafica") {
            setCustomerOptions([]);
            patchCommon({ companySelected: nextCompany, clientFilterCodes: [] });
        } else {
            patchCommon({ companySelected: nextCompany });
        }
    }; //cambio company (cmp) via select

    const handleAgentChange = (selected: unknown) => {
        const selectedIds: string[] = (Array.isArray(selected)
            ? selected
            : selected === null || selected === undefined
                ? []
                : [selected])
            .map((value) => String(value ?? "").trim())
            .filter(Boolean);

        const selectedIdSet = new Set(selectedIds);
        const agentCodes = Array.from(
            new Set<string>(
                agentOptions
                    .filter((option) => selectedIdSet.has(option.value))
                    .flatMap((option) => option.codes)
            )
        );

        patchCommon({ agentIds: selectedIds, agentCodes });
    }; //cambio commerciali (solo admin)

    /**
     * Reset globale filtri:
     * - resetta il tipo fido
     * - resetta tutti i filtri common lasciando invariata la company selezionata
     */
    const handleResetFilters = React.useCallback(() => {
        setFidoTypes({ tp: 0, val: null }); //reset filtro fido

        onChangeCommon({
            ...common,
            piva: "",
            ragSoc: "",
            statoCliente: [],
            statoCommerciale: [],
            microSettore: [],
            macroSettore: [],
            canaleVendita: [],
            areaGeografica: [],
            categoriaSconto: [],
            province: [],
            brand: [],
            partnership: [],
            linee: [],
            gruppi: [],
            microSettoreAgg: [],
            clientelaRif: [],
            clientFilterCodes: [],
            agentIds: [],
            agentCodes: [],
            customerSelected: null,
        });
    }, [common, onChangeCommon, setFidoTypes]);

    /**
     * Helper: patch parziale dei filtri comuni.
     * @param patch
     */
    const patchCommon = (patch: Partial<CommonFilters>) =>
        onChangeCommon({ ...common, ...patch });




    //funzione per ignorare la chiusura dei menu contestuali durante il tour    
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!lockFilterMenu) return false;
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

    React.useEffect(() => {
        if (view === "anagrafica" && canManageExternalAssignments) return;
        setExtraActionsOpen(false);
    }, [view, canManageExternalAssignments]);

    return (
        <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" className="flex flex-col gap-3">
            {/* tabs + company + filtri + cerca + export */}
            <div className="flex flex-col md:flex-row md:justify-between w-full items-center gap-2 md:gap-0">
                {/* tabs principali + bottone report */}
                <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 w-full md:w-[50%] items-center">
                    {primaryTabs.map((t) => (
                        <FDButton
                            data-tour={`clienti-topbar-${t.id}`}
                            key={t.id}
                            variant={view === t.id ? "solid" : "outline"}
                            color={view === t.id ? "primary" : "neutral"}
                            size="small"
                            radius="md"
                            onClick={() => onChangeView(t.id)}
                        >
                            {t.label}
                        </FDButton>
                    ))}

                </div>

                {/* actions (extra + company + filtri + export + cerca) */}
                <div className="grid grid-cols-2 sm:flex gap-2 items-center w-full md:w-auto justify-end">
                    {view === "anagrafica" && canManageExternalAssignments && (
                        <div ref={extraActionsBtnRef} className="flex items-center w-full sm:w-auto">
                            <FDIconButton
                                icon={<FiMoreHorizontal size={18} />}
                                variant={externalAssignmentModeActive ? "primary" : "outline"}
                                size="medium"
                                rounded="md"
                                ariaLabel="Altre azioni clienti"
                                dataTooltipId="customers-tooltip"
                                dataTooltipContent="Altre azioni"
                                onClick={() => setExtraActionsOpen((prev) => !prev)}
                            />
                        </div>
                    )}

                    {/* company */}
                    <div className="min-w-[100px] text-base/7 flex items-center h-full" data-tour="clienti-topbar-company">
                        <FDSelect
                            options={companyOptions as any}
                            size="xs"
                            fullWidth
                            radius="md"
                            clearable={false}
                            value={(common.companySelected ?? 0) as any}
                            onChange={handleCompanySelectChange}
                        />
                    </div>

                    {/* filtri */}
                    <div ref={filterBtnRef} className="flex items-center w-full sm:w-auto">
                        <FDButton
                            data-tour="clienti-topbar-filtri"
                            variant="outline"
                            color="neutral"
                            size="small"
                            radius="md"
                            fullWidth
                            onClick={() => setFiltersOpen(true)}
                            dataTooltipId="customers-tooltip"
                            dataTooltipContent={filtersTooltip}
                        >
                            <MdFilterListIcon className="mr-1.5" />
                            Filtri
                            {filtersCount > 0 && (
                                <span className="text-xs nex-op-info ml-1 font-bold">
                                    ({filtersCount})
                                </span>
                            )}
                        </FDButton>
                    </div>

                    {/* Anagrafica: preserve the legacy table export and add the INTERNAL export. */}
                    <div ref={exportBtnRef}>
                        <FDButton
                            data-tour="clienti-topbar-scaricaCSV"
                            size="small"
                            radius="md"
                            variant="outline"
                            color="neutral"
                            onClick={() => view === "anagrafica" ? setExportOpen(previous => !previous) : onExport("table")}
                            loading={loadStatus.export_data}
                            disabled={loadStatus.export_data || loadStatus.search}
                            dataTooltipId="customers-tooltip"
                            dataTooltipContent={view === "anagrafica" ? "Esporta tabella o profilazioni clienti" : "Scarica CSV"}
                        >
                            <MdDownloadIcon className="mr-1.5" />
                            {view === "anagrafica" ? "Esporta" : "Scarica CSV"}
                        </FDButton>
                        <ContextMenu
                            openFor={exportOpen && view === "anagrafica"}
                            pos={exportBtnRef}
                            placement="bottom-end"
                            onClose={() => setExportOpen(false)}
                            menuButtons={[
                                { title: "Tabella", icon: <MdDownloadIcon size={16} />, disabled: loadStatus.export_data || loadStatus.search, onClick: () => { setExportOpen(false); onExport("table"); } },
                                { title: "Profilazioni clienti", icon: <MdDownloadIcon size={16} />, disabled: loadStatus.export_data || loadStatus.search, onClick: () => { setExportOpen(false); onExport("profiling"); } },
                            ]}
                        />
                    </div>

                    {/* cerca (applica filtri) */}
                    <FDButton
                        data-tour="clienti-topbar-cerca"
                        variant="solid"
                        color="primary"
                        radius="md"
                        size="small"
                        onClick={onSearch}
                        loading={loadStatus.search}
                    >
                        <IoSearchIcon className="mr-1.5" />
                        Cerca
                    </FDButton>
                </div>
            </div>

            {/* CONTEXT MENU: azioni compatte Anagrafica */}
            <ContextMenu panelPresentation="adaptive"
                openFor={extraActionsOpen}
                pos={extraActionsBtnRef}
                className="!w-[280px] !max-w-[calc(100vw-24px)]"
                onClose={() => {
                    setExtraActionsOpen(false);
                }}
                placement="bottom-end"
                panel={
                    <div className="w-[250px] p-1">
                        <FDButton
                            variant="outlined"
                            color="dark"
                            size="small"
                            radius="md"
                            fullWidth
                            icon={externalAssignmentModeActive ? <FiX /> : <FiUserPlus />}
                            onClick={() => {
                                onExternalAssignmentModeChange(!externalAssignmentModeActive);
                                setExtraActionsOpen(false);
                            }}
                        >
                            {externalAssignmentModeActive
                                ? "Esci dalla modalità assegnazione"
                                : "Assegna commerciali esterni"}
                        </FDButton>
                    </div>
                }
            />

            {/* MENU FILTRI:
                - filtri Fido visibili solo se view === "fido"
                - filtri comuni condivisi da tutte le view */}
            <FiltersMenu
                searchContext={view === "anagrafica" ? "customers_panel_anagrafica" : "customers_panel"}
                companySelected={common.companySelected ?? 0}
                open={filtersOpen}
                anchorRef={filterBtnRef}
                //onClose={() => setFiltersOpen(false)}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    setFiltersOpen(false);
                }}
                searchTypeOptions={searchTypeOptions}
                types={fidoTypes}
                setSearchType={setFidoTypes}
                showFidoFilters={view === "fido"}
                // business
                pivaFilter={common.piva ?? ""}
                setPivaFilter={(v: string) => patchCommon({ piva: v })}
                ragSocFilter={common.ragSoc ?? ""}
                setRagSocFilter={(v: string) => patchCommon({ ragSoc: v })}
                statoCliente={common.statoCliente ?? []}
                setStatoCliente={(v: string[]) => patchCommon({ statoCliente: v })}
                statoCommerciale={common.statoCommerciale ?? []}
                setStatoCommerciale={(v: string[]) => patchCommon({ statoCommerciale: v })}
                microSettore={common.microSettore ?? []}
                setMicroSettore={(v: string[]) => patchCommon({ microSettore: v })}
                macroSettore={common.macroSettore ?? []}
                setMacroSettore={(v: string[]) => patchCommon({ macroSettore: v })}
                canaleVendita={common.canaleVendita ?? []}
                setCanaleVendita={(v: string[]) => patchCommon({ canaleVendita: v })}
                areaGeografica={common.areaGeografica ?? []}
                setAreaGeografica={(v: string[]) => patchCommon({ areaGeografica: v })}
                categoriaSconto={common.categoriaSconto ?? []}
                setCategoriaSconto={(v: string[]) => patchCommon({ categoriaSconto: v })}
                province={common.province ?? []}
                setProvince={(v: string[]) => patchCommon({ province: v })}
                brand={common.brand ?? []}
                setBrand={(v: string[]) => patchCommon({ brand: v })}
                partnership={common.partnership ?? []}
                setPartnership={(v: string[]) => patchCommon({ partnership: v })}
                linee={common.linee ?? []}
                setLinee={(v: string[]) => patchCommon({ linee: v })}
                gruppi={common.gruppi ?? []}
                setGruppi={(v: string[]) => patchCommon({ gruppi: v })}
                microSettoreAgg={common.microSettoreAgg ?? []}
                setMicroSettoreAgg={(v: string[]) => patchCommon({ microSettoreAgg: v })}
                clientelaRif={common.clientelaRif ?? []}
                setClientelaRif={(v: string[]) => patchCommon({ clientelaRif: v })}
                // clienti multipli
                customerOptions={customerOptions} setCustomerOptions={setCustomerOptions}

                clientFilterCodes={common.clientFilterCodes ?? []}
                setClientFilterCodes={(v: CustomerOption[]) => patchCommon({ clientFilterCodes: v })}

                // admin
                filtersOptions={filtersOptions}
                checkAdmin={isAdmin}
                agentOptions={agentOptions}
                agentIds={common.agentIds ?? []}
                onAgentChange={handleAgentChange}
                loadingFilters={loadingFilters}
                // reset globale
                onResetFilters={handleResetFilters}
            />
        </FDBox>
    );
};

export default Topbar;
