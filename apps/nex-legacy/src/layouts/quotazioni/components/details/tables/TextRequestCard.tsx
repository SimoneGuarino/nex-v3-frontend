import React from "react";
import { motion } from "framer-motion";
import { FiEdit3 } from "react-icons/fi";

import { NumberToEuro, TruncateText } from "utils";
import { ContropropostaDTO, TextRequestCartDTO } from "layouts/quotazioni/types/qts_product";
import { IoEllipsisVertical } from "react-icons/io5";
import {
    productStateTransitions,
    RigaStato,
    stateProductLabels,
    stateProductOptionsPalette,
} from "layouts/quotazioni/types/quotations";
import { FDIconButton } from "@nex/fd-ui";
import { clsx } from "@nex/fd-ui";
import { CapitalizeFirstLetter } from "utils/string/capitalize";

const FiEdit3Icon = FiEdit3 as React.FC<{ size?: number; className?: string }>;
const IoEllipsisVerticalIcon = IoEllipsisVertical as React.FC<{ size?: number, className?: string }>;


interface Props {
    item: TextRequestCartDTO;
    isBuyer: boolean;
    isQBozza: boolean;
    menuRef: React.MutableRefObject<HTMLDivElement | null>;
    handleOpenQtsSettings: (item: TextRequestCartDTO) => void;
}

const TextRequestCard: React.FC<Props> = ({
    item,
    isBuyer,
    isQBozza,
    menuRef,
    handleOpenQtsSettings,
}) => {
    const stato = item.quotazione?.stato as RigaStato | undefined;
    const statoLabel = stato
        ? (productStateTransitions[stato]
            ? CapitalizeFirstLetter(productStateTransitions[stato].replace("_", " "))
            : stateProductLabels[stato])
        : "Stato non definito";

    const acceptedCounterProposals = ((item.controproposte ?? []) as ContropropostaDTO[])
        .filter((cp) => cp.stato === "CONTROPROPOSTA_ACCETTATA" || cp.approvato === true);
    const rowPrice =
        item.quotazione?.prezzo_finale != null
            ? Number(item.quotazione.prezzo_finale)
            : null;
    const derivedAcceptedPrice =
        acceptedCounterProposals.length === 1 &&
            acceptedCounterProposals[0]?.quotazione?.prezzo_finale != null
            ? Number(acceptedCounterProposals[0].quotazione.prezzo_finale)
            : null;
    const prezzoFinale =
        rowPrice != null && Number.isFinite(rowPrice)
            ? rowPrice
            : derivedAcceptedPrice != null && Number.isFinite(derivedAcceptedPrice)
                ? derivedAcceptedPrice
                : null;
    const priceLabel =
        rowPrice != null && Number.isFinite(rowPrice)
            ? "Valore proposte"
            : "Valore proposta accettata";

    const descr = item.textRequest?.descrizione ?? "";
    const domainNote = item.textRequest?.note?.trim() ?? "";
    const buyerLabel = item.codice_buyer ?? "Non definito";
    const finalOkLink = item.final_ok_link ?? null;
    const hasFinalLinks = Boolean(finalOkLink?.oc || finalOkLink?.fb);

    const workflowNotes = item?.eventi?.filter((ev) => ev.type === "NOTA") ?? [];
    const hasWorkflowNotes = workflowNotes.length > 0;
    const lastWorkflowNote = hasWorkflowNotes ? workflowNotes[workflowNotes.length - 1] : null;
    const lastWorkflowNoteMsg = lastWorkflowNote?.message ?? "";

    return (
        <motion.div
            layout
            className={clsx(
                "relative w-full rounded-sm border nex-op-panel-info-border nex-op-panel-info-bg px-3 py-3",
                "",
            )}
        >
            <div className="flex w-full items-start gap-4">
                <div className="mt-1 shrink-0 rounded-xl nex-op-panel-info-bg p-2 nex-op-info">
                    <FiEdit3Icon className="h-5 w-5" />
                </div>

                <div className="flex w-full flex-col gap-3 overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-col gap-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wide nex-op-info">
                                Richiesta descrittiva del commerciale
                            </p>
                            <p className="text-[11px] nex-op-secondary">
                                Gestita dal buyer{" "}
                                <span className="font-semibold">
                                    {buyerLabel}
                                </span>
                            </p>
                        </div>

                        <div className="flex items-start gap-2">
                            {!isQBozza && stato && (
                                <span
                                    className={clsx(
                                        "inline-flex items-center rounded-full px-3 py-1 text-[10px] font-semibold",
                                        "nex-op-panel-translucent nex-op-text shadow-sm ",
                                    )}
                                    data-tooltip-id="general-quotations-tooltip"
                                    data-tooltip-content="Stato della richiesta descrittiva"
                                >
                                    <span
                                        className={clsx(
                                            "mr-1 h-1.5 w-1.5 rounded-full nex-op-quote-row-dot",
                                            stateProductOptionsPalette[stato],
                                        )}
                                    />
                                    {statoLabel}
                                </span>
                            )}

                            <div className="relative ml-1" ref={menuRef}>
                                <FDIconButton
                                    variant="text"
                                    ariaLabel="Apri dettagli richiesta descrittiva"
                                    dataTooltipContent="Apri gestione richiesta descrittiva"
                                    dataTooltipId="general-quotations-tooltip"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenQtsSettings(item);
                                        (menuRef as React.MutableRefObject<HTMLElement | null>).current =
                                            e.currentTarget as HTMLElement;
                                    }}
                                    icon={<IoEllipsisVerticalIcon className="nex-op-muted" />}
                                    initial={false}
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-1 text-[11px] uppercase tracking-wide nex-op-muted">
                            Descrizione necessità
                        </h3>
                        <p
                            className="max-h-24 overflow-hidden whitespace-pre-line text-xs nex-op-text"
                            data-tooltip-id="general-quotations-tooltip"
                            data-tooltip-content={descr}
                        >
                            {TruncateText(descr || "Nessuna descrizione fornita.", 260)}
                        </p>
                    </div>

                    {domainNote && (
                        <div className="rounded-xl border nex-op-panel-info-border nex-op-panel-translucent px-3 py-2">
                            <h4 className="mb-1 text-[11px] uppercase tracking-wide nex-op-muted">
                                Nota della richiesta
                            </h4>
                            <p className="whitespace-pre-line text-[11px] nex-op-secondary">
                                {TruncateText(domainNote, 220)}
                            </p>
                        </div>
                    )}

                    {hasFinalLinks && (
                        <div className="rounded-xl border nex-op-panel-success-border nex-op-panel-translucent px-3 py-2">
                            <h4 className="mb-1 text-[11px] uppercase tracking-wide nex-op-muted">
                                Collegamenti finali
                            </h4>
                            <div className="flex flex-wrap gap-2 text-[11px] nex-op-secondary">
                                {finalOkLink?.oc && <span className="rounded-full border nex-op-panel-success-border px-2 py-1">OC {finalOkLink.oc}</span>}
                                {finalOkLink?.fb && <span className="rounded-full border nex-op-panel-info-border px-2 py-1">FB {finalOkLink.fb}</span>}
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-4 pt-1">
                        {hasWorkflowNotes && (
                            <div className="min-w-[160px] flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-[11px] uppercase tracking-wide nex-op-muted">
                                        Ultima nota operativa
                                    </h4>
                                    <span className="inline-flex items-center gap-1 rounded-full border nex-op-border nex-op-panel-subtle px-2 py-[2px] text-[9px] nex-op-secondary">
                                        {workflowNotes.length} {workflowNotes.length === 1 ? "nota" : "note"}
                                    </span>
                                </div>
                                <p
                                    className="line-clamp-2 text-[11px] nex-op-secondary"
                                    data-tooltip-id="general-quotations-tooltip"
                                    data-tooltip-content={lastWorkflowNoteMsg}
                                >
                                    {TruncateText(lastWorkflowNoteMsg, 160) || "Nessuna nota operativa"}
                                </p>
                                {lastWorkflowNote?.actor && (
                                    <p className="text-[10px] nex-op-muted">
                                        Ultima nota di{" "}
                                        <span className="font-medium">
                                            {lastWorkflowNote.actor.name ?? "Utente sconosciuto"}
                                        </span>
                                    </p>
                                )}
                            </div>
                        )}

                        {prezzoFinale != null && (
                            <div className="flex min-w-[120px] flex-col">
                                <h4 className="mb-0.5 text-[11px] uppercase tracking-wide nex-op-muted">
                                    {priceLabel}
                                </h4>
                                <p className="text-sm font-semibold nex-op-text">
                                    {NumberToEuro({ convert: prezzoFinale })}
                                </p>
                            </div>
                        )}
                    </div>

                    {isBuyer && (
                        <p className="mt-1 text-[10px] nex-op-muted">
                            Dal pannello di dettaglio potrai proporre uno o più prodotti in sostituzione,
                            che verranno quotati al momento della selezione.
                        </p>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default React.memo(TextRequestCard);
