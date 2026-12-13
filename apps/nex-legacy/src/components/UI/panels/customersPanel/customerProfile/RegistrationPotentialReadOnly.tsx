import React from "react";
import { FiCheckCircle, FiChevronDown, FiClock, FiInfo } from "react-icons/fi";
import { TbRobot } from "react-icons/tb";
import type {
    CustomerProfileCommercialPotential,
    CustomerProfileInternalResponse,
    CustomerProfileRegistrationPotentialEvaluation,
} from "./types";

type Snapshot = CustomerProfileInternalResponse["registrationPotentialSnapshot"];

function levelLabel(level: string | null | undefined): string {
    if (!level) return "Non valorizzato";
    return level === "MOLTO_ALTO" ? "MOLTO ALTO" : level.replace(/_/g, " ");
}

function readableDate(value?: string | null): string | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" });
}

/**
 * In consultazione il dato ufficiale è SEMPRE savedLevel. La proposta corrente
 * non può presentarsi come già confermata; la provenienza viene ricavata
 * esclusivamente dallo snapshot persistito dopo conferma esplicita.
 */
export function RegistrationPotentialReadOnly({
    savedLevel,
    snapshot,
    evaluation,
    confirmationStatus,
}: {
    savedLevel: CustomerProfileCommercialPotential;
    snapshot?: Snapshot;
    evaluation?: CustomerProfileRegistrationPotentialEvaluation | null;
    confirmationStatus?: "PENDING_CONFIRMATION" | "CONFIRMED";
}) {
    const recordedFromNex = Boolean(savedLevel && snapshot?.confirmedBy && snapshot.level === savedLevel);
    const proposedLevel = evaluation?.status === "CALCULATED" ? evaluation.level : null;
    const proposalDiffers = Boolean(proposedLevel && (
        !recordedFromNex || confirmationStatus !== "CONFIRMED"
    ));
    const canShowCurrentProposal = Boolean(proposedLevel && (!savedLevel || proposalDiffers));
    const snapshotReasons = recordedFromNex ? (snapshot?.reasons ?? []).filter(Boolean) : [];
    const currentReasons = !savedLevel && proposedLevel ? (evaluation?.reasons ?? []).filter(Boolean) : [];
    const detailReasons = snapshotReasons.length ? snapshotReasons : currentReasons;
    const lastCreditSafeUpdate = recordedFromNex ? readableDate(snapshot?.sourceUpdatedAt) : null;
    const confirmedAt = recordedFromNex ? readableDate(snapshot?.confirmedAt) : null;
    const showDetails = recordedFromNex || (!savedLevel && detailReasons.length > 0);

    return (
        <section
            className="min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
            role="region"
            aria-label="Potenziale di registrazione salvato"
            data-testid="registration-potential-readonly"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3.5 py-3">
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                        Potenziale registrazione
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className={`text-base font-semibold ${savedLevel ? "text-neutral-900 dark:text-white" : "text-neutral-400 dark:text-neutral-500"}`} data-testid="registration-potential-saved-level">
                            {levelLabel(savedLevel)}
                        </span>
                        {recordedFromNex ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-800 dark:bg-sky-950 dark:text-sky-200" data-testid="registration-potential-auto-origin">
                                <TbRobot size={14} aria-hidden="true" /> Da proposta NEX
                            </span>
                        ) : savedLevel ? (
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">Valore registrato</span>
                        ) : null}
                        {recordedFromNex && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                                <FiCheckCircle size={13} aria-hidden="true" /> Confermato da un utente
                            </span>
                        )}
                    </div>
                </div>
                {canShowCurrentProposal && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300" data-testid="registration-potential-pending-suggestion">
                        <TbRobot size={15} aria-hidden="true" /> NEX propone {levelLabel(proposedLevel)} · da confermare
                    </span>
                )}
            </div>
            {recordedFromNex && proposalDiffers && (
                <div className="border-t border-amber-100 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-900 dark:text-amber-300">
                    Il dato CreditSafe o le regole di calcolo sono cambiati dopo la conferma. La valutazione registrata resta invariata finché non viene aggiornata.
                </div>
            )}
            {showDetails && (
                <details className="group border-t border-neutral-100 dark:border-neutral-800">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600 dark:text-neutral-300 dark:hover:bg-neutral-800 [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-2"><FiInfo size={14} aria-hidden="true" /> Come è stato calcolato</span>
                        <FiChevronDown className="transition-transform group-open:rotate-180" size={15} aria-hidden="true" />
                    </summary>
                    <div className="space-y-2 border-t border-neutral-100 px-3.5 py-3 text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-300" data-testid="registration-potential-historical-details">
                        {recordedFromNex ? (
                            <p className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                                <FiClock aria-hidden="true" /> Confermato {confirmedAt ?? "in precedenza"}
                                {lastCreditSafeUpdate ? `· CreditSafe del ${lastCreditSafeUpdate}` : ""}
                                {snapshot?.rulesVersion ? `· Regole v${snapshot.rulesVersion}` : ""}
                            </p>
                        ) : (
                            <p>Proposta automatica corrente, non ancora registrata o confermata.</p>
                        )}
                        {detailReasons.length > 0 ? (
                            <ul className="list-disc space-y-1.5 pl-4">
                                {detailReasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
                            </ul>
                        ) : (
                            <p>Le motivazioni dettagliate non sono disponibili per questa valutazione storica.</p>
                        )}
                    </div>
                </details>
            )}
        </section>
    );
}
