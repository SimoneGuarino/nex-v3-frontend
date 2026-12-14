import React from "react";

type AnyRecord = Record<string, any>;

function cn(...v: Array<string | false | null | undefined>) {
    return v.filter(Boolean).join(" ");
}

function formatCurrency(val: any): string {
    const n = Number(val);
    if (!Number.isFinite(n)) return "-";
    return n.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

function formatNumber(val: any): string {
    const n = Number(val);
    if (!Number.isFinite(n)) return "-";
    return n.toLocaleString("it-IT");
}

export const Credit: React.FC<{
    mode: "summary" | "details";
    creditsYears: AnyRecord | null;
    onOpenDetails?: () => void;
}> = ({ mode, creditsYears, onOpenDetails }) => {
    const isSummary = mode === "summary";

    if (!creditsYears) {
        return (
            <div className="rounded-2xl border nex-op-border nex-op-panel-surface p-4">
                <p className="text-[11px] nex-op-muted">Dati creditizi non disponibili.</p>
            </div>
        );
    }

    const foc = creditsYears?.Focelda ?? {};
    const iot = creditsYears?.IOT ?? {};

    // summary: corrente + insoluti correnti + ultimo anno disponibile (se c’è)
    const yearKeys = Object.keys(foc).filter((k) => /^\d{4}$/.test(k)).sort();
    const lastYear = yearKeys.length ? yearKeys[yearKeys.length - 1] : null;

    return (
        <div
            className={cn(
                "rounded-2xl border nex-op-border",
                "nex-op-panel-surface shadow-sm",
                isSummary ? "cursor-pointer nex-op-hover nex-op-focus transition" : "",
            )}
            onClick={() => isSummary && onOpenDetails?.()}
            role={isSummary ? "button" : undefined}
            tabIndex={isSummary ? 0 : undefined}
            onKeyDown={(e) => {
                if (!isSummary) return;
                if (e.key === "Enter" || e.key === " ") onOpenDetails?.();
            }}
        >
            <div className="px-4 py-3 border-b nex-op-border flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="inline-flex h-2 w-2 rounded-full nex-op-info-dot" />
                        <h3 className="text-[13px] font-semibold nex-op-text truncate">Dati Creditizi</h3>
                    </div>
                    <p className="mt-1 text-[11px] nex-op-muted line-clamp-2">
                        {isSummary ? "Sintesi per anni e insoluti" : "Dettaglio valori per anno (focelda e iot)"}
                    </p>
                </div>

                {isSummary && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenDetails?.();
                        }}
                        className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 nex-op-panel-surface border nex-op-panel-border-strong text-[11px] nex-op-accent shadow-sm nex-op-hover nex-op-focus transition"
                    >
                        <span>Dettagli</span>
                    </button>
                )}
            </div>

            <div className="p-4 space-y-3">
                {isSummary ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="rounded-xl border nex-op-border nex-op-panel-subtle p-3">
                            <p className="text-[10px] nex-op-muted">focelda corrente</p>
                            <p className="mt-1 text-[13px] font-semibold nex-op-text">
                                {formatCurrency(foc.Corrente ?? 0)}
                            </p>
                        </div>

                        <div className="rounded-xl border nex-op-border nex-op-panel-subtle p-3">
                            <p className="text-[10px] nex-op-muted">insoluti correnti</p>
                            <p className="mt-1 text-[13px] font-semibold nex-op-text">
                                {formatNumber(foc.CorrenteInsoluti ?? 0)}
                            </p>
                        </div>

                        <div className="rounded-xl border nex-op-border nex-op-panel-subtle p-3">
                            <p className="text-[10px] nex-op-muted">
                                {lastYear ? `focelda ${lastYear}` : "ultimo anno"}
                            </p>
                            <p className="mt-1 text-[13px] font-semibold nex-op-text">
                                {lastYear ? formatCurrency(foc[lastYear] ?? 0) : "-"}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {/* focelda */}
                        <div className="rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden">
                            <div className="px-4 py-3 border-b nex-op-border flex items-center justify-between">
                                <p className="text-[12px] font-semibold nex-op-text">focelda</p>
                                <span className="inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral">
                                    insoluti correnti: <span className="ml-1 font-semibold">{formatNumber(foc.CorrenteInsoluti ?? 0)}</span>
                                </span>
                            </div>

                            <div className="p-4">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-[11px]">
                                        <thead>
                                            <tr className="text-left nex-op-muted">
                                                <th className="py-2 pr-3 font-semibold">Anno</th>
                                                <th className="py-2 pr-3 font-semibold">Valore</th>
                                                <th className="py-2 font-semibold">Insoluti</th>
                                            </tr>
                                        </thead>
                                        <tbody className="nex-op-text">
                                            {Object.keys(foc)
                                                .filter((k) => /^\d{4}$/.test(k))
                                                .sort()
                                                .map((y) => (
                                                    <tr key={y} className="border-t nex-op-border">
                                                        <td className="py-2 pr-3 font-medium">{y}</td>
                                                        <td className="py-2 pr-3">{formatCurrency(foc[y])}</td>
                                                        <td className="py-2">{formatNumber(foc[`${y}Insoluti`] ?? 0)}</td>
                                                    </tr>
                                                ))}
                                            <tr className="border-t nex-op-border">
                                                <td className="py-2 pr-3 font-medium">Corrente</td>
                                                <td className="py-2 pr-3">{formatCurrency(foc.Corrente ?? 0)}</td>
                                                <td className="py-2">{formatNumber(foc.CorrenteInsoluti ?? 0)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* iot */}
                        <div className="rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden">
                            <div className="px-4 py-3 border-b nex-op-border flex items-center justify-between">
                                <p className="text-[12px] font-semibold nex-op-text">iot</p>
                                <span className="inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral">
                                    corrente: <span className="ml-1 font-semibold">{formatCurrency(iot.Corrente ?? 0)}</span>
                                </span>
                            </div>

                            <div className="p-4">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-[11px]">
                                        <thead>
                                            <tr className="text-left nex-op-muted">
                                                <th className="py-2 pr-3 font-semibold">Anno</th>
                                                <th className="py-2 font-semibold">Valore</th>
                                            </tr>
                                        </thead>
                                        <tbody className="nex-op-text">
                                            {Object.keys(iot)
                                                .filter((k) => /^\d{4}$/.test(k))
                                                .sort()
                                                .map((y) => (
                                                    <tr key={y} className="border-t nex-op-border">
                                                        <td className="py-2 pr-3 font-medium">{y}</td>
                                                        <td className="py-2">{formatCurrency(iot[y])}</td>
                                                    </tr>
                                                ))}
                                            <tr className="border-t nex-op-border">
                                                <td className="py-2 pr-3 font-medium">Corrente</td>
                                                <td className="py-2">{formatCurrency(iot.Corrente ?? 0)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
