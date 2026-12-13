import { useEffect, useState, type FormEvent } from "react";
import type { MepaTenderListItem } from "../../types";
import type { MepaTenderMetadataInput } from "../../fetchData/mepaAi";

type Props = {
    tender: MepaTenderListItem;
    saving: boolean;
    onClose: () => void;
    onSave: (input: MepaTenderMetadataInput) => Promise<void>;
};

// Convert UTC ISO timestamps into the local Europe/Rome wall clock of the
// date/time input; never rely on the browser timezone of the operator.
function romeInputValue(value?: string | null): string {
    if (!value) return "";
    const d = new Date(value);
    if (!Number.isFinite(d.valueOf())) return "";
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d);
    const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
    return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

// The API accepts timezone-aware ISO timestamps; timezone conversion uses
// Europe/Rome even when an operator is working from a different locale.
function inputToIso(localValue: string): string | null {
    if (!localValue) return null;
    const match = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(localValue);
    if (!match) throw new Error("Data non valida");
    const [year, month, day, hour, minute] = match.slice(1).map(Number);
    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const asRome = (candidate: number) => romeInputValue(new Date(candidate).toISOString());
    const offsets = [3600000, 7200000];
    const matching = offsets.map((offset) => localUtc - offset)
        .filter((candidate) => asRome(candidate) === localValue);
    if (matching.length !== 1) throw new Error("Orario inesistente o ambiguo per il fuso Europe/Rome. Seleziona un altro orario.");
    return new Date(matching[0]).toISOString();
}

export function TenderMetadataEditDialog({ tender, saving, onClose, onSave }: Props) {
    const [title, setTitle] = useState(tender.title || "");
    const [cig, setCig] = useState(tender.cig || "");
    const [rdo, setRdo] = useState(tender.rdo || "");
    const [ente, setEnte] = useState(tender.ente || "");
    const [deadline, setDeadline] = useState(romeInputValue(tender.operationalDeadline?.official?.startsAt || tender.deadlineAt));
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        setTitle(tender.title || "");
        setCig(tender.cig || "");
        setRdo(tender.rdo || "");
        setEnte(tender.ente || "");
        setDeadline(romeInputValue(tender.operationalDeadline?.official?.startsAt || tender.deadlineAt));
        setValidationError(null);
    }, [tender._id]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;
        try {
            if (!title.trim()) throw new Error("Il titolo della gara è obbligatorio.");
            setValidationError(null);
            await onSave({
                expectedRevision: tender.metadataRevision ?? 0,
                title: title.trim(),
                cig: cig.trim() || null,
                rdo: rdo.trim() || null,
                ente: ente.trim() || null,
                deadlineAt: inputToIso(deadline),
            });
        } catch (error: any) {
            setValidationError(error?.message || "Errore durante il salvataggio.");
        }
    }

    const inputStyle = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white";
    return (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="tender-metadata-edit-title" className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-neutral-900">
                <h2 id="tender-metadata-edit-title" className="text-xl font-bold text-slate-950 dark:text-white">Modifica informazioni gara</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">Le modifiche saranno registrate nello storico della gara. La scadenza corretta manualmente prevale su quella estratta dai documenti.</p>
                <form onSubmit={submit} className="mt-5 space-y-4">
                    <label className="block text-sm font-medium">Titolo *<input autoFocus required maxLength={700} className={`${inputStyle} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-medium">CIG<input maxLength={40} className={`${inputStyle} mt-1`} value={cig} onChange={(e) => setCig(e.target.value)} /></label>
                        <label className="block text-sm font-medium">RDO<input maxLength={80} className={`${inputStyle} mt-1`} value={rdo} onChange={(e) => setRdo(e.target.value)} /></label>
                    </div>
                    <label className="block text-sm font-medium">Stazione appaltante<input maxLength={240} className={`${inputStyle} mt-1`} value={ente} onChange={(e) => setEnte(e.target.value)} /></label>
                    <label className="block text-sm font-medium">Scadenza gara (ora italiana)<input type="datetime-local" className={`${inputStyle} mt-1`} value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
                    {validationError && <p role="alert" className="text-sm font-medium text-red-600">{validationError}</p>}
                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" disabled={saving} onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-neutral-700">Annulla</button>
                        <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Salvataggio..." : "Salva modifiche"}</button>
                    </div>
                </form>
            </section>
        </div>
    );
}
