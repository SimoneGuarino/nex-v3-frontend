import { FDSkeletonLayout, type FDSkeletonNode } from "@nex/fd-ui";

/** Costruisce il segnaposto compatto di una metrica numerica. */
function buildMetricCard(key: string): FDSkeletonNode {
    return {
        type: "col",
        key,
        gap: 0.75,
        className: "rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/55",
        children: [
            { type: "block", shape: "text", className: "h-3 w-20" },
            { type: "block", className: "h-9 w-28" },
            { type: "block", shape: "text", className: "h-3 w-3/4 opacity-80" },
        ],
    };
}

/** Costruisce il segnaposto di una card informativa in evidenza. */
function buildSpotlightCard(key: string): FDSkeletonNode {
    return {
        type: "col",
        key,
        gap: 0.75,
        className: "rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/55",
        children: [
            { type: "block", shape: "text", className: "h-3 w-28" },
            { type: "block", className: "h-8 w-2/3" },
            { type: "block", shape: "text", className: "h-3 w-full opacity-80" },
            { type: "block", shape: "text", className: "h-3 w-5/6 opacity-70" },
        ],
    };
}

/** Riproduce titolo, descrizione e azioni dell'intestazione di sezione. */
function buildSectionHeader(): FDSkeletonNode {
    return {
        type: "row",
        className: "items-start justify-between gap-3",
        children: [
            {
                type: "col",
                gap: 0.5,
                className: "min-w-0 flex-1",
                children: [
                    { type: "block", shape: "text", className: "h-6 w-44" },
                    { type: "block", shape: "text", className: "h-4 w-full max-w-[32rem] opacity-80" },
                ],
            },
            {
                type: "row",
                className: "items-center gap-2",
                children: [
                    { type: "block", className: "h-8 w-24 rounded-full" },
                    { type: "block", className: "h-8 w-20 rounded-full" },
                ],
            },
        ],
    };
}

/** Costruisce un pannello grafico con altezza e righe descrittive configurabili. */
function buildChartPanel(key: string, height: number, lineCount = 3): FDSkeletonNode {
    return {
        type: "col",
        key,
        gap: 0.75,
        className: "rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/55",
        children: [
            { type: "block", shape: "text", className: "h-4 w-32" },
            { type: "block", shape: "text", className: "h-3 w-2/3 opacity-80" },
            { type: "block", className: "w-full rounded-xl", style: { height } },
            ...Array.from({ length: lineCount }).map((_, index) => ({
                type: "block" as const,
                key: `${key}-line-${index}`,
                shape: "text" as const,
                className: index === lineCount - 1 ? "h-3 w-3/4 opacity-70" : "h-3 w-full opacity-80",
            })),
        ],
    };
}

/** Riproduce il riepilogo e l'elenco progressivo usati dalle sezioni operative. */
function buildListDetailPanel(listHeight: number): FDSkeletonNode {
    return {
        type: "col",
        gap: 0.75,
        className: "rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/55",
        children: [
            {
                type: "row",
                className: "items-center justify-between gap-3 border-b border-neutral-200/70 p-4 dark:border-neutral-800",
                children: [
                    { type: "block", shape: "text", className: "h-4 w-44" },
                    { type: "block", className: "h-9 w-56 rounded-lg" },
                ],
            },
            {
                type: "block",
                className: "w-full bg-white/90 dark:bg-neutral-950/70",
                style: { height: listHeight },
            },
        ],
    };
}

/** Riproduce esclusivamente la panoramica corrente, senza conservare varianti UI non più raggiungibili. */
function buildOverviewLayout(): FDSkeletonNode {
    return {
        type: "col",
        gap: 1,
        children: [
            buildSectionHeader(),
            {
                type: "grid",
                className: "grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4",
                children: Array.from({ length: 4 }).map((_, index) => buildMetricCard(`trend-metric-${index}`)),
            },
            {
                type: "grid",
                className: "grid-cols-1 gap-3 lg:grid-cols-2",
                children: [buildSpotlightCard("trend-spotlight-1"), buildSpotlightCard("trend-spotlight-2")],
            },
            buildChartPanel("trend-chart", 280, 2),
            buildChartPanel("trend-detail", 180, 3),
        ],
    };
}

/** Riproduce la nuova gerarchia composta da KPI e leaderboard tabellare. */
function buildEntityCollectionLayout(): FDSkeletonNode {
    return {
        type: "col",
        gap: 1,
        children: [
            buildSectionHeader(),
            {
                type: "grid",
                className: "grid-cols-1 gap-3 md:grid-cols-3",
                children: Array.from({ length: 3 }).map((_, index) => buildMetricCard(`entity-metric-${index}`)),
            },
            buildListDetailPanel(300),
        ],
    };
}

/** Mostra il segnaposto della panoramica con la stessa gerarchia della UI effettiva. */
export function AnalyticsOverviewSkeleton() {
    return (
        <FDSkeletonLayout
            className="flex-1 min-h-0"
            ariaLabel="Aggiornamento panoramica analytics in corso"
            layout={buildOverviewLayout()}
        />
    );
}

/** Rappresenta KPI e leaderboard delle nuove sezioni operative. */
export function AnalyticsEntityCollectionSkeleton() {
    return (
        <FDSkeletonLayout
            className="flex-1 min-h-0"
            ariaLabel="Aggiornamento sezione analytics in corso"
            layout={buildEntityCollectionLayout()}
        />
    );
}
