/**
 * Form per richieste descrittive (CTO/non-catalogo).
 *
 * Una richiesta descrittiva è distinta dalla nota generale della Quotazione: va usata quando il prodotto non è
 * identificabile nel catalogo NEX. La nota generale descrive invece il contesto complessivo della trattativa.
 * Mantenere questa separazione evita che le richieste descrittive vengano usate come contenitore di note libere.
 */

import React, { useEffect, useState } from "react";
import { FiEdit3 } from "react-icons/fi";

import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";

const FiEdit3Icon = FiEdit3 as React.FC<{ size?: number; className?: string }>;

type Props = {
    open: boolean;
    mode: "create" | "edit";
    initialDescription?: string;
    initialNote?: string | null;
    initialBuyerCode?: string | null;
    buyersOptions: { value: string; label: string }[];
    allowNullBuyer?: boolean;
    onClose: () => void;
    onSubmit: (payload: { descrizione: string; note?: string; codice_buyer: string | null }) => Promise<void> | void;
};

export const TextRequestForm: React.FC<Props> = ({
    open,
    mode,
    initialDescription = "",
    initialNote = "",
    initialBuyerCode,
    buyersOptions,
    allowNullBuyer = false,
    onClose,
    onSubmit,
}) => {
    const [descrizione, setDescrizione] = useState(initialDescription);
    const [note, setNote] = useState(initialNote ?? "");
    const [codiceBuyer, setCodiceBuyer] = useState(initialBuyerCode ?? "");
    const [submitting, setSubmitting] = useState(false);
    const [formMessage, setFormMessage] = useState("");

    useEffect(() => {
        if (!open) return;
        setDescrizione(initialDescription);
        setNote(initialNote ?? "");
        setCodiceBuyer(initialBuyerCode ?? "");
        setFormMessage("");
        setSubmitting(false);
    }, [initialBuyerCode, initialDescription, initialNote, open, mode]);

    const canSubmit =
        descrizione.trim().length > 0 &&
        (allowNullBuyer || codiceBuyer.trim().length > 0) &&
        !submitting;

    const handleSubmit = async () => {
        if (!canSubmit) return;

        setSubmitting(true);
        setFormMessage("");

        try {
            await onSubmit({
                descrizione: descrizione.trim(),
                note: note.trim() || undefined,
                codice_buyer: codiceBuyer.trim() || null,
            });
            setFormMessage(mode === "edit" ? "Richiesta aggiornata correttamente." : "Richiesta aggiunta correttamente.");
        } catch {
            // Il parent gestisce gia errori e snackbar: qui lasciamo il dialog aperto.
        } finally {
            setSubmitting(false);
        }
    };

    const title = mode === "edit" ? "Modifica richiesta descrittiva" : "Aggiungi richiesta descrittiva";
    const confirmLabel = mode === "edit" ? "Salva" : "Aggiungi";

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={title}
            titleIcon={<FiEdit3Icon className="h-4 w-4 text-sky-500" />}
            size="3xl"
            dataTour="quotazioni-necessita-panel"
            disableBackdropClose
            customActions={
                <>
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={submitting}>
                        Annulla
                    </FDButton>
                    <FDButton
                        color="primary"
                        onClick={handleSubmit}
                        loading={submitting}
                        disabled={!canSubmit}
                        dataTour="quotazioni-necessita-quot"
                    >
                        {confirmLabel}
                    </FDButton>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div
                    data-tour="quotazioni-necessita-add"
                    className="rounded-xl border border-dashed border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-700 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200"
                >
                    Con la richiesta descrittiva puoi chiedere un prodotto che verrà suggerito dal buyer sulla base di specifiche tecniche, o per quei prodotti che non sono presenti nel nostro database aziendale (NEX).
                    Ricorda di inserire una necessità per ogni prodotto differente, specificando però nel testo anche le quantità. Per il contesto generale della quotazione utilizza invece la Nota generale.
                </div>
                <div className="rounded-xl border border-gray-200/80 p-3 dark:border-neutral-700">
                    <label className="mb-2 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        Descrizione necessità
                    </label>
                    <FDTextArea
                        value={descrizione}
                        rows={7}
                        autoResize={false}
                        maxLength={3000}
                        onChange={(e) => {
                            setDescrizione(e.target.value);
                            setFormMessage("");
                        }}
                        placeholder="Es. 10 notebook 15'', 16GB RAM, uso ufficio, budget massimo 700 EUR cad..."
                    />
                </div>

                <div className="rounded-xl border border-gray-200/80 p-3 dark:border-neutral-700">
                    <label className="mb-2 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        Note aggiuntive
                    </label>
                    <FDTextArea
                        value={note}
                        rows={4}
                        autoResize={false}
                        maxLength={1000}
                        onChange={(e) => {
                            setNote(e.target.value);
                            setFormMessage("");
                        }}
                        placeholder="Note aggiuntive (opzionale)"
                    />
                </div>

                <div className="rounded-xl border border-gray-200/80 p-3 dark:border-neutral-700">
                    <label className="mb-2 block text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        Buyer assegnato {allowNullBuyer ? "(opzionale)" : ""}
                    </label>
                    <FDSelect
                        dataTour="quotazioni-necessita-ass"
                        size="xs"
                        placeholder={allowNullBuyer ? "Seleziona buyer se disponibile..." : "Seleziona buyer..."}
                        options={buyersOptions}
                        value={codiceBuyer}
                        onChange={(value) => {
                            setCodiceBuyer(String(value ?? ""));
                            setFormMessage("");
                        }}
                        virtualized={false}
                        className="min-w-60"
                        radius="md"
                    />
                </div>

                {formMessage && <p className="text-xs font-semibold text-green-600">{formMessage}</p>}
            </div>
        </FDDialog>
    );
};
