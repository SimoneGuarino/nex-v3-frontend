import React, { useEffect, useMemo, useState } from "react";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";

import type { BrandFiltersOut } from "./BrandsPanel";
import {
    toBusinessBrandFilters,
    updateBrandFilterSelection,
    type BrandFilterSelection,
    type BrandFilterField,
} from "./brandFilterSelection";
import { FDButton } from "@nex/fd-ui";
import { CustomerOption } from "types/customers";
import { SearchCustomersAPI } from "../fetchdata/customers/serchCustomers";
import { enqueueSnackbar } from "components/MessageBox";
import { useTour } from "tour/TourProvider";
import { FDSwitch } from "@nex/fd-ui";
import { IoMdInformationCircleOutline } from "react-icons/io";
import type { Dimension } from "../fetchdata/common";

const InfoIcon = IoMdInformationCircleOutline as React.FC<{ className?: string, size?: number }>

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Famiglia = { famiglia: string; descrizioneFamiglia?: string };
type SubCategory = { Gruppo: string; DescrizioneGruppo?: string; famiglie?: Famiglia[] };
type Categoria = { Linea: string; DescrizioneLinea?: string; SubCategory?: SubCategory[] };
type BrandDoc = {
    _id?: any;
    Marca: string;
    Categories?: Categoria[];
    PrefissiFornitore?: string[];
};
type SysInfo = "FOCELDA" | "ADJ";

export interface FiltersMenuProps {
    sysInfo: SysInfo | string;
    setSysInfo: (s: SysInfo | string) => void;

    /** Stato per il valore del select clienti */
    cli: CustomerOption[];
    setCli: (v: CustomerOption[]) => void;

    /**Mantiene traccia degli Options per il select dei clienti */
    customerOptions: CustomerOption[];
    setCustomerOptions: React.Dispatch<React.SetStateAction<CustomerOption[]>>;

    brands: BrandDoc[];
    brandsLoading: boolean;

    capo?: string[];
    setCapo?: (v: string[]) => void;
    capoOptions: FDSelectOption<string>[];
    capoLoading: boolean;

    mag?: string[];
    setMag?: (v: string[]) => void;
    magOptions: FDSelectOption<string>[];
    magLoading: boolean;

    cnv?: string[];
    setCnv?: (v: string[]) => void;
    cnvOptions: FDSelectOption<string>[];
    cnvLoading: boolean;

    arg?: string[];
    setArg?: (v: string[]) => void;
    argOptions: FDSelectOption<string>[];
    argLoading: boolean;

    cca?: string[];
    setCca?: (v: string[]) => void;
    ccaOptions: FDSelectOption<string>[];
    ccaLoading: boolean;

    age?: string[];
    setAge: (v: string[]) => void;
    ageOptions: FDSelectOption<string>[];
    ageLoading: boolean;

    buy: string[];
    setBuy: (v: string[]) => void;
    buyOptions: FDSelectOption<string>[];
    buyLoading: boolean;
    assignedCustomersOnly: boolean;
    setAssignedCustomersOnly: (next: boolean) => void;
    disableAssignedCustomersOnly: boolean;
    splitByAgent: boolean;
    setSplitByAgent: (next: boolean) => void;
    dimension: Dimension;

    setBrandFilters?: (v: BrandFiltersOut) => void;
    brandSelection: BrandFilterSelection;
    setBrandSelection: React.Dispatch<React.SetStateAction<BrandFilterSelection>>;

    onReset: () => void;
    canImpersonate?: boolean;
};

type SimpleMultiFilterConfig = {
    key: string;
    label: string;
    loading: boolean;
    options: FDSelectOption<string>[];
    value: string[];
    setValue?: (v: string[]) => void;
    placeholder: string;
};

type BrandFilterConfig = {
    key: "brand" | "linea" | "gruppo" | "famiglia";
    label: string;
    options: FDSelectOption<string>[];
    value: string[];
    onChange: (v: unknown) => void;
    placeholder: string;
    disabled: boolean;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Normalizza un valore (singolo o array) in string[]
 * @param v
 * @returns
 */
function toArray(v: unknown): string[] {
    if (Array.isArray(v)) {
        return v.map((x) => String(x).trim()).filter(Boolean);
    }
    if (v == null || String(v).trim() === "") return [];
    return [String(v).trim()];
};

/**
 * Restituisce un array sicuro
 * @param a
 * @returns
 */
function safeArray<T>(a: T[] | undefined | null): T[] {
    return Array.isArray(a) ? a : [];
};

/**
 * Ordina ascendentemente le opzioni del select per label
 * @param opts
 * @returns
 */
function sortOptionsAsc(opts: FDSelectOption<string>[]): FDSelectOption<string>[] {
    return [...opts].sort((a, b) => {
        const la = typeof a.label === "string" ? a.label : String(a.label);
        const lb = typeof b.label === "string" ? b.label : String(b.label);
        return la.localeCompare(lb, "it", { sensitivity: "base" });
    });
};

// Skeleton: non serve useMemo (e non è una funzione pesante)
const LoadRender = (
    <div className="h-8 w-full bg-neutral-700 rounded animate-pulse" />
);

// Props comuni per coerenza UI (eviti 10 ripetizioni)
const baseSelectProps = {
    fullWidth: true,
    color: "dark" as const,
    variant: "outline" as const,
    size: "xs" as const,
    radius: "md" as const,
};

// Helper inline: rende un field standard (label + skeleton + select)
function renderSelectField<TValue extends unknown>(args: {
    i: number;
    label: string;
    loading?: boolean;
    // opzionale: se vuoi mantenere wrapper coerente anche per sysInfo
    render: () => React.ReactNode;
}) {
    const { i, label, loading, render } = args;

    return (
        <div key={i + "-" + label} className="flex flex-col">
            <span className="text-xs ml-2">{label}</span>
            {loading ? LoadRender : render()}
        </div>
    );
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Menu filtri: gestisce filtri classici + filtri brand (brand/linea/gruppo/famiglia) e filtri admin
 * @param props
 * @returns
 */
const FiltersMenu: React.FC<FiltersMenuProps> = ({
    //sysInfo, setSysInfo,
    cli = [], setCli,
    customerOptions, setCustomerOptions,

    brands, brandsLoading,

    capo = [], setCapo, capoOptions, capoLoading,
    mag = [], setMag, magOptions, magLoading,
    cnv = [], setCnv, cnvOptions, cnvLoading,
    arg = [], setArg, argOptions, argLoading,
    cca = [], setCca, ccaOptions, ccaLoading,
    age = [], setAge, ageOptions, ageLoading,
    buy = [], setBuy, buyOptions, buyLoading,
    assignedCustomersOnly,
    setAssignedCustomersOnly,
    disableAssignedCustomersOnly,
    splitByAgent,
    setSplitByAgent,
    dimension,
    setBrandFilters,
    brandSelection,
    setBrandSelection,
    onReset,
    canImpersonate,
}) => {
    const [customerSearch, setCustomerSearch] = useState("");
    const [customerLoading, setCustomerLoading] = useState(false);

    // Stato controllato dalla pagina: non si perde alla chiusura del ContextMenu.
    const { brand: brandSel, linea: lineaSel, gruppo: gruppoSel, famiglia: famigliaSel } = brandSelection;

    const brandOptions: FDSelectOption<string>[] = useMemo(() => {
        const seen = new Set<string>();
        const allowedLines = new Set(lineaSel);
        const opts: FDSelectOption<string>[] = [];

        safeArray(brands).forEach((b) => {
            const marca = b.Marca?.trim();
            if (!marca || seen.has(marca)) return;

            if (allowedLines.size > 0) {
                const hasAllowedLine = safeArray(b.Categories).some((cat) =>
                    allowedLines.has(cat.Linea)
                );
                if (!hasAllowedLine) return;
            }

            seen.add(marca);
            opts.push({ label: marca, value: marca });
        });

        return sortOptionsAsc(opts);
    }, [brands, lineaSel]);

    const brandsForLines = useMemo(() => {
        const all = safeArray(brands);
        if (!brandSel.length) return all;
        return all.filter((b) => b.Marca && brandSel.includes(b.Marca));
    }, [brands, brandSel]);

    const lineaOptions: FDSelectOption<string>[] = useMemo(() => {
        const seen = new Set<string>();
        const opts: FDSelectOption<string>[] = [];

        brandsForLines.forEach((b) => {
            safeArray(b.Categories).forEach((cat) => {
                const code = cat.Linea;
                if (!code || seen.has(code)) return;
                seen.add(code);
                opts.push({
                    value: code,
                    label: cat.DescrizioneLinea || cat.Linea,
                });
            });
        });

        return sortOptionsAsc(opts);
    }, [brandsForLines]);

    const categoriaPool: Categoria[] = useMemo(() => {
        if (!lineaSel.length) return [];
        const lineFilter = new Set(lineaSel);
        const brandFilter = new Set(brandSel);
        const result: Categoria[] = [];

        safeArray(brands).forEach((b) => {
            if (brandFilter.size > 0) {
                if (!b.Marca || !brandFilter.has(b.Marca)) return;
            }

            safeArray(b.Categories).forEach((cat) => {
                if (lineFilter.has(cat.Linea)) result.push(cat);
            });
        });

        return result;
    }, [brands, lineaSel, brandSel]);

    const gruppoOptions: FDSelectOption<string>[] = useMemo(() => {
        if (!categoriaPool.length) return [];
        const seen = new Set<string>();
        const opts: FDSelectOption<string>[] = [];

        categoriaPool.forEach((cat) => {
            safeArray(cat.SubCategory).forEach((sc) => {
                const code = sc.Gruppo;
                if (!code || seen.has(code)) return;
                seen.add(code);
                opts.push({
                    value: code,
                    label: sc.DescrizioneGruppo || sc.Gruppo,
                });
            });
        });

        return sortOptionsAsc(opts);
    }, [categoriaPool]);

    const subCategoryPool: SubCategory[] = useMemo(() => {
        if (!categoriaPool.length) return [];
        const groupFilter = new Set(gruppoSel);
        const result: SubCategory[] = [];

        categoriaPool.forEach((cat) => {
            safeArray(cat.SubCategory).forEach((sc) => {
                if (groupFilter.size === 0 || groupFilter.has(sc.Gruppo)) {
                    result.push(sc);
                }
            });
        });

        return result;
    }, [categoriaPool, gruppoSel]);

    const famigliaOptions: FDSelectOption<string>[] = useMemo(() => {
        if (!subCategoryPool.length) return [];
        const seen = new Set<string>();
        const opts: FDSelectOption<string>[] = [];

        subCategoryPool.forEach((sc) => {
            safeArray(sc.famiglie).forEach((f) => {
                const code = f.famiglia;
                if (!code || seen.has(code)) return;
                seen.add(code);
                opts.push({
                    value: code,
                    label: f.descrizioneFamiglia || f.famiglia,
                });
            });
        });

        return sortOptionsAsc(opts);
    }, [subCategoryPool]);

    // Transizioni atomiche: i filtri discendenti vengono invalidati insieme al padre.
    const onBrandSelectionChange = (field: BrandFilterField, val: unknown) => {
        const next = toArray(val);
        setBrandSelection((previous) => updateBrandFilterSelection(previous, field, next, brands));
    };

    const businessBrandFilters = useMemo(
        () => toBusinessBrandFilters(brandSelection, brands),
        [brandSelection, brands]
    );

    useEffect(() => {
        // Il menu puo essere smontato: il contratto API e sempre derivato dallo
        // stesso stato visuale controllato, senza reset impliciti al remount.
        setBrandFilters?.(businessBrandFilters);
    }, [businessBrandFilters, setBrandFilters]);

    /**
    * Effettua la ricerca clienti in base alla stringa di ricerca
    */
    React.useEffect(() => {
        if (customerSearch.trim() === "") {
            return;
        };
        const q = customerSearch.trim();

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                setCustomerLoading(true);
                const params = new URLSearchParams({
                    query: q,
                    context: "quotations",
                    limit: "20",
                });

                const items = await SearchCustomersAPI({
                    abortController: controller,
                    params: params.toString(),
                });
                if (!items) { enqueueSnackbar("Errore nel recupero dei clienti.", { title: 'Ops..', type: 'error' }); return; }

                //aggiorna lo stato delle opzioni clienti con i risultati evitando duplicati
                setCustomerOptions(prev => {
                    const newItems = items.filter(item => !prev.some(prevItem => prevItem.codiceCliente === item.codiceCliente));
                    return [...prev, ...newItems];
                });
            } catch (err: any) {
                if (err.name !== "AbortError") {
                    console.error("quick-details fetch error", err);
                }
            } finally {
                setCustomerLoading(false);
            }
        }, 300); // debounce 300ms

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [customerSearch, cli]);

    const simpleFilters: SimpleMultiFilterConfig[] = [
        {
            key: "capo",
            label: "Cash & Carry",
            loading: capoLoading,
            options: capoOptions,
            value: capo,
            setValue: setCapo,
            placeholder: "(tutti)",
        },
        {
            key: "mag",
            label: "Magazzino",
            loading: magLoading,
            options: magOptions,
            value: mag,
            setValue: setMag,
            placeholder: "(tutti)",
        },
        {
            key: "cnv",
            label: "Canale di vendita",
            loading: cnvLoading,
            options: cnvOptions,
            value: cnv,
            setValue: setCnv,
            placeholder: "(tutti)",
        },
        {
            key: "arg",
            label: "Area geografica",
            loading: argLoading,
            options: argOptions,
            value: arg,
            setValue: setArg,
            placeholder: "(tutte)",
        },
        {
            key: "cca",
            label: "Causale di vendita",
            loading: ccaLoading,
            options: ccaOptions,
            value: cca,
            setValue: setCca,
            placeholder: "(tutte)",
        },
    ];

    const brandFiltersConfig: BrandFilterConfig[] = [
        {
            key: "brand",
            label: "Marca",
            options: brandOptions,
            value: brandSel,
            onChange: (val) => onBrandSelectionChange("brand", val),
            placeholder: "(tutti)",
            disabled: brandsLoading || brandOptions.length === 0,
        },
        {
            key: "linea",
            label: "Linea",
            options: lineaOptions,
            value: lineaSel,
            onChange: (val) => onBrandSelectionChange("linea", val),
            placeholder: "(tutte)",
            disabled: brandsLoading || lineaOptions.length === 0,
        },
        {
            key: "gruppo",
            label: "Gruppo",
            options: gruppoOptions,
            value: gruppoSel,
            onChange: (val) => onBrandSelectionChange("gruppo", val),
            placeholder: "(tutti)",
            disabled: brandsLoading || gruppoOptions.length === 0 || lineaSel.length === 0,
        },
        {
            key: "famiglia",
            label: "Famiglia",
            options: famigliaOptions,
            value: famigliaSel,
            onChange: (val) => onBrandSelectionChange("famiglia", val),
            placeholder: "(tutte)",
            disabled: brandsLoading || famigliaOptions.length === 0 || gruppoSel.length === 0,
        },
    ];

    const adminFilters: SimpleMultiFilterConfig[] = [
        { key: "age", label: "Agenti", loading: ageLoading, options: ageOptions, value: age, setValue: setAge, placeholder: "(tutti)" },
        { key: "buy", label: "Buyers", loading: buyLoading, options: buyOptions, value: buy, setValue: setBuy, placeholder: "(tutti)" },
    ];

    // Tour system: disabilitare i filtri durante gli step
    /* TOUR SYSTEM */
    //const per blocco interazioni durante gli step del tour
    const { isOpen, index: tourIndex } = useTour();
    const lockInteractions = isOpen && tourIndex >= 5 && tourIndex <= 9;


    return (
        <div className="flex flex-col gap-3 w-[380px] max-h-180 overflow-auto p-2">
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

            {/* Filtri classici */}
            <div className="space-y-2" data-tour="fatturati-topbar-filter-business">
                <div className="flex flex-col">
                    <div className="flex mb-2 items-center w-full justify-between">
                        <div className="flex items-center gap-2">
                            <span className="text-sm">Solo clienti attuali</span>
                            <InfoIcon
                                className="text-blue-400"
                                size={22}
                                data-tooltip-id="fatturati-tooltip"
                                data-tooltip-content={
                                    disableAssignedCustomersOnly
                                        ? "Seleziona almeno un agente per usare questo filtro."
                                        : "Abilitando questa opzione, prendi in considerazione solo i movimenti per clienti attualmente assegnati al portafoglio."
                                }
                            />
                        </div>
                        <FDSwitch
                            size="sm"
                            checked={assignedCustomersOnly}
                            onChange={setAssignedCustomersOnly}
                            disabled={disableAssignedCustomersOnly}
                            ariaLabel="Solo clienti assegnati"
                        />
                    </div>
                    <span className="text-xs ml-2">Cliente</span>
                    <FDSelect
                        options={customerOptions.map(c => ({
                            id: c.id,
                            value: c,
                            label: `${c.ragioneSociale} (${c.codiceCliente})`,
                        }))}
                        value={cli}
                        onChange={(v: any) => {
                            //gestione multi select
                            setCli(v);
                            //posiziona in cima le opzioni selezionate
                            setCustomerOptions(prev => {
                                console.log("val:", v);
                                const selected = prev.filter(c => v.some((x: CustomerOption) => x.codiceCliente === c.codiceCliente));
                                const unselected = prev.filter(c => !v.some((x: CustomerOption) => x.codiceCliente === c.codiceCliente));
                                return [...selected, ...unselected];
                            });
                        }}
                        placeholder="Cerca per ragione sociale, P.IVA, CF o codice…"
                        size="xs"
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
                                            <span className={`inline-block mr-2 w-2 h-2 rounded-full ${selected ? "bg-yellow-500/80" : ""}`} />
                                            <span className="text-[10px] px-2 py-[2px] rounded-full bg-blue-500/20 text-blue-200">
                                                {c.codiceCliente}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2 text-[10px] text-gray-500 dark:text-gray-400">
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
                        menuPortal
                        menuPlacement="auto"
                    />
                </div>

                {simpleFilters.map((f, index) =>
                    renderSelectField({
                        i: index,
                        label: f.label,
                        loading: f.loading,
                        render: () => (
                            <FDSelect
                                {...baseSelectProps}
                                options={f.options}
                                value={f.value}
                                onChange={(v) => f.setValue?.(toArray(v))}
                                multiple
                                searchable
                                placeholder={f.placeholder}
                                clearable
                                loading={f.loading}
                                menuPortal
                                menuPlacement="auto"
                            />
                        ),
                    })
                )}
            </div>

            {/* Filtri Brand */}
            <div className="flex flex-col gap-2 mt-4" data-tour="fatturati-topbar-filter-brand">
                <h1 className="text-lg">Brand</h1>

                {brandFiltersConfig.map((f, index) =>
                    renderSelectField({
                        i: index,
                        label: f.label,
                        loading: brandsLoading,
                        render: () => (
                            <FDSelect
                                {...baseSelectProps}
                                options={f.options}
                                value={f.value}
                                onChange={f.onChange}
                                multiple
                                searchable
                                placeholder={f.placeholder}
                                clearable
                                loading={brandsLoading}
                                disabled={f.disabled}
                                menuPortal
                                menuPlacement="auto"
                            />
                        ),
                    })
                )}
            </div>

            {/* Filtri Admin */}
            {canImpersonate && (
                <div className="flex flex-col gap-2 mt-4" data-tour="fatturati-topbar-filter-admin">
                    <h1 className="text-lg">Admin</h1>
                    <div className="flex items-center w-full justify-between" hidden={dimension !== "CLIENT"}>
                        <div className="flex items-center gap-2">
                            <span className="text-sm ">Dividi per agente</span>
                            <InfoIcon
                                className="text-blue-400"
                                size={22}
                                data-tooltip-id="fatturati-tooltip"
                                data-tooltip-content="Abilitando questa opzione, i clienti che hanno del fatturato per più agenti, verranno separati nei vari agenti."
                            />
                        </div>
                        <FDSwitch
                            size="sm"
                            checked={splitByAgent}
                            onChange={setSplitByAgent}
                            ariaLabel="Dividi per agente"
                        />
                    </div>
                    {adminFilters.map((f, index) =>
                        renderSelectField({
                            i: index,
                            label: f.label,
                            loading: f.loading,
                            render: () => (
                                <FDSelect
                                    {...baseSelectProps}
                                    options={f.options}
                                    value={f.value}
                                    onChange={(v) => f.setValue?.(toArray(v))}
                                    multiple
                                    searchable
                                    placeholder={f.placeholder}
                                    clearable
                                    loading={f.loading}
                                    menuPortal
                                    menuPlacement="auto"
                                />
                            ),
                        })
                    )}
                </div>
            )}

            {/* Footer */}
            <div className="flex justify-end pt-1">
                <FDButton
                    data-tour="fatturati-topbar-filters-reset"
                    size="small"
                    radius="md"
                    variant="outline"
                    color="dark"
                    onClick={onReset}
                >
                    Reset
                </FDButton>
            </div>
        </div>
    );
};

export default FiltersMenu;
