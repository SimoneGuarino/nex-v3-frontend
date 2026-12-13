/**
 * Navigazione e contesto della catena di revisioni.
 *
 * Mostra precedente/successiva e numero revisione senza fondere gli storici: ogni Quotazione rimane un documento
 * autonomo con il proprio outcome. I link servono a ricostruire la sequenza commerciale mantenendo immutabile il KO.
 */

import React from "react";
import { FiArrowLeft, FiArrowRight, FiRotateCcw, FiTag } from "react-icons/fi";

import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import type { QuotazioneDTO } from "layouts/quotazioni/types/quotations";

const FiArrowLeftIcon = FiArrowLeft as React.FC<{ size?: number; className?: string }>;
const FiArrowRightIcon = FiArrowRight as React.FC<{ size?: number; className?: string }>;
const FiRotateCcwIcon = FiRotateCcw as React.FC<{ size?: number; className?: string }>;
const FiTagIcon = FiTag as React.FC<{ size?: number; className?: string }>;

type Props = {
    quotation: QuotazioneDTO | null;
    canReopen: boolean;
    onReopen: () => void;
    canViewPreviousConditions: boolean;
    previousConditionsCount: number;
    onOpenPreviousConditions: () => void;
    onNavigateQuotation: (quotationId: string) => void;
};

function formatProgNum(value: unknown): string {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? String(n).padStart(4, "0") : "N/D";
}

/**
 * Rappresenta la posizione della pratica nella catena di revisioni e abilita la navigazione bidirezionale.
 * Non aggrega valori/KPI tra revisioni: ogni documento conserva il proprio significato storico.
 */
export const RevisionContextBanner: React.FC<Props> = ({
    quotation,
    canReopen,
    onReopen,
    canViewPreviousConditions,
    previousConditionsCount,
    onOpenPreviousConditions,
    onNavigateQuotation,
}) => {
    if (!quotation) return null;

    const revision = (quotation as any)?.revision ?? null;
    const previousId = revision?.previousQuotationId ? String(revision.previousQuotationId) : "";
    const nextId = revision?.nextRevisionId ? String(revision.nextRevisionId) : "";
    const revisionNumber = Number(revision?.revisionNumber ?? 1);
    const hasRevisionContext = Boolean(previousId || nextId || revision?.rootQuotationId);

    if (!hasRevisionContext && !canReopen) return null;

    const rootProg = revision?.rootQuotationProgNum ?? quotation?.prog_num;
    const previousProg = revision?.previousQuotationProgNum;
    const nextProg = revision?.nextRevisionProgNum;

    const title = previousId
        ? `Revisione ${Number.isFinite(revisionNumber) ? revisionNumber : "-"} della Quotazione Q-${formatProgNum(rootProg)}`
        : nextId
            ? "Quotazione riaperta"
            : "Riapertura disponibile";

    const description = previousId
        ? `Questa pratica nasce dalla riapertura della Q-${formatProgNum(previousProg)}. Le condizioni della revisione precedente sono solo un riferimento finché il buyer non le riconferma.`
        : nextId
            ? `Questa quotazione KO è rimasta invariata. La trattativa prosegue nella Q-${formatProgNum(nextProg)}.`
            : "La pratica è conclusa in KO. Una riapertura creerà una nuova quotazione collegata senza modificare storico, KPI ed esito corrente.";

    return (
        <FDBox
            variant="soft"
            color="light"
            radius="xl"
            shadow="sm"
            className="mt-2 border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-900/60 dark:bg-sky-950/20"
        >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <FiRotateCcwIcon className="text-sky-600 dark:text-sky-300" size={17} />
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                        {previousId && (
                            <span className="rounded-full border border-sky-200 bg-white/70 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
                                REV. {revisionNumber}
                            </span>
                        )}
                    </div>
                    <p className="mt-1 max-w-4xl text-xs leading-5 text-slate-600 dark:text-slate-300">
                        {description}
                    </p>
                    {revision?.reopenReason && previousId ? (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            Motivo: <span className="font-medium">{String(revision.reopenReason)}</span>
                        </p>
                    ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {previousId && (
                        <FDButton
                            size="small"
                            variant="outline"
                            color="neutral"
                            icon={<FiArrowLeftIcon size={14} />}
                            onClick={() => onNavigateQuotation(previousId)}
                        >
                            Q-{formatProgNum(previousProg)}
                        </FDButton>
                    )}

                    {canViewPreviousConditions && previousConditionsCount > 0 && (
                        <FDButton
                            size="small"
                            variant="outline"
                            color="primary"
                            icon={<FiTagIcon size={14} />}
                            onClick={onOpenPreviousConditions}
                        >
                            Condizioni precedenti ({previousConditionsCount})
                        </FDButton>
                    )}

                    {nextId && (
                        <FDButton
                            size="small"
                            variant="outline"
                            color="primary"
                            rightIcon={<FiArrowRightIcon size={14} />}
                            onClick={() => onNavigateQuotation(nextId)}
                        >
                            Apri Q-{formatProgNum(nextProg)}
                        </FDButton>
                    )}

                    {canReopen && (
                        <FDButton
                            size="small"
                            color="primary"
                            icon={<FiRotateCcwIcon size={14} />}
                            onClick={onReopen}
                        >
                            Riapri quotazione
                        </FDButton>
                    )}
                </div>
            </div>
        </FDBox>
    );
};
