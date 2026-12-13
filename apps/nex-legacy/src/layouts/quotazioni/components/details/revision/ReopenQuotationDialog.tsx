/**
 * Dialog UX per la riapertura di una Quotazione KO.
 *
 * “Riapri” è una semplificazione per l'utente: tecnicamente viene creata una nuova revisione. Il dialog rende
 * esplicito che la pratica KO rimarrà storica, richiede un motivo e una nuova validità e non promette il riuso
 * automatico dei vecchi prezzi.
 */

import React, { useEffect, useMemo, useState } from "react";
import { FiRotateCcw } from "react-icons/fi";

import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { toLocalDateTimeInputValue } from "utils/date/getDate";
import type { QuotazioneDTO } from "layouts/quotazioni/types/quotations";

const FiRotateCcwIcon = FiRotateCcw as React.FC<{ size?: number; className?: string }>;

type Props = {
    open: boolean;
    quotation: QuotazioneDTO | null;
    rowsCount?: number | null;
    previousConditionsCount?: number | null;
    expiredPreviousConditionsCount?: number | null;
    loading?: boolean;
    onClose: () => void;
    onSubmit: (payload: { reason: string; fine: string }) => Promise<void> | void;
};

function formatProgNum(value: unknown): string {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? String(n).padStart(4, "0") : "N/D";
}

function customerLabel(quotation: QuotazioneDTO | null): string {
    const customer = quotation?.cliente as any;
    if (!customer) return "N/D";
    if (typeof customer === "string") return customer;
    return customer?.ragione_sociale ?? customer?.RagioneSociale ?? customer?.codice?.Focelda ?? "N/D";
}

export const ReopenQuotationDialog: React.FC<Props> = ({
    open,
    quotation,
    rowsCount,
    previousConditionsCount,
    expiredPreviousConditionsCount,
    loading = false,
    onClose,
    onSubmit,
}) => {
    const [reason, setReason] = useState("");
    const [newEnd, setNewEnd] = useState("");

    useEffect(() => {
        if (!open) return;
        setReason("");
        setNewEnd("");
    }, [open, quotation?._id]);

    const validation = useMemo(() => {
        const normalizedReason = reason.trim();
        if (normalizedReason.length < 3) {
            return { valid: false, message: "Inserisci il motivo della riapertura." };
        }
        if (!newEnd) {
            return { valid: false, message: "Indica la nuova validità generale." };
        }
        const end = new Date(newEnd);
        if (!Number.isFinite(end.getTime()) || end.getTime() <= Date.now()) {
            return { valid: false, message: "La nuova validità deve essere futura." };
        }
        return { valid: true, message: "" };
    }, [newEnd, reason]);

    /** Converte la conferma utente in una richiesta di revisione; il documento KO originale non viene mutato dal FE. */
const handleSubmit = async () => {
        if (!validation.valid || loading) return;
        await onSubmit({
            reason: reason.trim(),
            fine: new Date(newEnd).toISOString(),
        });
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={`Riapri Quotazione Q-${formatProgNum(quotation?.prog_num)}`}
            titleIcon={<FiRotateCcwIcon className="h-4 w-4 text-sky-500" />}
            size="3xl"
            disableBackdropClose
            customActions={
                <>
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={loading}>
                        Annulla
                    </FDButton>
                    <FDButton
                        color="primary"
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={!validation.valid || loading}
                    >
                        Crea nuova revisione
                    </FDButton>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-3 text-xs text-sky-800 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200">
                    <p className="font-semibold">La quotazione KO rimarrà invariata.</p>
                    <p className="mt-1">
                        Verrà creata una nuova quotazione collegata alla precedente. Storico, KPI ed esito KO della pratica originale
                        non verranno modificati. Le righe ripartiranno da una nuova valutazione buyer.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                        <p className="text-[11px] uppercase tracking-wide text-neutral-500">Cliente</p>
                        <p className="mt-1 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {customerLabel(quotation)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                        <p className="text-[11px] uppercase tracking-wide text-neutral-500">Righe riportate</p>
                        <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {typeof rowsCount === "number" ? rowsCount : "N/D"}
                        </p>
                    </div>
                    <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                        <p className="text-[11px] uppercase tracking-wide text-neutral-500">Condizioni precedenti</p>
                        <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {typeof previousConditionsCount === "number" ? previousConditionsCount : "Disponibili dopo la riapertura"}
                            {typeof expiredPreviousConditionsCount === "number" && expiredPreviousConditionsCount > 0 ? (
                                <span className="ml-1 font-normal text-amber-600 dark:text-amber-300">
                                    · {expiredPreviousConditionsCount} scadut{expiredPreviousConditionsCount === 1 ? "a" : "e"}
                                </span>
                            ) : null}
                        </p>
                    </div>
                </div>

                <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                    <FDDate
                        type="datetime-local"
                        size="sm"
                        label="Nuova validità generale"
                        value={toLocalDateTimeInputValue(newEnd) ?? undefined}
                        onChange={(value) => setNewEnd(value ? new Date(value).toISOString() : "")}
                        radius="xl"
                        variant="outline"
                        color="neutral"
                        disabled={loading}
                        helperText="La nuova revisione deve avere una scadenza futura."
                        className="w-full"
                    />
                </div>

                <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                    <label className="mb-2 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        Motivo della riapertura <span className="text-red-500">*</span>
                    </label>
                    <FDTextArea
                        value={reason}
                        rows={4}
                        autoResize={false}
                        maxLength={500}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Es. Il cliente ha rivalutato la proposta e desidera procedere con una nuova conferma delle condizioni."
                        disabled={loading}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                        <span className={!validation.valid ? "text-neutral-400" : "text-emerald-600"}>
                            {validation.message || "Pronta per la creazione della nuova revisione."}
                        </span>
                        <span className="text-neutral-400">{reason.length}/500</span>
                    </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-200">
                    I prezzi precedenti non verranno riconfermati automaticamente. Nella nuova revisione il buyer potrà consultarli e
                    riprenderli come precompilazione, verificandone prima validità e condizioni.
                </div>
            </div>
        </FDDialog>
    );
};
