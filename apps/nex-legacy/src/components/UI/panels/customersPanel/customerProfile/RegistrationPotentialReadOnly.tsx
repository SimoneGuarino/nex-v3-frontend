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
            className="min-w-0 overflow-hidden rounded-lg border nex-op-border nex-op-panel-surface"
            role="region"
            aria-label="Potenziale di registrazione salvato"
            data-testid="registration-potential-readonly"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3.5 py-3">
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide nex-op-muted">
                        Potenziale registrazione
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className={`text-base font-semibold ${savedLevel ? "nex-op-text" : "nex-op-muted"}`} data-testid="registration-potential-saved-level">
                            {levelLabel(savedLevel)}
                        </span>
                        {recordedFromNex ? (
                            <span className="inline-flex items-center gap-1 rounded-full nex-op-panel-info-bg px-2 py-1 text-[11px] font-medium nex-op-info" data-testid="registration-potential-auto-origin">
                                <TbRobot size={14} aria-hidden="true" /> Da proposta NEX
                            </span>
                        ) : savedLevel ? (
                            <span className="text-[11px] nex-op-muted">Valore registrato</span>
                        ) : null}
                        {recordedFromNex && (
                            <span className="inline-flex items-center gap-1 text-[11px] nex-op-panel-success-text">
                                <FiCheckCircle size={13} aria-hidden="true" /> Confermato da un utente
                            </span>
                        )}
                    </div>
                </div>
                {canShowCurrentProposal && (
                    <span className="inline-flex items-center gap-1.5 text-xs nex-op-warning" data-testid="registration-potential-pending-suggestion">
                        <TbRobot size={15} aria-hidden="true" /> NEX propone {levelLabel(proposedLevel)} · da confermare
                    </span>
                )}
            </div>
            {recordedFromNex && proposalDiffers && (
                <div className="border-t nex-op-panel-warning-border px-3.5 py-2 text-xs nex-op-warning">
                    Il dato CreditSafe o le regole di calcolo sono cambiati dopo la conferma. La valutazione registrata resta invariata finché non viene aggiornata.
                </div>
            )}
            {showDetails && (
                <details className="group border-t nex-op-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium nex-op-secondary nex-op-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] nex-op-profile-outline [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-2"><FiInfo size={14} aria-hidden="true" /> Come è stato calcolato</span>
                        <FiChevronDown className="transition-transform group-open:rotate-180" size={15} aria-hidden="true" />
                    </summary>
                    <div className="space-y-2 border-t nex-op-border px-3.5 py-3 text-xs nex-op-secondary" data-testid="registration-potential-historical-details">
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
