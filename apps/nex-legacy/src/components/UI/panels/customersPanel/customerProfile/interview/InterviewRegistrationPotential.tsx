import React from "react";
import { FiArrowLeft, FiCheckCircle, FiFlag, FiRefreshCw } from "react-icons/fi";
import { motion } from "framer-motion";
import { FDButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { RegistrationPotentialInsight } from "../RegistrationPotentialInsight";
import { InterviewActionFooter } from "./InterviewActionFooter";
import { extractProfileApiMessage, getInterviewRegistrationPotential, postInterviewRegistrationPotential } from "../api";
import { newRequestId } from "../utils";
import type { CustomerProfileCommercialPotential, CustomerProfileInternalResponse, CustomerProfileRegistrationPotentialConfirmation } from "../types";

type Level = Exclude<CustomerProfileCommercialPotential, null>;
const OPTIONS: { value: Level; label: string }[] = [
    { value: "BASSO", label: "Basso" }, { value: "MEDIO", label: "Medio" },
    { value: "ALTO", label: "Alto" }, { value: "MOLTO_ALTO", label: "Molto alto" },
];

/** One final decision, using the same CreditSafe evidence component as INTERNAL. */
export function InterviewRegistrationPotential({ customerCode, interviewId, interviewVersion, onSaved, onBack, onBusy, onConflict }: {
    customerCode: string;
    interviewId: string;
    interviewVersion: number;
    onSaved: (profile: CustomerProfileInternalResponse, committedInterviewVersion: number) => Promise<void>;
    onBack: () => void;
    onBusy: (busy: boolean) => void;
    onConflict: (error: unknown) => void;
}) {
    const [profile, setProfile] = React.useState<CustomerProfileInternalResponse | null>(null);
    // undefined = untouched (display the persisted value); null = explicitly cleared.
    const [manual, setManual] = React.useState<Level | null | undefined>(undefined);
    const [alreadyAssessed, setAlreadyAssessed] = React.useState(false);
    const [loadedInterviewVersion, setLoadedInterviewVersion] = React.useState(interviewVersion);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const abortRef = React.useRef<AbortController | null>(null);
    const submitting = React.useRef(false);
    // Keep the requestId for a retry of exactly the same decision after a network failure.
    const requestRef = React.useRef<{ signature: string; id: string } | null>(null);
    const load = React.useCallback(async () => {
        abortRef.current?.abort();
        const controller = new AbortController(); abortRef.current = controller;
        setLoading(true); setError(null); setProfile(null); setManual(undefined); setAlreadyAssessed(false);
        try {
            const latest = await getInterviewRegistrationPotential(customerCode, interviewId, controller);
            if (!controller.signal.aborted) {
                if (!latest.profile.access.canEvaluateInterviewRegistrationPotential) throw new Error("Non sei autorizzato alla valutazione finale.");
                if (latest.interviewVersion !== interviewVersion) {
                    const conflict = { message: { error: { code: "CUSTOMER_PROFILE_INTERVIEW_VERSION_CONFLICT", message: "L’intervista è stata modificata. Torna alle domande e ricaricala prima di valutare." } } };
                    onConflict(conflict);
                    throw conflict;
                }
                setProfile(latest.profile);
                setLoadedInterviewVersion(latest.interviewVersion);
                setAlreadyAssessed(latest.alreadyAssessed);
            }
        } catch (e: any) {
            if (!controller.signal.aborted) setError(extractProfileApiMessage(e, "Impossibile caricare la valutazione NEX"));
        } finally { if (!controller.signal.aborted) setLoading(false); }
    }, [customerCode, interviewId, interviewVersion, onConflict]);
    React.useEffect(() => { void load(); return () => abortRef.current?.abort(); }, [load]);

    const proposal = profile?.registrationPotentialEvaluation;
    const confirmation: CustomerProfileRegistrationPotentialConfirmation | null = proposal?.status === "CALCULATED" && proposal.level && proposal.sourceUpdatedAt
        ? { level: proposal.level, rulesVersion: proposal.rulesVersion, sourceUpdatedAt: proposal.sourceUpdatedAt } : null;
    const registeredLevel = profile?.profile?.assessment.registrationPotential ?? null;
    const selectedLevel = manual === undefined ? registeredLevel : manual;
    // Merely displaying a saved level must never convert an automatic confirmation into a manual decision.
    // If this cycle is not assessed and no automatic proposal is usable, the saved level can be explicitly reaffirmed.
    const manualLevel = manual && (!alreadyAssessed || manual !== registeredLevel)
        ? manual
        : !alreadyAssessed && !confirmation && selectedLevel ? selectedLevel : null;
    const canConfirmProposal = Boolean(confirmation && !manualLevel && !(alreadyAssessed && profile?.registrationPotentialConfirmationStatus === "CONFIRMED"));
    const submit = async (level: Level, automatic: CustomerProfileRegistrationPotentialConfirmation | null) => {
        if (!profile?.access.canEvaluateInterviewRegistrationPotential || submitting.current || loading) return;
        submitting.current = true; setSaving(true); onBusy(true); setError(null);
        try {
            const payload = { expectedVersion: profile.version, level, confirmation: automatic, interviewId, expectedInterviewVersion: loadedInterviewVersion };
            const signature = JSON.stringify(payload);
            if (requestRef.current?.signature !== signature) requestRef.current = { signature, id: newRequestId("interview-registration-potential") };
            const saved = await postInterviewRegistrationPotential({ customerCode, requestId: requestRef.current.id, ...payload });
            await onSaved(saved, loadedInterviewVersion + 1);
        } catch (e: any) {
            onConflict(e);
            setError(extractProfileApiMessage(e, "Impossibile salvare la valutazione"));
        } finally { submitting.current = false; setSaving(false); onBusy(false); }
    };
    return (
        <>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6" data-testid="interview-registration-potential">
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
                    <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-4 dark:border-sky-900 dark:bg-sky-950/30" data-testid="interview-final-step" role="status">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-200"><FiFlag size={20} aria-hidden="true" /></span>
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 dark:text-sky-300">Ultimo passaggio · Chiusura intervista</p>
                            <h2 className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Ci siamo quasi!</h2>
                            <p className="mt-1 text-xs leading-5 text-neutral-600 dark:text-neutral-300">Completa la valutazione del potenziale per accedere al riepilogo finale. Le domande non compilate restano tali.</p>
                        </div>
                    </div>
                    <header className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 dark:text-sky-300">Valutazione finale · Segreteria commerciale</p>
                            <h3 className="mt-1 text-lg font-semibold text-neutral-900 dark:text-neutral-100">Qual è il potenziale di registrazione del cliente?</h3>
                            <p className="mt-1 text-xs leading-5 text-neutral-500">Conferma la proposta NEX oppure assegna un livello manuale prima di visualizzare il riepilogo. La valutazione viene registrata nella Profilazione interna.</p>
                        </div>
                        <span className={alreadyAssessed ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300"}>{alreadyAssessed ? "Valutazione registrata" : "Da valutare"}</span>
                    </header>
                    {loading ? <div role="status" className="rounded-xl border border-neutral-200 p-5 text-sm text-neutral-500 dark:border-neutral-800">Caricamento valutazione CreditSafe…</div> : profile && (
                        <>
                            {profile.profile?.assessment.registrationPotential && <p className="text-xs text-neutral-500">Valore attualmente registrato: <strong className="text-neutral-700 dark:text-neutral-200">{profile.profile.assessment.registrationPotential.replace(/_/g, " ")}</strong></p>}
                            <RegistrationPotentialInsight
                                evaluation={proposal}
                                defaultDetailsOpen
                                confirmationStatus={alreadyAssessed ? profile.registrationPotentialConfirmationStatus : "PENDING_CONFIRMATION"}
                                selectionControl={<FDSelect
                                    label="Potenziale registrazione" options={OPTIONS} value={selectedLevel}
                                    searchable={false} clearable fullWidth disabled={saving}
                                    helperText={registeredLevel && manual === undefined
                                        ? "Valore già registrato. Seleziona un livello per una valutazione manuale oppure conferma la proposta NEX, se disponibile."
                                        : "Seleziona un livello per una valutazione manuale. Per confermare la proposta NEX usa il pulsante in basso."}
                                    onChange={(value) => setManual(value === "BASSO" || value === "MEDIO" || value === "ALTO" || value === "MOLTO_ALTO" ? value : null)}
                                />}
                            />
                        </>
                    )}
                    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                        <p>{error}</p>
                    </div>}
                </div>
            </motion.div>
            <InterviewActionFooter
                navigation={<FDButton size="small" variant="outline" color="neutral" icon={<FiArrowLeft />} disabled={saving} onClick={onBack}>Torna alle domande</FDButton>}
                actions={<>
                    {error && <FDButton size="small" variant="outline" color="neutral" icon={<FiRefreshCw />} disabled={saving || loading} onClick={() => void load()}>Ricarica valutazione</FDButton>}
                    {!loading && profile && (
                        manualLevel ? <FDButton size="small" color="primary" icon={<FiCheckCircle />} loading={saving} disabled={saving} onClick={() => void submit(manualLevel, null)}>Salva valutazione manuale</FDButton>
                            : <>
                                {alreadyAssessed && <FDButton size="small" color="primary" variant={canConfirmProposal ? "outline" : "solid"} icon={<FiCheckCircle />} disabled={saving} onClick={async () => { setSaving(true); onBusy(true); try { await onSaved(profile, loadedInterviewVersion); } finally { setSaving(false); onBusy(false); } }}>Vai al riepilogo</FDButton>}
                                {canConfirmProposal && confirmation && <FDButton
                                    size="small" color="primary" icon={<FiCheckCircle />} loading={saving} disabled={saving}
                                    dataTooltipId="general-customers-side-panel-tooltip"
                                    dataTooltipContent="Conferma e registra il potenziale proposto dal sistema di calcolo automatico NEX, senza modificarlo."
                                    data-tooltip-place="top"
                                    onClick={() => void submit(confirmation.level, confirmation)}>Conferma proposta</FDButton>}
                                {!alreadyAssessed && !canConfirmProposal && <FDButton size="small" color="neutral" className="border border-neutral-300 dark:border-neutral-600" icon={<FiCheckCircle />} disabled>Salva valutazione manuale</FDButton>}
                            </>
                    )}
                </>}
            />
        </>
    );
}
