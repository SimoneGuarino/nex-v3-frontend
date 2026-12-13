import React, { useEffect, useMemo, useState } from "react";
import {
    FiAlertTriangle,
    FiBriefcase,
    FiCheckCircle,
    FiCheckSquare,
    FiChevronDown,
    FiChevronRight,
    FiClipboard,
    FiClock,
    FiDownload,
    FiEdit2,
    FiFileText,
    FiLayers,
    FiLink,
    FiPlus,
    FiRefreshCw,
    FiSave,
    FiShield,
    FiTrash2,
    FiUploadCloud,
    FiUserCheck,
    FiX,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption, type FDSelectValue } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import { formatDate } from "../../utils/formatters";
import type {
    MepaAdminDossierItem,
    MepaAdminDossierItemStatus,
    MepaAdminEvidenceRef,
    MepaAdminRiskFlag,
    MepaCompanyProfileVersion,
    MepaTenderAdminDossier,
} from "../../types";
import { FDBox } from "@nex/fd-ui";

type AdminTone = "emerald" | "amber" | "red" | "blue" | "slate" | "purple";
type ChecklistView = "all" | "blocking" | "todo" | "verify" | "done";
type ManualChecklistDomain = "GENERAL" | "ADMINISTRATIVE" | "TECHNICAL" | "PRODUCT" | "SOURCING" | "ECONOMIC" | "SERVICE_DELIVERY" | "SLA_KPI";
type ManualChecklistMandatoryLevel = "MANDATORY" | "CONDITIONAL" | "OPTIONAL";
type ManualChecklistDecisionRelevance = "GO_NO_GO_INPUT" | "OPERATIONAL_ONLY";

const MANUAL_DOMAIN_OPTIONS: FDSelectOption<ManualChecklistDomain>[] = [
    { value: "ADMINISTRATIVE", label: "Amministrazione" },
    { value: "TECHNICAL", label: "Tecnica" },
    { value: "PRODUCT", label: "Prodotti" },
    { value: "SOURCING", label: "Sourcing / fornitori" },
    { value: "ECONOMIC", label: "Economica" },
    { value: "SERVICE_DELIVERY", label: "Servizi / esecuzione" },
    { value: "SLA_KPI", label: "SLA / KPI" },
    { value: "GENERAL", label: "Generale" },
];
const MANUAL_MANDATORY_OPTIONS: FDSelectOption<ManualChecklistMandatoryLevel>[] = [
    { value: "MANDATORY", label: "Obbligatoria" },
    { value: "CONDITIONAL", label: "Da verificare" },
    { value: "OPTIONAL", label: "Facoltativa" },
];
const MANUAL_DECISION_OPTIONS: FDSelectOption<ManualChecklistDecisionRelevance>[] = [
    { value: "GO_NO_GO_INPUT", label: "Verifica prioritaria per la partecipazione" },
    { value: "OPERATIONAL_ONLY", label: "Promemoria operativo, non blocca la decisione" },
];

function singleSelectValue<T>(value: FDSelectValue<T>): T | null {
    return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

const DONE_STATUSES = new Set(["READY", "UPLOADED", "SIGNED", "VERIFIED", "NOT_APPLICABLE"]);
const OPEN_STATUSES = new Set(["TO_PREPARE", "TO_VERIFY", "IN_PROGRESS", "BLOCKED"]);

function toneBadgeClass(tone: AdminTone) {
    const classes: Record<AdminTone, string> = {
        emerald:
            "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
        amber:
            "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
        red: "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900",
        blue: "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900",
        slate:
            "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700",
        purple:
            "bg-purple-50 text-purple-700 ring-purple-100 dark:bg-purple-950/40 dark:text-purple-200 dark:ring-purple-900",
    };
    return classes[tone];
}

function buttonClass(variant: "primary" | "secondary" | "danger" | "ghost" = "secondary") {
    if (variant === "primary") {
        return "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
    }
    if (variant === "danger") {
        return "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-red-600/20 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50";
    }
    if (variant === "ghost") {
        return "inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-neutral-800";
    }
    return "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800";
}

function statusLabel(status?: string | null) {
    switch (String(status ?? "TO_PREPARE")) {
        case "TO_VERIFY":
            return "Da verificare";
        case "IN_PROGRESS":
            return "In lavorazione";
        case "READY":
            return "Pronto";
        case "UPLOADED":
            return "Caricato";
        case "SIGNED":
            return "Firmato";
        case "VERIFIED":
            return "Verificato";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        case "BLOCKED":
            return "Bloccato";
        default:
            return "Da preparare";
    }
}

function statusTone(status?: string | null): AdminTone {
    switch (String(status ?? "TO_PREPARE")) {
        case "READY":
        case "UPLOADED":
        case "SIGNED":
        case "VERIFIED":
            return "emerald";
        case "TO_VERIFY":
            return "amber";
        case "IN_PROGRESS":
            return "blue";
        case "NOT_APPLICABLE":
            return "slate";
        case "BLOCKED":
            return "red";
        default:
            return "amber";
    }
}

function dossierStatusLabel(status?: string | null) {
    switch (String(status ?? "DRAFT")) {
        case "AI_GENERATED":
            return "Generato dall'AI";
        case "IN_REVIEW":
            return "In revisione";
        case "READY_FOR_VALIDATION":
            return "Pronto per validazione";
        case "BLOCKED":
            return "Bloccato";
        case "VALIDATED":
            return "Validato";
        default:
            return "Da generare";
    }
}

function dossierStatusTone(status?: string | null): AdminTone {
    switch (String(status ?? "DRAFT")) {
        case "READY_FOR_VALIDATION":
        case "VALIDATED":
            return "emerald";
        case "AI_GENERATED":
            return "blue";
        case "IN_REVIEW":
            return "amber";
        case "BLOCKED":
            return "red";
        default:
            return "slate";
    }
}

function nextStatus(current?: string | null): MepaAdminDossierItemStatus {
    switch (String(current ?? "TO_PREPARE")) {
        case "TO_PREPARE":
            return "IN_PROGRESS";
        case "TO_VERIFY":
            return "VERIFIED";
        case "IN_PROGRESS":
            return "READY";
        case "READY":
            return "SIGNED";
        case "SIGNED":
            return "VERIFIED";
        case "UPLOADED":
            return "VERIFIED";
        case "VERIFIED":
            return "TO_PREPARE";
        case "NOT_APPLICABLE":
            return "TO_PREPARE";
        case "BLOCKED":
            return "IN_PROGRESS";
        default:
            return "IN_PROGRESS";
    }
}

function severityTone(severity?: string | null): AdminTone {
    switch (String(severity ?? "").toUpperCase()) {
        case "BLOCKING":
        case "CRITICAL":
        case "HIGH":
            return "red";
        case "MEDIUM":
            return "amber";
        case "LOW":
            return "slate";
        default:
            return "slate";
    }
}

function severityLabel(severity?: string | null) {
    switch (String(severity ?? "").toUpperCase()) {
        case "BLOCKING":
            return "Bloccante";
        case "HIGH":
            return "Alta";
        case "MEDIUM":
            return "Media";
        case "LOW":
            return "Bassa";
        default:
            return "Da valutare";
    }
}

function ownerLabel(owner?: string | null) {
    const normalized = String(owner ?? "AMMINISTRAZIONE").toUpperCase();
    const labels: Record<string, string> = {
        AMMINISTRAZIONE: "Amministrazione",
        PM: "PM",
        BUYER: "Buyer",
        COMMERCIALE: "Commerciale",
        SUPERVISORE: "Supervisore",
        LOGISTICA: "Logistica",
        TECNICO: "Tecnico",
    };
    return labels[normalized] ?? normalized.replace(/_/g, " ").toLowerCase().replace(/^./, (value) => value.toUpperCase());
}

function categoryLabel(category?: string | null) {
    const normalized = String(category ?? "DOCUMENTS").toUpperCase();
    const labels: Record<string, string> = {
        DOCUMENTS: "Documenti",
        SIGNATURE: "Firme e procura",
        CERTIFICATIONS: "Certificazioni",
        ECONOMIC_REQUIREMENTS: "Economica",
        PORTAL: "Portale",
        DEADLINES: "Scadenze",
        LEGAL: "Legale",
        TECHNICAL: "Tecnica/servizio",
        SUBMISSION: "Submission",
        COMPANY_PROFILE: "Fascicolo Focelda",
    };
    return labels[normalized] ?? normalized.replace(/_/g, " ");
}

function categoryIcon(category?: string | null) {
    const normalized = String(category ?? "DOCUMENTS").toUpperCase();
    if (normalized === "PORTAL" || normalized === "SUBMISSION") return <FiUploadCloud />;
    if (normalized === "SIGNATURE" || normalized === "LEGAL") return <FiUserCheck />;
    if (normalized === "CERTIFICATIONS" || normalized === "COMPANY_PROFILE") return <FiShield />;
    if (normalized === "TECHNICAL") return <FiLayers />;
    if (normalized === "DEADLINES") return <FiClock />;
    return <FiFileText />;
}

function summaryValue(dossier: MepaTenderAdminDossier | null, key: string, fallback = "—") {
    const value = dossier?.summary?.[key];
    if (value == null || value === "") return fallback;
    if (typeof value === "number") return value.toLocaleString("it-IT");
    return String(value);
}

function nestedValue(root: any, path: string, fallback = "—") {
    const value = path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), root);
    if (value == null || value === "") return fallback;
    if (typeof value === "number") return value.toLocaleString("it-IT");
    return String(value);
}

function formatMoney(value: unknown) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

function formatDateTime(value?: string | null) {
    if (!value) return "—";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

function compactText(value?: string | null, max = 220) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    if (!text) return "";
    if (text.length <= max) return text;
    return `${text.slice(0, max).trim()}…`;
}

function safeJson(value: unknown) {
    try {
        return JSON.stringify(value ?? {}, null, 2);
    } catch {
        return "{}";
    }
}

function getItemTitle(item: MepaAdminDossierItem) {
    return item.title || item.label || item.code || "Adempimento da verificare";
}

function getActionRequired(item: MepaAdminDossierItem) {
    return item.actionRequired || item.blockingReason || "Completare o verificare l’adempimento prima della validazione.";
}

function getEvidence(item: MepaAdminDossierItem | MepaAdminRiskFlag): MepaAdminEvidenceRef[] {
    const source = Array.isArray((item as any).sourceEvidence) ? (item as any).sourceEvidence : [];
    const refs = Array.isArray((item as any).evidenceRefs) ? (item as any).evidenceRefs : [];
    return [...source, ...refs].filter((ref, index, list) => {
        const hasData = Boolean(ref?.documentId || ref?.chunkId || ref?.excerpt || ref?.documentTitle);
        if (!hasData) return false;
        const key = `${ref.documentId ?? ""}-${ref.chunkId ?? ""}-${ref.page ?? ""}-${ref.excerpt ?? ""}`;
        return list.findIndex((candidate) => `${candidate.documentId ?? ""}-${candidate.chunkId ?? ""}-${candidate.page ?? ""}-${candidate.excerpt ?? ""}` === key) === index;
    });
}

function itemCount(dossier: MepaTenderAdminDossier | null) {
    const sections = Array.isArray(dossier?.sections) ? dossier!.sections : [];
    return sections.reduce(
        (sum, section) => sum + (Array.isArray(section.items) ? section.items.length : 0),
        0,
    );
}

function allDossierItems(dossier: MepaTenderAdminDossier | null) {
    const sections = Array.isArray(dossier?.sections) ? dossier!.sections : [];
    return sections.flatMap((section) => (Array.isArray(section.items) ? section.items : []));
}

function completedCount(dossier: MepaTenderAdminDossier | null) {
    return allDossierItems(dossier).filter((item) => DONE_STATUSES.has(String(item.status))).length;
}

function completionPercent(dossier: MepaTenderAdminDossier | null) {
    const total = itemCount(dossier);
    if (!total) return 0;
    return Math.round((completedCount(dossier) / total) * 100);
}

function filterItems(items: MepaAdminDossierItem[], view: ChecklistView) {
    if (view === "blocking") return items.filter((item) => item.status === "BLOCKED" || String(item.severity).toUpperCase() === "BLOCKING");
    if (view === "todo") return items.filter((item) => OPEN_STATUSES.has(String(item.status)));
    if (view === "verify") return items.filter((item) => item.status === "TO_VERIFY" || item.status === "READY" || item.status === "IN_PROGRESS" || item.status === "TO_PREPARE");
    if (view === "done") return items.filter((item) => DONE_STATUSES.has(String(item.status)));
    return items;
}

function MiniMetric({ label, value, tone = "slate" }: { label: string; value: React.ReactNode; tone?: AdminTone }) {
    return (
        <div className={`rounded-2xl p-3 ring-1 ${toneBadgeClass(tone)}`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">{label}</p>
            <p className="mt-1 text-xl font-black leading-none">{value}</p>
        </div>
    );
}

function ProgressBar({ value }: { value: number }) {
    const safeValue = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
    return (
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-neutral-800">
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${safeValue}%` }} />
        </div>
    );
}

function SectionIcon({ title, category }: { title?: string | null; category?: string | null }) {
    const text = `${title ?? ""} ${category ?? ""}`.toLowerCase();
    if (text.includes("portale") || text.includes("submission") || text.includes("invio")) return <FiUploadCloud />;
    if (text.includes("firma") || text.includes("procura") || text.includes("art. 94")) return <FiUserCheck />;
    if (text.includes("certific")) return <FiShield />;
    if (text.includes("tecnic") || text.includes("servizio")) return <FiLayers />;
    if (text.includes("scaden") || text.includes("tempi")) return <FiClock />;
    return <FiFileText />;
}

function SummaryCard({ dossier }: { dossier: MepaTenderAdminDossier }) {
    const validation = dossier.validation ?? {};
    const percent = validation.completionPercent ?? completionPercent(dossier);
    const nextAction = summaryValue(dossier, "nextBestAction", summaryValue(dossier, "recommendedImmediateAction", "Completa le attività aperte e risolvi le verifiche documentali."));
    // Historical AI summaries can still name retired workflow destinations.
    // Do not display a non-existent next step, but keep all checklist data intact.
    const visibleNextAction = /GO\/NO-GO|Prepara offerta|Submission Workspace/i.test(nextAction)
        ? "Verifica gli adempimenti aperti e completa le attività documentate nella Checklist gara."
        : nextAction;
    return (
        <FDBox radius="lg" pad="md">
            <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Avanzamento Checklist Gara</p>
                <span className="text-sm font-black text-slate-900 dark:text-white">{percent}%</span>
            </div>
            <ProgressBar value={percent} />
            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-neutral-400">
                {visibleNextAction}
            </p>
        </FDBox>
    );
}

function SourceEvidenceList({ evidence }: { evidence: MepaAdminEvidenceRef[] }) {
    if (!evidence.length) {
        return <p className="text-xs text-slate-400">Nessuna fonte documentale collegata a questo item.</p>;
    }
    return (
        <div className="space-y-2">
            {evidence.slice(0, 3).map((ref, index) => (
                <div key={`${ref.documentId ?? "source"}-${ref.chunkId ?? index}-${index}`} className="rounded-2xl border border-slate-100 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-300"><FiLink /> Fonte {index + 1}</span>
                        {ref.documentTitle && <span>{ref.documentTitle}</span>}
                        {ref.page != null && <span>pag. {ref.page}</span>}
                        {ref.sectionTitle && <span>{compactText(ref.sectionTitle, 80)}</span>}
                    </div>
                    {ref.excerpt && <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-neutral-300">{compactText(ref.excerpt, 360)}</p>}
                </div>
            ))}
            {evidence.length > 3 && <p className="text-xs font-semibold text-slate-400">+{evidence.length - 3} fonti aggiuntive disponibili.</p>}
        </div>
    );
}

function ManualChecklistItemForm({
    loading,
    onSubmit,
    onCancel,
}: {
    loading: boolean;
    onSubmit?: (item: {
        title: string;
        description?: string | null;
        domain: ManualChecklistDomain;
        mandatoryLevel: ManualChecklistMandatoryLevel;
        decisionRelevance: ManualChecklistDecisionRelevance;
        ownerRole?: string | null;
        notes?: string | null;
    }) => Promise<boolean | void> | boolean | void;
    onCancel: () => void;
}) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [domain, setDomain] = useState<ManualChecklistDomain>("ADMINISTRATIVE");
    const [mandatoryLevel, setMandatoryLevel] = useState<ManualChecklistMandatoryLevel>("CONDITIONAL");
    const [decisionRelevance, setDecisionRelevance] = useState<ManualChecklistDecisionRelevance>("GO_NO_GO_INPUT");
    const [ownerRole, setOwnerRole] = useState("");
    const [notes, setNotes] = useState("");

    const handleSubmit = async () => {
        if (title.trim().length < 3 || !onSubmit) return;
        const ok = await onSubmit({
            title: title.trim(),
            description: description.trim() || null,
            domain,
            mandatoryLevel,
            decisionRelevance,
            ownerRole: ownerRole.trim() || null,
            notes: notes.trim() || null,
        });
        if (ok !== false) onCancel();
    };

    return (
        <div className="mb-6 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/50 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900">
                        <FiPlus />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300">Nuova attività manuale</p>
                        <h4 className="mt-1 text-base font-black text-slate-950 dark:text-white">Aggiungi un controllo alla Checklist Gara</h4>
                        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-neutral-400">
                            Inserisci un'attività che l'amministrazione vuole tracciare. Rimarrà nella checklist anche dopo una rigenerazione AI.
                        </p>
                    </div>
                </div>
                <FDButton
                    type="button"
                    variant="ghost"
                    color="neutral"
                    radius="xl"
                    size="small"
                    icon={<FiX />}
                    onClick={onCancel}
                    disabled={loading}
                    className="self-start"
                >
                    Chiudi
                </FDButton>
            </div>

            <div className="space-y-6 p-5">
                <section>
                    <div className="mb-3">
                        <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">Dettagli attività</p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">Descrivi in modo operativo cosa deve essere fatto e chi dovrebbe occuparsene.</p>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <FDInput
                            label="Titolo attività"
                            animatedLabel={false}
                            placeholder="Es. Verificare procura del firmatario"
                            helperText="Usa un titolo breve e orientato all'azione."
                            value={title}
                            onChange={(event: any) => setTitle(String(event?.target?.value ?? ""))}
                            maxLength={500}
                            size="md"
                            radius="2xl"
                            color="light"
                            fullWidth
                            disabled={loading}
                        />
                        <FDInput
                            label="Responsabile / ruolo"
                            animatedLabel={false}
                            placeholder="Es. Amministrazione gare"
                            helperText="Può essere una persona, un team o un ruolo."
                            value={ownerRole}
                            onChange={(event: any) => setOwnerRole(String(event?.target?.value ?? ""))}
                            maxLength={120}
                            size="md"
                            radius="2xl"
                            color="light"
                            fullWidth
                            disabled={loading}
                        />
                    </div>
                    <div className="mt-5">
                        <p className="mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300">Descrizione</p>
                        <FDTextArea
                            placeholder="Spiega cosa va verificato, preparato o confermato..."
                            helperText="Aggiungi il contesto necessario per permettere a chi prende in carico l'attività di capire subito cosa fare."
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            rows={4}
                            autoResize={false}
                            maxLength={4000}
                            showCount
                            fullWidth
                            size="md"
                            radius="2xl"
                            color="light"
                            className="min-h-[120px] bg-white dark:bg-neutral-900"
                            disabled={loading}
                        />
                    </div>
                </section>

                <section className="rounded-[22px] border border-slate-100 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/50">
                    <div className="mb-4">
                        <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">Classificazione operativa</p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">Queste informazioni determinano dove compare l'attività e se deve essere risolta prima della decisione.</p>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-3">
                        <FDSelect
                            label="Area"
                            animatedLabel={false}
                            options={MANUAL_DOMAIN_OPTIONS}
                            value={domain}
                            onChange={(value) => { const next = singleSelectValue(value); if (next) setDomain(next as any); }}
                            helperText="Ambito di lavoro principale."
                            size="md"
                            radius="2xl"
                            color="light"
                            fullWidth
                            clearable={false}
                            disabled={loading}
                            menuPortal
                            menuZIndex={1700}
                        />
                        <FDSelect
                            label="Obbligatorietà"
                            animatedLabel={false}
                            options={MANUAL_MANDATORY_OPTIONS}
                            value={mandatoryLevel}
                            onChange={(value) => { const next = singleSelectValue(value); if (next) setMandatoryLevel(next as any); }}
                            helperText="Quanto è vincolante questa attività."
                            size="md"
                            radius="2xl"
                            color="light"
                            fullWidth
                            clearable={false}
                            disabled={loading}
                            menuPortal
                            menuZIndex={1700}
                        />
                        <FDSelect
                            label="Impatto sulla decisione"
                            animatedLabel={false}
                            options={MANUAL_DECISION_OPTIONS}
                            value={decisionRelevance}
                            onChange={(value) => { const next = singleSelectValue(value); if (next) setDecisionRelevance(next as any); }}
                            helperText="Scegli se questa verifica è prioritaria per la partecipazione."
                            size="md"
                            radius="2xl"
                            color="light"
                            fullWidth
                            clearable={false}
                            disabled={loading}
                            menuPortal
                            menuZIndex={1700}
                        />
                    </div>
                </section>

                <section>
                    <p className="mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300">Note iniziali</p>
                    <FDTextArea
                        placeholder="Aggiungi riferimenti, indicazioni operative o informazioni utili..."
                        helperText="Facoltativo. Le note potranno essere aggiornate anche successivamente."
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        rows={4}
                        autoResize={false}
                        maxLength={4000}
                        showCount
                        fullWidth
                        size="md"
                        radius="2xl"
                        color="light"
                        className="min-h-[108px] bg-white dark:bg-neutral-900"
                        disabled={loading}
                    />
                </section>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/40 sm:flex-row sm:items-center sm:justify-end">
                <FDButton
                    type="button"
                    variant="ghost"
                    color="neutral"
                    radius="xl"
                    size="medium"
                    onClick={onCancel}
                    disabled={loading}
                    className="w-full sm:w-auto"
                >
                    Annulla
                </FDButton>
                <FDButton
                    type="button"
                    variant="solid"
                    color="primary"
                    radius="xl"
                    size="medium"
                    icon={<FiPlus />}
                    disabled={loading || title.trim().length < 3}
                    loading={loading}
                    onClick={handleSubmit}
                    className="w-full sm:w-auto"
                >
                    Aggiungi attività
                </FDButton>
            </div>
        </div>
    );
}

function ItemCard({
    item,
    loading,
    onUpdate,
    onDelete,
    relatedItemsById,
    canManage,
}: {
    item: MepaAdminDossierItem;
    loading: boolean;
    onUpdate: (itemId: string, patch: any) => void;
    onDelete?: (itemId: string, expectedRevision?: number) => Promise<boolean | void> | boolean | void;
    relatedItemsById?: Map<string, MepaAdminDossierItem>;
    canManage?: boolean;
}) {
    const [notesOpen, setNotesOpen] = useState(false);
    const [sourcesOpen, setSourcesOpen] = useState(false);
    const [notes, setNotes] = useState(item.notes ?? "");
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editTitle, setEditTitle] = useState(getItemTitle(item));
    const [editDescription, setEditDescription] = useState(item.description ?? "");
    const [editOwnerRole, setEditOwnerRole] = useState(item.ownerRole ?? "");
    useEffect(() => setNotes(item.notes ?? ""), [item.notes]);
    useEffect(() => {
        setEditTitle(getItemTitle(item));
        setEditDescription(item.description ?? "");
        setEditOwnerRole(item.ownerRole ?? "");
    }, [item.title, item.label, item.description, item.ownerRole]);
    const withRevision = (patch: Record<string, unknown>) => ({
        ...(typeof item.workItemRevision === "number" ? { expectedRevision: item.workItemRevision } : {}),
        ...patch,
    });

    const evidence = getEvidence(item);
    const title = getItemTitle(item);
    const action = getActionRequired(item);
    const blocking = item.status === "BLOCKED" || String(item.severity).toUpperCase() === "BLOCKING";
    const relatedItems = (Array.isArray(item.relatedWorkItemIds) ? item.relatedWorkItemIds : [])
        .map((id) => relatedItemsById?.get(id) ?? null)
        .filter((candidate): candidate is MepaAdminDossierItem => Boolean(candidate));
    const relatedMissingDocuments = relatedItems.filter(
        (candidate) => String(candidate.workItemKind ?? "").toUpperCase() === "MISSING_DOCUMENT",
    );
    const relatedRequirements = relatedItems.filter(
        (candidate) => String(candidate.workItemKind ?? "").toUpperCase() !== "MISSING_DOCUMENT",
    );

    return (
        <article className={`rounded-[24px] border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-neutral-900 ${blocking ? "border-red-200 ring-1 ring-red-100 dark:border-red-900 dark:ring-red-950" : "border-slate-100 dark:border-neutral-800"}`}>
            <div className="flex items-start gap-3">
                <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl text-base ring-1 ${toneBadgeClass(blocking ? "red" : statusTone(item.status))}`}>
                    {categoryIcon(item.category)}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ring-1 ${toneBadgeClass(statusTone(item.status))}`}>
                            {statusLabel(item.status)}
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${toneBadgeClass(severityTone(item.severity))}`}>
                            {severityLabel(item.severity)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">
                            {categoryLabel(item.category)}
                        </span>
                        {item.manual && (
                            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700 ring-1 ring-purple-100 dark:bg-purple-950/30 dark:text-purple-200 dark:ring-purple-900">
                                Aggiunta manualmente
                            </span>
                        )}
                    </div>
                    <h5 className="mt-3 text-sm font-black leading-5 text-slate-900 dark:text-white">{title}</h5>
                    {item.description && <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">{compactText(item.description, 320)}</p>}
                </div>
            </div>

            {relatedMissingDocuments.length > 0 && (
                <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em]">Documento collegato da reperire</p>
                    {relatedMissingDocuments.slice(0, 2).map((related) => (
                        <p key={related.itemId} className="mt-1 text-xs leading-5">
                            {getItemTitle(related)} · {statusLabel(related.status)}
                        </p>
                    ))}
                </div>
            )}

            {relatedRequirements.length > 0 && (
                <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-3 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em]">Requisito collegato</p>
                    {relatedRequirements.slice(0, 2).map((related) => (
                        <p key={related.itemId} className="mt-1 text-xs leading-5">
                            {getItemTitle(related)} · {String(related.processingStage ?? "PROCESSING") === "SUBMISSION" ? "gestito in Submission" : statusLabel(related.status)}
                        </p>
                    ))}
                </div>
            )}

            <div className="mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Azione richiesta</p>
                <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-neutral-200">{action}</p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-slate-500 dark:text-neutral-400">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-neutral-800">Owner: {ownerLabel(item.ownerRole)}</span>
                {item.dueAt && <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-neutral-800">Scadenza: {formatDateTime(item.dueAt)}</span>}
                <button type="button" onClick={() => setSourcesOpen((value) => !value)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 transition hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700">
                    {sourcesOpen ? <FiChevronDown /> : <FiChevronRight />} Fonti: {evidence.length}
                </button>
            </div>

            {sourcesOpen && <div className="mt-3"><SourceEvidenceList evidence={evidence} /></div>}

            <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={loading} onClick={() => onUpdate(item.itemId, withRevision({ status: nextStatus(item.status) }))} className={buttonClass("secondary")}>Avanza</button>
                <button type="button" disabled={loading} onClick={() => onUpdate(item.itemId, withRevision({ status: "VERIFIED" }))} className={buttonClass("primary")}><FiCheckCircle /> Verificato</button>
                <button type="button" disabled={loading} onClick={() => onUpdate(item.itemId, withRevision({ status: "NOT_APPLICABLE" }))} className={buttonClass("secondary")}>N/A</button>
                <button type="button" disabled={loading} onClick={() => onUpdate(item.itemId, withRevision({ status: "BLOCKED" }))} className={buttonClass("danger")}><FiAlertTriangle /> Blocca</button>
                <button type="button" onClick={() => setNotesOpen((value) => !value)} className={buttonClass("ghost")}>Note</button>
                {canManage && (
                    <FDButton type="button" variant="ghost" color="neutral" radius="xl" size="small" icon={<FiEdit2 />} onClick={() => setEditOpen((value) => !value)} disabled={loading}>
                        Modifica
                    </FDButton>
                )}
                {canManage && item.manual && (
                    <FDButton
                        type="button"
                        variant="ghost"
                        radius="xl"
                        size="small"
                        icon={<FiTrash2 />}
                        onClick={() => setDeleteOpen(true)}
                        disabled={loading}
                    >
                        Elimina
                    </FDButton>
                )}
            </div>

            {deleteOpen && item.manual && (
                <div className="mt-4 rounded-[22px] border border-red-100 bg-red-50/70 p-4 dark:border-red-900/50 dark:bg-red-950/20">
                    <p className="text-sm font-black text-red-800 dark:text-red-200">Eliminare questa attività?</p>
                    <p className="mt-1 text-xs leading-5 text-red-700/80 dark:text-red-300/80">
                        Verrà rimossa dalla Checklist Gara e non ricomparirà con una rigenerazione AI. La rimozione resta tracciata nel Workplan.
                    </p>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                        <FDButton
                            type="button"
                            variant="ghost"
                            color="neutral"
                            radius="xl"
                            size="small"
                            onClick={() => setDeleteOpen(false)}
                            disabled={loading}
                        >
                            Annulla
                        </FDButton>
                        <FDButton
                            type="button"
                            variant="solid"
                            radius="xl"
                            size="small"
                            icon={<FiTrash2 />}
                            onClick={async () => {
                                const ok = await onDelete?.(item.itemId, item.workItemRevision);
                                if (ok !== false) setDeleteOpen(false);
                            }}
                            disabled={loading}
                            loading={loading}
                        >
                            Elimina attività
                        </FDButton>
                    </div>
                </div>
            )}

            {notesOpen && (
                <div className="mt-4 rounded-[22px] border border-slate-100 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/50">
                    <p className="mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300">Note operative</p>
                    <FDTextArea
                        placeholder="Aggiungi riferimenti, chiarimenti o indicazioni per chi prenderà in carico l'attività..."
                        helperText="Le note restano associate a questa attività della Checklist."
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        rows={4}
                        autoResize={false}
                        maxLength={4000}
                        showCount
                        fullWidth
                        size="md"
                        radius="2xl"
                        color="light"
                        className="min-h-[108px] bg-white dark:bg-neutral-900"
                        disabled={loading}
                    />
                    <div className="mt-3 flex justify-end">
                        <FDButton
                            type="button"
                            variant="solid"
                            color="primary"
                            radius="xl"
                            size="small"
                            icon={<FiSave />}
                            disabled={loading}
                            loading={loading}
                            onClick={() => onUpdate(item.itemId, withRevision({ notes }))}
                        >
                            Salva note
                        </FDButton>
                    </div>
                </div>
            )}

            {editOpen && canManage && (
                <div className="mt-4 overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950/50">
                        <div className="flex items-center gap-2">
                            <div className="grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900">
                                <FiEdit2 />
                            </div>
                            <div>
                                <p className="text-xs font-black text-slate-900 dark:text-white">Modifica attività</p>
                                <p className="mt-0.5 text-[11px] text-slate-400">Correggi il testo operativo senza alterare fonti o classificazione documentale.</p>
                            </div>
                        </div>
                    </div>
                    <div className="space-y-4 p-4">
                        <div className="grid gap-4 lg:grid-cols-2">
                            <FDInput
                                label="Titolo"
                                animatedLabel={false}
                                placeholder="Titolo operativo dell'attività"
                                helperText="Il titolo originale resta disponibile nella lineage."
                                value={editTitle}
                                onChange={(event: any) => setEditTitle(String(event?.target?.value ?? ""))}
                                maxLength={500}
                                size="md"
                                radius="2xl"
                                color="light"
                                fullWidth
                                disabled={loading}
                            />
                            <FDInput
                                label="Responsabile / ruolo"
                                animatedLabel={false}
                                placeholder="Es. Amministrazione gare"
                                helperText="Puoi indicare una persona, un team o un ruolo."
                                value={editOwnerRole}
                                onChange={(event: any) => setEditOwnerRole(String(event?.target?.value ?? ""))}
                                maxLength={120}
                                size="md"
                                radius="2xl"
                                color="light"
                                fullWidth
                                disabled={loading}
                            />
                        </div>
                        <div>
                            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300">Descrizione</p>
                            <FDTextArea
                                placeholder="Aggiorna la descrizione operativa dell'attività..."
                                helperText="Questa modifica riguarda solo il testo mostrato agli utenti."
                                value={editDescription}
                                onChange={(event) => setEditDescription(event.target.value)}
                                rows={4}
                                autoResize={false}
                                maxLength={4000}
                                showCount
                                fullWidth
                                size="md"
                                radius="2xl"
                                color="light"
                                className="min-h-[112px] bg-white dark:bg-neutral-900"
                                disabled={loading}
                            />
                        </div>
                    </div>
                    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950/40 sm:flex-row sm:justify-end">
                        <FDButton
                            type="button"
                            variant="ghost"
                            color="neutral"
                            radius="xl"
                            size="small"
                            onClick={() => setEditOpen(false)}
                            disabled={loading}
                        >
                            Annulla
                        </FDButton>
                        <FDButton
                            type="button"
                            variant="solid"
                            color="primary"
                            radius="xl"
                            size="small"
                            icon={<FiSave />}
                            disabled={loading || editTitle.trim().length < 1}
                            loading={loading}
                            onClick={() => {
                                onUpdate(item.itemId, withRevision({
                                    title: editTitle.trim(),
                                    description: editDescription.trim() || null,
                                    ownerRole: editOwnerRole.trim() || null,
                                }));
                                setEditOpen(false);
                            }}
                        >
                            Salva modifiche
                        </FDButton>
                    </div>
                </div>
            )}
        </article>
    );
}

function CompanyProfileCard({
    dossier,
    profileVersion,
    versions,
    loading,
    onSaveVersion,
    onActivateVersion,
}: {
    dossier: MepaTenderAdminDossier;
    profileVersion?: MepaCompanyProfileVersion | null;
    versions?: MepaCompanyProfileVersion[];
    loading?: boolean;
    onSaveVersion?: (params: { profile: Record<string, any>; changeReason?: string | null; activate?: boolean }) => void;
    onActivateVersion?: (profileId: string) => void;
}) {
    const profile = profileVersion?.profile ?? dossier.companyProfile ?? null;
    const coverage = profileVersion?.profileCoverage ?? dossier.companyProfileCoverage ?? null;
    const [editorOpen, setEditorOpen] = useState(false);
    const [jsonDraft, setJsonDraft] = useState(safeJson(profile));
    const [changeReason, setChangeReason] = useState("Aggiornamento amministrativo profilo Focelda");

    useEffect(() => {
        setJsonDraft(safeJson(profile));
    }, [profile]);

    const parseError = useMemo(() => {
        if (!editorOpen) return null;
        try {
            JSON.parse(jsonDraft || "{}");
            return null;
        } catch (error: any) {
            return error?.message || "JSON non valido";
        }
    }, [editorOpen, jsonDraft]);

    if (!profile) return null;

    const certifications = Array.isArray(profile.certifications) ? profile.certifications : [];
    const expiredCertifications = Array.isArray(coverage?.expiredCertifications) ? coverage.expiredCertifications : [];
    const subjects = Array.isArray(profile.publicProcurementSubjects?.art94Dlgs36_2023) ? profile.publicProcurementSubjects.art94Dlgs36_2023 : [];
    const folders = Array.isArray(profile.recommendedFolders) ? profile.recommendedFolders : [];
    const activeVersion = profileVersion?.version ?? dossier.aiMeta?.companyProfile?.version;
    const activeStatus = profileVersion?.status ?? dossier.aiMeta?.companyProfile?.status ?? "SNAPSHOT";

    const handleSave = (activate: boolean) => {
        try {
            const parsed = JSON.parse(jsonDraft || "{}");
            onSaveVersion?.({ profile: parsed, changeReason, activate });
        } catch {
            // parseError already renders the issue; avoid duplicate snackbar here.
        }
    };

    return (
        <div className="space-y-4">
            <div className="rounded-[28px] border border-purple-100 bg-purple-50/70 p-4 dark:border-purple-900/60 dark:bg-purple-950/20">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-purple-600 dark:text-purple-300">Fascicolo aziendale Focelda</p>
                        <h4 className="mt-2 text-lg font-black text-slate-900 dark:text-white">{nestedValue(profile, "company.legalName", "FOCELDA S.p.A.")}</h4>
                        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            Base dati aziendale versionata usata dall’agent amministrativo per DURC, certificazioni, IBAN, soggetti art. 94, firma e scadenze.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-purple-700 dark:text-purple-200">
                            <span>Versione attiva: {activeVersion ?? "n.d."}</span>
                            <span>Stato: {String(activeStatus)}</span>
                            {profileVersion?.updatedAt && <span>Aggiornata: {formatDate(profileVersion.updatedAt)}</span>}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${toneBadgeClass(coverage?.durcExpired ? "red" : "emerald")}`}>
                            DURC {coverage?.durcExpired ? "da aggiornare" : "regolare"}
                        </span>
                        <button type="button" onClick={() => setEditorOpen((value) => !value)} className={buttonClass("secondary")}>Gestisci profilo</button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <InfoMini label="CF / P.IVA" value={`${nestedValue(profile, "company.taxCode")} / ${nestedValue(profile, "company.vatNumber")}`} />
                <InfoMini label="Legale rappresentante" value={nestedValue(profile, "governance.legalRepresentative.fullName")} />
                <InfoMini label="PEC legale" value={nestedValue(profile, "contacts.legalPec")} />
                <InfoMini label="DURC scadenza" value={nestedValue(profile, "socialSecurityAndInsurance.durc.expiresAt")} />
                <InfoMini label="Certificazioni valide" value={`${coverage?.validCertificationsCount ?? "—"}/${coverage?.certificationsCount ?? certifications.length}`} />
                <InfoMini label="Soggetti art.94" value={String(subjects.length)} />
                <InfoMini label="Dipendenti medi" value={nestedValue(profile, "employment.employeesOfficialAverage2025")} />
                <InfoMini label="Fatturato triennio" value={formatMoney(profile.finance?.lastThreeYearsRevenue)} />
            </div>

            {expiredCertifications.length > 0 && (
                <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900">
                    <b>Certificazioni da verificare o aggiornare.</b>
                    <p className="mt-1 leading-6">{expiredCertifications.map((cert: any) => `${cert.code} scadenza ${cert.expiresAt}`).join(" · ")}</p>
                </div>
            )}

            {editorOpen && (
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Governance profilo aziendale</p>
                            <h5 className="mt-1 font-bold text-slate-900 dark:text-white">Crea nuova versione del profilo Focelda</h5>
                            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-neutral-400">
                                Le versioni attive sono immutabili: ogni modifica crea una nuova versione in <b>mepa_company_profiles</b>.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" disabled={loading || Boolean(parseError)} onClick={() => handleSave(false)} className={buttonClass("secondary")}><FiSave /> Salva bozza</button>
                            <button type="button" disabled={loading || Boolean(parseError)} onClick={() => handleSave(true)} className={buttonClass("primary")}><FiSave /> Salva e attiva</button>
                        </div>
                    </div>
                    <input
                        value={changeReason}
                        onChange={(event) => setChangeReason(event.target.value)}
                        className="mt-4 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950"
                        placeholder="Motivo della modifica"
                    />
                    <textarea
                        value={jsonDraft}
                        onChange={(event) => setJsonDraft(event.target.value)}
                        className="mt-3 min-h-[360px] w-full rounded-2xl border border-slate-200 bg-slate-950 px-3 py-3 font-mono text-xs leading-5 text-slate-100 outline-none focus:border-blue-400 dark:border-neutral-700"
                        spellCheck={false}
                    />
                    {parseError && <p className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-200">JSON non valido: {parseError}</p>}
                    {Array.isArray(versions) && versions.length > 0 && (
                        <div className="mt-4 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Versioni recenti</p>
                            {versions.slice(0, 6).map((version: any) => (
                                <div key={version._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-neutral-950">
                                    <span className="font-bold text-slate-700 dark:text-neutral-200">v{version.version} · {version.status} · {version.changeReason || "senza nota"}</span>
                                    {version.status !== "ACTIVE" && <button type="button" disabled={loading} onClick={() => onActivateVersion?.(version._id)} className={buttonClass("secondary")}>Attiva</button>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="flex flex-col">
                <div className="rounded-2xl border border-slate-100 p-4 dark:border-neutral-800">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Certificazioni e registri</p>
                    <div className="mt-3 space-y-2">
                        {certifications.slice(0, 8).map((cert: any) => (
                            <div key={cert.code} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-neutral-950">
                                <div>
                                    <p className="font-bold text-slate-800 dark:text-neutral-100">{cert.label}</p>
                                    <p className="mt-1 text-slate-500 dark:text-neutral-400">{cert.certificateNumber} · {cert.issuer}</p>
                                </div>
                                <span className="shrink-0 rounded-full bg-white px-2 py-1 font-bold text-slate-500 dark:bg-neutral-900">{cert.expiresAt ?? "n.d."}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4 dark:border-neutral-800">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">Struttura fascicolo consigliata</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {folders.map((folder: string) => (
                            <span key={folder} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">{folder}</span>
                        ))}
                    </div>
                    <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                        Per RTI, avvalimento o doppia firma, separare documenti Focelda, partner/mandante e raggruppamento.
                    </p>
                </div>
            </div>
        </div>
    );
}


function RiskFlagCard({ risk }: { risk: MepaAdminRiskFlag }) {
    const [sourcesOpen, setSourcesOpen] = useState(false);
    const evidence = getEvidence(risk);
    return (
        <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h5 className="text-sm font-black text-slate-900 dark:text-white">{risk.title || risk.label}</h5>
                    {risk.description && <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300">{risk.description}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${toneBadgeClass(severityTone(risk.severity))}`}>{severityLabel(risk.severity)}</span>
            </div>
            {risk.recommendedAction && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-neutral-950 dark:text-neutral-300">
                    <b>Azione:</b> {risk.recommendedAction}
                </p>
            )}
            <button type="button" onClick={() => setSourcesOpen((value) => !value)} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-300">
                {sourcesOpen ? <FiChevronDown /> : <FiChevronRight />} Fonti rischio: {evidence.length}
            </button>
            {sourcesOpen && <div className="mt-3"><SourceEvidenceList evidence={evidence} /></div>}
        </div>
    );
}

function BlockersPanel({ blockers }: { blockers: Array<any> }) {
    if (!blockers.length) {
        return (
            <div className="rounded-[28px] border border-emerald-100 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-black"><FiCheckCircle /> Nessuna attività bloccante nella Checklist Gara</div>
                <p className="mt-1 text-sm leading-6">Le attività decisionali obbligatorie non risultano bloccate. Completa comunque le verifiche ancora aperte.</p>
            </div>
        );
    }
    return (
        <div className="rounded-[28px] border border-red-100 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            <div className="flex items-center gap-2 font-black"><FiAlertTriangle /> Attività prioritarie da completare</div>
            <div className="mt-3 space-y-2">
                {blockers.slice(0, 6).map((blocker: any) => (
                    <div key={blocker.code ?? blocker.label} className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-950/70">
                        <p className="text-sm font-black">{blocker.title || blocker.label}</p>
                        {(blocker.actionRequired || blocker.label) && <p className="mt-1 text-xs leading-5 opacity-90">{blocker.actionRequired || blocker.label}</p>}
                        {blocker.ownerRole && <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] opacity-70">Owner: {ownerLabel(blocker.ownerRole)}</p>}
                    </div>
                ))}
            </div>
        </div>
    );
}

function ChecklistSection({
    section,
    loading,
    view,
    onUpdate,
    onDelete,
    relatedItemsById,
    canManage,
}: {
    section: any;
    loading: boolean;
    view: ChecklistView;
    onUpdate: (itemId: string, patch: any) => void;
    onDelete?: (itemId: string, expectedRevision?: number) => Promise<boolean | void> | boolean | void;
    relatedItemsById: Map<string, MepaAdminDossierItem>;
    canManage?: boolean;
}) {
    const items = Array.isArray(section.items) ? section.items : [];
    const visibleItems = filterItems(items, view);
    const done = items.filter((item: any) => DONE_STATUSES.has(String(item.status))).length;
    const percent = items.length ? Math.round((done / items.length) * 100) : 0;

    if (!visibleItems.length && view !== "all") return null;

    return (
        <section className="rounded-[28px] border border-slate-100 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900">
                        <SectionIcon title={section.title} category={section.key} />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Gruppo operativo</p>
                        <h4 className="mt-1 font-black text-slate-900 dark:text-white">{section.title}</h4>
                        {section.description && <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-neutral-400">{section.description}</p>}
                    </div>
                </div>
                <div className="min-w-[160px]">
                    <div className="mb-2 flex justify-between text-xs font-bold text-slate-500 dark:text-neutral-400">
                        <span>{done}/{items.length}</span>
                        <span>{percent}%</span>
                    </div>
                    <ProgressBar value={percent} />
                </div>
            </div>
            <div className="mt-4 grid gap-3 xl:grid-cols-2">
                {visibleItems.map((item: MepaAdminDossierItem) => (
                    <ItemCard key={item.itemId} item={item} loading={loading} onUpdate={onUpdate} onDelete={onDelete} relatedItemsById={relatedItemsById} canManage={canManage} />
                ))}
            </div>
        </section>
    );
}

function ViewFilter({ value, onChange, counts }: { value: ChecklistView; onChange: (value: ChecklistView) => void; counts: Record<ChecklistView, number> }) {
    const options: Array<{ value: ChecklistView; label: string }> = [
        { value: "all", label: `Tutti (${counts.all})` },
        { value: "blocking", label: `Bloccanti (${counts.blocking})` },
        { value: "todo", label: `Da fare (${counts.todo})` },
        { value: "verify", label: `Da verificare (${counts.verify})` },
        { value: "done", label: `Chiusi (${counts.done})` },
    ];
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    onClick={() => onChange(option.value)}
                    className={`rounded-full px-3 py-1.5 text-xs font-black ring-1 transition ${value === option.value ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700 dark:hover:bg-neutral-800"}`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

export function AdminDossierTab(props: any) {
    const dossier: MepaTenderAdminDossier | null = props.adminDossier ?? null;
    const [view, setView] = useState<ChecklistView>("all");
    const [createOpen, setCreateOpen] = useState(false);
    const canManage = true;
    const loading = [
        "admin-dossier",
        "admin-dossier-generate",
        "admin-dossier-item",
        "admin-dossier-item-create",
        "admin-dossier-item-delete",
        "admin-dossier-final-check",
        "admin-dossier-export",
        "company-profile-save",
        "company-profile-activate",
    ].includes(String(props.loading ?? ""));

    if (!dossier) {
        return (
            <Panel
                title="Checklist gara"
                icon={<FiClipboard className="text-blue-600" />}
                onHoverTitle="Genera la Checklist Gara governata dai documenti indicizzati e dal Canonical Workplan."
            >
                <EmptyState text="La Checklist Gara non è ancora stata generata. L’agent arricchirà i Work Item canonici senza creare una seconda checklist; le attività di invio saranno gestite nella tab Submission dopo il GO." />
                <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" disabled={loading} onClick={() => props.onGenerateAdminDossier?.(true)} className={buttonClass("primary")}>
                        <FiRefreshCw /> Genera checklist AI
                    </button>
                    <button type="button" disabled={loading} onClick={() => props.onLoadAdminDossier?.()} className={buttonClass("secondary")}>
                        Ricarica
                    </button>
                </div>
            </Panel>
        );
    }

    const validation = dossier.validation ?? {};
    const sections = Array.isArray(dossier.sections) ? dossier.sections : [];
    const risks = Array.isArray(dossier.riskFlags) ? dossier.riskFlags : [];
    const blockers = Array.isArray(validation.blockers) ? validation.blockers : [];
    const allItems = allDossierItems(dossier);
    const relatedProjectionItems = [
        ...allItems,
        ...(Array.isArray(dossier.finalChecks) ? dossier.finalChecks : []),
    ];
    const relatedItemsById = new Map(relatedProjectionItems.map((item) => [item.itemId, item] as const));
    const counts: Record<ChecklistView, number> = {
        all: allItems.length,
        blocking: allItems.filter((item) => item.status === "BLOCKED" || String(item.severity).toUpperCase() === "BLOCKING").length,
        todo: allItems.filter((item) => OPEN_STATUSES.has(String(item.status))).length,
        verify: allItems.filter((item) => item.status === "TO_VERIFY" || item.status === "READY" || item.status === "IN_PROGRESS" || item.status === "TO_PREPARE").length,
        done: allItems.filter((item) => DONE_STATUSES.has(String(item.status))).length,
    };
    const highRisks = validation.highRiskFlags ?? risks.filter((risk) => ["HIGH", "BLOCKING"].includes(String(risk.severity))).length;
    const percent = validation.completionPercent ?? completionPercent(dossier);

    return (
        <div className="space-y-5">
            <Panel
                title="Checklist gara"
                icon={<FiClipboard className="text-blue-600" />}
                onHoverTitle="Elenco operativo degli adempimenti e delle verifiche della gara."
            >
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-4xl">
                        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600 dark:text-blue-300">Administrative compliance agent</p>
                        <h2 className="mt-2 text-2xl font-black text-slate-950 dark:text-white">Cosa dobbiamo chiarire e completare per la gara</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            Qui trovi le attività da verificare e completare, con responsabili, stato e fonti documentali. La struttura della checklist sarà rivista in una fase dedicata.
                        </p>
                        {dossier.generatedAt && <p className="mt-1 text-xs text-slate-400">Generato: {formatDateTime(dossier.generatedAt)}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={loading} onClick={() => props.onGenerateAdminDossier?.(true)} className={buttonClass("secondary")}><FiRefreshCw /> Rigenera AI</button>
                        <button type="button" disabled={loading} onClick={() => props.onRunAdminFinalCheck?.()} className={buttonClass("primary")}><FiCheckCircle /> Controllo finale</button>
                        <button type="button" disabled={loading} onClick={() => props.onExportAdminDossier?.()} className={buttonClass("secondary")}><FiDownload /> Export</button>
                    </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-6">
                    <MiniMetric label="Stato" value={dossierStatusLabel(dossier.status)} tone={dossierStatusTone(dossier.status)} />
                    <MiniMetric label="Completati" value={`${completedCount(dossier)}/${itemCount(dossier)}`} tone="blue" />
                    <MiniMetric label="Avanzamento" value={`${percent}%`} tone={percent >= 80 ? "emerald" : percent >= 40 ? "amber" : "red"} />
                    <MiniMetric label="Bloccanti" value={String(blockers.length)} tone={blockers.length ? "red" : "emerald"} />
                    <MiniMetric label="Rischi alti" value={String(highRisks)} tone={highRisks ? "amber" : "emerald"} />
                    <MiniMetric label="Da verificare" value={String(validation.pendingRequiredItems ?? counts.verify)} tone={(validation.pendingRequiredItems ?? counts.verify) ? "amber" : "emerald"} />
                </div>
            </Panel>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(360px,0.8fr)]">
                <div className="space-y-5">
                    <SummaryCard dossier={dossier} />
                    <BlockersPanel blockers={blockers} />

                    <Panel title="Checklist operativa" icon={<FiCheckSquare className="text-blue-600" />}>
                        <div className="mb-5">
                            <p className="max-w-2xl text-sm leading-6 text-slate-500 dark:text-neutral-400">
                                Lavora gli adempimenti in ordine di priorità. I codici tecnici sono nascosti: l’utente vede solo azione, owner, stato e fonti.
                            </p>
                            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="min-w-0 flex-1">
                                    <ViewFilter value={view} onChange={setView} counts={counts} />
                                </div>
                                {canManage && (
                                    <div className="sm:ml-auto sm:shrink-0">
                                        <FDButton
                                            type="button"
                                            variant="solid"
                                            color="primary"
                                            radius="xl"
                                            size="medium"
                                            icon={<FiPlus />}
                                            onClick={() => setCreateOpen(true)}
                                            disabled={loading || createOpen}
                                            className="w-full sm:w-auto"
                                        >
                                            {createOpen ? "Aggiunta in corso" : "Aggiungi attività"}
                                        </FDButton>
                                    </div>
                                )}
                            </div>
                        </div>
                        {createOpen && canManage && (
                            <ManualChecklistItemForm
                                loading={loading}
                                onSubmit={props.onCreateAdminDossierItem}
                                onCancel={() => setCreateOpen(false)}
                            />
                        )}
                        <div className="space-y-4">
                            {sections.map((section) => (
                                <ChecklistSection key={section.key} section={section} loading={loading} view={view} onUpdate={props.onUpdateAdminDossierItem} onDelete={props.onDeleteAdminDossierItem} relatedItemsById={relatedItemsById} canManage={canManage} />
                            ))}
                        </div>
                    </Panel>

                    <div className="rounded-[28px] border border-blue-100 bg-blue-50/60 p-4 text-sm leading-6 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200">
                        <b>Verifiche aperte:</b> controlla i requisiti ancora da confermare e aggiorna le attività documentate. Gli adempimenti relativi all’invio saranno riesaminati nella futura revisione della checklist.
                    </div>
                </div>

                <aside className="space-y-5">
                    <Panel title="Fascicolo Focelda" icon={<FiBriefcase className="text-purple-600" />}>
                        <CompanyProfileCard
                            dossier={dossier}
                            profileVersion={props.companyProfile}
                            versions={props.companyProfileVersions}
                            loading={loading}
                            onSaveVersion={props.onSaveCompanyProfileVersion}
                            onActivateVersion={props.onActivateCompanyProfile}
                        />
                    </Panel>

                    {risks.length > 0 && (
                        <Panel title="Rischi amministrativi" icon={<FiShield className="text-amber-500" />}>
                            <div className="space-y-3">
                                {risks.map((risk) => <RiskFlagCard key={risk.code} risk={risk} />)}
                            </div>
                        </Panel>
                    )}
                </aside>
            </div>
        </div>
    );
}
