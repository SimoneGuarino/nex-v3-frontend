/**
 * Centralizza i colori semantici delle Analytics Quotazioni.
 * Gli stati conservano il significato cromatico di Quotazioni, mentre le Analytics usano sfumature dedicate e coerenti.
 */
import type { Stato } from "../types/quotations";

export type AnalyticsTone = "neutral" | "success" | "warning" | "info" | "danger" | "dark";

type AnalyticsToneClasses = {
    pill: string;
    card: string;
    accent: string;
    value: string;
};

// Le classi sono dichiarate per esteso affinché Tailwind possa includerle nella build di produzione.
export const analyticsToneClasses: Record<AnalyticsTone, AnalyticsToneClasses> = {
    neutral: {
        pill: "border-neutral-200 bg-white/90 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-200",
        card: "border-neutral-200/80 bg-white/90 dark:border-neutral-700 dark:bg-neutral-950/70",
        accent: "from-white via-slate-50 to-neutral-50/90 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-900/80",
        value: "text-neutral-950 dark:text-neutral-50",
    },
    success: {
        pill: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
        card: "border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-500/25 dark:bg-emerald-950/20",
        accent: "from-white via-emerald-50 to-emerald-100/60 dark:from-neutral-950 dark:via-emerald-950/20 dark:to-neutral-900/80",
        value: "text-emerald-800 dark:text-emerald-300",
    },
    warning: {
        pill: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
        card: "border-amber-200/80 bg-amber-50/80 dark:border-amber-500/25 dark:bg-amber-950/20",
        accent: "from-white via-amber-50 to-amber-100/60 dark:from-neutral-950 dark:via-amber-950/20 dark:to-neutral-900/80",
        value: "text-amber-800 dark:text-amber-300",
    },
    info: {
        pill: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
        card: "border-sky-200/80 bg-sky-50/80 dark:border-sky-500/25 dark:bg-sky-950/20",
        accent: "from-white via-sky-50 to-sky-100/60 dark:from-neutral-950 dark:via-sky-950/20 dark:to-neutral-900/80",
        value: "text-sky-800 dark:text-sky-300",
    },
    danger: {
        pill: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
        card: "border-rose-200/80 bg-rose-50/80 dark:border-rose-500/25 dark:bg-rose-950/20",
        accent: "from-white via-rose-50 to-rose-100/60 dark:from-neutral-950 dark:via-rose-950/20 dark:to-neutral-900/80",
        value: "text-rose-800 dark:text-rose-300",
    },
    dark: {
        pill: "border-neutral-700 bg-neutral-800 text-neutral-200",
        card: "border-neutral-700 bg-neutral-800",
        accent: "from-neutral-800 via-neutral-850 to-neutral-900",
        value: "text-neutral-200",
    },
};

// I valori esadecimali corrispondono alle famiglie Tailwind scelte per i grafici Analytics.
export const analyticsChartColors = {
    info: "#0ea5e9",
    success: "#059669",
    warning: "#f59e0b",
    danger: "#f43f5e",
    economic: "#ffdf5d",
    comparison: "#c084fc",
    neutral: "#a3a3a3",
} as const;

export type AnalyticsChartSeriesPresentation = {
    color: string;
    strokeWidth: number;
};

/**
 * Associa una serie del drilldown alla metrica descritta dalla sua etichetta.
 * Il fallback preserva la leggibilità anche quando il backend introduce un'etichetta non ancora conosciuta.
 */
export function getAnalyticsDrilldownSeriesPresentation(
    label: string | undefined,
    fallbackColor: string,
): AnalyticsChartSeriesPresentation {
    const normalizedLabel = String(label ?? "").trim().toLocaleLowerCase("it-IT");

    if (normalizedLabel.includes("document")) {
        return { color: analyticsChartColors.neutral, strokeWidth: 2 };
    }
    // Il conteggio delle righe usa una serie di supporto distinta dal valore economico collegato.
    if (normalizedLabel.includes("righe collegat")) {
        return { color: analyticsChartColors.comparison, strokeWidth: 2 };
    }
    if (normalizedLabel.includes("collegat")) {
        return { color: analyticsChartColors.economic, strokeWidth: 2 };
    }
    if (normalizedLabel.includes("vint") || normalizedLabel === "ok") {
        return { color: analyticsChartColors.success, strokeWidth: 3 };
    }
    // Il tasso di chiusura riusa l'ambra della relativa metrica in Panoramica e resta distinto dal totale chiuse.
    if (normalizedLabel.includes("tasso di chiusura")) {
        return { color: analyticsChartColors.warning, strokeWidth: 3 };
    }
    if (normalizedLabel.includes("quotat") || normalizedLabel.includes("creat")) {
        return { color: analyticsChartColors.info, strokeWidth: 2 };
    }
    // Nel relativo drilldown il totale delle chiuse resta distinto dall'esito OK mostrato nello stesso grafico.
    if (normalizedLabel === "quotazioni chiuse") {
        return { color: analyticsChartColors.info, strokeWidth: 3 };
    }
    // Nel confronto delle create, le chiuse mantengono il verde del risultato concluso.
    if (normalizedLabel === "chiuse") {
        return { color: analyticsChartColors.success, strokeWidth: 2 };
    }
    if (normalizedLabel === "ko" || normalizedLabel.includes("annullat") || normalizedLabel.includes("rifiutat")) {
        return { color: analyticsChartColors.danger, strokeWidth: 2 };
    }
    if (normalizedLabel.includes("pendent") || normalizedLabel.includes("validaz")) {
        return { color: analyticsChartColors.warning, strokeWidth: 2 };
    }

    return { color: fallbackColor, strokeWidth: 2 };
}

const analyticsPipelineStateBarClasses: Record<Extract<Stato, "VALIDAZIONE" | "APERTA" | "DA_CHIUDERE">, string> = {
    VALIDAZIONE: "bg-amber-500",
    APERTA: "bg-sky-500",
    DA_CHIUDERE: "bg-amber-500",
};

/** Restituisce una sfumatura Analytics appartenente alla stessa famiglia semantica dello stato Quotazioni. */
export function getAnalyticsQuotationStateBarClass(state: Extract<Stato, "VALIDAZIONE" | "APERTA" | "DA_CHIUDERE">): string {
    return analyticsPipelineStateBarClasses[state];
}
