/**
 * Dialog di proroga della validità di una Quotazione APERTA scaduta.
 *
 * La proroga riguarda la validità generale della pratica, non rende automaticamente nuovamente valide le
 * condizioni economiche delle singole righe. Il dialog comunica questa distinzione e raccoglie nuova data/motivo;
 * la policy definitiva (stato, capability, data futura, work item non terminali) è applicata da Orders.
 */

import React, { useEffect, useMemo, useState } from "react";
import { FiClock } from "react-icons/fi";

import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { toLocalDateTimeInputValue } from "utils/date/getDate";

const FiClockIcon = FiClock as React.FC<{ size?: number; className?: string }>;

type Props = {
    open: boolean;
    currentEnd: string | Date | null | undefined;
    loading?: boolean;
    onClose: () => void;
    onSubmit: (payload: { fine: string; reason?: string }) => Promise<void> | void;
};

function formatDateTime(value: string | Date | null | undefined): string {
    if (!value) return "N/A";
    const date = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(date.getTime())) return "N/A";
    return date.toLocaleString("it-IT");
}

/**
 * Dialog dedicato alla PROROGA post-scadenza.
 *
 * È volutamente separato dall'editor BOZZA della card:
 * - BOZZA = composizione della richiesta da parte del commerciale;
 * - PROROGA = eccezione governata da Responsabile Buyer/Admin/Dev.
 *
 * L'autorizzazione e le invarianti definitive restano sempre lato Orders.
 */
export const ExtendValidityDialog: React.FC<Props> = ({
    open,
    currentEnd,
    loading = false,
    onClose,
    onSubmit,
}) => {
    const [newEnd, setNewEnd] = useState("");
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!open) return;
        setNewEnd("");
        setReason("");
    }, [open, currentEnd]);

    const currentEndDate = useMemo(() => {
        if (!currentEnd) return null;
        const date = currentEnd instanceof Date ? currentEnd : new Date(currentEnd);
        return Number.isFinite(date.getTime()) ? date : null;
    }, [currentEnd]);

    const validation = useMemo(() => {
        if (!newEnd) {
            return { valid: false, message: "Seleziona la nuova data di validità." };
        }

        const candidate = new Date(newEnd);
        if (!Number.isFinite(candidate.getTime())) {
            return { valid: false, message: "La nuova data non è valida." };
        }

        if (candidate.getTime() <= Date.now()) {
            return { valid: false, message: "La nuova validità deve essere futura." };
        }

        if (currentEndDate && candidate.getTime() <= currentEndDate.getTime()) {
            return { valid: false, message: "La nuova data deve essere successiva alla precedente scadenza." };
        }

        return { valid: true, message: "" };
    }, [currentEndDate, newEnd]);

    /** Valida il form UX e delega la mutation; non aggiorna direttamente lo stato lifecycle della Quotazione. */
const handleSubmit = async () => {
        if (!validation.valid || loading) return;

        const candidate = new Date(newEnd);
        try {
            await onSubmit({
                fine: candidate.toISOString(),
                reason: reason.trim() || undefined,
            });
            onClose();
        } catch {
            // Il parent mostra lo snackbar con il messaggio canonico del backend.
            // Manteniamo il dialog aperto per consentire la correzione dei dati.
        }
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Proroga validità quotazione"
            titleIcon={<FiClockIcon className="h-4 w-4 nex-op-info" />}
            size="2xl"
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
                        Conferma proroga
                    </FDButton>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-3 text-xs nex-op-warning">
                    <p className="font-semibold">La proroga modifica solo la validità generale della quotazione.</p>
                    <p className="mt-1">
                        Eventuali condizioni economiche dei singoli prodotti già scadute non vengono riattivate automaticamente:
                        dovranno essere riconfermate dal relativo buyer.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border nex-op-border p-3">
                        <p className="text-[11px] uppercase tracking-wide nex-op-muted">Scadenza attuale</p>
                        <p className="mt-1 text-sm font-semibold nex-op-text">
                            {formatDateTime(currentEnd)}
                        </p>
                    </div>
                    <div className="rounded-xl border nex-op-border p-3">
                        <FDDate
                            type="datetime-local"
                            size="sm"
                            label="Nuova validità"
                            value={toLocalDateTimeInputValue(newEnd) ?? undefined}
                            onChange={(value) => {
                                setNewEnd(value ? new Date(value).toISOString() : "");
                            }}
                            radius="xl"
                            variant="outline"
                            color="neutral"
                            disabled={loading}
                            helperText={!validation.valid && newEnd ? validation.message : "Deve essere successiva alla scadenza precedente."}
                            className="w-full"
                        />
                    </div>
                </div>

                <div className="rounded-xl border nex-op-border p-3">
                    <label className="mb-2 block text-xs font-semibold nex-op-secondary">
                        Motivo della proroga <span className="font-normal nex-op-muted">(opzionale)</span>
                    </label>
                    <FDTextArea
                        value={reason}
                        rows={3}
                        autoResize={false}
                        maxLength={500}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Es. il cliente necessita di alcuni giorni aggiuntivi per confermare..."
                        disabled={loading}
                    />
                    <div className="mt-1 text-right text-[11px] nex-op-muted">{reason.length}/500</div>
                </div>

                {!newEnd && (
                    <p className="text-xs nex-op-muted">
                        Seleziona una nuova data per abilitare la conferma.
                    </p>
                )}
            </div>
        </FDDialog>
    );
};
