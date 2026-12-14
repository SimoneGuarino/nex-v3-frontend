import React, { useCallback, useMemo, useRef, useState } from "react";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiChevronDown,
    FiCopy,
    FiDownload,
    FiFileText,
    FiMoreHorizontal,
    FiRefreshCw,
} from "react-icons/fi";
import { enqueueSnackbar } from "components/MessageBox";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import {
    buildDossierRequirementGroupPresentation,
    pickDossierSections,
} from "../../utils/dossier";
import type {
    MepaAgentRunTrace,
    MepaDossierOperationalReport,
    MepaDossierRequirementsProjection,
} from "../../types";
import {
    ActionCard,
    CriticalityCard,
    EvidenceHint,
    ValidationActions,
    ValidationStatusBadge,
} from "../validation";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { EvidenceCollectionHint } from "../../components/evidence/EvidenceCollectionViewer";
import { isAggregateDossierEvidenceSection } from "../../utils/evidenceCollection";

const REQUIREMENT_TEXT_KEYS = [
    "operationalRequirements",
    "administrativeRequirements",
    "deliveryConstraints",
    "warrantyConstraints",
    "warnings",
] as const;

const REQUIREMENT_OBJECT_KEYS = ["certifications", "companyFit"] as const;

const normalizeRequirementTextArray = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    return value
        .map((item) => {
            if (typeof item === "string") return item.trim();
            if (item && typeof item === "object") {
                const record = item as Record<string, any>;
                const text =
                    record.requirement ??
                    record.title ??
                    record.description ??
                    record.companyAction ??
                    record.name ??
                    null;
                return typeof text === "string" ? text.trim() : "";
            }
            return "";
        })
        .filter(Boolean);
};

const mergeUniqueRequirementTexts = (...arrays: unknown[]): string[] => {
    const seen = new Set<string>();
    const values: string[] = [];
    arrays.flatMap(normalizeRequirementTextArray).forEach((item) => {
        const key = item.toLowerCase().replace(/\s+/g, " ").trim();
        if (!key || seen.has(key)) return;
        seen.add(key);
        values.push(item);
    });
    return values;
};

const normalizeRequirementObjects = (value: unknown): Array<Record<string, any>> => {
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is Record<string, any> =>
        Boolean(item && typeof item === "object")
    );
};

const mergeRequirementObjects = (...arrays: unknown[]): Array<Record<string, any>> => {
    const seen = new Set<string>();
    const values: Array<Record<string, any>> = [];
    arrays.flatMap(normalizeRequirementObjects).forEach((item) => {
        const key = String(
            item.code ??
            item.requirement ??
            item.title ??
            item.name ??
            item.description ??
            JSON.stringify(item)
        ).toLowerCase();
        if (!key || seen.has(key)) return;
        seen.add(key);
        values.push(item);
    });
    return values;
};

const extractRequirementsFromAgentRun = (
    agentRun?: MepaAgentRunTrace | null
): Record<string, any> | null => {
    if (!agentRun) return null;
    const outputs = agentRun.outputs as Record<string, any> | undefined;
    const fromOutputs =
        outputs?.requirements && typeof outputs.requirements === "object" ? outputs.requirements : null;
    const fromStep = agentRun.steps?.find((step) => step.role === "REQUIREMENTS_AGENT")?.output;
    return fromOutputs ?? (fromStep && typeof fromStep === "object" ? fromStep : null);
};

const normalizeRequirementsPayload = (
    ...sources: Array<Record<string, any> | null | undefined>
) => {
    const availableSources = sources.filter((source): source is Record<string, any> =>
        Boolean(source && typeof source === "object")
    );
    if (!availableSources.length) return null;
    const normalized: Record<string, any> = {};
    REQUIREMENT_TEXT_KEYS.forEach((key) => {
        normalized[key] = mergeUniqueRequirementTexts(...availableSources.map((source) => source[key]));
    });
    REQUIREMENT_OBJECT_KEYS.forEach((key) => {
        normalized[key] = mergeRequirementObjects(...availableSources.map((source) => source[key]));
    });
    normalized.evidenceRefs = mergeRequirementObjects(
        ...availableSources.map((source) => source.evidenceRefs)
    );
    return normalized;
};

const getRequirementTotals = (requirements: any) => {
    const certifications = normalizeRequirementObjects(requirements?.certifications).length;
    const operational = normalizeRequirementTextArray(requirements?.operationalRequirements).length;
    const administrative = normalizeRequirementTextArray(
        requirements?.administrativeRequirements
    ).length;
    const delivery = normalizeRequirementTextArray(requirements?.deliveryConstraints).length;
    const warranty = normalizeRequirementTextArray(requirements?.warrantyConstraints).length;
    const warnings = normalizeRequirementTextArray(requirements?.warnings).length;
    const companyFit = normalizeRequirementObjects(requirements?.companyFit).length;
    const total =
        certifications + operational + administrative + delivery + warranty + warnings + companyFit;
    return {
        certifications,
        operational,
        administrative,
        delivery,
        warranty,
        warnings,
        companyFit,
        total,
    };
};

/**
 * Props consumed by the Dossier tab.
 *
 * Most values are read models produced by `useMepaDossierController` and
 * `useMepaProductsController`. The tab should not fetch or mutate data directly;
 * it only renders the current state and delegates user actions through callbacks.
 */
type DossierTabProps = {
    dossier: any;
    latestAgentRun?: MepaAgentRunTrace | null;
    summary?: string | null;
    report?: MepaDossierOperationalReport | null;
    onLoadReport?: () => void;
    loading?: string | null;
    criticalities?: any[];
    actions?: any[];
    onValidate?: (params: any) => void;
};

/**
 * Renders the AI dossier workspace tab.
 *
 * The dossier tab is intentionally isolated from the main MEPA page because it is a
 * heavy, evidence-rich view that is not needed during the first workspace render.
 * Keeping report, requirements and validation UI behind this feature
 * boundary reduces the orchestration cost of the page shell and makes the tab
 * ready for future React.lazy code-splitting without changing its public props.
 */
export const DossierTab = React.memo(function DossierTab({
    dossier,
    latestAgentRun,
    summary,
    report,
    onLoadReport,
    loading,
    criticalities,
    actions,
    onValidate,
}: DossierTabProps) {
    // Normalize heterogeneous dossier payloads into a consistent list of sections.
    // Memoization protects the validation cards from recalculating on unrelated
    // workspace renders.
    const sections = useMemo(() => pickDossierSections(dossier), [dossier]);
    // Requirements can come from the structured operational report or, for older
    // agent runs, directly from the latest trace output. The fallback keeps the
    // UI backward compatible during service-ai schema evolution.
    const requirementsProjection = useMemo(
        () =>
            (report?.requirementsProjection as MepaDossierRequirementsProjection | null | undefined) ??
            ((dossier as any)?.summary?.requirementsProjection as MepaDossierRequirementsProjection | null | undefined) ??
            null,
        [dossier, report?.requirementsProjection]
    );

    const executiveSynthesis = useMemo(
        () =>
            (report?.executiveSynthesis && typeof report.executiveSynthesis === "object"
                ? report.executiveSynthesis
                : (dossier as any)?.summary?.executiveSynthesis &&
                  typeof (dossier as any).summary.executiveSynthesis === "object"
                    ? (dossier as any).summary.executiveSynthesis
                    : null) as Record<string, any> | null,
        [dossier, report?.executiveSynthesis]
    );

    const actionMenuRef = useRef<HTMLButtonElement | null>(null);
    const [actionsOpen, setActionsOpen] = useState(false);

    const requirements = useMemo(
        () =>
            normalizeRequirementsPayload(
                report?.requirements as any,
                extractRequirementsFromAgentRun(latestAgentRun),
                (dossier as any)?.requirements
            ),
        [dossier, latestAgentRun, report?.requirements]
    );

    // Clipboard export is UI-only and intentionally does not touch backend state.
    // It is guarded because clipboard access can be blocked by browser policy.
    const copyMarkdown = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(report?.markdown ?? "");
            enqueueSnackbar?.("Report markdown copiato negli appunti.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco a copiare il report.", { variant: "warning" } as any);
        }
    }, [report?.markdown]);

    // Local markdown download for operational sharing. URL revocation is mandatory
    // to avoid leaking object URLs during repeated downloads in long sessions.
    const downloadMarkdown = useCallback(() => {
        const content = report?.markdown ?? "";
        const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `dossier-mepa-${report?.tenderId ?? Date.now()}.md`;
        a.click();
        URL.revokeObjectURL(url);
    }, [report?.markdown, report?.tenderId]);

    const actionMenuButtons = useMemo(
        () => [
            {
                title: "Aggiorna report",
                icon: <FiRefreshCw className="h-4 w-4" />,
                disabled: !onLoadReport || loading === "dossier-report",
                onClick: () => onLoadReport?.(),
            },
            {
                title: "Copia Markdown",
                icon: <FiCopy className="h-4 w-4" />,
                disabled: !report?.markdown,
                onClick: () => void copyMarkdown(),
            },
            {
                title: "Scarica Markdown",
                icon: <FiDownload className="h-4 w-4" />,
                disabled: !report?.markdown,
                onClick: downloadMarkdown,
            },
        ],
        [copyMarkdown, downloadMarkdown, loading, onLoadReport, report?.markdown]
    );

    return (
        <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Panel
                    title="Dossier AI strutturato"
                    onHoverTitle="Il dossier AI strutturato fornisce una sintesi operativa basata sull'analisi automatica dei documenti."
                    icon={<FiFileText className="nex-op-info" />}
                >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="w-full">
                            <h4 className="mb-3 text-sm font-bold uppercase tracking-[0.14em] nex-op-secondary">
                                Sezioni validabili del dossier
                            </h4>
                            {sections.length ? (
                                sections.map((section: any) => (
                                    <DossierSection
                                        key={section.key ?? section.title}
                                        section={section}
                                        onValidate={onValidate}
                                    />
                                ))
                            ) : report?.executiveSummary ?? summary ? (
                                <p className="text-sm leading-6 nex-op-secondary">
                                    {report?.executiveSummary ?? summary}
                                </p>
                            ) : (
                                <EmptyState text="Nessuna sezione dossier ancora disponibile." />
                            )}
                            {executiveSynthesis ? (
                                <ExecutiveSynthesisDetails synthesis={executiveSynthesis} />
                            ) : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <FDButton
                                ref={actionMenuRef}
                                radius="xl"
                                variant="outline"
                                color="neutral"
                                onClick={() => setActionsOpen((current) => !current)}
                                size="sm"
                                icon={<FiMoreHorizontal className="h-4 w-4" />}
                                rightIcon={
                                    <FiChevronDown
                                        className={`h-3.5 w-3.5 transition-transform ${actionsOpen ? "rotate-180" : ""}`}
                                    />
                                }
                                aria-expanded={actionsOpen}
                                aria-haspopup="menu"
                            >
                                Azioni
                            </FDButton>

                            <ContextMenu
                                openFor={actionsOpen ? "dossier-actions" : null}
                                pos={actionMenuRef}
                                menuButtons={actionMenuButtons}
                                onClose={() => setActionsOpen(false)}
                                placement="bottom-end"
                                className="w-[min(240px,calc(100vw-24px))]"
                                aria-label="Azioni del Dossier AI"
                            />
                        </div>
                    </div>

                </Panel>
                <Panel
                    title="Requisiti rilevati"
                    onHoverTitle="Requisiti amministrativi, operativi, tecnici e certificativi estratti dagli agenti. Le certificazioni formali sono una sottosezione, non l'intero contenuto del pannello."
                    icon={<FiCheckCircle className="nex-op-panel-success-text" />}
                >
                    {requirementsProjection ? (
                        <RequirementsProjectionView projection={requirementsProjection} />
                    ) : requirements ? (
                        <RequirementsView requirements={requirements} />
                    ) : (
                        <EmptyState text="Requisiti non ancora disponibili." />
                    )}
                </Panel>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Panel
                    title={`Criticità (${criticalities?.length ?? 0})`}
                    onHoverTitle="Le criticità rappresentano i punti critici del dossier che richiedono attenzione da parte del team operativo."
                    icon={<FiAlertTriangle className="nex-op-warning" />}
                >
                    {criticalities?.length ? (
                        <div className="flex flex-col gap-2">
                            {criticalities.map((item: any, index: number) => (
                                <CriticalityCard
                                    _key={`c-${String(item?.id ?? item?.key ?? index)}`}
                                    item={item}
                                    targetId={String(item?.id ?? item?.key ?? index)}
                                    onValidate={onValidate}
                                />
                            ))}
                        </div>
                    ) : (
                        <EmptyState text="Criticità non ancora disponibili." />
                    )}
                </Panel>
                <Panel
                    title={`Azioni suggerite (${actions?.length ?? 0})`}
                    onHoverTitle="Le azioni suggerite rappresentano le attività consigliate per il team operativo."
                    icon={<FiCheckCircle className="nex-op-info" />}
                >
                    {actions?.length ? (
                        <div className="flex flex-col gap-2">
                            {actions.map((item: any, index: number) => (
                                <ActionCard
                                    _key={`a-${String(item?.id ?? item?.key ?? index)}`}
                                    item={item}
                                    targetId={String(item?.id ?? item?.key ?? index)}
                                    onValidate={onValidate}
                                />
                            ))}
                        </div>
                    ) : (
                        <EmptyState text="Azioni suggerite non ancora disponibili." />
                    )}
                </Panel>
            </div>
        </div>
    );
});

const ExecutiveSynthesisDetails = React.memo(function ExecutiveSynthesisDetails({
    synthesis,
}: {
    synthesis: Record<string, any>;
}) {
    const groups = [
        { key: "keyPoints", label: "Punti chiave", values: normalizeRequirementTextArray(synthesis.keyPoints) },
        { key: "risksAndOpenPoints", label: "Rischi e punti aperti", values: normalizeRequirementTextArray(synthesis.risksAndOpenPoints) },
        { key: "companyImplications", label: "Implicazioni per Focelda", values: normalizeRequirementTextArray(synthesis.companyImplications) },
    ].filter((group) => group.values.length > 0);

    if (!groups.length) return null;

    return (
        <div className="mt-4 flex flex-col gap-3">
            {groups.map((group) => (
                <div
                    key={group.key}
                    className="rounded-2xl border nex-op-border nex-op-panel-subtle p-3"
                >
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">
                        {group.label}
                    </p>
                    <ul className="space-y-1.5 text-xs leading-5 nex-op-secondary">
                        {group.values.map((value, index) => (
                            <li key={`${group.key}-${index}`} className="flex gap-2">
                                <span aria-hidden="true">•</span>
                                <span>{value}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
});

const REQUIREMENT_CATEGORY_META: Record<
    string,
    { label: string; tone: "blue" | "violet" | "emerald" | "amber" | "red" }
> = {
    TECHNICAL: { label: "Requisiti tecnici", tone: "blue" },
    OPERATIONAL: { label: "Requisiti operativi / SLA", tone: "emerald" },
    ADMINISTRATIVE: { label: "Requisiti amministrativi", tone: "violet" },
    CONTRACTUAL: { label: "Vincoli contrattuali", tone: "amber" },
    CERTIFICATION: { label: "Certificazioni formali richieste", tone: "red" },
};

const REQUIREMENT_TONE_CLASSES = {
    blue: "nex-op-status-bar-info",
    violet: "nex-op-status-bar-neutral",
    emerald: "nex-op-status-bar-success",
    amber: "nex-op-status-bar-warning",
    red: "nex-op-status-bar-danger",
} as const;

const RequirementProjectionItemCard = React.memo(function RequirementProjectionItemCard({
    item,
    compact = false,
}: {
    item: any;
    compact?: boolean;
}) {
    const confirmed = item?.governance === "CONFIRMED";
    return (
        <div
            className={`rounded-xl border nex-op-border nex-op-panel-surface ${
                compact ? "px-3 py-2.5" : "p-3"
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <p
                    className={`text-xs leading-5 nex-op-text ${
                        compact ? "line-clamp-2" : ""
                    }`}
                >
                    {item?.text}
                </p>
                <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wide ${
                        confirmed
                            ? "ring-1 nex-op-status-success"
                            : "ring-1 nex-op-status-warning"
                    }`}
                >
                    {confirmed ? "Confermato" : "Da verificare"}
                </span>
            </div>
            {!compact && Array.isArray(item?.evidenceRefs) && item.evidenceRefs.length > 0 ? (
                <p className="mt-2 text-[10px] nex-op-secondary">
                    {item.evidenceRefs.length} evidenz{item.evidenceRefs.length === 1 ? "a" : "e"} collegat
                    {item.evidenceRefs.length === 1 ? "a" : "e"}
                </p>
            ) : null}
        </div>
    );
});

const RequirementsProjectionGroup = React.memo(function RequirementsProjectionGroup({
    category,
    label,
    tone,
    items,
}: {
    category: string;
    label: string;
    tone: keyof typeof REQUIREMENT_TONE_CLASSES;
    items: any[];
}) {
    const [expanded, setExpanded] = useState(false);
    const presentation = useMemo(
        () => buildDossierRequirementGroupPresentation(items),
        [items]
    );
    const visibleItems = expanded ? items : presentation.previewItem ? [presentation.previewItem] : [];

    return (
        <section className="overflow-hidden rounded-2xl border nex-op-border nex-op-panel-subtle">
            <button
                type="button"
                onClick={() => setExpanded((current) => !current)}
                aria-expanded={expanded}
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition nex-op-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset nex-op-interview-focus-ring"
            >
                <div className="flex min-w-0 items-start gap-2.5">
                    <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${REQUIREMENT_TONE_CLASSES[tone]}`}
                        aria-hidden="true"
                    />
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">
                            {label}
                        </p>
                        <p className="mt-1 text-[10px] nex-op-secondary">
                            {presentation.confirmed} confermati · {presentation.reviewRequired} da verificare
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-secondary ring-1 nex-op-status-ring-neutral">
                        {presentation.total}
                    </span>
                    <FiChevronDown
                        className={`h-4 w-4 nex-op-secondary transition-transform ${expanded ? "rotate-180" : ""}`}
                        aria-hidden="true"
                    />
                </div>
            </button>

            <div className="border-t nex-op-border px-3 py-3">
                <div className="space-y-2">
                    {visibleItems.map((item: any) => (
                        <RequirementProjectionItemCard
                            key={item.id ?? `${category}-${item.text}`}
                            item={item}
                            compact={!expanded}
                        />
                    ))}
                </div>

                {!expanded && presentation.remainingCount > 0 ? (
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold nex-op-accent transition nex-op-hover-text focus-visible:outline-none focus-visible:ring-2 nex-op-interview-focus-ring"
                    >
                        + altri {presentation.remainingCount} requisiti
                    </button>
                ) : null}
            </div>
        </section>
    );
});

const RequirementsProjectionView = React.memo(function RequirementsProjectionView({
    projection,
}: {
    projection: MepaDossierRequirementsProjection;
}) {
    const summary = projection.summary ?? {
        total: 0,
        confirmed: 0,
        reviewRequired: 0,
        technical: 0,
        operational: 0,
        administrative: 0,
        contractual: 0,
        certifications: 0,
        certificationsReviewRequired: 0,
    };
    const grouped = Object.entries(REQUIREMENT_CATEGORY_META)
        .map(([category, meta]) => ({
            category,
            ...meta,
            items: Array.isArray((projection.groups as any)?.[category])
                ? ((projection.groups as any)[category] as any[])
                : [],
        }))
        .filter((group) => group.items.length > 0);

    return (
        <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                <InfoMini label="Totale requisiti" value={String(summary.total ?? 0)} />
                <InfoMini label="Confermati" value={String(summary.confirmed ?? 0)} />
                <InfoMini label="Da verificare" value={String(summary.reviewRequired ?? 0)} />
                <InfoMini label="Certificazioni confermate" value={String(summary.certifications ?? 0)} />
            </div>

            {grouped.length ? (
                <div className="space-y-3">
                    {grouped.map((group) => (
                        <RequirementsProjectionGroup
                            key={group.category}
                            category={group.category}
                            label={group.label}
                            tone={group.tone}
                            items={group.items}
                        />
                    ))}
                </div>
            ) : (
                <EmptyState text="Nessun requisito strutturato disponibile nel Dossier corrente." />
            )}

            {(summary.certifications ?? 0) === 0 ? (
                <div className="rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-3 text-xs leading-5 nex-op-panel-success-text">
                    Nessuna certificazione formale obbligatoria è stata confermata come requisito della gara nei documenti correnti.
                    {(summary.certificationsReviewRequired ?? 0) > 0
                        ? ` Sono presenti ${summary.certificationsReviewRequired} riferimenti certificativi da verificare, mostrati separatamente come REVIEW_REQUIRED.`
                        : ""}
                </div>
            ) : null}

            {Array.isArray(projection.companyWarnings) && projection.companyWarnings.length > 0 ? (
                <div className="rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-warning">
                        Warning profilo Focelda — non sono requisiti della gara
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-5 nex-op-warning">
                        {projection.companyWarnings.slice(0, 10).map((warning, index) => (
                            <li key={`${warning}-${index}`}>• {warning}</li>
                        ))}
                    </ul>
                </div>
            ) : null}

            {Array.isArray(projection.missingDocuments) && projection.missingDocuments.length > 0 ? (
                <div className="rounded-2xl border nex-op-panel-danger-border nex-op-panel-danger-bg p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-danger">
                        Documenti referenziati mancanti dal corpus
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-5 nex-op-danger">
                        {projection.missingDocuments.slice(0, 12).map((item, index) => (
                            <li key={`${item.referenceLabel}-${index}`}>• {item.referenceLabel}</li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
});

/** Renders structured requirements/certifications extracted from the tender. */
const RequirementsView = React.memo(function RequirementsView({
    requirements,
}: {
    requirements: any;
}) {
    const certifications = normalizeRequirementObjects(requirements?.certifications);
    const companyFit = normalizeRequirementObjects(requirements?.companyFit);
    const totals = getRequirementTotals(requirements);
    const groups: Array<{
        label: string;
        values: string[];
        tone: "blue" | "violet" | "emerald" | "amber" | "red";
    }> = [
            {
                label: "Requisiti operativi / tecnici",
                values: normalizeRequirementTextArray(requirements?.operationalRequirements),
                tone: "blue",
            },
            {
                label: "Requisiti amministrativi",
                values: normalizeRequirementTextArray(requirements?.administrativeRequirements),
                tone: "violet",
            },
            {
                label: "Vincoli di consegna",
                values: normalizeRequirementTextArray(requirements?.deliveryConstraints),
                tone: "emerald",
            },
            {
                label: "Garanzia / manutenzione",
                values: normalizeRequirementTextArray(requirements?.warrantyConstraints),
                tone: "amber",
            },
            {
                label: "Avvisi da presidiare",
                values: normalizeRequirementTextArray(requirements?.warnings),
                tone: "red",
            },
        ];
    const visibleGroups = groups.filter((group) => group.values.length > 0);

    return (
        <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                <InfoMini label="Totale requisiti" value={String(totals.total)} />
                <InfoMini label="Certificazioni formali" value={String(totals.certifications)} />
                <InfoMini label="Amministrativi" value={String(totals.administrative)} />
                <InfoMini
                    label="Operativi"
                    value={String(totals.operational + totals.delivery + totals.warranty)}
                />
            </div>

            <div className="rounded-2xl border nex-op-border nex-op-panel-subtle p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">
                        Certificazioni formali richieste
                    </p>
                    <span className="rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-secondary ring-1 nex-op-status-ring-neutral">
                        {certifications.length}
                    </span>
                </div>
                {certifications.length ? (
                    <div className="space-y-2">
                        {certifications.slice(0, 12).map((cert: any, index: number) => (
                            <div
                                key={index}
                                className="rounded-2xl border nex-op-border nex-op-panel-surface p-3 text-xs"
                            >
                                <p className="font-semibold nex-op-text">
                                    {cert.code ?? cert.title ?? cert.name ?? "Certificazione"}
                                </p>
                                <p className="mt-1 leading-5 nex-op-secondary">
                                    {cert.description ?? cert.sourceHint ?? "Da verificare sulle evidenze."}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-3 text-xs leading-5 nex-op-panel-success-text">
                        Nessuna certificazione formale obbligatoria è stata rilevata nei documenti analizzati.
                        Gli eventuali certificati aziendali da aggiornare restano warning del fascicolo
                        aziendale, non requisiti dichiarati dalla gara.
                    </div>
                )}
            </div>

            {visibleGroups.length ? (
                <div className="space-y-3">
                    {visibleGroups.map((group) => (
                        <RequirementGroup
                            key={group.label}
                            label={group.label}
                            values={group.values}
                            tone={group.tone}
                        />
                    ))}
                </div>
            ) : (
                <EmptyState text="Nessun requisito operativo o amministrativo strutturato disponibile." />
            )}

            {companyFit.length ? <CompanyFitSummary items={companyFit} /> : null}
        </div>
    );
});

const CompanyFitSummary = React.memo(function CompanyFitSummary({
    items,
}: {
    items: Array<Record<string, any>>;
}) {
    const previewItems = items.slice(0, 4);
    const extraItems = items.slice(4);
    return (
        <div className="rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-info">
                    Copertura aziendale da verificare
                </p>
                <span className="rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-info ring-1 nex-op-status-ring-info">
                    {items.length}
                </span>
            </div>
            <div className="space-y-2">
                {previewItems.map((item: any, index: number) => (
                    <CompanyFitItem key={index} item={item} />
                ))}
            </div>
            {extraItems.length > 0 && (
                <details className="mt-2 group rounded-2xl border nex-op-panel-info-border nex-op-panel-surface p-3 text-xs">
                    <summary className="cursor-pointer list-none font-bold nex-op-info outline-none transition nex-op-hover-text">
                        <span className="inline-flex items-center gap-2">
                            Mostra altri {extraItems.length} controlli aziendali
                            <span className="text-[10px] nex-op-info group-open:hidden">+</span>
                            <span className="hidden text-[10px] nex-op-info group-open:inline">−</span>
                        </span>
                    </summary>
                    <div className="mt-2 space-y-2">
                        {extraItems.map((item: any, index: number) => (
                            <CompanyFitItem key={index} item={item} />
                        ))}
                    </div>
                </details>
            )}
        </div>
    );
});

const CompanyFitItem = React.memo(function CompanyFitItem({ item }: { item: Record<string, any> }) {
    return (
        <div className="rounded-2xl border nex-op-panel-info-border nex-op-panel-surface p-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold nex-op-text">
                    {item.requirement ?? item.area ?? item.title ?? "Verifica aziendale"}
                </p>
                {item.companyCoverage && (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 nex-op-status-info">
                        {String(item.companyCoverage)}
                    </span>
                )}
            </div>
            {(item.companyAction || item.risksOrChecks) && (
                <p className="mt-1 leading-5 nex-op-secondary">
                    {item.companyAction ?? item.risksOrChecks}
                </p>
            )}
        </div>
    );
});

const RequirementGroup = React.memo(function RequirementGroup({
    label,
    values,
    tone,
}: {
    label: string;
    values: string[];
    tone: "blue" | "violet" | "emerald" | "amber" | "red";
}) {
    const toneClass = {
        blue: "nex-op-status-info",
        violet:
            "nex-op-status-neutral",
        emerald:
            "nex-op-status-success",
        amber:
            "nex-op-status-warning",
        red: "nex-op-status-danger",
    }[tone];
    const previewValues = values.slice(0, 3);
    const extraValues = values.slice(3);
    return (
        <div className="rounded-2xl border nex-op-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">{label}</p>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${toneClass}`}>
                    {values.length}
                </span>
            </div>
            <ul className="space-y-2 text-xs leading-5 nex-op-secondary">
                {previewValues.map((value, index) => (
                    <li key={index} className="rounded-2xl nex-op-panel-subtle p-3">
                        {value}
                    </li>
                ))}
            </ul>
            {extraValues.length > 0 && (
                <details className="group mt-2 rounded-2xl nex-op-panel-subtle p-3 text-xs">
                    <summary className="cursor-pointer list-none font-bold nex-op-secondary outline-none transition nex-op-hover-text">
                        <span className="inline-flex items-center gap-2">
                            Mostra altri {extraValues.length} requisiti
                            <span className="text-[10px] nex-op-secondary group-open:hidden">+</span>
                            <span className="hidden text-[10px] nex-op-secondary group-open:inline">−</span>
                        </span>
                    </summary>
                    <ul className="mt-2 space-y-2 leading-5 nex-op-secondary">
                        {extraValues.map((value, index) => (
                            <li key={index} className="rounded-2xl nex-op-panel-surface p-3">
                                {value}
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </div>
    );
});

/**
 * Single validable dossier section.
 *
 * The section owns no validation state: it only computes a stable target id and
 * delegates approve/reject operations to the shared validation controls.
 */
const DossierSection = React.memo(function DossierSection({
    section,
    onValidate,
}: {
    section: any;
    onValidate?: (params: any) => void;
}) {
    // Stable validation target used by human-in-the-loop operations. The fallback
    // avoids crashing on partial sections but still produces a deterministic id.
    const targetId = String(section.key ?? section.id ?? section.title ?? "section");
    return (
        <div className="mb-3 rounded-2xl border nex-op-border p-4 text-sm">
            <div className="mb-2 flex items-start justify-between gap-2">
                <h4 className="font-semibold">{section.title ?? section.key}</h4>
                <ValidationStatusBadge value={section.validationStatus ?? "AI_PROPOSED"} />
            </div>
            <p className="whitespace-pre-wrap text-xs leading-5 nex-op-secondary">
                {String(section.content ?? "")}
            </p>
            {isAggregateDossierEvidenceSection(section) ? (
                <EvidenceCollectionHint evidenceRefs={section.evidenceRefs} />
            ) : (
                <EvidenceHint evidenceRefs={section.evidenceRefs} />
            )}
            <ValidationActions
                status={section.validationStatus}
                targetType="DOSSIER_SECTION"
                targetId={targetId}
                sectionKey={section.key ?? null}
                onValidate={onValidate}
            />
        </div>
    );
});
