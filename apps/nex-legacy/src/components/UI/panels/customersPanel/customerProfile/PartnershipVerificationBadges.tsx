import React from "react";
import { FiAlertTriangle, FiCheckCircle, FiShield } from "react-icons/fi";
import type { CustomerProfilePartnershipVerification, CustomerProfileTaxonomyOption } from "./types";

/** A value is unverified until an explicit, auditable server confirmation exists. */
export const PartnershipVerificationBadges: React.FC<{
    values: readonly string[];
    options?: readonly CustomerProfileTaxonomyOption[];
    verifications?: readonly CustomerProfilePartnershipVerification[];
    onVerify?: (value: string) => void;
    verifyingValue?: string | null;
    persistedValues?: readonly string[];
    disabled?: boolean;
    showLabel?: boolean;
}> = ({ values, options = [], verifications = [], onVerify, verifyingValue = null,
    persistedValues = values, disabled = false, showLabel = false }) => {
    const labelFor = (value: string) => options.find((option) => option.value === value)?.label ?? value;
    const statusFor = (value: string) => verifications.find((entry) => entry.value === value);
    const persisted = new Set(persistedValues);
    return (
        <div className="space-y-2">
            {showLabel && <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Partnership</p>}
            {values.length === 0 ? <span className="text-xs italic text-neutral-400">Non valorizzato</span> : (
                <div className="flex flex-wrap items-center gap-2">
                    {values.map((value) => {
                        const status = statusFor(value);
                        const verified = status?.status === "VERIFIED";
                        const canConfirm = Boolean(onVerify && persisted.has(value) && !disabled && !verifyingValue);
                        const explanation = verified
                            ? `Partnership verificata${status?.verifiedAt ? ` il ${new Date(status.verifiedAt).toLocaleString("it-IT")}` : ""}`
                            : "Partnership ancora da verificare";
                        return <div key={value} className="inline-flex min-w-0 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                            <span className="font-medium">{labelFor(value)}</span>
                            {verified ? <span className="group relative inline-flex items-center" title={explanation} aria-label={explanation}>
                                <FiCheckCircle className="text-emerald-600 dark:text-emerald-400" size={14} />
                            </span> : <span className="group relative inline-flex items-center" aria-label={explanation}>
                                <FiAlertTriangle className="text-amber-500" size={15} />
                                <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-max max-w-[220px] -translate-x-1/2 rounded-lg bg-neutral-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg group-hover:block group-focus-within:block dark:bg-neutral-700">
                                    {explanation}
                                </span>
                            </span>}
                            {!verified && onVerify && <button type="button"
                                title={persisted.has(value) ? "Conferma che la partnership è stata verificata" : "Salva prima la partnership"}
                                disabled={!canConfirm}
                                onClick={() => onVerify(value)}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <FiShield size={12} /> {verifyingValue === value ? "Verifica…" : "Segna verificata"}
                            </button>}
                        </div>;
                    })}
                </div>
            )}
        </div>
    );
};
