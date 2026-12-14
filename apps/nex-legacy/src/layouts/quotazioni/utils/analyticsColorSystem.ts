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

// Le classi semantiche sono definite da @nex/theme-system; le chiavi delle tonalità restano compatibili.
export const analyticsToneClasses: Record<AnalyticsTone, AnalyticsToneClasses> = {
    neutral: {
        pill: "nex-op-status-neutral",
        card: "nex-op-border nex-op-panel-translucent",
        accent: "nex-op-analytics-emphasis-neutral",
        value: "nex-op-text",
    },
    success: {
        pill: "nex-op-status-success",
        card: "nex-op-panel-success-border nex-op-panel-success-bg",
        accent: "nex-op-analytics-emphasis-success",
        value: "nex-op-panel-success-text",
    },
    warning: {
        pill: "nex-op-status-warning",
        card: "nex-op-panel-warning-border nex-op-panel-warning-bg",
        accent: "nex-op-analytics-emphasis-warning",
        value: "nex-op-warning",
    },
    info: {
        pill: "nex-op-status-info",
        card: "nex-op-panel-info-border nex-op-panel-info-bg",
        accent: "nex-op-analytics-emphasis-info",
        value: "nex-op-info",
    },
    danger: {
        pill: "nex-op-status-danger",
        card: "nex-op-panel-danger-border nex-op-panel-danger-bg",
        accent: "nex-op-analytics-emphasis-danger",
        value: "nex-op-danger",
    },
    dark: {
        pill: "nex-op-analytics-dark-pill",
        card: "nex-op-panel-border-strong nex-op-analytics-elevated",
        accent: "nex-op-analytics-emphasis-dark",
        value: "nex-op-secondary",
    },
};

// Le serie usano token NEX adattivi e indipendenti dall’accento personale.
export const analyticsChartColors = {
    info: "var(--nex-color-info)",
    success: "var(--nex-color-success)",
    warning: "var(--nex-color-warning)",
    danger: "var(--nex-color-danger)",
    economic: "var(--nex-color-chart-economic)",
    comparison: "var(--nex-color-evolution-ink)",
    neutral: "var(--nex-color-text-muted)",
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
    VALIDAZIONE: "nex-op-status-bar-warning",
    APERTA: "nex-op-status-bar-info",
    DA_CHIUDERE: "nex-op-status-bar-warning",
};

/** Restituisce una sfumatura Analytics appartenente alla stessa famiglia semantica dello stato Quotazioni. */
export function getAnalyticsQuotationStateBarClass(state: Extract<Stato, "VALIDAZIONE" | "APERTA" | "DA_CHIUDERE">): string {
    return analyticsPipelineStateBarClasses[state];
}
