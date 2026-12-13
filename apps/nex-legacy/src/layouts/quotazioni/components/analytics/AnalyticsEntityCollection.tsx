import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { motion, useReducedMotion } from "framer-motion";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { FiArrowDown, FiArrowUp, FiChevronRight, FiRotateCcw, FiSearch } from "react-icons/fi";
import type { AnalyticsSectionError } from "../../types/analytics";
import {
    ANALYTICS_INITIAL_VISIBLE_ITEMS,
    excludeFeaturedAnalyticsItem,
    getNextProgressiveListCount,
} from "../../utils/analyticsProgressiveList";
import {
    AnalyticsErrorMessage,
    AnalyticsMetricCard,
    AnalyticsNotice,
} from "./shared";

const DetailIcon = FiChevronRight as React.FC<{ size?: number; className?: string }>;
const SearchIcon = FiSearch as React.FC<{ size?: number; className?: string }>;
const SortAscIcon = FiArrowUp as React.FC<{ size?: number; className?: string }>;
const SortDescIcon = FiArrowDown as React.FC<{ size?: number; className?: string }>;
const ResetSortIcon = FiRotateCcw as React.FC<{ size?: number; className?: string }>;

type AnalyticsEntityTone = "neutral" | "success" | "warning" | "info";
type SortDirection = "asc" | "desc";
type SortKey = "ranking" | "entity" | `metric-${number}`;
type SortState = { key: SortKey; direction: SortDirection };

const entityMetricToneClasses: Record<AnalyticsEntityTone, string> = {
    neutral: "text-neutral-700 dark:text-neutral-200",
    success: "text-emerald-800 dark:text-emerald-300",
    warning: "text-amber-800 dark:text-amber-300",
    info: "text-sky-800 dark:text-sky-300",
};

const avatarClasses = [
    "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
    "bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
] as const;

export type AnalyticsEntityListMetric = {
    label: string;
    value: string;
    /** Valore numerico grezzo usato dal sorting, senza dipendere dal formato locale mostrato in UI. */
    sortValue?: number;
    tone?: AnalyticsEntityTone;
};

export type AnalyticsEntityListItem = {
    key: string;
    label: string;
    helper?: string;
    metrics: AnalyticsEntityListMetric[];
};

export type AnalyticsFeaturedEntity = {
    title: string;
    item: AnalyticsEntityListItem;
    helper: string;
};

type AnalyticsEntityCollectionProps = {
    loading: boolean;
    unauthorized: boolean;
    error: AnalyticsSectionError | null;
    metrics: Array<{
        label: string;
        value: string;
        helper?: string;
        tone?: AnalyticsEntityTone;
        icon?: React.ReactNode;
    }>;
    items: AnalyticsEntityListItem[];
    featured?: AnalyticsFeaturedEntity;
    detailTitle: string;
    detailDescription?: string;
    emptyMessage: string;
    selectedKey?: string;
    entityColumnLabel?: string;
    searchPlaceholder?: string;
    onSelect: (key: string) => void;
    onRetry: () => void;
};

function getInitials(value: string) {
    const parts = value.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "–";
    return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function getAvatarClass(value: string) {
    const hash = Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return avatarClasses[hash % avatarClasses.length];
}

function parsePercent(value: string) {
    if (!value.includes("%")) return null;
    const parsed = Number(value.replace("%", "").replace(",", ".").trim());
    return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : null;
}

/** Fallback per test/dati legacy: i formatter applicativi dovrebbero sempre passare sortValue. */
function parseLocalizedNumericValue(value: string) {
    const normalized = value
        .replace(/\s/g, "")
        .replace(/\./g, "")
        .replace(",", ".")
        .replace(/[^0-9.+-]/g, "");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function getMetricSortValue(item: AnalyticsEntityListItem, metricIndex: number) {
    const metric = item.metrics[metricIndex];
    if (!metric) return Number.NEGATIVE_INFINITY;
    if (typeof metric.sortValue === "number" && Number.isFinite(metric.sortValue)) return metric.sortValue;
    return parseLocalizedNumericValue(metric.value);
}

/** Sorting puro e stabile: il ranking backend resta il default e non viene perso quando l'utente cambia colonna. */
export function sortAnalyticsEntityItems(items: AnalyticsEntityListItem[], sort: SortState): AnalyticsEntityListItem[] {
    if (sort.key === "ranking") return items;

    return items
        .map((item, index) => ({ item, index }))
        .sort((left, right) => {
            let comparison = 0;
            if (sort.key === "entity") {
                comparison = left.item.label.localeCompare(right.item.label, "it", { sensitivity: "base" });
            } else {
                const metricIndex = Number(sort.key.replace("metric-", ""));
                comparison = getMetricSortValue(left.item, metricIndex) - getMetricSortValue(right.item, metricIndex);
            }

            if (comparison === 0) return left.index - right.index;
            return sort.direction === "asc" ? comparison : -comparison;
        })
        .map(({ item }) => item);
}

/**
 * Leaderboard condivisa per Agenti, Buyer e Brand.
 * Mantiene rendering progressivo, ricerca locale differita, sorting client-side sui dati già caricati
 * e un solo controllo di dettaglio per riga.
 */
export function AnalyticsEntityCollection({
    loading,
    unauthorized,
    error,
    metrics,
    items,
    featured,
    detailTitle,
    detailDescription = "Classifica ordinata secondo le metriche del periodo selezionato.",
    emptyMessage,
    selectedKey,
    entityColumnLabel = "Nome",
    searchPlaceholder = "Cerca...",
    onSelect,
    onRetry,
}: AnalyticsEntityCollectionProps) {
    const initialVisibleCount = ANALYTICS_INITIAL_VISIBLE_ITEMS;
    const [visibleCount, setVisibleCount] = useState(initialVisibleCount);
    const [searchQuery, setSearchQuery] = useState("");
    const [sort, setSort] = useState<SortState>({ key: "ranking", direction: "desc" });
    const deferredSearchQuery = useDeferredValue(searchQuery.trim().toLocaleLowerCase("it-IT"));
    const prefersReducedMotion = useReducedMotion();

    const itemsIdentity = [featured?.item.key ?? "", ...items.map((item) => item.key)].join("|");
    const remainingItems = useMemo(
        () => excludeFeaturedAnalyticsItem(items, featured?.item.key),
        [featured?.item.key, items],
    );
    const rankingItems = useMemo(
        () => featured ? [featured.item, ...remainingItems] : remainingItems,
        [featured, remainingItems],
    );
    const rankingByKey = useMemo(
        () => new Map(rankingItems.map((item, index) => [item.key, index + 1])),
        [rankingItems],
    );
    const sortedItems = useMemo(
        () => sortAnalyticsEntityItems(rankingItems, sort),
        [rankingItems, sort],
    );
    const filteredItems = useMemo(() => {
        if (!deferredSearchQuery) return sortedItems;
        return sortedItems.filter((item) => (
            item.label.toLocaleLowerCase("it-IT").includes(deferredSearchQuery)
            || String(item.helper ?? "").toLocaleLowerCase("it-IT").includes(deferredSearchQuery)
        ));
    }, [deferredSearchQuery, sortedItems]);
    const totalCount = filteredItems.length;
    const visibleItems = useMemo(
        () => filteredItems.slice(0, visibleCount),
        [filteredItems, visibleCount],
    );
    const metricHeaders = rankingItems[0]?.metrics.slice(0, 3) ?? [];

    useEffect(() => {
        // Ricerca o dataset nuovo ripartono dalla prima pagina. Il sorting, invece,
        // riordina esattamente il numero di righe gia aperte dall'utente.
        setVisibleCount(initialVisibleCount);
    }, [deferredSearchQuery, initialVisibleCount, itemsIdentity]);

    const toggleSort = (key: Exclude<SortKey, "ranking">) => {
        setSort((current) => {
            if (current.key === key) {
                return { key, direction: current.direction === "asc" ? "desc" : "asc" };
            }
            return { key, direction: key === "entity" ? "asc" : "desc" };
        });
    };

    if (loading && items.length === 0) {
        return <AnalyticsNotice kind="loading" title="Caricamento dati" message="Sto preparando i risultati della sezione." compact />;
    }
    if (unauthorized) {
        return <AnalyticsNotice kind="unauthorized" title="Sezione non autorizzata" message="Questi dati non sono disponibili per il tuo profilo." compact />;
    }
    if (error) {
        return <AnalyticsErrorMessage error={error} onRetry={onRetry} />;
    }
    if (items.length === 0 && !featured) {
        return <AnalyticsNotice kind="empty" title="Nessun risultato" message={emptyMessage} compact />;
    }

    const renderedCount = visibleItems.length;
    const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);
    const metricsGridClassName = metrics.length === 2
        ? "grid grid-cols-1 gap-3 md:grid-cols-2"
        : metrics.length === 3
            ? "grid grid-cols-1 gap-3 md:grid-cols-3"
            : "grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4";

    const sortIcon = (key: Exclude<SortKey, "ranking">) => {
        if (sort.key !== key) return null;
        return sort.direction === "asc" ? <SortAscIcon size={12} /> : <SortDescIcon size={12} />;
    };

    return (
        <div className="flex flex-col gap-4">
            <div className={metricsGridClassName}>
                {metrics.map((metric) => (
                    <AnalyticsMetricCard
                        key={metric.label}
                        label={metric.label}
                        value={metric.value}
                        helper={metric.helper}
                        tone={metric.tone}
                        icon={metric.icon}
                    />
                ))}
            </div>

            <FDBox
                variant="gradient-simple"
                border
                radius="xl"
                shadow="sm"
                className="overflow-hidden border-neutral-200/80 bg-white/90 dark:border-neutral-800 dark:bg-neutral-950/65"
            >
                <div className="flex flex-col gap-3 border-b border-neutral-200/70 px-4 py-4 dark:border-neutral-800 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-neutral-950 dark:text-neutral-50">{detailTitle}</h3>
                            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300">
                                {deferredSearchQuery ? `${filteredItems.length} di ${rankingItems.length}` : `${rankingItems.length}`} risultati
                            </span>
                        </div>
                        <p className="mt-1 max-w-3xl text-xs text-neutral-500 dark:text-neutral-400">{detailDescription}</p>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
                        {sort.key !== "ranking" && (
                            <FDButton
                                size="small"
                                radius="lg"
                                color="neutral"
                                variant="text"
                                icon={<ResetSortIcon size={14} />}
                                onClick={() => setSort({ key: "ranking", direction: "desc" })}
                                className="shrink-0"
                                dataTooltipId="general-quotations-tooltip"
                                dataTooltipContent="Ripristina l'ordinamento della classifica"
                            >
                                Ordine ranking
                            </FDButton>
                        )}
                        <FDInput
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            size="sm"
                            radius="lg"
                            variant="outline"
                            color="neutral"
                            leftIcon={<SearchIcon size={15} />}
                            placeholder={searchPlaceholder}
                            animatedLabel={false}
                            clearable
                            containerClassName="w-full sm:w-[260px]"
                            aria-label={searchPlaceholder}
                        />
                    </div>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="p-4">
                        <AnalyticsNotice kind="empty" title="Nessun risultato" message="Nessuna voce corrisponde alla ricerca corrente." compact />
                    </div>
                ) : (
                    <>
                        <div className="hidden grid-cols-[52px_minmax(220px,1.35fr)_repeat(3,minmax(130px,0.75fr))_52px] items-center gap-3 border-b border-neutral-200/70 bg-neutral-50/80 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900/65 dark:text-neutral-500 xl:grid">
                            <span>#</span>
                            <FDButton
                                asMotion={false}
                                size="small"
                                variant="text"
                                color="transparent"
                                radius="sm"
                                rightIcon={sortIcon("entity")}
                                onClick={() => toggleSort("entity")}
                                className="!justify-start !px-0 !py-0 text-[10px] font-extrabold uppercase tracking-[0.08em] text-neutral-400 hover:text-neutral-700 dark:text-neutral-500 dark:hover:text-neutral-200"
                            >
                                {entityColumnLabel}
                            </FDButton>
                            {metricHeaders.map((metric, metricIndex) => {
                                const key = `metric-${metricIndex}` as const;
                                return (
                                    <FDButton
                                        key={`${metric.label}-${metricIndex}`}
                                        asMotion={false}
                                        size="small"
                                        variant="text"
                                        color="transparent"
                                        radius="sm"
                                        rightIcon={sortIcon(key)}
                                        onClick={() => toggleSort(key)}
                                        className="!justify-start !px-0 !py-0 text-[10px] font-extrabold uppercase tracking-[0.08em] text-neutral-400 hover:text-neutral-700 dark:text-neutral-500 dark:hover:text-neutral-200"
                                    >
                                        {metric.label}
                                    </FDButton>
                                );
                            })}
                            <span className="text-right">Azioni</span>
                        </div>

                        <div className="divide-y divide-neutral-200/70 dark:divide-neutral-800" role="list" aria-label={detailTitle}>
                            {visibleItems.map((item, index) => {
                                const isFeaturedItem = featured?.item.key === item.key;
                                const isSelected = selectedKey === item.key;
                                const rank = rankingByKey.get(item.key) ?? index + 1;
                                return (
                                    <motion.div
                                        key={item.key}
                                        role="listitem"
                                        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: prefersReducedMotion ? 0 : 0.14, delay: prefersReducedMotion ? 0 : Math.min(index * 0.02, 0.08) }}
                                        className={`group grid min-h-[66px] grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-3 px-4 py-3 transition-[background-color,box-shadow] duration-150 xl:grid-cols-[52px_minmax(220px,1.35fr)_repeat(3,minmax(130px,0.75fr))_52px] xl:items-center xl:gap-3 ${isFeaturedItem
                                            ? "bg-emerald-50/70 hover:bg-emerald-50 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/25"
                                            : isSelected
                                                ? "bg-sky-50/80 hover:bg-sky-50 dark:bg-sky-950/20 dark:hover:bg-sky-950/30"
                                                : "bg-white/70 hover:bg-sky-50/45 hover:shadow-[inset_3px_0_0_0_rgb(14_165_233/0.35)] dark:bg-neutral-950/20 dark:hover:bg-sky-950/10"}`}
                                    >
                                        <div className="flex items-start pt-1 xl:block xl:pt-0">
                                            <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${rank <= 3 ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300"}`}>
                                                {rank}
                                            </span>
                                        </div>

                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${getAvatarClass(item.label)}`}>
                                                {getInitials(item.label)}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                    <p className="truncate text-sm font-bold text-neutral-950 dark:text-neutral-50">{item.label}</p>
                                                    {isFeaturedItem && (
                                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{featured?.title}</span>
                                                    )}
                                                </div>
                                                {(isFeaturedItem ? featured?.helper : item.helper) && (
                                                    <p className="mt-0.5 text-xs leading-snug text-neutral-500 dark:text-neutral-400 xl:truncate">{isFeaturedItem ? featured?.helper : item.helper}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div
                                            className="col-span-3 grid grid-cols-2 gap-2 rounded-xl bg-neutral-50/75 p-3 ring-1 ring-inset ring-neutral-200/55 dark:bg-neutral-900/45 dark:ring-neutral-800/70 sm:grid-cols-3 xl:contents"
                                            role="group"
                                            aria-label={`Metriche di ${item.label}`}
                                        >
                                            {item.metrics.slice(0, 3).map((metric, metricIndex) => {
                                                const percentValue = parsePercent(metric.value);
                                                return (
                                                    <div
                                                        key={metric.label}
                                                        className={`min-w-0 ${metricIndex === 2 ? "col-span-2 sm:col-span-1" : ""}`}
                                                    >
                                                        <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-neutral-400 xl:hidden">{metric.label}</p>
                                                        <p className={`truncate text-sm font-bold ${entityMetricToneClasses[metric.tone ?? "neutral"]}`}>{metric.value}</p>
                                                        {percentValue !== null && (
                                                            <div className="mt-1.5 h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800 xl:max-w-[120px]">
                                                                <motion.div
                                                                    className="h-full rounded-full bg-emerald-500"
                                                                    initial={prefersReducedMotion ? false : { width: 0 }}
                                                                    animate={{ width: `${percentValue}%` }}
                                                                    transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: "easeOut" }}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <FDIconButton
                                            icon={<DetailIcon size={18} />}
                                            size="small"
                                            rounded="lg"
                                            variant={isSelected ? "primary" : "outline"}
                                            className="col-start-3 row-start-1 self-start justify-self-end opacity-90 transition-opacity group-hover:opacity-100 xl:col-auto xl:row-auto xl:self-auto xl:justify-self-end"
                                            onClick={() => onSelect(item.key)}
                                            ariaLabel={`Apri il dettaglio di ${item.label}`}
                                            aria-pressed={isSelected}
                                            dataTooltipId="general-quotations-tooltip"
                                            dataTooltipContent={`Apri il dettaglio di ${item.label}`}
                                        />
                                    </motion.div>
                                );
                            })}
                        </div>

                        <p className="sr-only" aria-live="polite">Visualizzati {renderedCount} di {totalCount} risultati.</p>

                        {(remainingCount > 0 || visibleCount > initialVisibleCount) && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200/70 px-4 py-3 dark:border-neutral-800">
                                {remainingCount > 0 && (
                                    <FDButton
                                        size="small"
                                        radius="lg"
                                        color="primary"
                                        variant="outline"
                                        onClick={() => setVisibleCount((current) => getNextProgressiveListCount(current, filteredItems.length))}
                                    >
                                        Mostra altri {Math.min(remainingCount, 5)}
                                    </FDButton>
                                )}
                                {visibleCount > initialVisibleCount && (
                                    <FDButton size="small" radius="lg" color="neutral" variant="text" onClick={() => setVisibleCount(initialVisibleCount)}>
                                        Mostra meno
                                    </FDButton>
                                )}
                            </div>
                        )}
                    </>
                )}
            </FDBox>
        </div>
    );
}
