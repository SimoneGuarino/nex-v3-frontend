import React, { useMemo, useState } from "react";
import type { DeepDiveDiagnosticSummary } from "./observabilityRefreshPolicy";
import { ComponentRestartPanel } from "./ComponentRestartPanel";
import {
  FiAlertTriangle,
  FiBriefcase,
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiFileText,
  FiRefreshCw,
  FiTarget,
} from "react-icons/fi";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import type { MepaProductRagControlPlane } from "../../types";
import type { MepaWorkspaceExecutionComponent, WorkspaceSnapshot } from "../../domain/workspace.types";
import {
  resolveWorkspaceExecutionProgress,
  workspaceExecutionComponentLabel,
  workspaceExecutionComponentStatusLabel,
  workspaceExecutionPhaseLabel,
  workspaceExecutionStatusLabel,
} from "../../utils/tender";
import { FDButton } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

/** Formats unknown date-like values for diagnostic cards without throwing. */
const formatMaybeDate = (value: unknown) => {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("it-IT");
};

/** Reads the first populated field from heterogeneous agent-run payloads. */
const pickFirst = (source: any, keys: string[]) => {
  for (const key of keys) {
    const value = source?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
};

/** Converts warning/error entries to a safe compact string for the UI. */
const stringifyDiagnosticEntry = (entry: unknown) => {
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object" && "message" in entry) {
    return String((entry as { message?: unknown }).message ?? "Errore non dettagliato");
  }
  try {
    return JSON.stringify(entry);
  } catch {
    return "Errore non serializzabile.";
  }
};

/** Serializes the full Agent Run payload exactly as received by the UI. */
const serializeAgentRunRawPayload = (agentRun: unknown) => {
  try {
    return JSON.stringify(agentRun ?? {}, null, 2);
  } catch {
    throw new Error("Payload Agent Run non serializzabile.");
  }
};

/** Normalizes dynamic filename parts to keep exported JSON files safe across OSes. */
const normalizeFileNamePart = (value: unknown, fallback: string) => {
  const normalized = String(value ?? "")
    .trim()
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return normalized || fallback;
};

/** Builds a readable filename for raw Agent Run downloads. */
const buildAgentRunRawFileName = (agentRun: any, selectedTender: any) => {
  const tenderPart = normalizeFileNamePart(
    selectedTender?._id ?? selectedTender?.id ?? agentRun?.tenderId,
    "tender"
  );
  const runPart = normalizeFileNamePart(
    agentRun?._id ?? agentRun?.id ?? agentRun?.runId ?? agentRun?.analysisJobId,
    "agent-run"
  );
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `mepa-agent-run-${tenderPart}-${runPart}-${stamp}.json`;
};

/** Copies long JSON payloads to clipboard, with a textarea fallback for older browsers. */
const copyTextToClipboard = async (text: string) => {
  if (
    typeof navigator !== "undefined" &&
    typeof window !== "undefined" &&
    navigator.clipboard?.writeText &&
    window.isSecureContext
  ) {
    await navigator.clipboard.writeText(text);
    return;
  }

  if (typeof document === "undefined") throw new Error("Clipboard non disponibile.");
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!copied) throw new Error("Copia negli appunti non riuscita.");
};

/** Downloads a text payload as a local file without calling the backend. */
const downloadTextFile = (fileName: string, text: string, mimeType = "application/json") => {
  if (typeof document === "undefined" || typeof window === "undefined") {
    throw new Error("Download non disponibile in questo ambiente.");
  }
  const blob = new Blob([text], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 250);
};

const diagnosticStatusClass = (status?: string | null) => {
  if (status === "PASS")
    return "nex-op-status-success";
  if (status === "WARNING")
    return "nex-op-status-warning";
  if (status === "FAIL")
    return "nex-op-status-danger";
  return "nex-op-status-neutral";
};

const formatDuration = (value?: number | null) => {
  if (!Number.isFinite(Number(value))) return "—";
  const ms = Number(value);
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${Math.round(ms / 100) / 10} s`;
  return `${Math.round(ms / 6000) / 10} min`;
};

const firstFiniteNumber = (...values: unknown[]) => {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const formatPercent = (value?: number | null) => {
  if (!Number.isFinite(Number(value))) return "—";
  return `${Number(value).toFixed(Number(value) % 1 === 0 ? 0 : 1)}%`;
};

const runtimeStatusToDiagnostic = (status?: string | null) => {
  if (status === "OK") return "PASS";
  if (status === "FAIL") return "FAIL";
  if (status === "DEGRADED" || status === "DISABLED") return "WARNING";
  return null;
};

const runtimeCardClass = (status?: string | null) =>
  diagnosticStatusClass(runtimeStatusToDiagnostic(status));

const workspaceComponentStatusClass = (status?: string | null) => {
  const normalized = String(status ?? "").toUpperCase();
  if (normalized === "COMPLETED") {
    return "nex-op-status-success";
  }
  if (normalized === "COMPLETED_WITH_WARNINGS" || normalized === "RETRY_WAIT" || normalized === "RETRYING") {
    return "nex-op-status-warning";
  }
  if (normalized === "FAILED") {
    return "nex-op-status-danger";
  }
  if (normalized === "RUNNING") {
    return "nex-op-status-info";
  }
  return "nex-op-status-neutral";
};

const workspaceExecutionDiagnosticStatus = (snapshot?: WorkspaceSnapshot | null) => {
  const execution = snapshot?.execution;
  if (!execution) return null;
  if (execution.status === "FAILED") return "FAIL";
  if (execution.consumerReady && execution.terminal && execution.status === "READY") return "PASS";
  return "WARNING";
};

const operationalTitle = (status?: string | null) => {
  if (status === "PASS") return "Sistema operativo";
  if (status === "FAIL") return "Sistema non pronto";
  if (status === "WARNING") return "Sistema utilizzabile con avvisi";
  return "Stato operativo non disponibile";
};

const statusIcon = (status?: string | null) =>
  status === "PASS" ? (
    <FiCheckCircle className="nex-op-panel-success-text" />
  ) : (
    <FiAlertTriangle className="nex-op-warning" />
  );

const isAttentionCriterion = (item: any) => item?.status === "WARNING" || item?.status === "FAIL";

/**
 * Builds a compact read model for the Agent Run panel.
 *
 * The raw run object can be large and nested. Rendering a compact summary first
 * prevents expensive JSON serialization during normal dashboard usage while
 * preserving the option to inspect the raw payload on demand.
 */
const buildAgentRunSummary = (agentRun: any) => {
  if (!agentRun) return null;

  const counters = agentRun.counters ?? agentRun.metrics ?? agentRun.stats ?? {};
  const errors = Array.isArray(agentRun.errors)
    ? agentRun.errors
    : Array.isArray(agentRun.warnings)
      ? agentRun.warnings
      : [];

  return {
    id: pickFirst(agentRun, ["_id", "id", "runId", "jobId"]),
    status: pickFirst(agentRun, ["status", "state", "phase"]),
    agent: pickFirst(agentRun, ["agent", "agentName", "type", "name"]),
    model: pickFirst(agentRun, ["model", "modelName"]),
    createdAt: formatMaybeDate(pickFirst(agentRun, ["createdAt", "startedAt", "created_at"])),
    updatedAt: formatMaybeDate(
      pickFirst(agentRun, ["updatedAt", "completedAt", "finishedAt", "updated_at"])
    ),
    counters: {
      documents: counters.documents ?? counters.documentCount ?? agentRun.documentCount ?? "—",
      chunks: counters.chunks ?? counters.chunkCount ?? agentRun.chunkCount ?? "—",
      extractedItems:
        counters.extractedItems ?? counters.items ?? agentRun.extractedItemsCount ?? "—",
      errors: errors.length || counters.errors || counters.failed || 0,
    },
    sampleErrors: errors.slice(0, 3).map(stringifyDiagnosticEntry),
  };
};

const isRecordLike = (value: unknown): value is Record<string, any> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isCompanyContextLike = (value: unknown) => {
  if (!isRecordLike(value)) return false;
  const hasIdentity = Boolean(value.companyKey || value.companyName || value.profileId);
  const hasContextShape =
    Array.isArray(value.blocks) ||
    value.usedRag !== undefined ||
    value.source !== undefined ||
    value.profileVersion !== undefined ||
    value.activeProfileStatus !== undefined;
  return hasIdentity && hasContextShape;
};

const collectCompanyContexts = (agentRun: any) => {
  const contexts: any[] = [];
  const addCandidate = (candidate: unknown) => {
    if (isCompanyContextLike(candidate)) contexts.push(candidate);
  };

  addCandidate(agentRun?.companyContext);
  addCandidate(agentRun?.outputs?.companyContext);
  addCandidate(agentRun?.outputs?.overview?.companyContext);
  addCandidate(agentRun?.outputs?.requirements?.companyContext);
  addCandidate(agentRun?.outputs?.products?.companyContext);
  addCandidate(agentRun?.outputs?.criticalities?.companyContext);

  if (Array.isArray(agentRun?.steps)) {
    agentRun.steps.forEach((step: any) => {
      addCandidate(step?.companyContext);
      addCandidate(step?.input?.companyContext);
      addCandidate(step?.output?.companyContext);
    });
  }

  return contexts;
};

const buildCompanyContextSummary = (agentRun: any) => {
  const contexts = collectCompanyContexts(agentRun);
  const selected = contexts.find((context) => context?.available !== false) ?? contexts[0] ?? null;
  if (!selected) return null;

  const blocks = Array.isArray(selected.blocks) ? selected.blocks : [];
  const warnings = Array.isArray(selected.warnings) ? selected.warnings.map(String) : [];
  const providers = Array.from(
    new Set(
      blocks
        .flatMap((block: any) => block?.providers ?? block?.provider ?? [])
        .filter(Boolean)
        .map(String)
    )
  );

  return {
    raw: selected,
    companyName: selected.companyName ?? selected.companyKey ?? "—",
    companyKey: selected.companyKey ?? "—",
    profileId: selected.profileId ?? "—",
    profileVersion: selected.profileVersion ?? "—",
    status: selected.activeProfileStatus ?? selected.status ?? "—",
    source: selected.source ?? "—",
    usedRag: selected.usedRag === true ? "Sì" : selected.usedRag === false ? "No" : "—",
    blockCount: blocks.length,
    providers: providers.length ? providers.join(", ") : "—",
    warnings,
    promptBudget: selected.promptBudget ?? null,
    generatedAt: formatMaybeDate(selected.generatedAt),
    blocks: blocks.slice(0, 8).map((block: any) => ({
      key: block?.blockKey ?? block?.key ?? "—",
      title: block?.title ?? block?.section ?? block?.blockKey ?? "Blocco profilo",
      section: block?.section ?? "—",
      provider: Array.isArray(block?.providers)
        ? block.providers.join(", ")
        : (block?.provider ?? "—"),
    })),
  };
};

const serializeCompanyContextPayload = (summary: ReturnType<typeof buildCompanyContextSummary>) => {
  try {
    return JSON.stringify(summary?.raw ?? {}, null, 2);
  } catch {
    throw new Error("Payload profilo aziendale non serializzabile.");
  }
};

const buildCompanyContextFileName = (
  summary: ReturnType<typeof buildCompanyContextSummary>,
  selectedTender: any
) => {
  const tenderPart = normalizeFileNamePart(selectedTender?._id ?? selectedTender?.id, "tender");
  const profilePart = normalizeFileNamePart(summary?.profileId, "company-context");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `mepa-company-context-${tenderPart}-${profilePart}-${stamp}.json`;
};

type ObservabilityTabProps = {
  isDev: boolean;
  snapshot?: WorkspaceSnapshot | null;
  [key: string]: any;
};

/** Operational observability tab for MEPA AI/RAG infrastructure. */
export const ObservabilityTab = React.memo(function ObservabilityTab(props: ObservabilityTabProps) {
  const productControl: MepaProductRagControlPlane | null = props.productRagControlPlane ?? null;
  const documentSummary = props.tenderDocumentsSummary ?? null;
  const documentChanges = Number(documentSummary?.pendingAdd ?? 0) + Number(documentSummary?.pendingDelete ?? 0);
  const coverage = productControl?.coverage;
  const latestJobs = productControl?.overview?.latestJobs ?? [];
  const recommendedActions = productControl?.recommendedActions ?? [];

  const [showRawAgentRun, setShowRawAgentRun] = useState(false);
  const [showPipelineDetails, setShowPipelineDetails] = useState(false);
  const [showCompanyContextRaw, setShowCompanyContextRaw] = useState(false);

  const agentRunSummary = useMemo(
    () => buildAgentRunSummary(props.latestAgentRun),
    [props.latestAgentRun]
  );
  const companyContextSummary = useMemo(
    () => buildCompanyContextSummary(props.latestAgentRun),
    [props.latestAgentRun]
  );
  const rawAgentRunPreview = useMemo(() => {
    if (!showRawAgentRun) return "";
    try {
      return serializeAgentRunRawPayload(props.latestAgentRun);
    } catch {
      return "Payload non serializzabile.";
    }
  }, [props.latestAgentRun, showRawAgentRun]);

  const rawCompanyContextPreview = useMemo(() => {
    if (!showCompanyContextRaw) return "";
    try {
      return serializeCompanyContextPayload(companyContextSummary);
    } catch {
      return "Payload non serializzabile.";
    }
  }, [companyContextSummary, showCompanyContextRaw]);

  /** Copies the complete raw Agent Run JSON so it can be pasted directly in ChatGPT/debug tickets. */
  const handleCopyAgentRunRaw = async () => {
    try {
      const payload = serializeAgentRunRawPayload(props.latestAgentRun);
      await copyTextToClipboard(payload);
      enqueueSnackbar?.("Payload raw Agent run copiato negli appunti.", {
        variant: "success",
      } as any);
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Copia payload Agent run non riuscita.", { variant: "error" } as any);
    }
  };

  /** Downloads the same raw Agent Run JSON currently available in the observability read model. */
  const handleDownloadAgentRunRaw = () => {
    try {
      const payload = serializeAgentRunRawPayload(props.latestAgentRun);
      downloadTextFile(
        buildAgentRunRawFileName(props.latestAgentRun, props.selectedTender),
        payload
      );
      enqueueSnackbar?.("Download payload raw Agent run avviato.", { variant: "success" } as any);
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Download payload Agent run non riuscito.", { variant: "error" } as any);
    }
  };

  const handleCopyCompanyContextRaw = async () => {
    try {
      const payload = serializeCompanyContextPayload(companyContextSummary);
      await copyTextToClipboard(payload);
      enqueueSnackbar?.("Profilo aziendale agentico copiato negli appunti.", {
        variant: "success",
      } as any);
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Copia profilo aziendale agentico non riuscita.", {
        variant: "error",
      } as any);
    }
  };

  const handleDownloadCompanyContextRaw = () => {
    try {
      const payload = serializeCompanyContextPayload(companyContextSummary);
      downloadTextFile(
        buildCompanyContextFileName(companyContextSummary, props.selectedTender),
        payload
      );
      enqueueSnackbar?.("Download profilo aziendale agentico avviato.", {
        variant: "success",
      } as any);
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Download profilo aziendale agentico non riuscito.", {
        variant: "error",
      } as any);
    }
  };

  const diagnostics = props.analysisDiagnostics ?? null;
  const enterprise = props.enterpriseReadiness ?? null;
  const enterpriseCriteria = Array.isArray(enterprise?.criteria) ? enterprise.criteria : [];
  const enterpriseAttentionCriteria = enterpriseCriteria.filter(isAttentionCriterion);
  const diagnosticCriteria = Array.isArray(diagnostics?.exitCriteria)
    ? diagnostics.exitCriteria
    : [];
  const diagnosticAttentionCriteria = diagnosticCriteria.filter(isAttentionCriterion);
  const diagnosticSteps = Array.isArray(diagnostics?.agentPipeline?.steps)
    ? diagnostics.agentPipeline.steps
    : [];

  const workspaceExecution = props.snapshot?.execution ?? null;
  const workspaceProgress = resolveWorkspaceExecutionProgress(props.snapshot);
  const pipelineActive = Boolean(workspaceExecution && !workspaceExecution.terminal);
  const deepDive: DeepDiveDiagnosticSummary | null = props.deepDiveDiagnostics ?? null;
  const workspaceComponents = (Array.isArray(workspaceExecution?.components)
    ? [...workspaceExecution.components]
    : []
  ).sort((left, right) => {
    const priorityDelta = Number(left.priority ?? 0) - Number(right.priority ?? 0);
    if (priorityDelta !== 0) return priorityDelta;
    return String(left.component ?? "").localeCompare(String(right.component ?? ""));
  });
  const workspaceCurrentComponents = (workspaceExecution?.currentComponents ?? [])
    .map((component) => workspaceExecutionComponentLabel(component))
    .join(", ");
  const workspaceWarningCount = Number(
    workspaceExecution?.progress.completedWithWarnings
      ?? workspaceExecution?.warningComponents?.length
      ?? 0,
  );
  const workspaceFailedCount = Number(
    workspaceExecution?.progress.failed
      ?? workspaceExecution?.failedComponents?.length
      ?? 0,
  );
  const pipelineStatus = diagnostics?.status
    ?? workspaceExecutionDiagnosticStatus(props.snapshot);

  const ragMongoBlocks = firstFiniteNumber(
    props.ragStats?.mongoBlocks,
    props.ragStats?.mongoChunks
  );
  const ragSyncedBlocks = firstFiniteNumber(
    props.ragStats?.vespaSyncedBlocks,
    props.ragStats?.vespaSyncedChunks
  );
  const ragFailedBlocks = firstFiniteNumber(
    props.ragStats?.vespaFailedBlocks,
    props.ragStats?.vespaFailedChunks
  );
  const ragPendingBlocks = firstFiniteNumber(
    props.ragStats?.vespaPendingBlocks,
    props.ragStats?.vespaPendingChunks
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Panel
        title="Stato operativo MEPA AI"
        icon={statusIcon(pipelineActive ? "WARNING" : enterprise?.status)}
        className="xl:col-span-2"
      >
        {enterprise ? (
          <div className="space-y-4">
            <div className={`rounded-3xl border p-4 ${diagnosticStatusClass(pipelineActive ? "WARNING" : enterprise.status)}`}>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em]">
                    Centro controllo operativo
                  </p>
                  <p className="mt-1 text-lg font-bold">{pipelineActive ? "Elaborazione in corso" : operationalTitle(enterprise.status)}</p>
                  <p className="mt-1 text-sm leading-6">
                    Controllo runtime, RAG, degraded mode e coerenza della pipeline per questa gara.
                  </p>
                  <p className="mt-1 text-xs">Verifica effettuata: {formatMaybeDate(enterprise.generatedAt)}</p>
                  {pipelineActive ? <p className="mt-1 text-xs">Gli artefatti possono essere temporaneamente non allineati. La verifica verrà aggiornata al termine dell'elaborazione.</p> : null}
                </div>
                <span className="w-fit rounded-full nex-op-panel-surface nex-op-text px-3 py-1 text-xs font-black uppercase tracking-[0.12em]">
                  {pipelineActive ? "IN ELABORAZIONE" : enterprise.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4 xl:grid-cols-6">
              <InfoMini
                label="Avvisi"
                value={String(
                  enterpriseCriteria.filter((item: any) => item.status === "WARNING").length
                )}
              />
              <InfoMini
                label="Blocker"
                value={String(
                  enterpriseCriteria.filter((item: any) => item.status === "FAIL").length
                )}
              />
              <InfoMini
                label="RAG sync"
                value={formatPercent(enterprise.consistency?.ragSyncCoveragePct)}
              />
              <InfoMini
                label="Job duplicati"
                value={String(enterprise.consistency?.duplicateRunningAnalysisJobs ?? 0)}
              />
              <InfoMini
                label="Run duplicati"
                value={String(enterprise.consistency?.duplicateRunningAgentRuns ?? 0)}
              />
              <InfoMini
                label="Snapshot"
                value={
                  enterprise.consistency?.staleDecision || enterprise.consistency?.staleDossier
                    ? "Da aggiornare"
                    : "Coerente"
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <div
                className={`rounded-2xl border p-3 text-xs ${runtimeCardClass(enterprise.runtime?.mongo?.status)}`}
              >
                <p className="font-black uppercase tracking-[0.12em]">MongoDB</p>
                <p className="mt-1 text-sm font-bold">{enterprise.runtime?.mongo?.status ?? "—"}</p>
                <p className="mt-1 leading-5">
                  {enterprise.runtime?.mongo?.message ?? "—"}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 text-xs ${runtimeCardClass(enterprise.runtime?.vespa?.status)}`}
              >
                <p className="font-black uppercase tracking-[0.12em]">Vespa</p>
                <p className="mt-1 text-sm font-bold">{enterprise.runtime?.vespa?.status ?? "—"}</p>
                <p className="mt-1 leading-5">
                  {enterprise.runtime?.vespa?.message ?? "—"}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 text-xs ${runtimeCardClass(enterprise.runtime?.embeddings?.status)}`}
              >
                <p className="font-black uppercase tracking-[0.12em]">Embeddings</p>
                <p className="mt-1 text-sm font-bold">
                  {enterprise.runtime?.embeddings?.status ?? "—"}
                </p>
                <p className="mt-1 leading-5">
                  {enterprise.runtime?.embeddings?.provider ?? "—"} ·{" "}
                  {enterprise.runtime?.embeddings?.model ?? "—"}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 text-xs ${runtimeCardClass(enterprise.runtime?.parser?.status)}`}
              >
                <p className="font-black uppercase tracking-[0.12em]">Parser</p>
                <p className="mt-1 text-sm font-bold">
                  {enterprise.runtime?.parser?.status ?? "—"}
                </p>
                <p className="mt-1 leading-5">
                  {enterprise.runtime?.parser?.message ?? "—"}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 text-xs ${runtimeCardClass(enterprise.runtime?.rabbitmq?.status)}`}
              >
                <p className="font-black uppercase tracking-[0.12em]">RabbitMQ</p>
                <p className="mt-1 text-sm font-bold">
                  {enterprise.runtime?.rabbitmq?.status ?? "—"}
                </p>
                <p className="mt-1 leading-5">
                  {enterprise.runtime?.rabbitmq?.message ?? "—"}
                </p>
              </div>
            </div>

            {enterprise.degradedMode?.active ? (
              <div className="rounded-3xl border nex-op-status-warning p-4 text-xs">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-black uppercase tracking-[0.12em]">
                      Degraded mode
                    </p>
                    <p className="mt-1 text-sm font-bold">Servizi degradati governati</p>
                    <p className="mt-1 leading-5">
                      Il sistema resta leggibile, ma alcuni servizi esterni richiedono fallback,
                      retry o intervento operativo.
                    </p>
                  </div>
                  <span className="w-fit rounded-full nex-op-panel-surface nex-op-text px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em]">
                    {enterprise.degradedMode.policy}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                  {enterprise.degradedMode.services.slice(0, 4).map((service: any) => (
                    <div
                      key={service.service}
                      className={`rounded-2xl border p-3 ${runtimeCardClass(service.status)}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold">{service.service}</p>
                        <span className="shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black">
                          {service.status}
                        </span>
                      </div>
                      <p className="mt-1 leading-5">{service.message}</p>
                      <p className="mt-2 leading-5">
                        Impatto: {service.operationalImpact}
                      </p>
                      <p className="mt-1 leading-5 font-semibold">
                        Azione: {service.recommendedAction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="rounded-3xl border nex-op-border nex-op-panel-surface p-4">
                <p className="text-sm font-bold nex-op-text">
                  Elementi da attenzionare
                </p>
                <div className="mt-3 space-y-2">
                  {enterpriseAttentionCriteria.length ? (
                    enterpriseAttentionCriteria.map((item: any) => (
                      <div
                        key={item.code}
                        className={`rounded-2xl border p-3 text-xs ${diagnosticStatusClass(item.status)}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold">{item.label}</p>
                          <span className="shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black">
                            {item.status}
                          </span>
                        </div>
                        <p className="mt-1 leading-5">{item.actual}</p>
                        {item.nextAction ? (
                          <p className="mt-2 leading-5 font-semibold">
                            Azione: {item.nextAction}
                          </p>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <EmptyState text="Nessuna anomalia operativa rilevata." />
                  )}
                </div>
              </div>

              <div className="rounded-3xl border nex-op-border nex-op-panel-surface p-4 text-xs">
                <p className="text-sm font-bold nex-op-text">
                  Coerenza gara
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <InfoMini
                    label="Analysis job"
                    value={enterprise.consistency?.latestAnalysisJobStatus ?? "—"}
                  />
                  <InfoMini
                    label="Agent run"
                    value={enterprise.consistency?.latestAgentRunStatus ?? "—"}
                  />
                  <InfoMini
                    label="Doc blocks"
                    value={String(enterprise.consistency?.documentBlocks ?? "—")}
                  />
                  <InfoMini
                    label="Pending Vespa"
                    value={String(enterprise.consistency?.vespaPendingBlocks ?? "—")}
                  />
                  <InfoMini
                    label="Failed Vespa"
                    value={String(enterprise.consistency?.vespaFailedBlocks ?? "—")}
                  />
                  <InfoMini label="RAG" value={enterprise.consistency?.ragSyncStatus ?? "—"} />
                </div>
                {enterprise.nextActions?.length ? (
                  <div className="mt-4 rounded-2xl nex-op-status-info p-3 leading-5">
                    <p className="mb-2 font-bold">Azioni consigliate</p>
                    {enterprise.nextActions.slice(0, 4).map((action: string, index: number) => (
                      <p key={index}>• {action}</p>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState text={props.observabilityReadError
            ? "Verifica operativa non riuscita. Premi Aggiorna diagnostica per riprovare."
            : pipelineActive
              ? "Pipeline in elaborazione. La verifica operativa verrà aggiornata al termine."
              : "Aggiornamento dello stato operativo per la revisione corrente della gara…"} />
        )}
      </Panel>

      <Panel
        title="Diagnostica pipeline AI"
        icon={statusIcon(pipelineStatus)}
        className="xl:col-span-2"
      >
        {workspaceExecution || diagnostics ? (
          <div className="space-y-4">
            <div
              className="rounded-3xl border nex-op-border nex-op-panel-surface p-4"
              data-testid="mepa-observability-workspace-execution"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">
                    Workspace execution
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold nex-op-text">
                      {workspaceExecutionStatusLabel(
                        workspaceExecution?.status
                          ?? props.snapshot?.statusSummary?.analysisStatus
                          ?? diagnostics?.latestAnalysisJob?.status,
                      )}
                    </p>
                    {workspaceExecution?.status ? (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.08em] ${
                          workspaceExecution?.status === "FAILED"
                            ? diagnosticStatusClass("FAIL")
                            : workspaceExecution?.consumerReady
                              ? diagnosticStatusClass(workspaceExecution.status === "READY" ? "PASS" : "WARNING")
                              : diagnosticStatusClass("WARNING")
                        }`}
                      >
                        {workspaceExecution.status}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs leading-5 nex-op-secondary">
                    Il DAG a componenti è il riferimento canonico per lo stato complessivo della gara.
                    La traccia agentica resta disponibile sotto come dettaglio tecnico.
                  </p>
                  {workspaceExecution?.reasonCodes?.includes("WORKSPACE_TEMPORAL_REVIEW_DEPENDENT_ARTIFACTS_REQUIRE_REFRESH") ? (
                    <p className="mt-2 text-xs nex-op-warning">Timeline aggiornata manualmente. Nessun agent in elaborazione. Gli artefatti AI precedenti non sono più allineati: per aggiornarli, riparti da Analisi agentica in modalità a cascata.</p>
                  ) : null}
                </div>
                <div className="shrink-0 text-left lg:text-right">
                  <p className="text-2xl font-black nex-op-text">
                    {workspaceProgress.percent}%
                  </p>
                  <p className="text-xs font-semibold nex-op-secondary">
                    {workspaceProgress.completed}/{workspaceProgress.total || 0} componenti completati
                  </p>
                </div>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full nex-op-progress-track">
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    workspaceExecution?.status === "FAILED"
                      ? "nex-op-status-bar-danger"
                      : workspaceExecution?.consumerReady
                        ? "nex-op-status-bar-success"
                        : "nex-op-status-bar-info"
                  }`}
                  style={{ width: `${workspaceProgress.percent}%` }}
                  role="progressbar"
                  aria-label="Avanzamento componenti workspace"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={workspaceProgress.percent}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs md:grid-cols-3 xl:grid-cols-6">
                <InfoMini
                  label="Stato workspace"
                  value={workspaceExecutionStatusLabel(
                    workspaceExecution?.status
                      ?? props.snapshot?.statusSummary?.analysisStatus
                      ?? diagnostics?.latestAnalysisJob?.status,
                  )}
                />
                <InfoMini
                  label="Componenti"
                  value={`${workspaceProgress.completed}/${workspaceProgress.total || 0}`}
                />
                <InfoMini label="Avanzamento" value={`${workspaceProgress.percent}%`} />
                <InfoMini
                  label="Fase corrente"
                  value={workspaceExecutionPhaseLabel(
                    workspaceExecution?.currentPhase
                      ?? props.snapshot?.statusSummary?.runningStep
                      ?? props.snapshot?.statusSummary?.failedStep,
                  )}
                />
                <InfoMini label="Con avvisi" value={String(workspaceWarningCount)} />
                <InfoMini label="Falliti" value={String(workspaceFailedCount)} />
              </div>

              {workspaceCurrentComponents ? (
                <p className="mt-3 text-xs nex-op-secondary">
                  <span className="font-bold nex-op-text">In esecuzione:</span>{" "}
                  {workspaceCurrentComponents}
                </p>
              ) : null}
            </div>

            {workspaceComponents.length ? (
              <div className="rounded-3xl border nex-op-border nex-op-panel-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold nex-op-text">
                      Stato componenti
                    </p>
                    <p className="mt-1 text-xs nex-op-secondary">
                      {workspaceComponents.length} componenti dal read model durevole, ordinati per priorità di esecuzione.
                    </p>
                  </div>
                  <span className="rounded-full nex-op-panel-subtle px-3 py-1 text-[10px] font-black uppercase tracking-[0.08em] nex-op-secondary">
                    {workspaceExecution?.executionOwner ?? "COMPONENT_DAG"}
                  </span>
                </div>
                {props.isDev && workspaceExecution?.executionId && props.selectedTender?._id ? (
                  <ComponentRestartPanel
                    key={`${props.selectedTender._id}:${workspaceExecution.executionId}:${workspaceExecution.workspaceRevision}`}
                    tenderId={String(props.selectedTender._id)}
                    execution={workspaceExecution}
                    onAccepted={() => { props.onRefresh?.(); }}
                  />
                ) : null}
                <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                  {workspaceComponents.map((component: MepaWorkspaceExecutionComponent) => {
                    const isCurrent = workspaceExecution?.currentComponents?.includes(component.component);
                    return (
                      <div
                        key={component.component}
                        className={`rounded-2xl border p-3 text-xs ${workspaceComponentStatusClass(component.status)} ${
                          isCurrent ? "ring-2 nex-op-status-ring-info" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-bold">
                              {workspaceExecutionComponentLabel(component.component)}
                            </p>
                            <p className="mt-1 truncate">{component.component}</p>
                          </div>
                          <span className="shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black">
                            {workspaceExecutionComponentStatusLabel(component.status)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                          <span>Tentativi: {component.attempts}/{component.maxAttempts}</span>
                          {component.updatedAt ? <span>Agg.: {formatMaybeDate(component.updatedAt)}</span> : null}
                        </div>
                        {component.component === "DEEP_DIVE_ASSESSMENT" && component.status === "COMPLETED_WITH_WARNINGS" ? (
                          <details className="mt-3 border-t nex-op-border pt-2">
                            <summary className="cursor-pointer font-semibold">Motivi degli avvisi</summary>
                            {deepDive ? (
                              <div className="mt-2 space-y-2 break-words">
                                <p>Assessment: {deepDive.status}</p>
                                <p>Tecnico: {deepDive.technicalAssessment.status} · {deepDive.technicalAssessment.summary.reviewRequired}/{deepDive.technicalAssessment.summary.total} da verificare</p>
                                <p>SLA/KPI: {deepDive.slaKpiAssessment.status} · {deepDive.slaKpiAssessment.summary.reviewRequired}/{deepDive.slaKpiAssessment.summary.total} da verificare</p>
                                {deepDive.openGaps.map(gap => <p key={`${gap.area}:${gap.code}`}>{gap.code} · {gap.count}</p>)}
                                {Array.from(new Set([...(deepDive.validity.reasonCodes ?? []), ...(deepDive.slaKpiAssessment.coverage?.reasonCodes ?? [])])).map(code => <p key={code} className="">{code}</p>)}
                                <p className="">Generato: {formatMaybeDate(deepDive.generatedAt)}</p>
                              </div>
                            ) : <p className="mt-2">Dettaglio corrente non disponibile. Aggiorna diagnostica dopo il completamento della pipeline.</p>}
                          </details>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : workspaceExecution ? (
              <div className="rounded-2xl border nex-op-border nex-op-panel-subtle p-3 text-xs nex-op-secondary">
                Il workspace execution è disponibile, ma il backend non ha restituito il dettaglio dei componenti.
              </div>
            ) : null}

            {diagnostics ? (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
                  <InfoMini
                    label="Document blocks"
                    value={String(diagnostics.documents?.chunks ?? "—")}
                  />
                  <InfoMini
                    label="Items"
                    value={String(diagnostics.products?.extractedItemsTotal ?? "—")}
                  />
                  <InfoMini
                    label="Media step agentico"
                    value={formatDuration(diagnostics.agentPipeline?.averageStepDurationMs)}
                  />
                  <InfoMini label="Avvisi diagnostici" value={String(diagnosticAttentionCriteria.length)} />
                </div>

                {diagnosticAttentionCriteria.length ? (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {diagnosticAttentionCriteria.map((item: any) => (
                      <div
                        key={item.key}
                        className={`rounded-2xl border p-3 text-xs ${diagnosticStatusClass(item.status)}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold">{item.label}</p>
                          <span className="shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black">
                            {item.status}
                          </span>
                        </div>
                        <p className="mt-1 leading-5">{item.actual}</p>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border nex-op-border nex-op-panel-surface p-4 text-xs">
                  <div>
                    <p className="text-sm font-bold nex-op-text">
                      Traccia agentica
                    </p>
                    <p className="mt-1 nex-op-secondary">
                      Dettaglio tecnico di {diagnosticSteps.length || diagnostics.agentPipeline?.totalExpected || 0} step agentici.
                      Non rappresenta l’avanzamento complessivo del workspace, governato dal DAG componenti sopra.
                    </p>
                  </div>
                  <FDButton
                    radius="xl"
                    variant="outline"
                    color="neutral"
                    size="sm"
                    onClick={() => setShowPipelineDetails((value) => !value)}
                  >
                    {showPipelineDetails ? "Nascondi trace" : "Mostra trace"}
                  </FDButton>
                </div>

                {showPipelineDetails ? (
                  <div className="rounded-3xl border nex-op-border nex-op-panel-surface p-4">
                    <p className="text-sm font-bold nex-op-text">
                      Trace agenti
                    </p>
                    <div className="mt-3 max-h-[420px] space-y-2 overflow-auto pr-1">
                      {diagnosticSteps.length ? (
                        diagnosticSteps.map((step: any) => (
                          <div
                            key={step.role}
                            className={`rounded-2xl border p-3 text-xs ${diagnosticStatusClass(step.status === "COMPLETED" ? "PASS" : step.status === "FAILED" || step.status === "MISSING" ? "FAIL" : "WARNING")}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold">{step.role}</p>
                              <span className="shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black">
                                {step.status}
                              </span>
                            </div>
                            <p className="mt-1">
                              Durata: {formatDuration(step.durationMs)} · modello: {step.model ?? "—"}
                            </p>
                            {step.error?.message ? (
                              <p className="mt-2 break-words nex-op-danger">
                                {step.error.message}
                              </p>
                            ) : null}
                          </div>
                        ))
                      ) : (
                        <EmptyState text="Nessuna traccia agentica disponibile per questa gara." />
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-2xl border nex-op-border nex-op-panel-subtle p-3 text-xs nex-op-secondary">
                Il dettaglio diagnostico tecnico non è ancora stato caricato. Lo stato componenti sopra resta aggiornato dal workspace realtime.
              </div>
            )}
          </div>
        ) : (
          <EmptyState text="Stato workspace non ancora disponibile. Premi Aggiorna diagnostica per caricare anche i controlli tecnici della pipeline." />
        )}
      </Panel>

      <Panel
        title="Corpus documentale"
        icon={<FiFileText className="nex-op-info" />}
        className="xl:col-span-2"
      >
        <p className="text-sm leading-6 nex-op-secondary">
          Metriche tecniche del corpus governato e dell&apos;archivio workspace. Questi indicatori sono mantenuti in Osservabilità per non appesantire la gestione documentale degli utenti.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs md:grid-cols-3 xl:grid-cols-6">
          <InfoMini label="Corpus AI" value={String(documentSummary?.total ?? "—")} />
          <InfoMini label="Elaborati" value={String(documentSummary?.processed ?? "—")} />
          <InfoMini label="In modifica" value={documentSummary ? String(documentChanges) : "—"} />
          <InfoMini label="Workspace" value={String(documentSummary?.workspace?.total ?? "—")} />
          <InfoMini label="Errori corpus" value={String(documentSummary?.failed ?? "—")} />
          <InfoMini label="Chunk RAG" value={String(documentSummary?.chunks ?? "—")} />
        </div>
      </Panel>

      <Panel
        title="Azioni RAG / Vespa documentale"
        icon={<FiRefreshCw className="nex-op-panel-success-text" />}
      >
        <div className="mb-4 flex justify-end">
          <FDButton
            variant="outline"
            color="neutral"
            radius="xl"
            onClick={props.onLoadObservability}
            disabled={props.loading === "observability"}
            size="sm"
          >
            <span className="font-semibold">Aggiorna diagnostica</span>
          </FDButton>
        </div>
        <p className="text-sm nex-op-secondary">{props.vespaStatus}</p>
        <p className="mt-1 text-sm nex-op-secondary">{props.embeddingStatus}</p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs md:grid-cols-3">
          <InfoMini label="Documenti" value={String(props.ragStats?.mongoDocuments ?? "—")} />
          <InfoMini label="Mongo" value={String(ragMongoBlocks ?? "—")} />
          <InfoMini label="Vespa" value={String(props.ragStats?.vespaTotalCount ?? "—")} />
          <InfoMini label="Sync OK" value={String(ragSyncedBlocks ?? "—")} />
          <InfoMini label="Sync KO" value={String(ragFailedBlocks ?? "—")} />
          <InfoMini label="Pending" value={String(ragPendingBlocks ?? "—")} />
        </div>
        {props.isDev ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <FDButton
              variant="outline"
              color="neutral"
              radius="xl"
              onClick={props.onSyncTenderVespa}
              disabled={props.loading === "vespa-sync"}
              size="sm"
            >
              Sync diretto chunk gara
            </FDButton>
          </div>
        ) : null}
        {Number(ragFailedBlocks ?? 0) > 0 || Number(ragPendingBlocks ?? 0) > 0 ? (
          <div className="mt-4 rounded-2xl nex-op-status-warning p-3 text-xs leading-5">
            Alcuni blocchi risultano non sincronizzati con Vespa. {props.isDev ? "Usa il sync diretto dopo aver verificato endpoint, schema e dimensione embedding." : "Contatta un utente abilitato alla manutenzione tecnica."}
          </div>
        ) : null}
      </Panel>

      <Panel title="RAG catalogo prodotti" icon={<FiTarget className="nex-op-info" />}>
        <div className="rounded-2xl nex-op-status-info p-3 text-xs">
          <p className="font-semibold">Control plane Vespa products-first</p>
          <p className="mt-1 leading-5">
            Il service-ai governa feed, policy e job verso Vespa. Le routine import verranno
            collegate tramite eventi/sync, senza duplicare logiche Vespa nei servizi routine.
          </p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
          <InfoMini label="Products Mongo" value={String(coverage?.mongoProducts ?? "—")} />
          <InfoMini label="Products Vespa" value={String(coverage?.vespaProducts ?? "—")} />
          <InfoMini label="Icecat Mongo" value={String(coverage?.mongoIcecats ?? "—")} />
          <InfoMini label="Icecat Vespa" value={String(coverage?.vespaIcecats ?? "—")} />
        </div>
        {props.isDev ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <FDButton
              radius="xl"
              variant="solid"
              color="primary"
              size="sm"
              onClick={() => props.onBootstrapProductRag?.("PRODUCTS_FIRST")}
              disabled={props.loading === "product-rag-bootstrap"}
            >
              Bootstrap products
            </FDButton>

            <FDButton
              radius="xl"
              variant="outline"
              color="neutral"
              size="sm"
              onClick={() => props.onBootstrapProductRag?.("FOCELDA_ONLY")}
              disabled={props.loading === "product-rag-bootstrap"}
            >
              Solo Focelda
            </FDButton>

            <FDButton
              radius="xl"
              variant="outline"
              color="neutral"
              size="sm"
              onClick={props.onRunNextProductIndexJobs}
              disabled={props.loading === "product-rag-run-next"}
            >
              Run next job
            </FDButton>
          </div>
        ) : null}
        {recommendedActions.length > 0 && (
          <div className="mt-4 rounded-2xl nex-op-status-warning p-3 text-xs">
            {recommendedActions.slice(0, 4).map((action: string, index: number) => (
              <p key={index}>• {action}</p>
            ))}
          </div>
        )}
        <div className="mt-4 max-h-[220px] overflow-auto rounded-2xl border nex-op-border">
          {latestJobs.length ? (
            latestJobs.map((job: any) => (
              <div
                key={job._id}
                className="border-b nex-op-border p-3 text-xs last:border-b-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {job.source} · {job.status}
                  </p>
                  <span>{Math.round(Number(job.progress ?? 0))}%</span>
                </div>
                <p className="mt-1 nex-op-secondary">
                  fed {job.counters?.fed ?? 0} · failed {job.counters?.failed ?? 0} · batch{" "}
                  {job.input?.batchSize ?? "—"}
                </p>
              </div>
            ))
          ) : (
            <EmptyState text="Nessun job di indicizzazione prodotti ancora creato." />
          )}
        </div>
      </Panel>

      <Panel
        title="Profilo aziendale usato dagli agenti"
        icon={<FiBriefcase className="nex-op-profile-evolution-text" />}
      >
        {companyContextSummary ? (
          <div className="space-y-4">
            <div className="rounded-2xl nex-op-status-evolution p-3 text-xs leading-5">
              Questo è un dato tecnico di osservabilità: indica quale versione del fascicolo
              aziendale è stata passata agli agenti AI durante il run. Il fascicolo operativo
              consultabile dall'utente resta nella tab Adempimenti.
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <InfoMini label="Azienda" value={String(companyContextSummary.companyName)} />
              <InfoMini
                label="Versione profilo"
                value={String(companyContextSummary.profileVersion)}
              />
              <InfoMini label="Stato" value={String(companyContextSummary.status)} />
              <InfoMini label="RAG usato" value={String(companyContextSummary.usedRag)} />
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <InfoMini label="Blocchi passati" value={String(companyContextSummary.blockCount)} />
              <InfoMini label="Provider" value={String(companyContextSummary.providers)} />
              <InfoMini label="Fonte" value={String(companyContextSummary.source)} />
              <InfoMini label="Generato" value={String(companyContextSummary.generatedAt)} />
            </div>

            {companyContextSummary.warnings.length ? (
              <div className="rounded-2xl border nex-op-status-warning p-3 text-xs leading-5">
                <p className="mb-1 font-bold">Avvisi del profilo usato dagli agenti</p>
                {companyContextSummary.warnings
                  .slice(0, 4)
                  .map((warning: string, index: number) => (
                    <p key={`${index}-${warning.slice(0, 24)}`}>• {warning}</p>
                  ))}
              </div>
            ) : null}

            {companyContextSummary.blocks.length ? (
              <div className="rounded-2xl border nex-op-border nex-op-panel-surface p-3 text-xs">
                <p className="mb-2 font-bold nex-op-text">
                  Blocchi informativi inviati agli agenti
                </p>
                <div className="space-y-2">
                  {companyContextSummary.blocks.map((block: any, index: number) => (
                    <div
                      key={`${block.key}-${index}`}
                      className="rounded-xl nex-op-panel-subtle p-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-semibold nex-op-text">
                          {block.title}
                        </p>
                        <span className="rounded-full nex-op-panel-surface px-2 py-0.5 text-[10px] font-bold nex-op-secondary">
                          {block.provider}
                        </span>
                      </div>
                      <p className="mt-1 nex-op-secondary">{block.section}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {companyContextSummary.promptBudget ? (
              <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
                <InfoMini
                  label="Max blocchi"
                  value={String(companyContextSummary.promptBudget.maxBlocks ?? "—")}
                />
                <InfoMini
                  label="Blocchi usati"
                  value={String(companyContextSummary.promptBudget.actualBlocks ?? "—")}
                />
                <InfoMini
                  label="Max caratteri"
                  value={String(companyContextSummary.promptBudget.maxTotalChars ?? "—")}
                />
                <InfoMini
                  label="Caratteri usati"
                  value={String(companyContextSummary.promptBudget.actualChars ?? "—")}
                />
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <FDButton
                radius="xl"
                variant="outline"
                color="neutral"
                size="sm"
                onClick={handleCopyCompanyContextRaw}
              >
                <FiCopy />
                Copia JSON tecnico
              </FDButton>
              <FDButton
                radius="xl"
                variant="outline"
                color="neutral"
                size="sm"
                onClick={handleDownloadCompanyContextRaw}
              >
                <FiDownload />
                Scarica JSON
              </FDButton>
              <FDButton
                radius="xl"
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setShowCompanyContextRaw((value) => !value)}
              >
                {showCompanyContextRaw ? "Nascondi JSON" : "Mostra JSON tecnico"}
              </FDButton>
            </div>

            {showCompanyContextRaw ? (
              <pre className="max-h-[320px] overflow-auto rounded-2xl nex-op-panel-subtle p-4 text-xs nex-op-text">
                {rawCompanyContextPreview}
              </pre>
            ) : null}
          </div>
        ) : (
          <EmptyState text="Nessun profilo aziendale agentico disponibile nell'ultimo run." />
        )}
      </Panel>

      <Panel title="Agent run" icon={<FiTarget className="nex-op-profile-evolution-text" />}>
        {agentRunSummary ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <InfoMini label="Stato" value={String(agentRunSummary.status ?? "—")} />
              <InfoMini label="Agente" value={String(agentRunSummary.agent ?? "—")} />
              <InfoMini label="Modello" value={String(agentRunSummary.model ?? "—")} />
              <InfoMini label="Errori" value={String(agentRunSummary.counters.errors ?? 0)} />
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <InfoMini label="Documenti" value={String(agentRunSummary.counters.documents)} />
              <InfoMini label="Chunk" value={String(agentRunSummary.counters.chunks)} />
              <InfoMini label="Items" value={String(agentRunSummary.counters.extractedItems)} />
              <InfoMini label="Aggiornato" value={agentRunSummary.updatedAt} />
            </div>
            {agentRunSummary.sampleErrors.length ? (
              <div className="rounded-2xl nex-op-status-danger p-3 text-xs">
                {agentRunSummary.sampleErrors.map((error: string, index: number) => (
                  <p key={`${index}-${error.slice(0, 24)}`} className="break-words">
                    • {error}
                  </p>
                ))}
              </div>
            ) : null}
            <div className="rounded-2xl nex-op-status-evolution p-3 text-xs leading-5">
              Il payload esportato è il JSON completo dell'ultimo Agent run disponibile per questa
              gara: puoi copiarlo e incollarlo direttamente in chat/debug ticket oppure scaricarlo
              come file.
            </div>

            <div className="flex flex-wrap gap-2">
              <FDButton
                radius="xl"
                variant="solid"
                color="primary"
                size="sm"
                onClick={handleCopyAgentRunRaw}
              >
                <FiCopy />
                Copia payload raw
              </FDButton>
              <FDButton
                radius="xl"
                variant="outline"
                color="neutral"
                size="sm"
                onClick={handleDownloadAgentRunRaw}
              >
                <FiDownload />
                Scarica JSON
              </FDButton>
              <FDButton
                radius="xl"
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setShowRawAgentRun((value) => !value)}
              >
                {showRawAgentRun ? "Nascondi anteprima" : "Mostra anteprima"}
              </FDButton>
            </div>

            {showRawAgentRun ? (
              <pre className="max-h-[360px] overflow-auto rounded-2xl nex-op-panel-subtle p-4 text-xs nex-op-text">
                {rawAgentRunPreview}
              </pre>
            ) : null}
          </div>
        ) : (
          <EmptyState text="Nessun agent run disponibile per questa gara." />
        )}
      </Panel>
    </div>
  );
});
