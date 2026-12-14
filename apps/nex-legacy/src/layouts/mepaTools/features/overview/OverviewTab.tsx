import React, { useEffect, useRef } from "react";
import { FiArrowRight, FiBookOpen, FiCalendar, FiFileText, FiFolder, FiMessageCircle, FiSearch } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi2";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import { ActionCard, CriticalityCard } from "../validation";
import type { WorkspaceSnapshot } from "../../domain/workspace.types";
import type { MepaTenderDocument } from "../../types";
import { isTenderCorpusWorkspaceDocument } from "../../utils/workspaceDocuments";
import { formatFileSize } from "../../utils/formatters";
//import { providerBadgeClass, providerLabel } from "../../utils/status";
import { readTenderBusinessSummary } from "../../utils/dossier";
import { getLatestActiveTenderDocuments as getLatestActiveTenderDocumentRows, getTenderDocumentVisual, isTenderDocumentProcessed } from "./documentPreview";
import { DeferredEmbeddedAi } from "./DeferredEmbeddedAi";
import type { MepaTimelineExperienceReadModel } from "../../domain/timeline.types";
import { OperationalDeadlineSummary } from "../../components/shared/OperationalDeadlineSummary";
import { formatTimelineDate, timelineCoverageLabel, timelineOriginLabel, timelineTemporalLabel } from "../timeline/timeline.utils";

import {
    FiAlertTriangle, FiCheckCircle
} from "react-icons/fi";
import { PrequalificationOverview } from "../participation/PrequalificationOverview";
import { FDIconButton } from "@nex/fd-ui";

const FiCheckCircleIcon = FiCheckCircle as React.FC<{ className?: string }>;
const FiAlertTriangleIcon = FiAlertTriangle as React.FC<{ className?: string }>;

type OverviewTabProps = {
    isDev: boolean;
    [key: string]: any;
};

/**
 * The Overview is a dashboard, not the full operational workspace.
 * Keep preview counts intentionally small so the page remains readable on laptop and tablet widths.
 */
const OVERVIEW_PREVIEW_LIMIT = 3;

/**
 * Static prompt presets are module-level constants so they are not re-created on every render.
 * The embedded AI card can mount/defer independently without changing these references.
 */
const OVERVIEW_AI_QUICK_PROMPTS = [
    "Analizza la documentazione e dimmi se è una gara adatta a noi.",
    "Quali sono i punti chiave da validare prima della quotazione?",
    "Quali prodotti risultano richiesti e quali hanno già un match catalogo?",
    "Prepara una sintesi operativa per il buyer.",
];

type OverviewTone = "emerald" | "amber" | "red" | "blue" | "slate" | "purple";

/** Counts unique non-empty identifiers from heterogeneous AI/workspace sources. */
function uniqueCount(values: unknown[]) {
    return new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean)).size;
}

/** Normalizes unknown numeric values from backend snapshots, agent traces and dossier payloads. */
function compactCount(value: unknown, fallback = 0) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
}

/** Centralized tone-to-class mapping for Overview badges. */
function toneBadgeClass(tone: OverviewTone) {
    const classes: Record<OverviewTone, string> = {
        emerald: "nex-op-status-success",
        amber: "nex-op-status-warning",
        red: "nex-op-status-danger",
        blue: "nex-op-status-info",
        slate: "nex-op-status-neutral",
        purple: "nex-op-status-evolution",
    };
    return classes[tone];
}

/** Shared button style helper for compact Overview actions. */
function overviewButtonClass(variant: "primary" | "secondary" = "secondary") {
    if (variant === "primary") return "inline-flex items-center justify-center gap-2 rounded-xl nex-op-portfolio-action px-3 py-2 text-xs font-bold nex-op-portfolio-action-text shadow-sm nex-op-status-action-shadow transition nex-op-focus disabled:cursor-not-allowed disabled:opacity-50";
    return "inline-flex items-center justify-center gap-2 rounded-xl border nex-op-field-border px-3 py-2 text-xs font-bold nex-op-text transition nex-op-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-50";
}

/**
 * Builds the document summary shown in the Overview card.
 *
 * The MEPA workspace can receive document signals from several read models: workspace snapshot,
 * dossier evidence and latest agent runs. This adapter normalizes those sources
 * into one dashboard-friendly object so the JSX does not need to know every backend shape.
 */
function extractDocumentOverview(props: any) {
    const snapshot: WorkspaceSnapshot | null = props.snapshot ?? null;
    const dossier = props.dossier ?? snapshot?.dossier ?? null;
    const latestAnalysisJob = props.latestAnalysisJob ?? snapshot?.latestAnalysisJob ?? null;
    const latestAgentRun = props.latestAgentRun ?? snapshot?.latestAgentRun ?? null;

    const registeredDocuments = (Array.isArray(props.tenderDocuments) ? props.tenderDocuments : Array.isArray(snapshot?.documents) ? snapshot.documents : []).filter((doc: MepaTenderDocument) => isTenderCorpusWorkspaceDocument(doc));
    const registeredSummary = props.tenderDocumentsSummary ?? snapshot?.documentsSummary ?? (snapshot?.statusSummary as any)?.documentsSummary ?? null;

    const documentCandidates = [
        ...registeredDocuments,
        ...(Array.isArray(dossier?.evidence?.documents) ? dossier.evidence.documents : []),
        ...(Array.isArray(dossier?.documents) ? dossier.documents : []),
        ...(Array.isArray(dossier?.sourceDocuments) ? dossier.sourceDocuments : []),
        ...(Array.isArray(latestAnalysisJob?.documents) ? latestAnalysisJob.documents : []),
        ...(Array.isArray(latestAnalysisJob?.input?.documents) ? latestAnalysisJob.input.documents : []),
        ...(Array.isArray(latestAgentRun?.inputs?.documents) ? latestAgentRun.inputs.documents : []),
        ...(Array.isArray(latestAgentRun?.outputs?.evidence?.documents) ? latestAgentRun.outputs.evidence.documents : []),
    ];

    const explicitTotal = compactCount(
        registeredSummary?.total ??
        (snapshot?.statusSummary as any)?.documentsCount ??
        latestAnalysisJob?.documentsCount ??
        latestAnalysisJob?.inputDocumentsCount ??
        latestAgentRun?.inputs?.documentsCount ??
        dossier?.evidence?.totalDocuments,
        NaN,
    );

    const totalDocuments = Number.isFinite(explicitTotal)
        ? explicitTotal
        : uniqueCount(documentCandidates.map((doc: any) => doc?.documentId ?? doc?.id ?? doc?.storageKey ?? doc?.documentTitle ?? doc?.fileName ?? doc?.originalFileName ?? doc?.title));

    const indexedChunks = compactCount(registeredSummary?.chunks ?? dossier?.evidence?.totalChunks ?? latestAnalysisJob?.chunksCount ?? latestAnalysisJob?.documentChunksCount, 0);
    const failedDocuments = compactCount(registeredSummary?.failed ?? latestAnalysisJob?.failedDocumentsCount ?? latestAnalysisJob?.failedDocuments?.length ?? (snapshot?.statusSummary as any)?.failedDocumentsCount, 0);
    const processedDocuments = compactCount(registeredSummary?.processed, registeredDocuments.filter((doc: MepaTenderDocument) => isTenderDocumentProcessed(doc)).length);
    const processingDocuments = compactCount(registeredSummary?.processing, registeredDocuments.filter((doc: MepaTenderDocument) => ["UPLOADED", "PROCESSING"].includes(String(doc.processingStatus ?? "").toUpperCase())).length);
    const processingStatus = String(snapshot?.statusSummary?.analysisStatus ?? latestAnalysisJob?.status ?? latestAgentRun?.status ?? snapshot?.tender?.status ?? "").toUpperCase();

    const statusTone: OverviewTone = failedDocuments > 0 ? "red" : processingStatus.includes("RUNNING") || processingStatus.includes("PROCESSING") || processingStatus.includes("QUEUED") ? "blue" : indexedChunks > 0 ? "emerald" : "amber";
    const statusLabel = failedDocuments > 0 ? "Da verificare" : processingStatus.includes("RUNNING") || processingStatus.includes("PROCESSING") || processingStatus.includes("QUEUED") ? "Elaborazione in corso" : indexedChunks > 0 ? "Indicizzati" : "Da indicizzare";

    return {
        totalDocuments,
        indexedChunks,
        failedDocuments,
        processedDocuments,
        processingDocuments,
        statusTone,
        statusLabel,
        processingStatus: processingStatus || "N.D.",
        lastUpdatedAt: latestAnalysisJob?.updatedAt ?? latestAnalysisJob?.completedAt ?? latestAgentRun?.completedAt ?? latestAgentRun?.updatedAt ?? null,
    };
}

/** Footer CTA used by preview cards to jump from dashboard preview to the full tab. */
function OverviewLinkFooter({ shown, total, label, onClick }: { shown: number; total: number; label: string; onClick: () => void }) {
    if (total <= shown) return null;
    return (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl nex-op-panel-subtle px-3 py-2 text-xs">
            <span className="nex-op-secondary">Mostrati {shown} di {total}. Il dettaglio completo resta nel Dossier AI.</span>
            <button type="button" onClick={onClick} className="font-bold nex-op-accent nex-op-hover-text nex-op-focus">
                {label}
            </button>
        </div>
    );
}

/** A compact preview; document management remains exclusively in the Documenti tab. */
function DocumentsOverviewCard(props: any) {
    const summary = extractDocumentOverview(props);
    const snapshot: WorkspaceSnapshot | null = props.snapshot ?? null;
    const documentSource: MepaTenderDocument[] = Array.isArray(props.tenderDocuments) && props.tenderDocuments.length
        ? props.tenderDocuments
        : Array.isArray(snapshot?.documents) ? snapshot.documents : [];
    const documents = getLatestActiveTenderDocumentRows(documentSource, OVERVIEW_PREVIEW_LIMIT);
    const documentCount = Math.max(summary.totalDocuments, documents.length);
    const processedCount = summary.processedDocuments;
    const pendingCount = summary.processingDocuments;
    const failedCount = summary.failedDocuments;
    const allReady = documentCount > 0 && failedCount === 0 && pendingCount === 0 && processedCount >= documentCount;
    const statusLabel = failedCount > 0
        ? `${failedCount} da verificare`
        : pendingCount > 0
            ? `${pendingCount} in elaborazione`
            : allReady ? "Pronti" : documentCount > 0 ? "Da elaborare" : "Nessun file";
    const statusTone: OverviewTone = failedCount > 0 ? "red" : pendingCount > 0 ? "blue" : allReady ? "emerald" : "slate";

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm nex-op-secondary">
                    {documentCount === 1 ? "1 documento caricato" : `${documentCount} documenti caricati`}
                </p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneBadgeClass(statusTone)}`}>
                    {statusLabel}
                </span>
            </div>

            {documents.length > 0 ? (
                <div className="divide-y nex-op-document-divider">
                    {documents.map((doc) => {
                        const visual = getTenderDocumentVisual(doc);
                        const processed = isTenderDocumentProcessed(doc);
                        const failed = String(doc.processingStatus ?? "").toUpperCase() === "FAILED";
                        const name = String(doc.documentTitle || doc.originalFileName || doc.normalizedFileName || "Documento gara").trim();
                        const size = formatFileSize(doc.sizeBytes);
                        const meta = [visual.label, size !== "n.d." ? size : null].filter(Boolean).join(" · ");
                        return (
                            <div key={String(doc.documentId ?? doc._id ?? doc.storageKey ?? name)} className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl nex-op-status-neutral ring-1" aria-hidden="true">
                                    <FiFileText className="h-5 w-5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold nex-op-text" title={name}>{name}</p>
                                    <p className="mt-0.5 text-xs nex-op-secondary">{meta}</p>
                                </div>
                                <span className={`shrink-0 text-xs font-medium ${failed ? "nex-op-danger" : processed ? "nex-op-panel-success-text" : "nex-op-warning"}`}>
                                    {failed ? "Errore" : processed ? "Pronto" : "In attesa"}
                                </span>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="rounded-xl nex-op-panel-subtle px-4 py-6 text-sm nex-op-secondary">
                    {documentCount > 0 ? "Apri Documenti per consultare i file caricati." : "Nessun documento caricato per questa gara."}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t nex-op-border pt-3">
                <span className="text-xs nex-op-secondary">
                    {failedCount > 0 ? "Alcuni documenti richiedono attenzione" : allReady ? "Tutti i documenti sono stati elaborati" : "Controlla lo stato dei documenti"}
                </span>
                <button type="button" onClick={() => props.setActiveTab?.("documents")} className="inline-flex items-center gap-1.5 rounded-xl nex-op-portfolio-action px-3 py-2 text-xs font-semibold nex-op-portfolio-action-text transition nex-op-focus">
                    Apri documenti <FiArrowRight aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

/** Preview of high-impact criticalities with optional human-in-the-loop validation actions. */
function CriticalitiesOverviewPreview({ items, onValidate, onViewAll }: { items: any[]; onValidate?: (params: any) => void; onViewAll: () => void }) {
    const safeItems = Array.isArray(items) ? items : [];
    const visibleItems = safeItems.slice(0, OVERVIEW_PREVIEW_LIMIT);
    return (
        <div>
            {visibleItems.length ? (
                <div className="flex flex-col gap-2">
                    {visibleItems.map((item: any, index: number) => <CriticalityCard _key={index + ":" + String(item?.id ?? item?.key ?? index)} item={item} targetId={String(item?.id ?? item?.key ?? index)} onValidate={onValidate} />)}
                </div>
            ) : <EmptyState text="Le criticità saranno disponibili al completamento dell'analisi agentica." />}
            <OverviewLinkFooter shown={visibleItems.length} total={safeItems.length} label="Visualizza altre" onClick={onViewAll} />
        </div>
    );
}

/** Preview of AI-suggested actions. Full prioritization and governance live in the Dossier tab. */
function ActionsOverviewPreview({ items, onValidate, onViewAll }: { items: any[]; onValidate?: (params: any) => void; onViewAll: () => void }) {
    const safeItems = Array.isArray(items) ? items : [];
    const visibleItems = safeItems.slice(0, OVERVIEW_PREVIEW_LIMIT);
    return (
        <div>
            {visibleItems.length ? (
                <div className="flex flex-col gap-2">
                    {visibleItems.map((item: any, index: number) => <ActionCard _key={index + ":" + String(item?.id ?? item?.key ?? index)} item={item} targetId={String(item?.id ?? item?.key ?? index)} onValidate={onValidate} />)}
                </div>
            ) : <EmptyState text="Le azioni suggerite saranno disponibili nel dossier AI." />}
            <OverviewLinkFooter shown={visibleItems.length} total={safeItems.length} label="Visualizza altre" onClick={onViewAll} />
        </div>
    );
}

function TimelineOverviewCard(props: any) {
    const timeline = (props.timeline ?? null) as MepaTimelineExperienceReadModel | null;
    const loading = Boolean(props.timelineLoading);
    const error = props.timelineError ?? null;

    if (loading && !timeline) {
        return (
            <div className="space-y-3">
                <div className="h-4 w-36 animate-pulse rounded-full nex-op-skeleton" />
                <div className="h-20 animate-pulse rounded-3xl nex-op-skeleton" />
                <div className="h-10 animate-pulse rounded-2xl nex-op-skeleton" />
            </div>
        );
    }

    if (error && !timeline) {
        return (
            <div className="space-y-3">
                <div className="rounded-3xl border nex-op-status-warning p-4">
                    <p className="text-sm font-bold nex-op-warning">Timeline non disponibile</p>
                    <p className="mt-1 text-sm leading-6 nex-op-warning">{error.message ?? "Riprova ad aprire la timeline operativa."}</p>
                </div>
                <button type="button" onClick={() => props.setActiveTab?.("timeline")} className={overviewButtonClass("primary")}>Apri Timeline</button>
            </div>
        );
    }

    if (!timeline) {
        return (
            <div className="space-y-3">
                <p className="text-sm leading-6 nex-op-secondary">La timeline sarà disponibile dopo la pubblicazione del current-state semantico della gara.</p>
                <button type="button" onClick={() => props.setActiveTab?.("timeline")} className={overviewButtonClass("primary")}>Apri Timeline</button>
            </div>
        );
    }

    const timelineBlocked = !timeline.consumerSafe || !timeline.coverage.consumerSafe || timeline.coverage.status === "BLOCKED";
    if (timelineBlocked) {
        return (
            <div className="space-y-3">
                <div className="rounded-3xl border nex-op-status-danger p-4">
                    <p className="text-sm font-bold nex-op-danger">Timeline bloccata per sicurezza</p>
                    <p className="mt-1 text-sm leading-6 nex-op-danger">Lineage o copertura non consentono di presentare date operative come correnti.</p>
                </div>
                <button type="button" onClick={() => props.setActiveTab?.("timeline")} className={overviewButtonClass("primary")}>Verifica Timeline</button>
            </div>
        );
    }

    const event = timeline.nextCriticalEvent;
    const date = event
        ? formatTimelineDate(event.startsAt, event.datePrecision, { includeWeekday: true }) ?? event.displayValue ?? "Data non disponibile"
        : null;
    const coverageTone: OverviewTone = timeline.coverage.status === "PARTIAL"
        ? "amber"
        : timeline.coverage.status === "BLOCKED"
            ? "red"
            : "emerald";

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold nex-op-text">Prossimo evento critico</p>
                    <p className="mt-1 text-xs nex-op-secondary">Timezone {timeline.timezone} · stato governato</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${toneBadgeClass(coverageTone)}`}>
                    Copertura {timelineCoverageLabel(timeline.coverage.status)}
                </span>
            </div>

            <OperationalDeadlineSummary deadline={timeline.operationalDeadline} />

            {event ? (
                <div className="rounded-3xl border nex-op-panel-info-border nex-op-panel-info-bg p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] nex-op-info">{timelineTemporalLabel(event.temporalStatus)}</p>
                    <h4 className="mt-2 text-base font-bold nex-op-text">{event.title}</h4>
                    <p className="mt-1 text-sm font-semibold nex-op-info">{date}</p>
                    <p className="mt-2 text-xs nex-op-secondary">{timelineOriginLabel(event.origin)}</p>
                </div>
            ) : (
                <div className="rounded-3xl border nex-op-border nex-op-panel-subtle p-4">
                    <p className="text-sm font-semibold nex-op-text">Nessuna scadenza futura corrente</p>
                    <p className="mt-1 text-sm leading-6 nex-op-secondary">Sono presenti {timeline.coverage.currentEventCount} eventi correnti e {timeline.coverage.reviewEventCount} elementi da verificare.</p>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <InfoMini label="Eventi correnti" value={String(timeline.coverage.currentEventCount)} />
                <InfoMini label="Da verificare" value={String(timeline.coverage.reviewEventCount)} />
            </div>
            <button type="button" onClick={() => props.setActiveTab?.("timeline")} className={overviewButtonClass("primary")}>Apri Timeline completa</button>
        </div>
    );
}

function ParticipationScreeningOverviewCard(props: any) {
    const projection = props.snapshot?.prequalification ?? null;

    if (!projection) {
        return (
            <div className="space-y-3">
                <p className="text-sm leading-6 nex-op-secondary">
                    La prequalifica automatica sarà disponibile quando la pipeline della workspace avrà terminato il quadro corrente.
                </p>
                <p className="text-xs font-medium nex-op-secondary">
                    Nessuna valutazione legacy viene usata come fallback.
                </p>
            </div>
        );
    }

    return (
        <PrequalificationOverview
            projection={projection}
            onOpenWorkplan={() => props.setActiveTab?.("adminDossier")}
            onOpenProducts={() => props.setActiveTab?.("products")}
            onOpenDocuments={() => props.setActiveTab?.("documents")}
        />
    );
}

/**
 * Embedded AI assistant for quick contextual questions.
 *
 * Enterprise UX rule: the embedded chat must never control the dashboard height. It has a bounded,
 * internally scrollable body; long conversations belong in the dedicated Chat AI tab.
 */
function OverviewAiChatCard(props: any) {
    // Stable tender id used to reset deferred AI layout measurements when the workspace changes.
    const tenderId = String(props.selectedTender?._id ?? props.snapshot?.tender?._id ?? "mepa");
    // Ref used only for layout measurement nudges; not state because it must not trigger renders.
    const chatShellRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        // L'AI embedded contiene animazioni e canvas assoluti: al primo mount dentro il mosaico
        // può leggere misure non definitive. Forziamo due layout tick senza rimontare tutta la pagina.
        const timers = [0, 80, 240].map((delay) => window.setTimeout(() => {
            chatShellRef.current?.getBoundingClientRect();
            window.dispatchEvent(new Event("resize"));
        }, delay));
        return () => timers.forEach(window.clearTimeout);
    }, [tenderId]);

    // Quick prompts open the global AI dock with a prefilled question, preserving the Overview role.
    /*const askPrompt = (prompt: string) => {
        props.setChatQuestion?.(prompt);
        props.onOpenGlobalAi?.();
    };*/

    return (<div
        ref={chatShellRef}
        className="flex h-[520px] w-full min-w-0 flex-col overflow-hidden rounded-[28px] shadow-sm sm:h-[580px] xl:h-[620px] 2xl:h-[680px]"
    >
        <DeferredEmbeddedAi tenderId={tenderId} interactionLock={props.workspaceInteractionLock ?? null} />
    </div>
    );
}

/**
 * Overview tab composition root.
 *
 * This component coordinates dashboard cards only. Heavy workflows are delegated to lazy tabs and
 * controller hooks. The 12-column grid keeps Documents and AI assistant on a full-width first row,
 * with the documents + summary stacked beside the assistant on desktop.
 * Other operational cards remain full-width rows beneath that composition.
 */
function OverviewTabBase(props: OverviewTabProps) {
    // Local navigation helper: keeps preview cards declarative and avoids passing tab names around.
    const openDossier = () => props.setActiveTab?.("dossier");
    // Business summary merges dossier + latest run + generated report into a single user-facing text.
    const businessSummary = readTenderBusinessSummary(props.dossier, props.latestAgentRun, props.dossierReport);
    return (
        <div className="mb-10 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            {/* Desktop: stacked content at left matches the height of the embedded assistant at right.
                On narrow screens, cards flow naturally without fixed heights or clipped content. */}
            <div className="min-w-0 space-y-5 xl:col-span-5 xl:flex xl:h-[620px] xl:flex-col xl:space-y-0 xl:gap-5 2xl:h-[680px]">
                <div className="min-w-0 xl:shrink-0">
                    <Panel title="Documenti della gara" onHoverTitle="Riepilogo dei documenti caricati. Per gestirli, apri la scheda Documenti." icon={<FiFolder className="nex-op-info" />}>
                        <DocumentsOverviewCard {...props} />
                    </Panel>
                </div>

                {/* Keep summary actions and header fixed; only the document-derived prose scrolls. */}
                <section
                    aria-label="Sintesi AI"
                    className="min-w-0 rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-hidden"
                >
                    <div className="mb-4 flex shrink-0 items-center gap-2">
                        <HiOutlineSparkles className="nex-op-profile-evolution-text" aria-hidden="true" />
                        <h3 className="font-semibold">Sintesi AI</h3>
                        <div className="ml-auto flex items-center gap-1.5">
                            <FDIconButton
                                variant="text"
                                size="medium"
                                rounded="lg"
                                asMotion={false}
                                onClick={openDossier}
                                ariaLabel="Apri dossier completo"
                                title="Apri dossier completo"
                                dataTooltipId="general-mepa-ai-tooltip"
                                dataTooltipContent="Apri dossier completo"
                                className="h-9 w-9 shrink-0"
                                icon={<FiBookOpen className="h-[18px] w-[18px]" aria-hidden="true" />}
                            />
                            <FDIconButton
                                variant="text"
                                size="medium"
                                rounded="lg"
                                asMotion={false}
                                onClick={() => props.setActiveTab?.("chat")}
                                ariaLabel="Fai una domanda all'AI"
                                title="Fai una domanda all'AI"
                                dataTooltipId="general-mepa-ai-tooltip"
                                dataTooltipContent="Fai una domanda all'AI"
                                className="h-9 w-9 shrink-0"
                                icon={<FiMessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />}
                            />
                        </div>
                    </div>
                    <div
                        className="min-w-0 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain xl:pr-1"
                        role="region"
                        aria-label="Testo della sintesi della gara"
                        tabIndex={0}
                    >
                        {businessSummary ? (
                            <p className="whitespace-pre-line text-sm leading-6 nex-op-text">{businessSummary}</p>
                        ) : (
                            <p className="text-sm leading-6 nex-op-secondary">La sintesi della gara sarà disponibile dopo l'elaborazione dei documenti.</p>
                        )}
                    </div>
                </section>

            </div>

            <div className="min-w-0 xl:col-span-7 h-full">
                <OverviewAiChatCard {...props} />
            </div>


            <Panel title="Vale la pena approfondire?" onHoverTitle="Prequalifica automatica costruita dal quadro governato della workspace, prima dell'approfondimento operativo." icon={<FiSearch className="nex-op-info" />}
                className="min-w-0 xl:col-span-12 h-full">
                <ParticipationScreeningOverviewCard {...props} />
            </Panel>


            <Panel title="Criticità principali" className="min-w-0 xl:col-span-6 2xl:col-span-6 h-full"
                onHoverTitle="Le criticità rappresentano i punti critici del dossier che richiedono attenzione da parte del team operativo." icon={<FiAlertTriangleIcon className="nex-op-warning" />}>
                <CriticalitiesOverviewPreview items={props.criticalities} onValidate={props.onValidate} onViewAll={openDossier} />
            </Panel>

            <Panel title="Azioni suggerite" className="xl:col-span-6 2xl:col-span-6 h-full"
                onHoverTitle="Le azioni suggerite rappresentano le attività consigliate per il team operativo." icon={<FiCheckCircleIcon className="nex-op-panel-success-text" />}>
                <ActionsOverviewPreview items={props.actions} onValidate={props.onValidate} onViewAll={openDossier} />
            </Panel>
        </div>
    );
}


/**
 * Overview tab for the MEPA workspace.
 *
 * Kept isolated from the main page container because it mounts multiple rich cards,
 * the embedded AI dock and derived counters. This allows future lazy loading and
 * keeps the workspace orchestrator focused on state ownership instead of rendering.
 */
export const OverviewTab = React.memo(OverviewTabBase);
export default OverviewTab;
