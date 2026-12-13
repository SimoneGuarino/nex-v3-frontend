import React from "react";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiDownload,
    FiFlag,
    FiRefreshCw,
    FiShield,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import type {
    MepaParticipationFinalAcceptanceReport,
    MepaParticipationPortfolioQualification,
    MepaParticipationPortfolioReadModel,
} from "../../types";
import {
    participationEconomicFeasibilityLabel,
    participationVerdictLabel,
} from "./participation.utils";

function downloadFinalReport(report: MepaParticipationFinalAcceptanceReport) {
    const blob = new Blob([report.reportMarkdown], {
        type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${report.qualificationId}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}

function acceptanceSurface(status: MepaParticipationFinalAcceptanceReport["status"]) {
    if (status === "FAIL") {
        return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300";
    }
    if (status === "PASS_WITH_REVIEW") {
        return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300";
    }
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300";
}

export function ParticipationPortfolioPanel({
    portfolio,
    qualification,
    finalAcceptance,
    loading,
    error,
    canQualify,
    canFinalize,
    onRefresh,
    onQualify,
    onFinalize,
    onOpenTender,
}: {
    portfolio: MepaParticipationPortfolioReadModel | null;
    qualification: MepaParticipationPortfolioQualification | null;
    finalAcceptance: MepaParticipationFinalAcceptanceReport | null;
    loading: boolean;
    error?: string | null;
    canQualify: boolean;
    canFinalize: boolean;
    onRefresh: () => void;
    onQualify: () => void;
    onFinalize: () => void;
    onOpenTender: (tenderId: string) => void;
}) {
    if (error && !portfolio) {
        return (
            <section className="rounded-[28px] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
                {error}
            </section>
        );
    }
    if (!portfolio) {
        return (
            <section className="h-40 animate-pulse rounded-[28px] bg-slate-100 dark:bg-neutral-900" />
        );
    }

    const summary = portfolio.summary;
    const falseBlockers =
        finalAcceptance?.decisionIntegrity.reduce(
            (count, item) => count + item.falseBlockerReasons.length,
            0,
        ) ?? 0;
    const falsePositives =
        finalAcceptance?.decisionIntegrity.reduce(
            (count, item) => count + item.falsePositiveReasons.length,
            0,
        ) ?? 0;

    return (
        <section className="overflow-hidden rounded-[28px] border border-white/70 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                            <FiShield /> Governance preliminare
                        </span>
                        <span className="text-xs text-slate-400">
                            Contratto {portfolio.contractVersion}
                        </span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold text-slate-950 dark:text-white">
                        Portfolio “Vale la pena?”
                    </h2>
                    <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-neutral-400">
                        Proiezione governata delle valutazioni preliminari correnti, con allineamento snapshot, audit, copertura economica e acceptance finale M2.6.7.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <FDButton
                        radius="xl"
                        variant="outline"
                        color="neutral"
                        disabled={loading}
                        onClick={onRefresh}
                    >
                        <FiRefreshCw className="h-4 w-4" />
                        Aggiorna
                    </FDButton>
                    {canQualify ? (
                        <FDButton
                            radius="xl"
                            variant="outline"
                            color="primary"
                            disabled={loading || portfolio.items.length < 3}
                            onClick={onQualify}
                        >
                            Qualifica campione
                        </FDButton>
                    ) : null}
                    {canFinalize ? (
                        <FDButton
                            radius="xl"
                            variant="solid"
                            color="primary"
                            disabled={loading || portfolio.items.length < 3}
                            onClick={onFinalize}
                        >
                            <FiFlag className="h-4 w-4" />
                            Acceptance finale
                        </FDButton>
                    ) : null}
                </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
                {[
                    ["Valutazioni", summary.total],
                    ["Qualificate", summary.qualified],
                    ["Da verificare", summary.reviewRequired],
                    ["Stale", summary.stale],
                    ["Approfondire", summary.investigate + summary.investigateWithReview],
                    ["Non investire", summary.doNotInvest],
                    ["Copertura media", `${summary.averageEvidenceCoveragePct}%`],
                ].map(([label, value]) => (
                    <div
                        key={String(label)}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950"
                    >
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            {label}
                        </p>
                        <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                            {value}
                        </p>
                    </div>
                ))}
            </div>

            {qualification ? (
                <div
                    className={`mt-4 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
                        qualification.status === "FAIL"
                            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300"
                            : qualification.status === "PASS_WITH_REVIEW"
                              ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300"
                    }`}
                >
                    {qualification.status === "FAIL" ? (
                        <FiAlertTriangle />
                    ) : (
                        <FiCheckCircle />
                    )}
                    <strong>{qualification.status.replace(/_/g, " ")}</strong>
                    <span>
                        {qualification.passed} pass · {qualification.review} review · {qualification.failed} fail
                    </span>
                </div>
            ) : null}

            {finalAcceptance ? (
                <div
                    className={`mt-4 rounded-3xl border p-4 ${acceptanceSurface(finalAcceptance.status)}`}
                >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                {finalAcceptance.status === "FAIL" ? (
                                    <FiAlertTriangle className="h-5 w-5" />
                                ) : (
                                    <FiCheckCircle className="h-5 w-5" />
                                )}
                                <h3 className="font-bold">
                                    M2.6.7 Final Acceptance · {finalAcceptance.status.replace(/_/g, " ")}
                                </h3>
                            </div>
                            <p className="mt-1 text-xs opacity-80">
                                {finalAcceptance.sampleSize} gare · matrice {finalAcceptance.matrixSummary.totalControls} controlli · fingerprint {finalAcceptance.fingerprint.slice(0, 12)}…
                            </p>
                        </div>
                        <FDButton
                            radius="xl"
                            variant="outline"
                            color="neutral"
                            onClick={() => downloadFinalReport(finalAcceptance)}
                        >
                            <FiDownload className="h-4 w-4" />
                            Report Markdown
                        </FDButton>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-6">
                        {[
                            ["Pass", finalAcceptance.passed],
                            ["Review", finalAcceptance.review],
                            ["Fail", finalAcceptance.failed],
                            ["Falsi blocker", falseBlockers],
                            ["Falsi positivi", falsePositives],
                            ["Controlli critici", finalAcceptance.matrixSummary.criticalControls],
                        ].map(([label, value]) => (
                            <div key={String(label)} className="rounded-2xl bg-white/55 px-3 py-2 dark:bg-black/20">
                                <p className="text-[9px] font-bold uppercase tracking-[0.08em] opacity-70">
                                    {label}
                                </p>
                                <p className="mt-1 text-lg font-bold">{value}</p>
                            </div>
                        ))}
                    </div>
                    {finalAcceptance.reasons.length ? (
                        <p className="mt-3 text-xs font-medium">
                            {finalAcceptance.reasons.join(" · ")}
                        </p>
                    ) : null}
                </div>
            ) : null}

            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 dark:border-neutral-800">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.08em] text-slate-400 dark:bg-neutral-950">
                        <tr>
                            <th className="px-4 py-3">Gara</th>
                            <th className="px-4 py-3">Decisione</th>
                            <th className="px-4 py-3">Economica</th>
                            <th className="px-4 py-3">Copertura</th>
                            <th className="px-4 py-3">Governance</th>
                            <th className="px-4 py-3">Readiness</th>
                        </tr>
                    </thead>
                    <tbody>
                        {portfolio.items.slice(0, 20).map((item) => (
                            <tr
                                key={item.tenderId}
                                className="cursor-pointer border-t border-slate-100 transition hover:bg-slate-50/80 dark:border-neutral-800 dark:hover:bg-neutral-950/70"
                                onClick={() => onOpenTender(item.tenderId)}
                            >
                                <td className="px-4 py-3">
                                    <p className="max-w-[320px] truncate font-semibold text-slate-900 dark:text-white">
                                        {item.title}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {item.cig ?? "CIG n.d."} · {item.authority ?? "Ente n.d."}
                                    </p>
                                </td>
                                <td className="px-4 py-3 font-semibold">
                                    {participationVerdictLabel(item.verdict)}
                                </td>
                                <td className="px-4 py-3">
                                    {item.economicStatus
                                        ? participationEconomicFeasibilityLabel(item.economicStatus)
                                        : "Non materializzata"}
                                </td>
                                <td className="px-4 py-3">
                                    {item.evidenceCoveragePct}%
                                </td>
                                <td className="px-4 py-3">
                                    Rev. {item.governanceRevision} · {item.governanceAuditStatus}
                                </td>
                                <td className="px-4 py-3">
                                    <span
                                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] ${
                                            item.readiness === "QUALIFIED"
                                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                : item.readiness === "STALE"
                                                  ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                                                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                        }`}
                                    >
                                        {item.readiness.replace(/_/g, " ")}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
