import type { ReactNode } from "react";
import { FiArrowLeft, FiChevronRight, FiEdit2, FiPlus, FiRefreshCw, FiShare2 } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { StatusPill } from "../../components/StatusPill";
import { InfoMini } from "../../components/shared/InfoMini";
import type { MepaTenderListItem } from "../../types";
import type { WorkspaceSnapshot } from "../../domain/workspace.types";
import { tenderEconomicSummaryLabels } from "../../utils/tenderEconomicSummary";
import { OperationalDeadlineSummary } from "../../components/shared/OperationalDeadlineSummary";
import {
    shouldShowWorkspaceLifecycleStats,
    resolveWorkspaceExecutionProgress,
    workspaceExecutionPhaseLabel,
} from "../../utils/tender";
import type { LinkedQuotationStatusPresentation } from "../quotation/quotationBridgeStatus";

export type MepaPageMode = "list" | "details";

export type MepaQuotationStatusCard = {
    statusPresentation: LinkedQuotationStatusPresentation;
    progressPercentage: number;
    quotationLabel?: string | null;
    helperText?: string | null;
    syncing?: boolean;
};

export type MepaPageHeaderProps = {
    isDev: boolean;
    pageMode: MepaPageMode;
    selectedTender: MepaTenderListItem | null;
    snapshot: WorkspaceSnapshot | null;
    loading: string | null;
    onBackToList: () => void;
    onCreateTender: () => void;
    canCreateTender?: boolean;
    onRefreshWorkspace: () => void;
    onOpenQuotation: () => void;
    onOpenShare: () => void;
    onEditMetadata?: () => void;
    quotationActionLabel?: string;
    quotationActionDisabled?: boolean;
    quotationActionHint?: string | null;
    quotationStatusCard?: MepaQuotationStatusCard | null;
    teamMembersSlot?: ReactNode;
};

/**
 * Mini card locale dedicata al ponte verso Quotazioni.
 *
 * Rimane compatta come gli altri box di testata, ma espone anche una barra di
 * avanzamento per rendere immediato lo stato della pratica collegata.
 */
function QuotationStatusMiniCard({ data }: { data: MepaQuotationStatusCard }) {
    const progressValue = Math.max(0, Math.min(100, Number(data.progressPercentage ?? 0)));
    const presentation = data.statusPresentation;

    return (
        <div className={`rounded-2xl border p-3 shadow-sm transition-colors duration-300 ${presentation.cardClassName} md:col-span-2 xl:col-span-2`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className={`text-xs ${presentation.mutedTextClassName}`}>Quotazione</p>
                    <p className={`mt-1 truncate text-base font-bold ${presentation.titleClassName}`}>
                        {presentation.label}
                    </p>
                </div>
                {data.quotationLabel ? (
                    <span className={`shrink-0 rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold shadow-sm ring-1 nex-op-status-ring-neutral ${presentation.titleClassName}`}>
                        {data.quotationLabel}
                    </span>
                ) : null}
            </div>
            {/* La barra racconta rapidamente il punto del flusso senza duplicare
                i dettagli ricchi gia presenti nella pagina Quotazioni. */}
            <div
                className={`mt-3 h-2 overflow-hidden rounded-full ${presentation.progressTrackClassName}`}
                role="progressbar"
                aria-label="Avanzamento righe quotazione"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressValue}
            >
                <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${presentation.progressBarClassName}`}
                    style={{ width: `${progressValue}%` }}
                />
            </div>
            <p className={`mt-2 text-xs ${presentation.mutedTextClassName}`}>
                {data.syncing ? "Sincronizzazione in corso..." : `${progressValue}% righe lavorate`}
            </p>
            {data.helperText ? (
                <p className={`mt-1 line-clamp-2 text-xs ${presentation.mutedTextClassName}`}>
                    {data.helperText}
                </p>
            ) : null}
        </div>
    );
}

/**
 * Responsive MEPA page header.
 *
 * This component intentionally receives already-normalized data and callbacks.
 * It never reaches into workspace state directly, so it can be reused by the
 * list screen and workspace screen without triggering feature-tab renders.
 */
export function MepaPageHeader({
    pageMode,
    selectedTender,
    snapshot,
    loading,
    onBackToList,
    onCreateTender,
    canCreateTender = true,
    onRefreshWorkspace,
    onOpenQuotation,
    onOpenShare,
    onEditMetadata,
    quotationActionLabel = "Nuova quotazione",
    quotationActionDisabled = false,
    quotationActionHint = null,
    quotationStatusCard = null,
    teamMembersSlot,
}: MepaPageHeaderProps) {
    const isDetailsPage = pageMode === "details";

    // Status summary comes from the workspace snapshot/read model. It is used
    // only for display KPIs; the component never decides pipeline behavior.
    const status = snapshot?.statusSummary;
    const execution = snapshot?.execution;
    const {
        completed: completedComponents,
        total: totalComponents,
        percent: progressPercent,
    } = resolveWorkspaceExecutionProgress(snapshot);
    const showLifecycleStats = shouldShowWorkspaceLifecycleStats(snapshot);

    if (!isDetailsPage) {
        return (
            <section className="rounded-[28px] border nex-op-border nex-op-panel-translucent p-5 shadow-sm backdrop-blur md:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 items-center gap-2 text-sm font-semibold nex-op-muted">
                            <span className="truncate nex-op-text">Gare MEPA</span>
                        </nav>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight nex-op-text md:text-3xl">Gestione gare</h1>
                            <span className="rounded-full nex-op-panel-info-bg px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] nex-op-info">Gestionale reparto</span>
                        </div>
                        <p className="mt-2 max-w-3xl text-sm leading-6 nex-op-muted">
                            Gestisci responsabilità, collaborazione e scadenze; il Tender Assistant è integrato nel workspace di ogni gara.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canCreateTender && <FDButton
                            type="button"
                            color="primary"
                            size="large"
                            icon={FiPlus({})}
                            onClick={onCreateTender}
                        >
                            Nuova Gara
                        </FDButton>}
                    </div>
                </div>
            </section>
        );
    }

    if (!selectedTender) {
        return (
            <section className="rounded-[28px] border nex-op-border nex-op-panel-translucent p-5 shadow-sm backdrop-blur md:p-6">
                <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                        <nav
                            aria-label="Breadcrumb"
                            className="mb-3 flex min-w-0 items-center gap-2 text-sm font-semibold nex-op-muted"
                        >
                            <FDButton
                                type="button"
                                variant="ghost"
                                color="neutral"
                                radius="full"
                                size="sm"
                                icon={FiArrowLeft({})}
                                onClick={onBackToList}
                                className="shrink-0 !px-2.5"
                            >
                                Torna alle gare
                            </FDButton>
                            {FiChevronRight({ className: "shrink-0 nex-op-muted" })}
                            <span className="truncate nex-op-muted">
                                Caricamento gara
                            </span>
                        </nav>
                        <div className="h-8 w-72 animate-pulse rounded-full nex-op-skeleton" />
                        <div className="mt-3 h-4 w-48 animate-pulse rounded-full nex-op-panel-subtle" />
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <FDIconButton
                            variant="outline"
                            size="large"
                            rounded="lg"
                            ariaLabel="Aggiorna dati gara"
                            dataTooltipId="general-mepa-ai-tooltip"
                            dataTooltipContent="Aggiorna dati gara"
                            onClick={onRefreshWorkspace}
                            disabled={loading === "workspace"}
                            icon={FiRefreshCw({})}
                        />
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="rounded-[28px] border nex-op-border nex-op-panel-translucent p-5 shadow-sm backdrop-blur md:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0 flex-1">
                    <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 items-center gap-2 text-sm font-semibold nex-op-muted">
                        <FDButton
                            type="button"
                            variant="ghost"
                            color="neutral"
                            radius="full"
                            size="sm"
                            icon={FiArrowLeft({})}
                            onClick={onBackToList}
                            className="shrink-0 !px-2.5"
                        >
                            Torna alle gare
                        </FDButton>
                        {FiChevronRight({ className: "shrink-0 nex-op-muted" })}
                        <span className="truncate nex-op-muted">Dettaglio gara</span>
                    </nav>
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                        <h1
                            className="min-w-0 max-w-full cursor-help truncate text-2xl font-semibold tracking-tight nex-op-text md:text-3xl"
                            data-tooltip-id="general-mepa-ai-tooltip"
                            data-tooltip-content={selectedTender.title}
                            title={selectedTender.title}
                        >
                            {selectedTender.title}
                        </h1>
                        <StatusPill value={selectedTender.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm nex-op-muted">
                        <span>CIG {selectedTender.cig ?? "—"}</span>
                        <span className="hidden h-1 w-1 rounded-full nex-op-status-dot sm:inline-block" />
                        <span>RDO {selectedTender.rdo ?? "—"}</span>
                        <span className="hidden h-1 w-1 rounded-full nex-op-status-dot sm:inline-block" />
                        <OperationalDeadlineSummary deadline={selectedTender.operationalDeadline} compact />
                        <span className="hidden h-1 w-1 rounded-full nex-op-status-dot sm:inline-block" />
                        <span className="min-w-0 truncate">Stazione appaltante: {selectedTender.ente ?? "Non valorizzata"}</span>
                        {tenderEconomicSummaryLabels(selectedTender.economicSummary).map(label => (
                            <span key={label} className="inline-flex items-center gap-3">
                                <span className="hidden h-1 w-1 rounded-full nex-op-status-dot sm:inline-block" />
                                <span className="font-semibold nex-op-text" title="Importi rilevati nei documenti di gara, distinti dal valore della quotazione">{label}</span>
                            </span>
                        ))}
                    </div>
                </div>
                <div className="flex shrink-0 flex-col items-stretch gap-2 xl:items-end">
                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <FDIconButton
                            variant="outline"
                            size="large"
                            rounded="lg"
                            ariaLabel="Aggiorna dati gara"
                            dataTooltipId="general-mepa-ai-tooltip"
                            dataTooltipContent="Aggiorna dati gara"
                            onClick={onRefreshWorkspace}
                            disabled={loading === "workspace"}
                            icon={FiRefreshCw({})}
                        />

                        {onEditMetadata && (
                            <FDIconButton
                                variant="outline"
                                size="large"
                                rounded="lg"
                                ariaLabel="Modifica informazioni gara"
                                dataTooltipId="general-mepa-ai-tooltip"
                                dataTooltipContent="Modifica informazioni gara"
                                onClick={onEditMetadata}
                                icon={FiEdit2({})}
                            />
                        )}

                        <FDIconButton
                            variant="outline"
                            size="large"
                            rounded="lg"
                            ariaLabel="Condividi gara"
                            dataTooltipId="general-mepa-ai-tooltip"
                            dataTooltipContent="Condividi gara"
                            onClick={onOpenShare}
                            icon={FiShare2({})}
                        />

                        {!quotationActionDisabled && <span
                            className="inline-flex"
                            tabIndex={undefined}
                            aria-label={quotationActionHint ?? quotationActionLabel}
                            data-tooltip-id={quotationActionHint ? "general-mepa-ai-tooltip" : undefined}
                            data-tooltip-content={quotationActionHint ?? undefined}
                        >
                            <FDButton
                                type="button"
                                color="secondary"
                                variant="solid"
                                radius="2xl"
                                size="lg"
                                icon={FiPlus({})}
                                onClick={onOpenQuotation}
                                disabled={quotationActionDisabled}
                                className="min-h-[46px] px-5 shadow-lg nex-op-status-action-shadow"
                            >
                                {quotationActionLabel}
                            </FDButton>
                        </span>}
                    </div>
                </div>
            </div>
            {teamMembersSlot ? <div className="mt-4 border-t nex-op-border pt-4">{teamMembersSlot}</div> : null}
            {showLifecycleStats ? (
                <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-testid="mepa-workspace-lifecycle-stats">
                    <InfoMini label="Analisi" value={String(execution?.status ?? status?.analysisStatus ?? selectedTender.status ?? "—")} />
                    <InfoMini
                        label="Componenti"
                        value={`${completedComponents}/${totalComponents} · ${progressPercent}%`}
                    />
                    <InfoMini
                        label="Fase corrente"
                        value={workspaceExecutionPhaseLabel(execution?.currentPhase ?? status?.runningStep ?? status?.failedStep)}
                    />
                    {quotationStatusCard ? <QuotationStatusMiniCard data={quotationStatusCard} /> : null}
                </div>
            ) : null}
        </section>
    );
}
