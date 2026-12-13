import React from "react";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiClock,
    FiFlag,
    FiList,
    FiRefreshCw,
    FiShield,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import { formatDate } from "../../utils/formatters";

type DecisionTone = "emerald" | "amber" | "red" | "blue" | "slate" | "purple";

type FormalDecision = "GO" | "NO_GO";

function toneBadgeClass(tone: DecisionTone) {
    const classes: Record<DecisionTone, string> = {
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

function evaluationLabel(status?: string | null) {
    switch (String(status ?? "TO_REVIEW").toUpperCase()) {
        case "READY_FOR_VALIDATION":
            return "READY FOR VALIDATION";
        case "NEEDS_CLARIFICATION":
            return "NEEDS CLARIFICATION";
        case "ON_HOLD":
            return "ON HOLD";
        case "NO_GO":
            return "NO-GO";
        default:
            return "DA VALUTARE";
    }
}

function evaluationTone(status?: string | null): DecisionTone {
    switch (String(status ?? "TO_REVIEW").toUpperCase()) {
        case "READY_FOR_VALIDATION":
            return "blue";
        case "NO_GO":
            return "red";
        case "NEEDS_CLARIFICATION":
            return "amber";
        case "ON_HOLD":
            return "purple";
        default:
            return "slate";
    }
}

function workItemTone(status?: string | null): DecisionTone {
    switch (String(status ?? "TO_VERIFY").toUpperCase()) {
        case "DONE":
            return "emerald";
        case "BLOCKED":
            return "red";
        case "TO_VERIFY":
            return "amber";
        case "IN_PROGRESS":
            return "blue";
        default:
            return "slate";
    }
}

function governanceTone(status?: string | null): DecisionTone {
    switch (String(status ?? "WARNING").toUpperCase()) {
        case "PASS":
            return "emerald";
        case "FAIL":
            return "red";
        default:
            return "amber";
    }
}

function governanceIcon(status?: string | null) {
    switch (String(status ?? "WARNING").toUpperCase()) {
        case "PASS":
            return <FiCheckCircle className="h-4 w-4" />;
        case "FAIL":
            return <FiAlertTriangle className="h-4 w-4" />;
        default:
            return <FiClock className="h-4 w-4" />;
    }
}

function asArray<T = any>(value: unknown): T[] {
    return Array.isArray(value) ? (value as T[]) : [];
}

function TenderDecisionWorkflow(props: any) {
    const decision = props.decision ?? null;
    const recommendation = decision?.aiRecommendation ?? null;
    const systemEvaluation = decision?.systemEvaluation ?? null;
    const evaluationStatus =
        systemEvaluation?.status ?? recommendation?.suggestedDecision ?? "TO_REVIEW";
    const workplan = systemEvaluation?.workplan ?? null;
    const governanceChecks = asArray(systemEvaluation?.governanceChecks);
    const decisionItems = asArray(workplan?.items);
    const blockingReasons = asArray(decision?.blockingReasons);
    const readinessChecks = asArray(decision?.readinessSnapshot?.checklist);
    const decisionBlockingReasons = blockingReasons.filter((item: any) =>
        String(item?.code ?? "").startsWith("GO_NO_GO_"),
    );
    const globalBlockingReasons = blockingReasons.filter((item: any) =>
        !String(item?.code ?? "").startsWith("GO_NO_GO_"),
    );
    const highBlockers = blockingReasons.filter(
        (item: any) => String(item?.severity ?? "").toUpperCase() === "HIGH",
    );
    const formalDecision = decision?.decision as FormalDecision | null | undefined;
    const [reason, setReason] = React.useState(() => String(decision?.decisionReason ?? ""));
    const [overrideAcknowledged, setOverrideAcknowledged] = React.useState(false);
    const [reasonTouched, setReasonTouched] = React.useState(false);

    React.useEffect(() => {
        if (decision?.decisionReason) setReason(String(decision.decisionReason));
    }, [decision?.decisionReason]);

    const loading = ["decision", "decision-evaluate", "decision-submit"].includes(
        String(props.loading ?? ""),
    );
    const needsOverride =
        evaluationStatus !== "READY_FOR_VALIDATION" ||
        highBlockers.length > 0 ||
        String(recommendation?.evidenceGate?.status ?? "").toUpperCase() === "FAIL";
    const reasonError = reasonTouched && reason.trim().length < 5;

    const submit = (nextDecision: FormalDecision) => {
        setReasonTouched(true);
        const trimmed = reason.trim();
        if (trimmed.length < 5) return;
        props.onSubmitDecision?.({
            decision: nextDecision,
            reason: trimmed,
            confirmedBlockingReasons: blockingReasons
                .map((item: any) => String(item?.code ?? ""))
                .filter(Boolean),
            overrideAcknowledged: nextDecision === "GO" ? overrideAcknowledged : false,
        });
    };

    if (!decision && !loading) {
        return (
            <EmptyState
                text="Valutazione GO/NO-GO non ancora disponibile. Completa la pipeline corrente oppure ricalcola la valutazione governata della gara."
            />
        );
    }

    const requiredItems = Number(workplan?.requiredItems ?? workplan?.mandatoryItems ?? 0);
    const requiredDone = Number(workplan?.requiredDone ?? workplan?.mandatoryDone ?? 0);
    const requiredBlocked = Number(workplan?.requiredBlocked ?? workplan?.mandatoryBlocked ?? 0);
    const toVerifyItems = Number(workplan?.toVerifyItems ?? workplan?.mandatoryToVerify ?? 0);
    const requiredOpen = Number(workplan?.requiredOpen ?? workplan?.mandatoryOpen ?? 0);
    const openChecks = toVerifyItems + requiredOpen;
    const formalDecisionDate = decision?.decidedAt ?? decision?.updatedAt ?? null;

    return (
        <div className="space-y-6">
            <section className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-4xl">
                    <p className="text-sm font-semibold text-slate-950 dark:text-neutral-50">
                        GO/NO-GO
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300">
                        Il sistema produce una valutazione automatica deterministica dai Work Item
                        decisionali della Checklist Gara. La decisione formale resta separata ed è
                        registrata esclusivamente dall&apos;utente.
                    </p>
                    {systemEvaluation?.evaluatedAt ? (
                        <p className="mt-1 text-xs text-slate-400">
                            Ultima valutazione: {formatDate(systemEvaluation.evaluatedAt)}
                        </p>
                    ) : null}
                </div>
                <FDButton
                    type="button"
                    variant="outline"
                    color="primary"
                    radius="xl"
                    size="small"
                    icon={<FiRefreshCw />}
                    loading={String(props.loading ?? "") === "decision-evaluate"}
                    disabled={loading}
                    onClick={props.onEvaluateDecision}
                >
                    Ricalcola valutazione
                </FDButton>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                            Valutazione automatica
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-black ring-1 ${toneBadgeClass(
                                    evaluationTone(evaluationStatus),
                                )}`}
                            >
                                {evaluationLabel(evaluationStatus)}
                            </span>
                            <span className="text-xs text-slate-400">
                                Authority: Canonical Tender Workplan
                            </span>
                        </div>
                        <h4 className="mt-4 text-xl font-black text-slate-950 dark:text-neutral-50">
                            {recommendation?.title ?? "Valutazione governata in attesa"}
                        </h4>
                        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            {recommendation?.summary ??
                                "La valutazione viene pubblicata quando gli artifact governati dello snapshot corrente sono disponibili."}
                        </p>
                    </div>
                    <div className="grid min-w-[280px] grid-cols-3 gap-2">
                        <InfoMini label="Richiesti" value={`${requiredDone}/${requiredItems}`} />
                        <InfoMini label="Blocker" value={String(requiredBlocked)} />
                        <InfoMini label="Verifiche" value={String(openChecks)} />
                    </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-neutral-800">
                    <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                            {Number(workplan?.decisionItems ?? 0)} Work Item marcati GO_NO_GO_INPUT
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Submission, Post-award e Operational non partecipano al blocco GO/NO-GO.
                        </p>
                    </div>
                    <FDButton
                        type="button"
                        variant="outline"
                        color="neutral"
                        radius="xl"
                        size="small"
                        icon={<FiList />}
                        onClick={() => props.setActiveTab?.("adminDossier")}
                    >
                        Apri Checklist Gara
                    </FDButton>
                </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50">
                <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200">
                        <FiShield className="h-4 w-4" />
                    </span>
                    <div>
                        <p className="text-sm font-black text-slate-950 dark:text-neutral-50">
                            Work Item decisionali
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                            Questa è la sola projection operativa usata dalla valutazione automatica.
                            La vecchia screening checklist non determina più l&apos;esito.
                        </p>
                    </div>
                </div>

                {decisionItems.length ? (
                    <div className="mt-4 max-h-[440px] space-y-2 overflow-y-auto pr-1">
                        {decisionItems.map((item: any) => (
                            <div
                                key={String(item?.workItemId ?? item?.title)}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 px-4 py-3 dark:border-neutral-800"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[11px] font-black uppercase tracking-wide text-slate-400">
                                            {String(item?.domain ?? "GENERAL")}
                                        </span>
                                        <span className="text-[11px] font-semibold text-slate-400">
                                            {String(item?.mandatoryLevel ?? "OPTIONAL")}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100">
                                        {String(item?.title ?? item?.workItemId ?? "Work item")}
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate-400">
                                        Evidenze: {Number(item?.evidenceCount ?? 0)}
                                        {item?.ownerRole ? ` · Owner: ${String(item.ownerRole)}` : ""}
                                        {item?.dueAt ? ` · Scadenza: ${formatDate(item.dueAt)}` : ""}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-black ring-1 ${toneBadgeClass(
                                        workItemTone(item?.status),
                                    )}`}
                                >
                                    {String(item?.status ?? "TO_VERIFY")}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
                        Nessun Work Item GO_NO_GO_INPUT disponibile. La valutazione resta fail-closed e non può diventare READY FOR VALIDATION.
                    </div>
                )}
            </section>

            {decisionBlockingReasons.length ? (
                <section className="rounded-[2rem] border border-amber-100 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/10">
                    <p className="text-sm font-black text-amber-950 dark:text-amber-100">
                        Cosa manca per la decisione
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-800/80 dark:text-amber-200/80">
                        Questi punti derivano direttamente dai Work Item GO_NO_GO_INPUT e possono cambiare l&apos;esito automatico.
                    </p>
                    <div className="mt-3 space-y-2">
                        {decisionBlockingReasons.map((item: any) => (
                            <div key={String(item?.code ?? item?.label)} className="rounded-2xl border border-amber-100 bg-white/70 px-4 py-3 dark:border-amber-900/30 dark:bg-neutral-950/50">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-slate-800 dark:text-neutral-100">{String(item?.title ?? item?.label ?? item?.code ?? "Verifica")}</p>
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ring-1 ${toneBadgeClass(String(item?.severity ?? "").toUpperCase() === "HIGH" ? "red" : "amber")}`}>
                                        {String(item?.severity ?? "MEDIUM")}
                                    </span>
                                </div>
                                {item?.recommendedAction ? <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">{String(item.recommendedAction)}</p> : null}
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}

            <section className="rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50">
                <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300"><FiShield className="h-4 w-4" /></span>
                    <div>
                        <p className="text-sm font-black text-slate-950 dark:text-neutral-50">Gate globali</p>
                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                            Integrità semantica, snapshot, classificazione e copertura documentale. Sono gate governati del funnel, non attività da spuntare nella Checklist.
                        </p>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {governanceChecks.map((check: any) => (
                        <div key={String(check?.key ?? check?.label)} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
                            <div className="flex items-start gap-2">
                                <span className={`rounded-lg p-1.5 ring-1 ${toneBadgeClass(governanceTone(check?.status))}`}>{governanceIcon(check?.status)}</span>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-neutral-100">{String(check?.label ?? check?.key ?? "Controllo")}</p>
                                    <p className="mt-0.5 text-[11px] font-semibold text-slate-400">{String(check?.status ?? "WARNING")}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {globalBlockingReasons.length ? (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-neutral-800">
                        {globalBlockingReasons.map((item: any) => (
                            <div key={String(item?.code ?? item?.label)} className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-neutral-900/60">
                                <p className="text-sm font-semibold text-slate-800 dark:text-neutral-100">{String(item?.title ?? item?.label ?? item?.code ?? "Gate")}</p>
                                {item?.recommendedAction ? <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">{String(item.recommendedAction)}</p> : null}
                            </div>
                        ))}
                    </div>
                ) : null}
            </section>

            {readinessChecks.length ? (
                <section className="rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50">
                    <p className="text-sm font-black text-slate-950 dark:text-neutral-50">Controlli operativi trasversali</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                        Segnalano aspetti da lavorare in Prodotti, Dossier o profilo aziendale. Sono informativi: non sostituiscono i Work Item decisionali e non diventano da soli un NO-GO.
                    </p>
                    <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
                        {readinessChecks.map((item: any) => (
                            <div key={String(item?.key ?? item?.label)} className="rounded-2xl border border-slate-100 px-4 py-3 dark:border-neutral-800">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-sm font-semibold text-slate-800 dark:text-neutral-100">{String(item?.label ?? item?.key ?? "Controllo")}</p>
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ring-1 ${toneBadgeClass(String(item?.status ?? "WARNING") === "OK" ? "emerald" : String(item?.status ?? "") === "BLOCKER" ? "amber" : "slate")}`}>{String(item?.status ?? "WARNING")}</span>
                                </div>
                                {item?.description ? <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">{String(item.description)}</p> : null}
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}

            <section className="rounded-[2rem] border border-slate-200 bg-white/90 p-5 dark:border-neutral-800 dark:bg-neutral-950/60">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                            Decisione formale
                        </p>
                        <h4 className="mt-2 text-lg font-black text-slate-950 dark:text-neutral-50">
                            {formalDecision ? `Decisione registrata: ${formalDecision === "NO_GO" ? "NO-GO" : "GO"}` : "Registra GO o NO-GO"}
                        </h4>
                        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            La valutazione automatica non salva una decisione al posto dell&apos;utente.
                            La motivazione è obbligatoria e viene legata allo snapshot/evaluation corrente.
                        </p>
                        {formalDecision && formalDecisionDate ? (
                            <p className="mt-1 text-xs text-slate-400">
                                Ultima decisione formale: {formatDate(formalDecisionDate)}
                            </p>
                        ) : null}
                    </div>
                    {formalDecision ? (
                        <span
                            className={`rounded-full px-3 py-1 text-xs font-black ring-1 ${toneBadgeClass(
                                formalDecision === "GO" ? "emerald" : "red",
                            )}`}
                        >
                            {formalDecision === "GO" ? "GO" : "NO-GO"}
                        </span>
                    ) : null}
                </div>

                <div className="mt-5">
                    <FDTextArea
                        label="Motivazione decisione"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        onBlur={() => setReasonTouched(true)}
                        rows={4}
                        autoResize={false}
                        maxLength={4000}
                        showCount
                        fullWidth
                        radius="xl"
                        size="sm"
                        color="neutral"
                        error={reasonError ? "Inserisci almeno 5 caratteri di motivazione." : false}
                        helperText="La motivazione viene salvata con la decisione formale e la lineage dello snapshot corrente."
                        placeholder="Motiva la scelta GO o NO-GO..."
                        disabled={loading}
                    />
                </div>

                {needsOverride ? (
                    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                        <input
                            type="checkbox"
                            checked={overrideAcknowledged}
                            onChange={(event) => setOverrideAcknowledged(event.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-amber-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs leading-5 text-amber-900 dark:text-amber-100">
                            Per un GO con evaluation non READY o con blocker HIGH confermo di aver
                            verificato i punti aperti e di voler registrare un override umano motivato.
                        </span>
                    </label>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                    <FDButton
                        type="button"
                        variant="solid"
                        color="success"
                        radius="xl"
                        size="small"
                        disabled={loading || (needsOverride && !overrideAcknowledged)}
                        loading={String(props.loading ?? "") === "decision-submit"}
                        onClick={() => submit("GO")}
                    >
                        GO
                    </FDButton>
                    <FDButton
                        type="button"
                        variant="solid"
                        color="error"
                        radius="xl"
                        size="small"
                        disabled={loading}
                        onClick={() => submit("NO_GO")}
                    >
                        NO-GO
                    </FDButton>
                </div>
            </section>
        </div>
    );
}

function DecisionTabBase(props: any) {
    return (
        <div className="mb-10 grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-12">
                <Panel
                    title="GO/NO-GO"
                    onHoverTitle="Valutazione automatica governata dai Work Item decisionali e decisione formale separata dell'utente."
                    icon={<FiFlag className="text-blue-500" />}
                >
                    <TenderDecisionWorkflow {...props} />
                </Panel>
            </div>
        </div>
    );
}

export const DecisionTab = React.memo(DecisionTabBase);
export default DecisionTab;
