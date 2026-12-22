import React, { useCallback, useState } from "react";
import { format } from "date-fns";
import { GetDate } from "utils/index";

import { ContextMenu } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";

import type { FidoFiltersOptions } from "../fetchData/getFilters";

import { MdOutlinePercent } from "react-icons/md";
import { FDButton } from "@nex/fd-ui";
import { FDSelect, FDSkeleton } from "@nex/fd-ui";
import { SearchCustomersAPI } from "../fetchData/V2/serchCustomers";
import { CustomerOption } from "../types/view";
import { useTour } from "tour/TourProvider";
import { isCustomerFilterTourStep } from "../tour";

// ——————————————————————————————————————————————————————————
// CONSTANTS & ICONS
// ——————————————————————————————————————————————————————————
const MdPercentIcon = MdOutlinePercent as React.FC<{
    size?: number;
    className?: string;
}>;

const baseMultiSelectProps = {
    size: "sm" as const,
    radius: "md" as const,
    variant: "outline" as const,
    color: "dark" as const,
    fullWidth: true,
    multiple: true,
    clearable: true,
    searchable: true,
};

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type SearchTypeState = { tp: number; val: string | null }; //stato filtro Fido: tp=tipo, val=valore (data o percentuale)

type MultiFilterConfig = {
    key: string;
    label: string;
    options: any[];
    value: string[];
    setValue: (values: string[]) => void;
};

interface FiltersMenuProps {
    searchContext: "customers_panel" | "customers_panel_anagrafica";
    companySelected: number;
    open: boolean; //apertura menu
    anchorRef: React.RefObject<HTMLDivElement>; //anchor per il ContextMenu
    onClose: () => void; //chiusura menu

    // tipo fido
    searchTypeOptions: { label: string; value: number }[]; //opzioni select tipo fido
    types: SearchTypeState; //stato attuale filtro fido
    setSearchType: React.Dispatch<React.SetStateAction<SearchTypeState>>; //setter stato filtro fido

    // business filters
    pivaFilter: string; //P.IVA
    setPivaFilter: (value: string) => void;
    ragSocFilter: string; //ragione sociale
    setRagSocFilter: (value: string) => void;

    statoCliente: string[]; //stato amministrativo
    setStatoCliente: (values: string[]) => void;
    statoCommerciale: string[]; //stato commerciale
    setStatoCommerciale: (values: string[]) => void;
    microSettore: string[];
    setMicroSettore: (values: string[]) => void;
    macroSettore: string[];
    setMacroSettore: (values: string[]) => void;
    canaleVendita: string[];
    setCanaleVendita: (values: string[]) => void;
    areaGeografica: string[];
    setAreaGeografica: (values: string[]) => void;
    categoriaSconto: string[];
    setCategoriaSconto: (values: string[]) => void;
    province: string[];
    setProvince: (values: string[]) => void;

    // clienti
    //customerOptions: { label: string; value: string }[]; //opzioni clienti (popolate dalla view)
    customerOptions: CustomerOption[]; //opzioni clienti (popolate dalla view)
    setCustomerOptions: React.Dispatch<React.SetStateAction<CustomerOption[]>>; //setter opzioni clienti (popolate dalla view)

    clientFilterCodes: CustomerOption[]; //codici clienti selezionati (multi)
    setClientFilterCodes: (values: CustomerOption[]) => void;

    // brand filters
    brand: string[];
    setBrand: (values: string[]) => void;
    partnership: string[];
    setPartnership: (values: string[]) => void;
    linee: string[];
    setLinee: (values: string[]) => void;
    gruppi: string[];
    setGruppi: (values: string[]) => void;
    microSettoreAgg: string[];
    setMicroSettoreAgg: (values: string[]) => void;
    clientelaRif: string[];
    setClientelaRif: (values: string[]) => void;

    filtersOptions: FidoFiltersOptions; //cataloghi opzioni select (getFilters)

    // admin / commerciali
    checkAdmin: boolean; //abilita sezione admin
    agentOptions: { value: string; label: string; codes: string[] }[]; //lista commerciali + codici effettivi
    agentsLoading: boolean;
    agentsError: boolean;
    agentIds: string[]; //utenti commerciali selezionati
    onAgentChange: (selected: unknown) => void; //setter multiselezione commerciali
    loadingFilters: boolean; //loading getFilters

    // extra
    showFidoFilters: boolean; //mostra filtro fido solo in view "fido"

    // reset globale, gestito dal parent (Topbar)
    onResetFilters: () => void; //reset di tutti i filtri (common + fido)
};


// ——————————————————————————————————————————————————————————
// UTILS & HELPER COMPONENTS
// ——————————————————————————————————————————————————————————
function toArrayValue<T>(val: T | T[] | null | undefined): T[] {
    if (Array.isArray(val)) return val;
    if (val === null || val === undefined) return [];
    return [val];
};

function renderField(args: {
    key: string;
    label: string;
    child: React.ReactNode;
}) {
    const { key, label, child } = args;

    return (
        <div key={key} className="flex flex-col gap-1">
            <span className="text-xs pl-2">{label}</span>
            {child}
        </div>
    );
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Menu filtri (ContextMenu) per Customer Situation.
 * - gestisce filtri comuni (business + brand) sempre visibili
 * - gestisce filtri Fido solo quando showFidoFilters=true
 * - gestisce filtro Admin (commerciale) quando checkAdmin=true
 * @returns
 */
const FiltersMenu: React.FC<FiltersMenuProps> = ({
    searchContext,
    companySelected,
    open,
    anchorRef,
    onClose,
    searchTypeOptions,
    types,
    setSearchType,
    statoCliente,
    setStatoCliente,
    statoCommerciale,
    setStatoCommerciale,
    microSettore,
    setMicroSettore,
    macroSettore,
    setMacroSettore,
    canaleVendita,
    setCanaleVendita,
    areaGeografica,
    setAreaGeografica,
    categoriaSconto,
    setCategoriaSconto,
    province,
    setProvince,
    brand,
    setBrand,
    partnership,
    setPartnership,
    linee,
    setLinee,
    gruppi,
    setGruppi,
    microSettoreAgg,
    setMicroSettoreAgg,
    clientelaRif,
    setClientelaRif,
    filtersOptions,
    checkAdmin,
    agentOptions,
    agentsLoading,
    agentsError,
    agentIds,
    onAgentChange,
    loadingFilters,

    customerOptions, setCustomerOptions,

    clientFilterCodes,
    setClientFilterCodes,

    showFidoFilters,
    onResetFilters,
}) => {
    // stato ricerca clienti
    const [customerSearch, setCustomerSearch] = useState("");
    const [customerLoading, setCustomerLoading] = useState(false);


    /**
     * Cambio tipologia di ricerca Fido.
     * - tp=2 → inizializza val con oggi (yyyy-MM-dd) per filtro scadenza
     * - tp=3 → inizializza val con "0" per percentuale
     * - default → reset val
     */
    const handleSearchTypeChange = (selected: any) => {
        if (selected === null || selected === undefined) {
            setSearchType({ tp: 0, val: null });
            return;
        }

        const raw =
            typeof selected === "number" ? selected : selected?.value ?? selected?.id ?? 0;

        const val = Number(raw);
        const today = format(new Date(GetDate().today), "yyyy-MM-dd");

        setSearchType({
            tp: val,
            val: val === 2 ? today : val === 3 ? "0" : null,
        });
    };

    /**
     * Aggiorna solo il valore del filtro fido (data/percentuale).
     * @param val
     */
    const handleFilterTypeChange = useCallback(
        (val?: string) =>
            setSearchType((prev: SearchTypeState) => ({
                ...prev,
                val: val ?? null,
            })),
        [setSearchType]
    );

    /**
     * Render del campo extra in base al tipo:
     * - tp=2 → date picker (scadenza prima del)
     * - tp=3 → input percentuale
     */
    const renderFilter = () => {
        if (types.tp === 2) {
            const today = format(new Date(GetDate().today), "yyyy-MM-dd");
            const value = types.val ?? today;

            return (
                <div className="flex flex-col w-full">
                    <span className="text-xs pl-2">Scadenza prima del</span>
                    <FDDate
                        fromLabel=""
                        toLabel=""
                        fullWidth
                        size="sm"
                        color="dark"
                        clearable
                        value={value || undefined}
                        min={today}
                        onChange={handleFilterTypeChange}
                        radius="md"
                    />
                </div>
            );
        }

        if (types.tp === 3) {
            return (
                <div className="flex flex-col w-full">
                    <span className="text-xs pl-2">Percentuale di fido libero</span>
                    <FDInput
                        type="number"
                        min={0}
                        max={100}
                        size="sm"
                        value={types.val ?? ""}
                        placeholder="Cifra"
                        onChange={(e) => {
                            const rawValue = e.target.value;
                            if (rawValue === "") {
                                handleFilterTypeChange("");
                                return;
                            }

                            const numericValue = Number(rawValue);
                            if (!Number.isFinite(numericValue)) return;

                            const boundedValue = Math.min(100, Math.max(0, numericValue));
                            handleFilterTypeChange(String(boundedValue));
                        }}
                        leftIcon={MdPercentIcon({ size: 18 })}
                        variant="outline"
                        color="dark"
                        radius="md"
                    />
                </div>
            );
        }

        return null;
    };

    /**
    * Effettua la ricerca clienti in base alla stringa di ricerca
    */
    React.useEffect(() => {
        const q = customerSearch.trim();
        // Keep only explicit selections while a new query is pending.
        setCustomerOptions([...clientFilterCodes]);
        setCustomerLoading(false);
        if (!open || q.length < 2) return;

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            if (controller.signal.aborted) return;
            try {
                setCustomerLoading(true);
                const params = new URLSearchParams({
                    query: q,
                    context: searchContext,
                    limit: "20",
                });
                if (searchContext === "customers_panel_anagrafica") params.set("cmp", String(companySelected));
                const items = await SearchCustomersAPI({
                    abortController: controller,
                    params: params.toString(),
                    ChangeLoadStatus: () => { },
                });
                if (controller.signal.aborted || !items) return;
                setCustomerOptions(prev => {
                    if (controller.signal.aborted) return prev;
                    const distinct = new Map(clientFilterCodes.map(item => [item.codiceCliente, item]));
                    for (const item of items) if (!distinct.has(item.codiceCliente)) distinct.set(item.codiceCliente, item);
                    return [...distinct.values()];
                });
            } catch (err: any) {
                if (!controller.signal.aborted && err?.name !== "AbortError") {
                    console.error("quick-details fetch error", err);
                }
            } finally {
                if (!controller.signal.aborted) setCustomerLoading(false);
            }
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, customerSearch, clientFilterCodes, searchContext, companySelected, setCustomerOptions]);


    /* TOUR SYSTEM */
    //const per blocco interazioni durante gli step del tour
    const { isOpen, activeKeys, activeStepSelector } = useTour();
    const lockInteractions = isOpen && !!activeKeys?.includes("clienti") && isCustomerFilterTourStep(activeStepSelector);

    const businessFilters = React.useMemo<MultiFilterConfig[]>(
        () => [
            {
                key: "statoCliente",
                label: "Stato amministrativo",
                options: filtersOptions.statoCliente as any,
                value: statoCliente,
                setValue: setStatoCliente,
            },
            {
                key: "statoCommerciale",
                label: "Stato commerciale",
                options: filtersOptions.statoCommerciale as any,
                value: statoCommerciale,
                setValue: setStatoCommerciale,
            },
            {
                key: "microSettore",
                label: "Microsettore",
                options: filtersOptions.microSettore as any,
                value: microSettore,
                setValue: setMicroSettore,
            },
            {
                key: "macroSettore",
                label: "Macrosettore",
                options: filtersOptions.macroSettore as any,
                value: macroSettore,
                setValue: setMacroSettore,
            },
            {
                key: "areaGeografica",
                label: "Area geografica",
                options: filtersOptions.areaGeografica as any,
                value: areaGeografica,
                setValue: setAreaGeografica,
            },
            {
                key: "province",
                label: "Provincia",
                options: filtersOptions.province as any,
                value: province,
                setValue: setProvince,
            },
            {
                key: "canaleVendita",
                label: "Canale di vendita",
                options: filtersOptions.canaleVendita as any,
                value: canaleVendita,
                setValue: setCanaleVendita,
            },
            {
                key: "categoriaSconto",
                label: "Categoria sconto",
                options: filtersOptions.categoriaSconto as any,
                value: categoriaSconto,
                setValue: setCategoriaSconto,
            },
        ],
        [
            filtersOptions,
            statoCliente,
            setStatoCliente,
            statoCommerciale,
            setStatoCommerciale,
            microSettore,
            setMicroSettore,
            macroSettore,
            setMacroSettore,
            areaGeografica,
            setAreaGeografica,
            province,
            setProvince,
            canaleVendita,
            setCanaleVendita,
            categoriaSconto,
            setCategoriaSconto,
        ]
    );

    const brandFiltersConfig = React.useMemo<MultiFilterConfig[]>(
        () => [
            {
                key: "brand",
                label: "Brand",
                options: filtersOptions.brand as any,
                value: brand,
                setValue: setBrand,
            },
            {
                key: "partnership",
                label: "Partnership",
                options: filtersOptions.partnership as any,
                value: partnership,
                setValue: setPartnership,
            },
            {
                key: "linee",
                label: "Linee",
                options: filtersOptions.linee as any,
                value: linee,
                setValue: setLinee,
            },
            {
                key: "gruppi",
                label: "Gruppi",
                options: filtersOptions.gruppi as any,
                value: gruppi,
                setValue: setGruppi,
            },
            /**
             * commentato retrive vecchio preso da ex web agenti dei filtri per microsettore aggiunto e clientela di riferimento
             * in quanto segnalato da lorenzo che sono esattamente la stessa cosa solo che registrata in più tabelle.
             * in particolare nelle tabelle da cui era recuperato manca la decodifica e si hanno record ripetuti usati per cose però diverse
             * mentre in anta200f (con le decodifiche) risponderebbero entrambi al prefisso "MIS" che è lo stesso usato sopra per 
             * recuperare i microsettori
             */
            // {
            //     key: "microSettoreAgg",
            //     label: "Microsettore aggiuntivo",
            //     options: filtersOptions.microSettoreAgg as any,
            //     value: microSettoreAgg,
            //     setValue: setMicroSettoreAgg,
            // },
            // {
            //     key: "clientelaRif",
            //     label: "Clientela di riferimento",
            //     options: filtersOptions.clientelaRif as any,
            //     value: clientelaRif,
            //     setValue: setClientelaRif,
            // },
        ],
        [
            filtersOptions,
            brand,
            setBrand,
            partnership,
            setPartnership,
            linee,
            setLinee,
            gruppi,
            setGruppi,
            microSettoreAgg,
            setMicroSettoreAgg,
            clientelaRif,
            setClientelaRif,
        ]
    );

    return (
        <ContextMenu panelPresentation="adaptive"
            data-tour="clienti-topbar-filtri"
            openFor={open}
            pos={anchorRef}
            onClose={onClose}
            placement="left-start"
            panel={
                <div className="p-2 pr-3 gap-3 flex flex-col w-[420px]  h-[70vh] max-h-[600px] min-h-[350px] overflow-y-auto">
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
                    {/* Header */}
                    <div className="text-sm font-medium">Filtri</div>

                    {/* Filtro Fido (solo se vista Fido) */}
                    {showFidoFilters && (
                        <>
                            <div className="flex w-full items-center justify-between">
                                <span className="text-lg">Filtro Fido</span>
                            </div>

                            <div className="flex flex-col gap-1">
                                <span className="text-xs pl-2">Tipologia di fido ricercato</span>
                                <FDSelect
                                    options={searchTypeOptions as any}
                                    size="sm"
                                    radius="md"
                                    value={types.tp as any}
                                    onChange={handleSearchTypeChange}
                                    variant="outline"
                                    color="dark"
                                    fullWidth
                                />
                            </div>

                            <div className="w-full">{renderFilter()}</div>
                        </>
                    )}

                    {/* Filtri Business */}
                    <div data-tour="clienti-topbar-filter-business">
                        <span className="text-lg mt-3">Business</span>

                        <div className="grid grid-cols-1 gap-2">
                            <div className="flex flex-col gap-1">
                                <span className="text-xs pl-2">Clienti</span>
                                <FDSelect
                                    options={customerOptions.map(c => ({
                                        id: c.id,
                                        value: c,
                                        label: `${c.ragioneSociale} (${c.codiceCliente}) (${c.partitaIVA}) (${c.codiceFiscale})`,
                                    }))}
                                    value={clientFilterCodes}
                                    onChange={(v: any) => {
                                        //gestione multi select
                                        setClientFilterCodes(v);
                                        //posiziona in cima le opzioni selezionate
                                        setCustomerOptions(prev => {
                                            const selected = prev.filter(c => v.some((x: CustomerOption) => x.codiceCliente === c.codiceCliente));
                                            const unselected = prev.filter(c => !v.some((x: CustomerOption) => x.codiceCliente === c.codiceCliente));
                                            return [...selected, ...unselected];
                                        });
                                    }}
                                    placeholder="Cerca per ragione sociale, P.IVA o codice cliente…"
                                    size="sm"
                                    variant="outline"
                                    color="dark"
                                    radius="md"
                                    fullWidth
                                    multiple
                                    clearable
                                    searchable
                                    loading={customerLoading}
                                    onSearchChange={(text: string) => setCustomerSearch(text)}
                                    menuMaxHeight={320}
                                    virtualized={false} // disabilita rowH fisso + windowing
                                    renderOption={(opt: any, selected: boolean) => {
                                        const c = opt.value as CustomerOption;
                                        return (
                                            <div className="flex flex-col gap-1 leading-tight cursor-pointer">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium text-sm">
                                                        {c.ragioneSociale}
                                                    </span>
                                                    <div>
                                                        <span className={`inline-block mr-2 w-2 h-2 rounded-full ${selected ? "nex-op-filter-marker" : ""}`} />
                                                        <span className="text-[10px] px-2 py-[2px] rounded-full nex-op-filter-info">
                                                            {c.codiceCliente}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap gap-2 text-[10px] nex-op-muted">
                                                    {c.partitaIVA && <span>P.IVA {c.partitaIVA}</span>}
                                                    {c.codiceFiscale && <span>CF {c.codiceFiscale}</span>}
                                                    {c.fido && (
                                                        <span className="ml-auto font-medium text-xs">
                                                            Fido: {c.fido.saldoCliente.toLocaleString("it-IT")} / {c.fido.fidoTotale.toLocaleString("it-IT")}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    }}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                            {businessFilters.map((filter) =>
                                renderField({
                                    key: filter.key,
                                    label: filter.label,
                                    child: (
                                        <FDSelect
                                            {...baseMultiSelectProps}
                                            options={filter.options}
                                            value={filter.value as any}
                                            onChange={(val: any) => filter.setValue(toArrayValue(val))}
                                        />
                                    ),
                                })
                            )}
                        </div>
                    </div>

                    {/* Filtri Brand */}
                    <div data-tour="clienti-topbar-filter-brand">
                        <span className="text-lg mt-4">Brand</span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {brandFiltersConfig.map((filter) =>
                                renderField({
                                    key: filter.key,
                                    label: filter.label,
                                    child: (
                                        <FDSelect
                                            {...baseMultiSelectProps}
                                            options={filter.options}
                                            value={filter.value as any}
                                            onChange={(val: any) => filter.setValue(toArrayValue(val))}
                                        />
                                    ),
                                })
                            )}
                        </div>
                    </div>

                    {/* Sezione Admin (filtro commerciale) */}
                    {checkAdmin && (
                        <>
                            {!loadingFilters ? (
                                <>
                                    <hr className="nex-op-border w-[95%] mx-auto mt-3" />
                                    <div data-tour="clienti-topbar-filter-admin">
                                        <span className="text-lg">Admin</span>

                                        <div className="flex flex-col w-full">
                                            <span className="text-xs pl-2">Commerciale</span>
                                            <FDSelect
                                                options={agentOptions as any}
                                                loading={agentsLoading}
                                                disabled={agentsLoading || agentsError}
                                                size="sm"
                                                radius="md"
                                                variant="outline"
                                                color="dark"
                                                fullWidth
                                                multiple
                                                clearable
                                                placeholder={agentsLoading ? "Caricamento commerciali..." : "Tutti i commerciali"}
                                                value={agentIds as any}
                                                onChange={(v: any) =>
                                                    onAgentChange(
                                                        toArrayValue(v)
                                                            .map((value) => String(value ?? "").trim())
                                                            .filter(Boolean)
                                                    )
                                                }
                                                searchable
                                            />
                                            {agentsError && <span role="alert" className="text-xs nex-op-danger">Commerciali non disponibili. Riapri i filtri per riprovare.</span>}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div role="status" aria-label="Caricamento filtri commerciali">
                                    <FDSkeleton className="w-72 max-w-full h-11 rounded-md" />
                                </div>
                            )}
                        </>
                    )}

                    <div className="flex w-full justify-end items-center mt-3">
                        <FDButton
                            data-tour="clienti-topbar-filters-reset"
                            variant="outline"
                            color="dark"
                            size="small"
                            onClick={onResetFilters}
                        >
                            Reset
                        </FDButton>
                    </div>
                </div>
            }
        />
    );
};

export default FiltersMenu;
