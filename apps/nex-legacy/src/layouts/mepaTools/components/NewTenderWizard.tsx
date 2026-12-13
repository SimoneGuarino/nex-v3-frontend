import { DragEvent, MutableRefObject, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiActivity, FiAlertTriangle, FiCheckCircle, FiCpu, FiFileText, FiInfo, FiRefreshCw, FiShield, FiStar, FiUploadCloud, FiZap } from "react-icons/fi";
import { FDBackdrop } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { SidePanelShell } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import { createMepaTenderDraft, finalizeMepaTenderWorkspace, runMepaTenderFormPrefillAgent, uploadMepaTenderDocuments } from "../fetchData/mepaAi";
import { MepaTenderPrefill } from "../types";
import { splitValidTenderDocumentFiles, TENDER_DOCUMENT_ACCEPT } from "../utils/tenderDocumentFiles";
import { waitForMepaDocumentIngestionReady } from "../realtime/mepaRealtime";
import { isTenderWizardDocumentSelectionLocked } from "./newTenderWizardDocumentLock";
import {
    assessWizardPrefill,
    canFinalizeWizard,
    datetimeLocalInputValue,
    italianTenderDeadline,
    normalizeTenderLocalDateTime,
    WIZARD_FIELD_LABELS,
    WIZARD_PROCEDURE_TYPES,
    wizardFieldEvidenceStatus,
    verifiedWizardPrefillCoverage,
    type WizardMetadataKey,
} from "./newTenderWizardPrefillPolicy";

type Props = {
    open: boolean;
    onClose: () => void;
    abortController: MutableRefObject<AbortController | null>;
    onCreated?: (tender: any) => void;
};

/**
 * Local editable form used only by the wizard.
 *
 * The persistent source of truth remains the service-ai workspace created at
 * the end of the flow. Keeping this state local avoids mutating a real tender
 * until the user has reviewed the AI prefill and explicitly finalizes the
 * workspace. This is important for rollback and for avoiding partially-created
 * business objects when the upload/prefill phase fails.
 */
type FormState = {
    title: string;
    ente: string;
    cig: string;
    cup: string;
    rdo: string;
    isAccordoQuadro: boolean;
    accordoQuadro: string;
    deadlineAt: string;
    procedureType: string;
};

/**
 * Deterministic empty state for the wizard.
 *
 * The object is intentionally module-scoped and immutable by convention: every
 * reset should reuse this value so the wizard always starts from the same
 * predictable baseline.
 */
const emptyForm: FormState = {
    title: "",
    ente: "",
    cig: "",
    cup: "",
    rdo: "",
    isAccordoQuadro: false,
    accordoQuadro: "",
    deadlineAt: "",
    procedureType: "",
};

/**
 * Adapts the FORM_PREFILL_AGENT response to the editable React form model.
 *
 * The agent output is treated as a proposal, never as final truth. Nullable or
 * missing values are normalized to empty strings so every input remains
 * controlled and React never switches between controlled/uncontrolled mode.
 */
function applyPrefill(prefill: MepaTenderPrefill): FormState {
    return {
        title: prefill.title ?? "",
        ente: prefill.ente ?? "",
        cig: prefill.cig ?? "",
        cup: prefill.cup ?? "",
        rdo: prefill.rdo ?? "",
        isAccordoQuadro: Boolean(prefill.isAccordoQuadro),
        accordoQuadro: prefill.accordoQuadro ?? "",
        deadlineAt: prefill.deadlineAt ?? "",
        procedureType: prefill.procedureType ?? "",
    };
}

/**
 * Converts a browser File into Base64 for the current service-ai contract.
 *
 * The conversion chunks the Uint8Array before calling String.fromCharCode.
 * Passing a large array all at once can overflow the call stack on some
 * browsers and low-memory clients. This keeps the current API compatible while
 * limiting client-side risk until the backend moves to multipart/form-data or
 * signed object uploads.
 */
async function fileToBase64(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

/**
 * Builds a stable, URL/log-safe document id from tender id, index and file name.
 *
 * The filename is user-controlled input, therefore every unsafe character is
 * replaced before the id is sent to service-ai or shown in diagnostics.
 */
function safeDocumentId(tenderId: string, index: number, file: File): string {
    return `${tenderId}-${index}-${file.name}`.replace(/[^a-z0-9._-]/gi, "_");
}

/**
 * Drawer-style wizard used to create a new MEPA workspace.
 *
 * Architectural note:
 * this component owns only the short-lived creation flow. Once the workspace is
 * finalized, long-running analysis, polling, documents and products are handled
 * by the page-level controllers. Keeping this boundary small prevents the
 * wizard from becoming another long-lived domain container.
 */

const stepItems = [
    { id: 1, label: "Documenti", description: "Upload gara" },
    { id: 2, label: "AI Prefill", description: "Dati estratti" },
    { id: 3, label: "Workspace", description: "Orchestratore" },
] as const;

const inputFields: Array<[Exclude<keyof FormState, "isAccordoQuadro">, string, string]> = [
    ["title", "Titolo gara", "Es. Fornitura apparati e servizi ICT"],
    ["ente", "Ente / Stazione appaltante", "Es. Comune / Università / Azienda pubblica"],
    ["cig", "CIG", "Codice identificativo gara"],
    ["cup", "CUP", "Codice unico progetto"],
    ["rdo", "RDO (facoltativo)", "Numero RdO, se presente nei documenti"],
    ["accordoQuadro", "Riferimento accordo quadro", "Numero o riferimento, se presente"],
    ["deadlineAt", "Scadenza", "Data e ora termine presentazione"],
];

type PrefillUiTone = "success" | "partial" | "warning";

type PrefillUiState = {
    tone: PrefillUiTone;
    title: string;
    description: string;
    icon: typeof FiCheckCircle;
    className: string;
    iconClassName: string;
    missingLabels: string[];
    reviewLabels: string[];
    optionalAbsentLabels: string[];
    missing: WizardMetadataKey[];
    review: WizardMetadataKey[];
    optionalAbsent: WizardMetadataKey[];
};

function resolvePrefillUiState(prefill: MepaTenderPrefill | null, form: FormState): PrefillUiState {
    const policy = assessWizardPrefill(prefill, form);
    const warning = policy.tone !== "success";
    return {
        ...policy,
        icon: warning ? FiInfo : FiCheckCircle,
        className: warning
            ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-100"
            : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/25 dark:text-emerald-100",
        iconClassName: warning
            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-200"
            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200",
        missingLabels: policy.missing.map(field => WIZARD_FIELD_LABELS[field]),
        reviewLabels: policy.review.map(field => WIZARD_FIELD_LABELS[field]),
        optionalAbsentLabels: policy.optionalAbsent.map(field => WIZARD_FIELD_LABELS[field]),
    };
}

function formatFileSize(size: number): string {
    if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function wizardLoadingLabel(loading: string | null): string | null {
    if (loading === "upload") return "Caricamento documenti e creazione job di ingestion...";
    if (loading === "ingestion") return "Parsing, chunking e RAG documentale in corso...";
    if (loading === "prefill") return "FORM_PREFILL_AGENT sta leggendo la gara...";
    if (loading === "finalize") return "Creazione workspace e schedulazione orchestratore...";
    return null;
}

function compactMetric(value: unknown, fallback = "—"): string {
    if (value == null || value === "") return fallback;
    const n = Number(value);
    if (Number.isFinite(n)) return n.toLocaleString("it-IT");
    return String(value);
}

function formatElapsedMs(ms: number): string {
    if (!Number.isFinite(ms) || ms < 0) return "—";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes <= 0) return `${seconds}s`;
    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

function parseTime(value: unknown): number | null {
    if (!value) return null;
    const ts = new Date(String(value)).getTime();
    return Number.isFinite(ts) ? ts : null;
}

function mergeIngestionSnapshots(previous: any | null, incoming: any): any {
    if (!previous) return incoming;
    const previousJob = previous?.job ?? null;
    const incomingJob = incoming?.job ?? null;
    const previousReadiness = previous?.readiness ?? previous?.documentReadiness ?? null;
    const incomingReadiness = incoming?.readiness ?? incoming?.documentReadiness ?? null;
    return {
        ...previous,
        ...incoming,
        job: incomingJob ? { ...(previousJob ?? {}), ...incomingJob } : previousJob,
        readiness: incomingReadiness ? { ...(previousReadiness ?? {}), ...incomingReadiness } : previousReadiness,
        documentReadiness: incomingReadiness ? { ...(previousReadiness ?? {}), ...incomingReadiness } : previous?.documentReadiness,
        stage: incoming?.stage ? { ...(previous?.stage ?? {}), ...incoming.stage } : previous?.stage,
        realtimeReceivedAt: incoming?.realtimeReceivedAt ?? previous?.realtimeReceivedAt,
        realtimeMeta: incoming?.realtimeMeta ?? previous?.realtimeMeta,
        realtimeType: incoming?.realtimeType ?? previous?.realtimeType,
    };
}

function toFiniteNumber(value: unknown, fallback = 0): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function clampPercent(value: number): number {
    return Math.max(0, Math.min(100, value));
}

function progressRatio(partial: unknown, total: unknown): number {
    const denominator = toFiniteNumber(total);
    if (denominator <= 0) return 0;
    return Math.max(0, Math.min(1, toFiniteNumber(partial) / denominator));
}

function deriveIngestionProgressFromSnapshot(input: { status: string; readiness: any; metrics: any; loading: string | null }): number {
    const normalizedStatus = String(input.status ?? "").toUpperCase();
    const processedRatio = progressRatio(input.readiness?.processedDocuments, input.readiness?.activeDocuments ?? input.metrics?.documents);
    const hasBlocks = toFiniteNumber(input.readiness?.blockCount) > 0 || toFiniteNumber(input.metrics?.indexedChunks ?? input.metrics?.vespaIndexedChunks) > 0;

    if (normalizedStatus === "FAILED" || normalizedStatus === "CANCELLED") return 100;
    if (["RAG_READY", "COMPLETED_WITH_WARNINGS"].includes(normalizedStatus) || input.readiness?.ready === true) return 100;
    if (normalizedStatus === "RAG_SYNCING" || normalizedStatus === "RAG_SYNC_IN_PROGRESS") return hasBlocks ? 92 : 86;
    if (normalizedStatus === "BLOCKS_PERSISTED" || normalizedStatus === "DOCUMENT_BLOCKS_READY") return hasBlocks ? 78 : 72;
    if (normalizedStatus === "PARSING" || normalizedStatus === "PARSING_IN_PROGRESS") {
        // The backend job remains in PARSING while Docling processes documents one by one.
        // During that interval the canonical progress is the document readiness read model:
        // processedDocuments/activeDocuments and blockCount are realtime facts, not a client timer.
        return 18 + processedRatio * 48 + (hasBlocks && processedRatio === 0 ? 6 : 0);
    }
    if (normalizedStatus === "UPLOADED" || normalizedStatus === "LOCK_ACQUIRED") return 12;
    if (normalizedStatus === "QUEUED") return 6;
    if (input.loading === "upload") return 5;
    return processedRatio > 0 ? 18 + processedRatio * 48 : 0;
}

function resolveIngestionProgress(snapshot: any, loading: string | null, realtimeConnected: boolean, uiNow: number) {
    const job = snapshot?.job ?? snapshot?.ingestionJob ?? null;
    const readiness = snapshot?.readiness ?? snapshot?.documentReadiness ?? snapshot?.documentReadinessStatus ?? null;
    const stage = snapshot?.stage ?? null;
    const metrics = job?.metrics ?? {};

    const stageStatus = String(stage?.status ?? "").trim();
    const jobStatus = String(job?.status ?? "").trim();
    const readinessStatus = String(readiness?.status ?? "").trim();
    const status = jobStatus || stageStatus || readinessStatus || (loading === "upload" ? "UPLOADING" : "IN_PROGRESS");

    // Server milestone progress is authoritative when it advances, but during PARSING
    // it intentionally stays stable while each document is parsed. The UI derives a
    // secondary progress from realtime readiness counters, so visible updates such as
    // "3 / 5 documenti" and growing blockCount move the bar as well.
    const jobProgress = Number(job?.progress);
    const stageProgress = Number(stage?.progress);
    const serverProgress = Math.max(
        Number.isFinite(jobProgress) ? jobProgress : 0,
        Number.isFinite(stageProgress) ? stageProgress : 0,
        loading === "upload" ? 5 : 0,
    );
    const derivedProgress = deriveIngestionProgressFromSnapshot({ status, readiness, metrics, loading });
    const progress = clampPercent(Math.max(serverProgress, derivedProgress));

    const stageLabel = String(stage?.label ?? "").trim();
    const jobLabel = String(metrics?.currentStepLabel ?? "").trim();
    const label = jobLabel || stageLabel || wizardLoadingLabel(loading) || "Workflow documentale in corso";

    const startedAt = parseTime(job?.checkpoints?.parsingStartedAt ?? job?.startedAt ?? job?.createdAt ?? snapshot?.createdAt);
    const lastEventAt = parseTime(snapshot?.realtimeReceivedAt ?? snapshot?.realtimeMeta?.generatedAt ?? job?.updatedAt);
    const elapsedLabel = startedAt ? formatElapsedMs(uiNow - startedAt) : "—";
    const lastEventLabel = lastEventAt ? formatElapsedMs(uiNow - lastEventAt) : "—";
    return { job, readiness, metrics, status, label, progress, realtimeConnected, elapsedLabel, lastEventLabel };
}

export function NewTenderWizard({ open, onClose, abortController, onCreated }: Props) {
    // Wizard step currently visible to the user. It is intentionally limited to
    // a discriminated numeric union so invalid UI states cannot be represented.
    const [step, setStep] = useState<1 | 2 | 3>(1);

    // Raw browser File objects selected by the user. These are never persisted
    // in React beyond the wizard lifetime and are converted only during upload.
    const [files, setFiles] = useState<File[]>([]);

    // Workspace draft id returned by service-ai after phase 1. It gates the
    // finalize operation and prevents creating a business workspace without a
    // backing draft/document context.
    const [tenderId, setTenderId] = useState<string | null>(null);
    const [prefillRunId, setPrefillRunId] = useState<string | null>(null);

    // AI prefill proposal shown to the user for review. It is kept separate
    // from `form` so diagnostics can still display model/confidence metadata.
    const [prefill, setPrefill] = useState<MepaTenderPrefill | null>(null);

    // Controlled form edited by the user after the AI proposal is applied.
    const [form, setForm] = useState<FormState>(emptyForm);
    // An explicit human acknowledgement is required before workspace publication.
    const [humanReviewed, setHumanReviewed] = useState(false);

    // Local operation marker. String values are intentionally explicit because
    // the UI needs different labels for upload, prefill and finalize phases.
    const [loading, setLoading] = useState<string | null>(null);

    // Live backend snapshot pushed by the MEPA realtime stream while the
    // document ingestion job moves through parsing, chunk persistence and RAG.
    const [ingestionSnapshot, setIngestionSnapshot] = useState<any | null>(null);
    const [realtimeConnected, setRealtimeConnected] = useState(false);
    const [uiNow, setUiNow] = useState(() => Date.now());

    // Non-blocking warnings generated during upload. Example: files skipped
    // because they exceed the temporary browser/Base64 payload threshold.
    const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);

    // Visual state dedicated to drag-and-drop feedback. Keeping it separate
    // from files prevents accidental uploads while still giving clear affordance
    // that the drop zone is active and ready to receive documents.
    const [isDragActive, setIsDragActive] = useState(false);

    // Filters files that can safely travel through the current Base64 endpoint.
    // Memoization avoids recalculating the array during unrelated input edits.
    const fileValidation = useMemo(() => splitValidTenderDocumentFiles(files), [files]);
    const readableFiles = fileValidation.validFiles;

    // First-step CTA guard. The user can proceed only after choosing at least
    // one document that the current ingestion pipeline can actually parse.
    const canContinue = readableFiles.length > 0;
    const documentSelectionLocked = isTenderWizardDocumentSelectionLocked(loading);

    // Reopening an existing draft must never preserve a prior human acknowledgement.
    useEffect(() => {
        if (!open) setHumanReviewed(false);
    }, [open]);

    useEffect(() => {
        if (loading !== "ingestion") return undefined;
        const timer = window.setInterval(() => setUiNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [loading]);

    /**
     * Replaces the selected file set.
     *
     * The wizard uses replacement instead of append semantics: a new file
     * selection represents a new ingestion attempt and previous warnings must
     * not leak into the next attempt.
     */
    const handleFiles = (incoming: FileList | null) => {
        if (documentSelectionLocked) return;
        const next = Array.from(incoming ?? []);
        const validation = splitValidTenderDocumentFiles(next);
        setFiles(next);
        setUploadWarnings(validation.warnings);
        setIngestionSnapshot(null);
        setRealtimeConnected(false);
    };

    /**
     * Provides explicit drag-over feedback for the upload drop zone.
     *
     * Native browser drag events are noisy because children can emit nested
     * enter/leave events. The handlers keep the UX intentionally simple: while
     * the pointer carries files over the drop zone, the panel highlights and
     * shows a clear “rilascia qui” state; dropping replaces the current set.
     */
    const handleDragEnter = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (documentSelectionLocked) {
            setIsDragActive(false);
            return;
        }
        if (event.dataTransfer?.types?.includes("Files")) setIsDragActive(true);
    };

    const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (documentSelectionLocked) {
            if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
            setIsDragActive(false);
            return;
        }
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
        if (event.dataTransfer?.types?.includes("Files")) setIsDragActive(true);
    };

    const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        const current = event.currentTarget;
        const nextTarget = event.relatedTarget as Node | null;
        if (!nextTarget || !current.contains(nextTarget)) setIsDragActive(false);
    };

    const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        setIsDragActive(false);
        if (documentSelectionLocked) return;
        handleFiles(event.dataTransfer?.files ?? null);
    };

    /**
     * Restores the wizard to the initial local state.
     *
     * This is intentionally a client-side reset: if a draft was already created
     * on service-ai it remains harmless server-side state and the user can start
     * a clean creation flow without stale files, AI proposals or form values.
     */
    const handleResetWizard = () => {
        if (loading) return;
        setStep(1);
        setFiles([]);
        setTenderId(null);
        setPrefillRunId(null);
        setPrefill(null);
        setForm(emptyForm);
        setHumanReviewed(false);
        setUploadWarnings([]);
        setIngestionSnapshot(null);
        setRealtimeConnected(false);
        setIsDragActive(false);
    };

    /**
     * Executes draft creation, document upload and AI form prefill.
     *
     * The phase is intentionally sequential: first a draft workspace is created,
     * then documents are uploaded against that id, finally the FORM_PREFILL_AGENT
     * reads the indexed/RAG context. This order keeps server-side state
     * explainable and avoids sending large Base64 payloads multiple times.
     */
    const runPhaseOneAndTwo = async () => {
        if (!files.length || documentSelectionLocked) return;
        const uploadFiles = [...readableFiles];
        const uploadWarningsSnapshot = [...fileValidation.warnings];
        if (!uploadFiles.length) return;
        try {
            setLoading("upload");
            setIsDragActive(false);
            setIngestionSnapshot(null);
            setRealtimeConnected(false);
            const draft = await createMepaTenderDraft({ abortController, title: uploadFiles[0]?.name?.replace(/\.[^.]+$/, "") });
            const id = String((draft as any)?.data?._id ?? (draft as any)?.data?.id ?? "");
            if (!id) throw new Error("Tender draft id non restituito dal service-ai");
            setTenderId(id);

            const warnings: string[] = uploadWarningsSnapshot;

            const documents = await Promise.all(uploadFiles.map(async (file, index) => ({
                documentId: safeDocumentId(id, index, file),
                documentTitle: file.name,
                fileName: file.name,
                mimeType: file.type || undefined,
                documentType: "GARA_UPLOAD",
                rawFileBase64: await fileToBase64(file),
            })));

            const uploadResponse = await uploadMepaTenderDocuments({
                abortController,
                tenderId: id,
                documents,
                forceRebuild: true,
                idempotencyKey: `wizard-upload-${id}-${Date.now()}`,
            });

            setLoading("ingestion");
            const documentIngestionJobId = uploadResponse?.data?.documentIngestionJobId ?? uploadResponse?.data?.ingestionJob?._id ?? null;
            setIngestionSnapshot({
                job: uploadResponse?.data?.ingestionJob ?? null,
                readiness: uploadResponse?.data?.documentReadiness ?? null,
                stage: { status: "QUEUED", progress: 0, label: "Job documentale creato: attesa presa in carico worker" },
            });
            await waitForMepaDocumentIngestionReady({
                tenderId: id,
                jobId: documentIngestionJobId,
                onOpen: () => setRealtimeConnected(true),
                onClose: () => setRealtimeConnected(false),
                onUpdate: (payload) => setIngestionSnapshot((previous: any) => mergeIngestionSnapshots(previous, payload)),
            });

            setLoading("prefill");
            const prefillResponse = await runMepaTenderFormPrefillAgent({
                abortController,
                tenderId: id,
                // I documenti sono già stati presi in carico dal DOCUMENT_EXTRACTION_AGENT
                // tramite /documents/upload. Qui il FORM_PREFILL_AGENT lavora sul RAG indicizzato,
                // evitando di reinviare payload base64 pesanti e duplicare l’ingestion.
                documents: [],
                forceRebuild: false,
            });
            const nextPrefill = prefillResponse?.data?.prefill;
            setPrefillRunId(typeof prefillResponse?.data?.runId === "string" ? prefillResponse.data.runId : null);
            setHumanReviewed(false);
            setPrefill(nextPrefill ?? null);
            if (nextPrefill) setForm(applyPrefill(nextPrefill));
            setUploadWarnings(warnings);
            setStep(2);
            const prefillAssessment = nextPrefill ? assessWizardPrefill(nextPrefill, applyPrefill(nextPrefill)) : null;
            const complete = prefillAssessment?.tone === "success";
            enqueueSnackbar?.(complete
                ? "Pre-fill completato: verifica i dati e conferma la revisione."
                : "Pre-fill parziale: controlla i campi mancanti e le evidenze prima di confermare.",
                { variant: complete ? "success" : "warning" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Ingestion documentale o precompilazione AI non riuscita. Verifica service-ai, parser documentale, Vespa/RAG e MODEL_NAME.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    };

    /**
     * Finalizes the reviewed form into an operational MEPA workspace.
     *
     * At this point user-edited fields win over the AI proposal. The backend is
     * asked to schedule the analysis pipeline in background so the UI does not
     * block on long-running product/dossier agents.
     */
    const handleFinalize = async () => {
        if (!tenderId || !canFinalizeWizard(form, humanReviewed)) {
            enqueueSnackbar?.("Completa i campi obbligatori, verifica la scadenza e conferma la revisione umana.", { variant: "warning" } as any);
            return;
        }
        try {
            setLoading("finalize");
            const result = await finalizeMepaTenderWorkspace({
                abortController,
                tenderId,
                input: {
                    title: form.title || null,
                    ente: form.ente || null,
                    cig: form.cig || null,
                    cup: form.cup || null,
                    rdo: form.rdo || null,
                    isAccordoQuadro: form.isAccordoQuadro,
                    accordoQuadro: form.accordoQuadro || null,
                    deadlineAt: normalizeTenderLocalDateTime(form.deadlineAt),
                    procedureType: form.procedureType,
                    runAnalysis: true,
                },
            });
            setStep(3);
            onCreated?.(result?.data?.tender ?? result?.data);
            enqueueSnackbar?.("Workspace gara creato. Orchestratore AI schedulato in background", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Creazione workspace non riuscita", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    };

    const loadingLabel = wizardLoadingLabel(loading);
    const ingestionUi = resolveIngestionProgress(ingestionSnapshot, loading, realtimeConnected, uiNow);
    const prefillUiState = resolvePrefillUiState(prefill, form);
    const PrefillStatusIcon = prefillUiState.icon;
    const verifiedCoverage = verifiedWizardPrefillCoverage(prefill, form);

    const footer = (
        <div className="border-t border-white/10 bg-white/90 px-5 py-4 backdrop-blur-xl dark:border-neutral-800/80 dark:bg-neutral-950/90">
            {step === 1 && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-5 text-slate-500 dark:text-neutral-400">
                        L’upload crea una bozza, indicizza i documenti e attiva il prefill AI prima della conferma umana.
                    </p>
                    <FDButton
                        type="button"
                        color="purple"
                        variant="gradient"
                        radius="2xl"
                        size="large"
                        icon={<FiStar />}
                        disabled={!canContinue || loading === "upload" || loading === "ingestion" || loading === "prefill"}
                        loading={loading === "upload" || loading === "ingestion" || loading === "prefill"}
                        onClick={runPhaseOneAndTwo}
                        className="min-h-[46px] bg-gradient-to-r from-fuchsia-600 via-violet-600 to-sky-500 px-5 text-white shadow-lg shadow-violet-500/25 disabled:opacity-50"
                    >
                        {loading === "upload" || loading === "ingestion" || loading === "prefill" ? "AI in elaborazione..." : "Autocompila con AI"}
                    </FDButton>
                </div>
            )}

            {step === 2 && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-5 text-slate-500 dark:text-neutral-400">
                        Controlla i dati obbligatori e conferma la revisione umana prima di creare il workspace.
                    </p>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                        <FDButton
                            type="button"
                            color="neutral"
                            variant="outline"
                            radius="2xl"
                            size="large"
                            icon={<FiRefreshCw />}
                            disabled={Boolean(loading)}
                            onClick={handleResetWizard}
                            className="min-h-[46px] px-5"
                            dataTooltipId="general-mepa-ai-tooltip"
                            dataTooltipContent="Ripulisce i documenti caricati e riporta il wizard allo step iniziale"
                        >
                            Pulisci e riparti
                        </FDButton>
                        <FDButton
                            type="button"
                            color="dark"
                            variant="solid"
                            radius="2xl"
                            size="large"
                            icon={<FiZap />}
                            disabled={Boolean(loading) || !canFinalizeWizard(form, humanReviewed)}
                            loading={loading === "finalize"}
                            onClick={handleFinalize}
                            className="min-h-[46px] px-5"
                        >
                            {loading === "finalize" ? "Creazione workspace..." : "Crea workspace e avvia AI"}
                        </FDButton>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div className="flex justify-end">
                    <FDButton type="button" color="success" variant="solid" radius="2xl" size="large" icon={<FiCheckCircle />} onClick={onClose}>
                        Chiudi
                    </FDButton>
                </div>
            )}
        </div>
    );

    return (
        <AnimatePresence>
            {open ? (
                <>
                    <FDBackdrop onClick={onClose} />
                    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none" aria-modal="true" role="dialog">
                        <div className="relative ml-auto h-full w-full max-w-3xl pointer-events-auto 2xl:max-w-4xl">
                            <SidePanelShell
                                title={
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-sky-400 text-white shadow-lg shadow-violet-500/25">
                                            <FiStar />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block truncate text-base font-semibold text-slate-950 dark:text-white">Nuova gara</span>
                                            <span className="block truncate text-xs font-medium text-slate-500 dark:text-neutral-400">Wizard AI-first per gare, RAG documentale e orchestratore NEX</span>
                                        </span>
                                    </div>
                                }
                                onClose={onClose}
                                footer={footer}
                                bodyClassName="bg-slate-50/80 dark:bg-neutral-950/70"
                            >
                                <div className="space-y-6 pb-3">
                                    <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/80 sm:p-6">
                                        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                                            <div>
                                                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-200/70 bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-violet-700 shadow-sm dark:border-violet-900/50 dark:bg-neutral-950/70 dark:text-violet-200">
                                                    <FiCpu /> AI Autoprefill
                                                </div>
                                                <h3 className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                                                    Carica i documenti, lascia leggere la gara agli agent e conferma i dati prima della creazione.
                                                </h3>
                                                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-neutral-400">
                                                    Il flusso crea una bozza isolata, invia i file al service-ai, indicizza il contesto RAG e usa il FORM_PREFILL_AGENT per proporre titolo, ente, CIG, RDO e scadenze.
                                                </p>
                                            </div>
                                            <div className="grid min-w-0 grid-cols-3 gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-2 dark:border-neutral-800 dark:bg-neutral-950/60">
                                                {stepItems.map((item) => {
                                                    const active = step === item.id;
                                                    const done = step > item.id;
                                                    return (
                                                        <div
                                                            key={item.id}
                                                            data-tooltip-id={`general-mepa-ai-tooltip`}
                                                            data-tooltip-content={item.description}
                                                            className={`min-w-0 rounded-2xl px-2 py-3 text-center transition sm:px-3 ${active ? "bg-slate-950 text-white shadow-lg dark:bg-white dark:text-neutral-950" : done ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200" : "text-slate-500 dark:text-neutral-400"}`}
                                                        >
                                                            <p className="truncate text-[11px] font-bold uppercase tracking-[0.04em] sm:text-xs sm:tracking-[0.08em]">{item.label}</p>
                                                            <p className="mt-1 hidden truncate text-[11px] opacity-80 sm:block">{item.description}</p>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </section>

                                    {loadingLabel && (
                                        loading === "ingestion" ? (
                                            <motion.div
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="rounded-[28px] border border-violet-200 bg-white p-4 shadow-sm dark:border-violet-900/40 dark:bg-neutral-900/90"
                                            >
                                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                                    <div className="flex min-w-0 gap-3">
                                                        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/25">
                                                            <FiActivity />
                                                            <span className="absolute inset-0 animate-ping rounded-2xl bg-violet-400/25" />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <p className="text-sm font-semibold text-slate-950 dark:text-white">{ingestionUi.label}</p>
                                                                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${ingestionUi.realtimeConnected ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/50" : "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/50"}`}>
                                                                    {ingestionUi.realtimeConnected ? "realtime live" : "realtime in riconnessione"}
                                                                </span>
                                                            </div>
                                                            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                                Il backend aggiorna gli step e il frontend deriva l’avanzamento anche da documenti processati e blocchi RAG ricevuti in realtime.
                                                            </p>
                                                            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.10em] text-slate-400 dark:text-neutral-500">
                                                                Runtime {ingestionUi.elapsedLabel} · ultimo evento {ingestionUi.lastEventLabel} fa
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-right dark:border-neutral-800 dark:bg-neutral-950/70">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Stato job</p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{ingestionUi.status}</p>
                                                    </div>
                                                </div>
                                                <div className="mt-4">
                                                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-neutral-400">
                                                        <span>Avanzamento ingestion documentale</span>
                                                        <span>{Math.round(ingestionUi.progress)}%</span>
                                                    </div>
                                                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-neutral-800">
                                                        <div className="h-full rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 transition-all duration-700" style={{ width: `${ingestionUi.progress}%` }} />
                                                    </div>
                                                    <p className="mt-2 text-[11px] text-slate-500 dark:text-neutral-400">
                                                        Step backend: <span className="font-semibold text-slate-700 dark:text-neutral-200">{ingestionUi.metrics?.currentStepLabel ?? ingestionUi.label}</span>
                                                    </p>
                                                </div>
                                                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Documenti</p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{compactMetric(ingestionUi.readiness?.processedDocuments, "0")} / {compactMetric(ingestionUi.readiness?.activeDocuments ?? ingestionUi.metrics?.documents, "0")}</p>
                                                    </div>
                                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Blocchi RAG</p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{compactMetric(ingestionUi.readiness?.blockCount)}</p>
                                                    </div>
                                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Chunk indicizzati</p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{compactMetric(ingestionUi.metrics?.indexedChunks ?? ingestionUi.metrics?.vespaIndexedChunks)}</p>
                                                    </div>
                                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70">
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Correlation</p>
                                                        <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white" title={String(ingestionUi.job?.correlationId ?? "")}>{ingestionUi.job?.correlationId ? String(ingestionUi.job.correlationId).slice(0, 12) + "…" : "—"}</p>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="flex items-center gap-3 rounded-3xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800 dark:border-violet-900/40 dark:bg-violet-950/30 dark:text-violet-100"
                                            >
                                                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white">
                                                    <FiStar />
                                                    <span className="absolute inset-0 animate-ping rounded-2xl bg-violet-400/30" />
                                                </span>
                                                <div>
                                                    <p className="font-semibold">{loadingLabel}</p>
                                                    <p className="text-xs opacity-80">Non chiudere la finestra: il workflow sta preparando il workspace MEPA.</p>
                                                </div>
                                            </motion.div>
                                        )
                                    )}

                                    {step === 1 && (
                                        <div className="grid gap-4 xl:grid-cols-[1fr_0.85fr]">
                                            <label
                                                onDragEnter={handleDragEnter}
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                                aria-disabled={documentSelectionLocked}
                                                className={`group relative flex min-h-[270px] flex-col items-center justify-center overflow-hidden rounded-[30px] border-2 border-dashed p-7 text-center transition duration-200 ${documentSelectionLocked ? "cursor-not-allowed border-slate-200 bg-slate-50/80 dark:border-neutral-800 dark:bg-neutral-900/70" : isDragActive ? "cursor-pointer -translate-y-0.5 border-violet-500 bg-violet-50 shadow-xl shadow-violet-500/15 ring-4 ring-violet-500/10 dark:border-violet-400 dark:bg-violet-950/30" : "cursor-pointer border-slate-300 bg-white hover:-translate-y-0.5 hover:border-violet-400 hover:bg-violet-50/40 hover:shadow-lg hover:shadow-violet-500/10 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-violet-700 dark:hover:bg-violet-950/20"}`}
                                            >
                                                <AnimatePresence>
                                                    {documentSelectionLocked && (
                                                        <motion.div
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            exit={{ opacity: 0 }}
                                                            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/88 p-6 backdrop-blur-sm dark:bg-neutral-950/82"
                                                        >
                                                            <div className="max-w-sm rounded-3xl border border-blue-200 bg-white px-6 py-5 text-center shadow-2xl shadow-blue-500/10 dark:border-blue-900/50 dark:bg-neutral-900">
                                                                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/20">
                                                                    <FiShield size={26} />
                                                                </span>
                                                                <p className="mt-3 text-base font-semibold text-slate-950 dark:text-white">Documenti in elaborazione</p>
                                                                <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-neutral-400">Il set documentale è bloccato finché parsing, indicizzazione e precompilazione AI non sono terminati.</p>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                    {!documentSelectionLocked && isDragActive && (
                                                        <motion.div
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            exit={{ opacity: 0 }}
                                                            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/82 backdrop-blur-sm dark:bg-neutral-950/75"
                                                        >
                                                            <div className="rounded-3xl border border-violet-200 bg-white px-6 py-5 text-center shadow-2xl shadow-violet-500/20 dark:border-violet-800 dark:bg-neutral-900">
                                                                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/25">
                                                                    <FiUploadCloud size={28} />
                                                                </span>
                                                                <p className="mt-3 text-base font-semibold text-slate-950 dark:text-white">Rilascia qui i documenti</p>
                                                                <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Il wizard li preparerà per ingestion e prefill AI.</p>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                                <span className={`relative mb-4 flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-lg transition ${isDragActive ? "bg-violet-600 shadow-violet-500/30" : "bg-gradient-to-br from-violet-600 to-sky-500 shadow-violet-500/25"}`}>
                                                    <FiUploadCloud size={30} />
                                                </span>
                                                <span className="relative text-lg font-semibold text-slate-950 dark:text-white">Trascina o seleziona i documenti gara</span>
                                                <span className="relative mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-neutral-400">
                                                    Carica disciplinare, capitolato, invito, chiarimenti e allegati. L’AI userà i documenti per precompilare la scheda iniziale.
                                                </span>
                                                <span className="relative mt-4 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-violet-700 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/80 dark:text-violet-200">
                                                    PDF, DOCX, XLS/XLSX, CSV, TXT, XML, JSON e ZIP · limite temporaneo 25MB/file
                                                </span>
                                                <input
                                                    type="file"
                                                    multiple
                                                    className="hidden"
                                                    accept={TENDER_DOCUMENT_ACCEPT.join(",")}
                                                    disabled={documentSelectionLocked}
                                                    onChange={(event) => {
                                                        handleFiles(event.target.files);
                                                        event.currentTarget.value = "";
                                                    }}
                                                />
                                            </label>

                                            <aside className="rounded-[30px] border border-white/70 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <p className="text-sm font-semibold text-slate-950 dark:text-white">File selezionati</p>
                                                        <p className="text-xs text-slate-500 dark:text-neutral-400">{files.length} documenti pronti per ingestion</p>
                                                    </div>
                                                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">
                                                        {readableFiles.length}/{files.length || 0} validi
                                                    </span>
                                                </div>
                                                <div className="mt-4 max-h-[280px] space-y-2 overflow-y-auto pr-1">
                                                    {files.length ? files.map((file) => {
                                                        const readable = !splitValidTenderDocumentFiles([file]).warnings.length;
                                                        return (
                                                            <div key={`${file.name}-${file.size}`} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
                                                                <span className={`mt-0.5 rounded-xl p-2 ${readable ? "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200"}`}>
                                                                    <FiFileText />
                                                                </span>
                                                                <span className="min-w-0 flex-1">
                                                                    <span className="block truncate text-sm font-semibold text-slate-700 dark:text-neutral-200">{file.name}</span>
                                                                    <span className="mt-1 block text-xs text-slate-400">{formatFileSize(file.size)} · {readable ? "pronto" : "troppo grande"}</span>
                                                                </span>
                                                            </div>
                                                        );
                                                    }) : (
                                                        <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-400 dark:border-neutral-800">
                                                            Nessun file caricato.
                                                        </div>
                                                    )}
                                                </div>
                                            </aside>
                                        </div>
                                    )}

                                    {step === 2 && (
                                        <div className="space-y-4">
                                            <div className={`rounded-[26px] border p-4 shadow-sm ${prefillUiState.className}`}>
                                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                                    <div className="flex min-w-0 gap-3">
                                                        <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${prefillUiState.iconClassName}`}>
                                                            <PrefillStatusIcon />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold">{prefillUiState.title}</p>
                                                            <p className="mt-2 text-sm leading-6 opacity-80">{prefillUiState.description}</p>
                                                            {(prefillUiState.missingLabels.length > 0 || prefillUiState.reviewLabels.length > 0) && (
                                                                <div className="mt-3 flex flex-wrap gap-2">
                                                                    {prefillUiState.missingLabels.map((label) => (
                                                                        <span key={`missing-${label}`} className="rounded-full border border-current/15 bg-white/65 px-3 py-1 text-xs font-semibold shadow-sm dark:bg-neutral-950/30">Da completare: {label}</span>
                                                                    ))}
                                                                    {prefillUiState.reviewLabels.map((label) => (
                                                                        <span key={`review-${label}`} className="rounded-full border border-current/15 bg-white/65 px-3 py-1 text-xs font-semibold shadow-sm dark:bg-neutral-950/30">Da verificare: {label}</span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {prefill && (
                                                        <div className="shrink-0 rounded-2xl border border-current/10 bg-white/65 px-3 py-2 text-right shadow-sm dark:bg-neutral-950/30"
                                                            title="Numero di campi compilati con evidenza corrente e verificata; non è una probabilità statistica.">
                                                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-60">Campi verificati</p>
                                                            <p className="text-sm font-semibold">{verifiedCoverage.verified} / {verifiedCoverage.total}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {uploadWarnings.map((warning) => <p key={warning} className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-200">{warning}</p>)}
                                            <div className="grid gap-4 md:grid-cols-2">
                                                {inputFields.map(([key, label, placeholder]) => {
                                                    const missing = prefillUiState.missing.includes(key as WizardMetadataKey);
                                                    const evidenceStatus = key === "accordoQuadro" ? null : wizardFieldEvidenceStatus(prefill, key as WizardMetadataKey, String(form[key] ?? ""));
                                                    const commonClassName = `mt-2 w-full rounded-2xl border bg-white p-3 text-sm outline-none transition focus:ring-4 dark:bg-neutral-900 dark:text-white ${missing ? "border-amber-300 focus:border-amber-400 focus:ring-amber-500/10 dark:border-amber-800" : "border-slate-200 focus:border-violet-400 focus:ring-violet-500/10 dark:border-neutral-800"}`;
                                                    return (
                                                        <label key={key} className={key === "title" ? "text-sm font-medium md:col-span-2" : "text-sm font-medium"}>
                                                            <span className="flex items-center justify-between gap-2 text-slate-700 dark:text-neutral-200">
                                                                <span>{label}</span>
                                                                {missing && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:bg-amber-950/50 dark:text-amber-200">Obbligatorio</span>}
                                                                {!missing && evidenceStatus === "VERIFIED" && <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Evidenza verificata</span>}
                                                                {!missing && evidenceStatus === "REVIEW_REQUIRED" && <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">Evidenza da verificare</span>}
                                                                {!missing && evidenceStatus === "EDITED" && <span className="text-[10px] font-semibold text-slate-500 dark:text-neutral-400">Valore manuale</span>}
                                                            </span>
                                                            {key === "title" ? (
                                                                <textarea
                                                                    value={(form as any)[key] ?? ""}
                                                                    onChange={(event) => { setHumanReviewed(false); setForm((prev) => ({ ...prev, [key]: event.target.value })); }}
                                                                    placeholder={placeholder}
                                                                    rows={3}
                                                                    className={`${commonClassName} min-h-[92px] resize-y leading-6`}
                                                                />
                                                            ) : key === "deadlineAt" ? (
                                                                <>
                                                                    <input
                                                                        type="datetime-local"
                                                                        step={60}
                                                                        value={datetimeLocalInputValue(form.deadlineAt)}
                                                                        onChange={(event) => { setHumanReviewed(false); setForm((prev) => ({ ...prev, deadlineAt: event.target.value })); }}
                                                                        aria-label="Scadenza presentazione offerte, data e ora locale"
                                                                        className={commonClassName}
                                                                    />
                                                                    {form.deadlineAt && !datetimeLocalInputValue(form.deadlineAt) ? (
                                                                        <span className="mt-1 block text-xs text-red-700">Formato scadenza non valido: controlla data e ora senza conversioni di fuso.</span>
                                                                    ) : italianTenderDeadline(form.deadlineAt) ? (
                                                                        <span className="mt-1 block text-xs text-slate-500">{italianTenderDeadline(form.deadlineAt)} (ora locale della gara)</span>
                                                                    ) : null}
                                                                </>
                                                            ) : (
                                                                <input
                                                                    value={(form as any)[key] ?? ""}
                                                                    onChange={(event) => { setHumanReviewed(false); setForm((prev) => ({ ...prev, [key]: event.target.value })); }}
                                                                    placeholder={placeholder}
                                                                    className={commonClassName}
                                                                />
                                                            )}
                                                        </label>
                                                    );
                                                })}
                                                <label className="text-sm font-medium">
                                                    <span className="flex items-center justify-between gap-2 text-slate-700 dark:text-neutral-200">
                                                        <span>Tipologia procedura</span>
                                                        {!form.procedureType && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">Obbligatorio</span>}
                                                    </span>
                                                    <select
                                                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
                                                        value={form.procedureType}
                                                        onChange={(event) => { setHumanReviewed(false); setForm(prev => ({ ...prev, procedureType: event.target.value })); }}
                                                    >
                                                        <option value="">Seleziona la tipologia (nessun default)</option>
                                                        {WIZARD_PROCEDURE_TYPES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                                                    </select>
                                                    {form.procedureType && wizardFieldEvidenceStatus(prefill, "procedureType", form.procedureType) === "VERIFIED" && (
                                                        <span className="mt-1 block text-xs font-medium text-emerald-700">Tipologia supportata da evidenza verificata</span>
                                                    )}
                                                    {prefill?.procedureNatureText && (
                                                        <span className="mt-1 block text-xs text-slate-600 dark:text-neutral-400">
                                                            Natura documentale: {prefill.procedureNatureText}
                                                        </span>
                                                    )}
                                                    {prefill?.domainAssessmentV1?.submissionChannel === "SUPPORTED" && prefill?.submissionChannel && (
                                                        <span className="mt-1 block text-xs text-slate-600 dark:text-neutral-400">
                                                            Canale di presentazione (evidenza verificata): {prefill.submissionChannel}
                                                        </span>
                                                    )}
                                                </label>
                                                <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm font-medium dark:border-neutral-800 dark:bg-neutral-900">
                                                    <input
                                                        type="checkbox"
                                                        checked={form.isAccordoQuadro}
                                                        onChange={(event) => { setHumanReviewed(false); setForm((prev) => ({ ...prev, isAccordoQuadro: event.target.checked })); }}
                                                    />
                                                    <span>
                                                        La procedura riguarda un accordo quadro
                                                        {prefill?.domainAssessmentV1?.frameworkAgreement === "YES" && form.isAccordoQuadro && (
                                                            <span className="block text-xs text-emerald-700">Indicazione AI con evidenze verificate — conferma umana richiesta</span>
                                                        )}
                                                        {prefill?.domainAssessmentV1?.frameworkAgreement === "NO" && !form.isAccordoQuadro && (
                                                            <span className="block text-xs text-slate-500">Assenza di accordo quadro supportata da fonte verificata — confermare manualmente</span>
                                                        )}
                                                        {prefill && (!prefill.domainAssessmentV1 || prefill.domainAssessmentV1.frameworkAgreement === "UNKNOWN") && (
                                                            <span className="block text-xs text-amber-700">Non determinato dai documenti verificati: controllare manualmente</span>
                                                        )}
                                                    </span>
                                                </label>
                                            </div>
                                            <div className="grid gap-3 lg:grid-cols-[1fr_0.9fr]">
                                                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                                                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-neutral-100"><FiShield /> Revisione umana obbligatoria</p>
                                                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                        Verifica i dati confrontandoli con i documenti di gara. Le modifiche manuali non ereditano la validazione delle precedenti proposte AI.
                                                    </p>
                                                    <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 dark:border-neutral-700 dark:bg-neutral-950/40">
                                                        <input type="checkbox" className="mt-1" checked={humanReviewed} onChange={event => setHumanReviewed(event.target.checked)} />
                                                        <span>Ho controllato i campi e le evidenze disponibili e confermo la revisione umana dei dati proposti.</span>
                                                    </label>
                                                </div>
                                                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                                                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-neutral-100"><FiInfo /> Qualità estrazione</p>
                                                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                        {prefillUiState.missingLabels.length > 0
                                                            ? `Campi richiesti mancanti: ${prefillUiState.missingLabels.join(", ")}. Sono obbligatori per la tipologia selezionata.`
                                                            : prefillUiState.reviewLabels.length > 0
                                                                ? `Campi che richiedono verifica: ${prefillUiState.reviewLabels.join(", ")}. Un valore visibile non equivale a verifica documentale.`
                                                                : "I campi richiesti sono compilati. La copertura RAG può essere parziale e la conferma deve sempre essere umana."}
                                                    </p>
                                                    {prefillUiState.optionalAbsentLabels.length > 0 && (
                                                        <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                            Non rilevati (non bloccanti per la tipologia selezionata): {prefillUiState.optionalAbsentLabels.join(", ")}.
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {step === 3 && (
                                        <div className="rounded-[30px] border border-emerald-200 bg-emerald-50 p-7 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-100">
                                            <FiCheckCircle size={38} />
                                            <h3 className="mt-4 text-2xl font-semibold">Workspace creato</h3>
                                            <p className="mt-2 max-w-2xl text-sm leading-6">
                                                Lo workspace è stato creato e l’orchestratore AI è stato schedulato in background. Le fasi agentiche alimenteranno overview, requisiti, prodotti, criticità, azioni e quality review.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </SidePanelShell>
                        </div>
                    </div>
                </>
            ) : null}
        </AnimatePresence>
    );
}
