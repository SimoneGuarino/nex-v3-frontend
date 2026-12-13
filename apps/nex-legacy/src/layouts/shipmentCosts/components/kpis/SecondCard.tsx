import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDSkeleton } from "@nex/fd-ui";
import { useUserContext } from "context/UserContext";
import { memo, useCallback, useMemo, useState, type ReactNode } from "react";
import {
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from "recharts";
import {
    FiActivity,
    FiBarChart2,
    FiChevronDown,
    FiInfo,
    FiPackage,
    FiTruck,
    FiTrendingUp,
} from "react-icons/fi";
import {
    getCostiPerCorriereData,
    type CostiPerCorriereResponse,
} from "../../fetchdata/costiPerCorriere";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { useShipmentAbortableLoader } from "../../hooks/useShipmentAbortableLoader";
import { toFiniteNumber } from "layouts/shipmentCosts/fetchdata/kpiShared";
import { areShipmentKpiPropsEqual } from "../../helpers/performance";
// Queste funzioni costruiscono la quarta voce “Altri fornitori” usando tutti i supplier restituiti dal backend.
import {
    buildCarrierCostGroups,
    calculateCarrierCostShare,
    type CarrierCostGroup,
    type CarrierCostGroupCode,
    OTHER_CARRIERS_GROUP_CODE,
} from "../../helpers/carrierCostGroups";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface SecondCardProps {
    extended: boolean;
    filters: ShipmentCostsFilters;
    refreshRevision: number;
}

const eur = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 0,
});

const percent = new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 1,
});

// Le definizioni condivise alimentano legenda, grafico e over senza duplicare le regole di calcolo.
const CARRIER_KPI_HELP = {
    cost: "Somma dei valori REAL validi degli ordini riconciliati attribuiti al corriere nel periodo filtrato.",
    orders: "Numero degli ordini riconciliati con un valore REAL valido che contribuiscono al costo.",
    average: "Costo del corriere ÷ numero dei suoi ordini. Per Altri fornitori la media è ponderata sull'intero gruppo.",
    share: "Costo del corriere ÷ costo totale di tutti i fornitori × 100.",
    totalCost: "Somma dei valori REAL validi di tutti gli ordini riconciliati inclusi nei filtri applicati.",
    totalAverage: "Costo totale ÷ numero totale degli ordini che contribuiscono al costo.",
    totalOrders: "Numero complessivo degli ordini riconciliati con un valore REAL valido inclusi nei filtri applicati.",
} as const;

// I metadati coprono sia i tre corrieri configurati sia il nuovo gruppo aggregato.
const CARRIER_META: Record<
    CarrierCostGroupCode,
    {
        label: string;
        color: string;
        softClass: string;
        textClass: string;
        ringClass: string;
        gradientClass: string;
    }
> = {
    GLS: {
        label: "GLS",
        color: "#2563eb",
        softClass: "bg-blue-50 dark:bg-blue-500/10",
        textClass: "text-blue-700 dark:text-blue-300",
        ringClass: "ring-blue-500/25",
        gradientClass: "from-blue-500/15 via-sky-500/10 to-transparent",
    },
    BRT: {
        label: "BRT",
        color: "#f59e0b",
        softClass: "bg-amber-50 dark:bg-amber-500/10",
        textClass: "text-amber-700 dark:text-amber-300",
        ringClass: "ring-amber-500/25",
        gradientClass: "from-amber-500/15 via-orange-500/10 to-transparent",
    },
    TNT: {
        label: "TNT",
        color: "#10b981",
        softClass: "bg-emerald-50 dark:bg-emerald-500/10",
        textClass: "text-emerald-700 dark:text-emerald-300",
        ringClass: "ring-emerald-500/25",
        gradientClass: "from-emerald-500/15 via-teal-500/10 to-transparent",
    },
    // OTHER usa un'identità viola distinta senza rappresentare un supplier reale.
    OTHER: {
        // L'etichetta breve mantiene raggiungibile il quarto pulsante anche su schermi stretti.
        label: "Altri",
        // Il colore viola distingue il raggruppamento dalle tre pipeline configurate.
        color: "#8b5cf6",
        // Lo sfondo segue la stessa grammatica cromatica delle card esistenti.
        softClass: "bg-violet-50 dark:bg-violet-500/10",
        // Il testo mantiene contrasto adeguato in tema chiaro e scuro.
        textClass: "text-violet-700 dark:text-violet-300",
        // L'anello rende evidente la selezione anche senza affidarsi soltanto al riempimento.
        ringClass: "ring-violet-500/25",
        // Il gradiente integra il nuovo gruppo nel design system del pannello.
        gradientClass: "from-violet-500/15 via-purple-500/10 to-transparent",
    },
};

interface CarrierPieItem {
    // supplier collega ogni fetta al relativo gruppo e ai suoi metadati visuali.
    supplier: CarrierCostGroupCode;
    // label evita di mostrare all'utente il codice tecnico OTHER nel tooltip.
    label: string;
    // value contiene il costo aggregato rappresentato dalla fetta.
    value: number;
}

interface MetricCardProps {
    label: string;
    value: string;
    icon: ReactNode;
    helper?: string;
    explanation: string;
    emphasis?: boolean;
}

interface CarrierTabProps {
    // carrier identifica in modo stabile la selezione del pulsante.
    carrier: CarrierCostGroupCode;
    // selected controlla evidenza visuale e attributo accessibile aria-pressed.
    selected: boolean;
    // item contiene totali e composizione del gruppo mostrato.
    item: CarrierCostGroup;
    // share è la quota calcolata sull'intero costo, inclusi gli altri fornitori.
    share: number;
    // expanded indica se il dettaglio dei singoli supplier OTHER è attualmente visibile.
    expanded?: boolean;
    // onClick comunica al componente principale il gruppo scelto dall'utente.
    onClick: () => void;
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function MetricCard({ label, value, icon, helper, explanation, emphasis }: MetricCardProps) {
    return (
        <FDBox
            radius="2xl"
            border
            className={`group overflow-hidden p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${emphasis
                ? "bg-gradient-to-br from-slate-950 to-slate-800 text-white border-white/10 shadow-lg dark:from-white/10 dark:to-white/5"
                : "bg-white/80 dark:bg-white/[0.04] border-black/5 dark:border-white/10"
                }`}
            tabIndex={0}
            aria-label={`${label}: ${value}. ${explanation}`}
        >
            <div className="relative transition-all duration-200 group-hover:-translate-y-2 group-hover:opacity-0 group-focus:-translate-y-2 group-focus:opacity-0">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${emphasis ? "text-white/60" : "text-slate-500 dark:text-slate-400"}`}>
                            {label}
                        </p>
                        <p className={`mt-2 truncate text-lg font-bold tabular-nums ${emphasis ? "text-white" : "text-slate-950 dark:text-white"}`}>
                            {value}
                        </p>
                        {helper && (
                            <p className={`mt-1 text-xs ${emphasis ? "text-white/55" : "text-slate-500 dark:text-slate-400"}`}>
                                {helper}
                            </p>
                        )}
                    </div>
                    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${emphasis ? "bg-white/10 text-white" : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>
                        {icon}
                    </div>
                </div>
            </div>
            <div className="pointer-events-none absolute inset-0 flex translate-y-2 flex-col justify-center p-3 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus:translate-y-0 group-focus:opacity-100">
                <p className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${emphasis ? "text-white/70" : "text-slate-500 dark:text-slate-400"}`}>
                    {label}
                </p>
                <p className={`mt-1 text-[11px] leading-relaxed ${emphasis ? "text-white/90" : "text-slate-700 dark:text-slate-200"}`}>
                    {explanation}
                </p>
            </div>
        </FDBox>
    );
}

function CarrierCostTooltip({ active, payload, totalCost }: any) {
    if (!active || !Array.isArray(payload) || !payload.length) return null;

    const item = payload[0]?.payload as CarrierPieItem | undefined;
    if (!item) return null;

    const share = calculateCarrierCostShare(item.value, totalCost);
    const meta = CARRIER_META[item.supplier];

    return (
        <div className="max-w-[260px] rounded-2xl border border-slate-200 bg-white/95 p-3 text-xs shadow-xl backdrop-blur dark:border-white/10 dark:bg-slate-950/95">
            <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                <p className="font-bold text-slate-950 dark:text-white">{item.label}</p>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-2">
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Costo</dt>
                    <dd className="font-bold tabular-nums text-slate-950 dark:text-white">{eur.format(item.value)}</dd>
                </div>
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Quota</dt>
                    <dd className="font-bold tabular-nums text-slate-950 dark:text-white">{percent.format(share)}%</dd>
                </div>
            </dl>
            <p className="mt-2 border-t border-slate-200 pt-2 leading-relaxed text-slate-500 dark:border-white/10 dark:text-slate-400">
                Costo = somma REAL degli ordini riconciliati. Quota = costo del gruppo ÷ costo totale × 100.
            </p>
        </div>
    );
}

function CarrierTab({ carrier, selected, item, share, expanded = false, onClick }: CarrierTabProps) {
    // I metadati determinano colore e classi coerenti per il gruppo selezionato.
    const meta = CARRIER_META[carrier];
    // Soltanto OTHER possiede più supplier e può quindi comportarsi come accordion.
    const isExpandable = carrier === OTHER_CARRIERS_GROUP_CODE;

    return (
        // Il contenitore separa il comando accessibile dal pannello dell'accordion e impedisce button annidati.
        <div
            className={`overflow-hidden rounded-2xl border transition-all duration-200 ${selected
                ? `border-transparent ${meta.softClass} ring-2 ${meta.ringClass} shadow-sm`
                : "border-black/5 bg-white/70 hover:bg-white dark:border-white/10 dark:bg-white/[0.035] dark:hover:bg-white/[0.07]"
                }`}
        >
            {/* Il pulsante seleziona il gruppo e, per OTHER, apre o chiude la mini-suddivisione. */}
            <button
                type="button"
                onClick={onClick}
                className="group w-full p-3 text-left"
                aria-pressed={selected}
                aria-expanded={isExpandable ? expanded : undefined}
                aria-controls={isExpandable ? "other-carriers-breakdown" : undefined}
            >
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span
                            className="h-2.5 w-2.5 rounded-full shadow-sm"
                            style={{ backgroundColor: meta.color }}
                        />
                        <span className={`text-sm font-bold ${selected ? meta.textClass : "text-slate-800 dark:text-slate-100"}`}>
                            {/* La card usa l'etichetta estesa “Altri fornitori”, mentre il selettore usa “Altri”. */}
                            {item.label}
                        </span>
                    </div>
                    {/* Percentuale e comando testuale restano separati visivamente, ma appartengono allo stesso pulsante accessibile. */}
                    <span className="flex items-center gap-2 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {isExpandable && (
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold transition-colors ${expanded
                                ? `border-violet-300 bg-violet-100 ${meta.textClass} dark:border-violet-400/30 dark:bg-violet-500/15`
                                : "border-slate-300 bg-white/70 text-slate-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200"
                                }`}>
                                {/* La label rimane stabile, mentre il simbolo anticipa l'azione disponibile senza sostituire lo stato accessibile. */}
                                <span>Dettagli</span>
                                {/* Il simbolo è decorativo: aria-expanded sul pulsante comunica già apertura e chiusura alle tecnologie assistive. */}
                                <span aria-hidden="true" className="text-sm font-bold leading-none">
                                    {expanded ? "−" : "+"}
                                </span>
                            </span>
                        )}
                        {/* La quota resta sempre visibile anche quando l'accordion è chiuso. */}
                        {percent.format(share)}%
                        {/* Il badge testuale rende immediatamente comprensibile come consultare la suddivisione degli altri fornitori. */}

                    </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400">Costo</p>
                        <p className="mt-0.5 truncate font-bold tabular-nums text-slate-950 dark:text-white">
                            {eur.format(item.costo_totale)}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-slate-500 dark:text-slate-400">Ordini</p>
                        <p className="mt-0.5 font-bold tabular-nums text-slate-950 dark:text-white">
                            {integer.format(item.numero_ordini_totali)}
                        </p>
                    </div>
                </div>

                <div className="pt-3">
                    {/* La barra conclude la sintesi prima dell'eventuale dettaglio espanso. */}
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(share, 100)}%`, backgroundColor: meta.color }}
                        />
                    </div>
                </div>
            </button>

            {/* Il pannello resta limitato in altezza: nuovi supplier aggiungono scroll e non allungano indefinitamente la dashboard. */}
            {isExpandable && expanded && item.breakdown.length > 0 && (
                <div
                    id="other-carriers-breakdown"
                    className="max-h-48 space-y-1.5 overflow-y-auto border-t border-violet-200/70 px-3 py-2.5 dark:border-violet-400/15"
                >
                    {/* Ogni supplier mantiene costo, ordini, media e peso sul totale OTHER. */}
                    {item.breakdown.map((supplierItem) => {
                        // La percentuale interna chiarisce quanto il supplier contribuisce al gruppo aggregato.
                        const supplierShare = calculateCarrierCostShare(supplierItem.costo_totale, item.costo_totale);

                        return (
                            // La riga compatta privilegia la scansione verticale e resta leggibile anche con molti supplier.
                            <div
                                key={supplierItem.supplier}
                                className="rounded-xl bg-white/65 px-2.5 py-2 ring-1 ring-black/5 dark:bg-white/[0.04] dark:ring-white/10"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-violet-800 dark:text-violet-200">
                                            {/* Il codice reale permette di ritrovare lo stesso fornitore nei filtri e nelle tabelle. */}
                                            {supplierItem.supplier}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                            {/* Ordini e media descrivono il contributo specifico senza un ulteriore click. */}
                                            {integer.format(supplierItem.numero_ordini_totali)} ordini · media {eur.format(supplierItem.costo_medio_per_ordine)}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="text-xs font-bold tabular-nums text-slate-950 dark:text-white">
                                            {/* Il costo è quello aggregato dal backend per il singolo supplier. */}
                                            {eur.format(supplierItem.costo_totale)}
                                        </p>
                                        <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-violet-600 dark:text-violet-300">
                                            {/* La quota usa come denominatore esclusivamente il gruppo “Altri fornitori”. */}
                                            {percent.format(supplierShare)}%
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            {/* Un periodo senza altri supplier mantiene l'accordion chiuso e non mostra contenitori vuoti. */}
            {isExpandable && expanded && item.breakdown.length === 0 && (
                <p className="border-t border-violet-200/70 px-3 py-2.5 text-xs text-slate-500 dark:border-violet-400/15 dark:text-slate-400">
                    Nessun altro fornitore con costi nel periodo.
                </p>
            )}
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function SecondCard({ extended, filters, refreshRevision }: SecondCardProps) {
    // GLS resta la selezione iniziale storica; OTHER diventa selezionabile senza essere inviato alle API.
    const [carrier, setCarrier] = useState<CarrierCostGroupCode>("GLS");
    // Lo stato separato consente di richiudere il dettaglio OTHER mantenendo visibile il relativo totale.
    const [otherDetailsOpen, setOtherDetailsOpen] = useState(false);
    // La legenda condivisa evita di ripetere le stesse formule su ogni valore della card.
    const [isLegendOpen, setIsLegendOpen] = useState(false);
    const [userContext] = useUserContext();

    // La selezione chiude i dettagli quando si passa a un configurato e li alterna quando si sceglie OTHER.
    const handleCarrierSelection = useCallback((nextCarrier: CarrierCostGroupCode) => {
        // Il pannello centrale deve seguire sempre il gruppo scelto.
        setCarrier(nextCarrier);
        // Un primo click su OTHER apre l'accordion; i click successivi lo aprono o chiudono senza cambiare gruppo.
        setOtherDetailsOpen((currentlyOpen) => (
            nextCarrier === OTHER_CARRIERS_GROUP_CODE
                ? (carrier === OTHER_CARRIERS_GROUP_CODE ? !currentlyOpen : true)
                : false
        ));
    }, [carrier]);

    const query = useMemo(() => {
        const { supplier, ...rest } = toShippingCostsQuery(filters);
        return rest;
    }, [filters]);

    const fetchCarrierData = useCallback(
        async (abortController: AbortController) => {
            const response = await getCostiPerCorriereData({
                query,
                abortController,
            });
            return response ?? null;
        },
        [query]
    );

    const { data, loading } = useShipmentAbortableLoader<CostiPerCorriereResponse | null>({
        enabled: Boolean(userContext?.token),
        initialData: null,
        fetcher: fetchCarrierData,
        refreshKey: refreshRevision,
        keepDataOnRefresh: true,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei KPI costi per corriere. Per favore contatta un tecnico.",
    });


    // ——————————————————————————————————————————————————————————
    // MEMO
    // ——————————————————————————————————————————————————————————
    // Un'unica composizione alimenta card, grafico e percentuali, evitando conteggi differenti tra le viste.
    const carrierGroups = useMemo(() => {
        // Il helper conserva GLS/BRT/TNT e somma ogni altro supplier nella voce OTHER.
        return buildCarrierCostGroups(data?.items ?? []);
    }, [data?.items]);

    const totals = useMemo(() => {
        return {
            costo_totale: toFiniteNumber(data?.totals?.costo_totale),
            numero_ordini_totali: toFiniteNumber(data?.totals?.numero_ordini_totali),
            costo_medio_per_ordine: toFiniteNumber(data?.totals?.costo_medio_per_ordine),
        };
    }, [data?.totals]);

    const totalCarrierCost = useMemo(() => {
        // Il denominatore comprende ora anche i costi dei supplier non configurati.
        return carrierGroups.reduce((sum, group) => {
            // Ogni gruppo compare una sola volta, quindi la somma coincide con il totale dei supplier backend.
            return sum + toFiniteNumber(group.costo_totale);
        }, 0);
    }, [carrierGroups]);

    const selectedCarrierData = useMemo(() => {
        // I gruppi sono sempre presenti; il fallback protegge eventuali stati React ripristinati in modo anomalo.
        return carrierGroups.find((group) => group.supplier === carrier) ?? carrierGroups[0];
    }, [carrier, carrierGroups]);

    const selectedCarrierPercent = useMemo(() => {
        // La quota usa lo stesso totale inclusivo rappresentato dal grafico.
        return calculateCarrierCostShare(selectedCarrierData.costo_totale, totalCarrierCost);
    }, [selectedCarrierData.costo_totale, totalCarrierCost]);

    const bestCarrier = useMemo(() => {
        // La copia evita di mutare l'ordine stabile delle card mentre individua il gruppo con costo maggiore.
        return [...carrierGroups].sort((left, right) => right.costo_totale - left.costo_totale)[0];
    }, [carrierGroups]);

    const pieData = useMemo<CarrierPieItem[]>(() => {
        // Il grafico riceve gli stessi quattro gruppi mostrati nelle card.
        return carrierGroups.map((group) => ({
            // supplier seleziona colore e opacità della fetta.
            supplier: group.supplier,
            // label rende il tooltip comprensibile anche per il gruppo OTHER.
            label: group.label,
            // value è il costo già normalizzato e aggregato.
            value: toFiniteNumber(group.costo_totale),
        })).filter((item) => item.value > 0);
    }, [carrierGroups]);


    // ——————————————————————————————————————————————————————————
    // CONDITIONAL RENDERING
    // ——————————————————————————————————————————————————————————
    const pieHasValues = pieData.length > 0;
    // I metadati selezionati controllano badge, testo e colori del pannello centrale.
    const selectedMeta = CARRIER_META[carrier];
    // Il testo usa il plurale per “Altri fornitori” e il singolare per i corrieri nominativi.
    const selectedShareSentence = carrier === OTHER_CARRIERS_GROUP_CODE
        ? `${selectedCarrierData.label} incidono per ${percent.format(selectedCarrierPercent)}% sul costo totale`
        : `${selectedCarrierData.label} incide per ${percent.format(selectedCarrierPercent)}% sul costo totale`;
    // Il titolo evita di chiamare “corriere” un gruppo composto da fornitori differenti.
    const selectedShareTitle = carrier === OTHER_CARRIERS_GROUP_CODE ? "Quota altri fornitori" : "Quota corriere";
    // Il conteggio introduce la mini-suddivisione senza confonderla con il totale aggregato del gruppo.
    const otherSuppliersCountLabel = selectedCarrierData.breakdown.length === 1
        ? "1 fornitore incluso"
        : `${selectedCarrierData.breakdown.length} fornitori inclusi`;
    const year = query.year ?? "corrente";

    if (loading) {
        return <FDSkeleton className={`col-span-2 ${extended ? "min-h-[280px]" : "min-h-[160px]"}`} />;
    };


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <FDBox
            pad="sm"
            radius="2xl"
            shadow="sm"
            border
            data-tour="shipment-reportCorrieri"
            className={`overflow-hidden col-span-1 lg:col-span-2 border-black/5 bg-white/90 dark:border-white/10 dark:bg-neutral-950/80 ${extended ? "min-h-[280px]" : "min-h-[170px]"}`}
        >
            {/* Il livello esterno mantiene la dissolvenza verticale entro h-30, indipendente dalla lunghezza orizzontale. */}
            <div className={`pointer-events-none absolute inset-x-0 top-0 h-30 bg-gradient-to-b ${selectedMeta.gradientClass}`}>
                {/* Il secondo livello resta trasparente fino al 75% e accompagna il colore verso lo sfondo soltanto nell'ultimo tratto a destra. */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent via-75% to-white/90 dark:to-neutral-950/80" />
            </div>

            <header className="relative z-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <div className="grid h-9 w-9 place-items-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10">
                            <FiTruck className="text-lg" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                                Costi per corriere
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Distribuzione costi e ordini per fornitore logistico · {year}
                                </p>
                                <button
                                    type="button"
                                    className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold transition-colors hover:brightness-95 focus:outline-none focus-visible:ring-2 dark:hover:brightness-125 ${selectedMeta.softClass} ${selectedMeta.textClass} ${selectedMeta.ringClass}`}
                                    aria-expanded={isLegendOpen}
                                    aria-controls="shipment-carrier-kpi-legend"
                                    onClick={() => setIsLegendOpen((current) => !current)}
                                >
                                    <FiInfo aria-hidden="true" />
                                    Come leggere le statistiche
                                    <FiChevronDown
                                        aria-hidden="true"
                                        className={`transition-transform duration-200 ${isLegendOpen ? "rotate-180" : ""}`}
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quattro colonne mantengono accessibili GLS, BRT, TNT e il nuovo aggregato anche nel selettore compatto. */}
                <FDBox color="neutral" radius="2xl" className="grid grid-cols-4 gap-1 p-1" data-tour="shipment-reportCorrieri-select">
                    {/* I pulsanti derivano dai gruppi effettivi per non perdere supplier restituiti dal backend. */}
                    {carrierGroups.map((group) => (
                        // Ogni pulsante usa codice, stato e click del medesimo gruppo visuale.
                        <FDButton
                            key={group.supplier}
                            type="button"
                            size="small"
                            className="!m-0 min-w-[52px]"
                            color={carrier === group.supplier ? "primary" : "neutral"}
                            onClick={() => handleCarrierSelection(group.supplier)}
                            radius="xl"
                        >
                            {/* L'etichetta breve evita overflow nel selettore su tablet e desktop stretti. */}
                            {CARRIER_META[group.supplier].label}
                        </FDButton>
                    ))}
                </FDBox>
            </header>

            <div
                id="shipment-carrier-kpi-legend"
                aria-hidden={!isLegendOpen}
                className={`relative z-1 grid transition-all duration-300 ease-out ${isLegendOpen
                    ? "mt-3 grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                    }`}
            >
                <div className="overflow-hidden">
                    <aside className={`rounded-2xl border border-transparent p-3 ring-1 transition-colors duration-200 ${selectedMeta.softClass} ${selectedMeta.ringClass}`} aria-label="Legenda dei KPI per corriere">
                        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <div>
                                <dt className={`text-[11px] font-bold uppercase tracking-[0.08em] ${selectedMeta.textClass}`}>Costo</dt>
                                <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                    {CARRIER_KPI_HELP.cost}
                                </dd>
                            </div>
                            <div>
                                <dt className={`text-[11px] font-bold uppercase tracking-[0.08em] ${selectedMeta.textClass}`}>Ordini</dt>
                                <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                    {CARRIER_KPI_HELP.orders}
                                </dd>
                            </div>
                            <div>
                                <dt className={`text-[11px] font-bold uppercase tracking-[0.08em] ${selectedMeta.textClass}`}>Media per ordine</dt>
                                <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                    {CARRIER_KPI_HELP.average}
                                </dd>
                            </div>
                            <div>
                                <dt className={`text-[11px] font-bold uppercase tracking-[0.08em] ${selectedMeta.textClass}`}>Quota</dt>
                                <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                    {CARRIER_KPI_HELP.share}
                                </dd>
                            </div>
                        </dl>
                        <p className="mt-3 border-t border-black/5 pt-2 text-[11px] leading-relaxed text-slate-500 dark:border-white/10 dark:text-slate-400">
                            “Altri fornitori” aggrega i supplier diversi da GLS, BRT e TNT. Tutti i valori rispettano i filtri applicati.
                        </p>
                    </aside>
                </div>
            </div>

            {extended ? (
                <div className="relative z-1 mt-4 grid gap-3 xl:grid-cols-[1.05fr_1.25fr_0.95fr]">
                    {/* Una card per riga conserva la scansione verticale originale e lascia all'accordion uno spazio prevedibile. */}
                    <section className="grid content-start gap-2">
                        {/* Le card includono sempre il quarto gruppo, anche quando il suo totale è zero. */}
                        {carrierGroups.map((group) => {
                            return (
                                // La card riceve dati e selezione dalla stessa aggregazione usata dal grafico.
                                <CarrierTab
                                    key={group.supplier}
                                    carrier={group.supplier}
                                    selected={carrier === group.supplier}
                                    item={group}
                                    share={calculateCarrierCostShare(group.costo_totale, totalCarrierCost)}
                                    expanded={group.supplier === OTHER_CARRIERS_GROUP_CODE && otherDetailsOpen}
                                    onClick={() => handleCarrierSelection(group.supplier)}
                                />
                            );
                        })}
                    </section>

                    <FDBox
                        radius="2xl"
                        border
                        className="flex min-h-[190px] flex-col overflow-hidden border-black/5 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.035]"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p
                                    className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 outline-none dark:text-slate-400"
                                    data-tooltip-id="shipment-costs-tooltip"
                                    data-tooltip-content={CARRIER_KPI_HELP.share}
                                    tabIndex={0}
                                    aria-label={`${selectedShareTitle}. ${CARRIER_KPI_HELP.share}`}
                                >
                                    {/* Il titolo descrive correttamente sia il singolo corriere sia il gruppo aggregato. */}
                                    {selectedShareTitle}
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                    {/* La frase usa nome leggibile e concordanza corretta per il gruppo plurale. */}
                                    {selectedShareSentence}
                                </p>
                                {/* La composizione di OTHER rende verificabile quali supplier contribuiscono ai totali. */}
                                {carrier === OTHER_CARRIERS_GROUP_CODE && (
                                    <p className="mt-1 max-w-[34rem] text-xs text-slate-500 dark:text-slate-400">
                                        {/* Il conteggio anticipa il dettaglio mostrato sotto al grafico. */}
                                        {otherSuppliersCountLabel}
                                    </p>
                                )}
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-bold outline-none ${selectedMeta.softClass} ${selectedMeta.textClass}`}
                                data-tooltip-id="shipment-costs-tooltip"
                                data-tooltip-content={CARRIER_KPI_HELP.cost}
                                tabIndex={0}
                                aria-label={`Costo ${selectedCarrierData.label}: ${eur.format(selectedCarrierData.costo_totale)}. ${CARRIER_KPI_HELP.cost}`}
                            >
                                {eur.format(selectedCarrierData.costo_totale)}
                            </span>
                        </div>

                        {/* La griglia occupa l'altezza disponibile così il grafico non resta piccolo quando la colonna delle card diventa più alta. */}
                        <div className="mt-2 grid flex-1 grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_0.85fr]">
                            {/* L'altezza cresce sui desktop ma resta limitata per preservare l'equilibrio con i dati di sintesi. */}
                            <div className="h-[220px] min-h-[220px] sm:h-[260px] sm:min-h-[260px] xl:h-full xl:max-h-[340px] xl:min-h-[280px]">
                                {pieHasValues ? (
                                    <ResponsiveContainer width="100%" height="100%" debounce={120}>
                                        <PieChart>
                                            {/* Il grafico usa etichette leggibili e lo stesso dataset delle card. */}
                                            {/* La torta segue l'ordine dei tab: GLS, BRT, TNT e Altri, partendo dall'alto in senso orario. */}
                                            <Pie
                                                data={pieData}
                                                dataKey="value"
                                                nameKey="label"
                                                cx="50%"
                                                cy="50%"
                                                startAngle={90}
                                                endAngle={-270}
                                                innerRadius="58%"
                                                outerRadius="82%"
                                                paddingAngle={4}
                                                isAnimationActive={false}
                                                stroke="rgba(255,255,255,0.92)"
                                                strokeWidth={2}
                                            >
                                                {/* Ogni fetta usa i metadati del medesimo gruppo rappresentato dalle card. */}
                                                {pieData.map((entry) => (
                                                    // Colore e opacità collegano la fetta al gruppo selezionato.
                                                    <Cell
                                                        key={entry.supplier}
                                                        fill={CARRIER_META[entry.supplier].color}
                                                        opacity={entry.supplier === carrier ? 1 : 0.38}
                                                    />
                                                ))}
                                            </Pie>
                                            {/* L'etichetta è già completa e non produce frasi ambigue come “Corriere Altri fornitori”. */}
                                            <Tooltip
                                                content={(tooltipProps) => (
                                                    <CarrierCostTooltip {...tooltipProps} totalCost={totalCarrierCost} />
                                                )}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="grid h-full place-items-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                                        Nessun costo disponibile per i corrieri selezionati.
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div
                                    className="rounded-2xl bg-white/70 p-3 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-blue-500/40 dark:bg-white/[0.04] dark:ring-white/10"
                                    data-tooltip-id="shipment-costs-tooltip"
                                    data-tooltip-content={CARRIER_KPI_HELP.average}
                                    tabIndex={0}
                                    aria-label={`Costo medio ordine ${selectedCarrierData.label}: ${eur.format(selectedCarrierData.costo_medio_per_ordine)}. ${CARRIER_KPI_HELP.average}`}
                                >
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Costo medio ordine</p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                                        {eur.format(selectedCarrierData.costo_medio_per_ordine)}
                                    </p>
                                </div>
                                <div
                                    className="rounded-2xl bg-white/70 p-3 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-blue-500/40 dark:bg-white/[0.04] dark:ring-white/10"
                                    data-tooltip-id="shipment-costs-tooltip"
                                    data-tooltip-content={CARRIER_KPI_HELP.orders}
                                    tabIndex={0}
                                    aria-label={`Ordini gestiti ${selectedCarrierData.label}: ${integer.format(selectedCarrierData.numero_ordini_totali)}. ${CARRIER_KPI_HELP.orders}`}
                                >
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Ordini gestiti</p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                                        {integer.format(selectedCarrierData.numero_ordini_totali)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        {/* Il dettaglio dei singoli supplier non viene duplicato qui: vive nell'accordion “Altri fornitori”. */}
                    </FDBox>

                    <section className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
                        <MetricCard
                            label="Costo totale"
                            value={eur.format(totals.costo_totale)}
                            icon={<FiBarChart2 />}
                            helper={`Periodo filtrato · ${year}`}
                            explanation={CARRIER_KPI_HELP.totalCost}
                            emphasis
                        />
                        <MetricCard
                            label="Costo medio"
                            value={eur.format(totals.costo_medio_per_ordine)}
                            icon={<FiTrendingUp />}
                            helper="Media su ordini riconciliati"
                            explanation={CARRIER_KPI_HELP.totalAverage}
                        />
                        {/* Anche OTHER può essere il gruppo con il costo maggiore; l'etichetta resta comprensibile. */}
                        <MetricCard
                            label="Ordini totali"
                            value={integer.format(totals.numero_ordini_totali)}
                            icon={<FiPackage />}
                            helper={bestCarrier?.costo_totale > 0 ? `Top costo: ${bestCarrier.label}` : "Nessun dato disponibile"}
                            explanation={CARRIER_KPI_HELP.totalOrders}
                        />
                    </section>
                </div>
            ) : (
                <div className="relative z-1 mt-4 grid gap-3 lg:grid-cols-[1fr_auto]">
                    {/* Due colonne su tablet e quattro su desktop mantengono leggibili importi ed etichette. */}
                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                        {/* La vista compatta usa gli stessi gruppi della vista estesa. */}
                        {carrierGroups.map((group) => {
                            // I metadati forniscono colori coerenti anche a “Altri fornitori”.
                            const meta = CARRIER_META[group.supplier];
                            // La quota include tutti i supplier presenti nel totale.
                            const share = calculateCarrierCostShare(group.costo_totale, totalCarrierCost);

                            return (
                                // Il pulsante compatto espone lo stesso gruppo disponibile nella vista estesa.
                                <button
                                    key={group.supplier}
                                    type="button"
                                    onClick={() => handleCarrierSelection(group.supplier)}
                                    className={`rounded-2xl border p-3 text-left transition-all ${carrier === group.supplier
                                        ? `${meta.softClass} ${meta.ringClass} ring-2 border-transparent`
                                        : "border-black/5 bg-white/70 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
                                        } cursor-pointer`}
                                    aria-pressed={carrier === group.supplier}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-bold ${carrier === group.supplier ? meta.textClass : "text-slate-900 dark:text-white"}`}>
                                            {/* La label estesa chiarisce il contenuto del raggruppamento. */}
                                            {group.label}
                                        </span>
                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                            {percent.format(share)}%
                                        </span>
                                    </div>
                                    <p className="mt-2 text-lg font-bold tabular-nums text-slate-950 dark:text-white">
                                        {/* Il costo è il totale aggregato del gruppo selezionabile. */}
                                        {eur.format(group.costo_totale)}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {/* Ordini e media descrivono l'intero gruppo, non il solo primo supplier trovato. */}
                                        {integer.format(group.numero_ordini_totali)} ordini · media {eur.format(group.costo_medio_per_ordine)}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    <FDBox
                        radius="2xl"
                        border
                        className="flex items-center gap-3 
                        border-black/5 bg-white/70 dark:border-white/10 dark:bg-white/[0.04]
                        text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/40 dark:text-slate-400"
                        data-tooltip-id="shipment-costs-tooltip"
                        data-tooltip-content={`${CARRIER_KPI_HELP.totalCost} ${CARRIER_KPI_HELP.totalOrders}`}
                        tabIndex={0}
                        aria-label={`Costo totale: ${eur.format(totals.costo_totale)}. Ordini complessivi: ${integer.format(totals.numero_ordini_totali)}. ${CARRIER_KPI_HELP.totalCost} ${CARRIER_KPI_HELP.totalOrders}`}
                    >
                        <div className="grid h-10 w-10 place-items-center rounded-2xl">
                            <FiActivity className="text-slate-500" />
                        </div>
                        <div className="min-w-[160px]">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Totale</p>
                            <p className="text-lg font-bold tabular-nums text-slate-950 dark:text-white">{eur.format(totals.costo_totale)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{integer.format(totals.numero_ordini_totali)} ordini complessivi</p>
                        </div>
                    </FDBox>
                </div>
            )}
        </FDBox>
    );
};

export default memo(SecondCard, areShipmentKpiPropsEqual);
