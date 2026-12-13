import React, { useEffect, useMemo, useState } from "react";
import { FiCalendar, FiClock, FiEdit3 } from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import type {
    MepaManualTimelineEventInput,
    MepaTimelineCriticality,
    MepaTimelineExperienceEvent,
    MepaTimelinePhase,
} from "../../domain/timeline.types";
import { timelinePhaseLabel } from "./timeline.utils";

const FiCalendarIcon = FiCalendar as React.FC<{ className?: string }>;
const FiClockIcon = FiClock as React.FC<{ className?: string }>;
const FiEdit3Icon = FiEdit3 as React.FC<{ className?: string }>;

const PHASES: MepaTimelinePhase[] = [
    "PUBLICATION",
    "CLARIFICATIONS",
    "OFFER",
    "EVALUATION",
    "AWARD",
    "CONTRACT",
    "EXECUTION",
    "SUPPORT",
    "PAYMENT",
    "OTHER",
];

const CRITICALITIES: Array<{ value: MepaTimelineCriticality; label: string }> = [
    { value: "CRITICAL", label: "Critico" },
    { value: "IMPORTANT", label: "Importante" },
    { value: "INFORMATIONAL", label: "Informativo" },
];

type FormState = {
    title: string;
    description: string;
    datePrecision: "DATE" | "DATE_TIME";
    startsAt: string;
    endsAt: string;
    phase: MepaTimelinePhase;
    criticality: MepaTimelineCriticality;
};

const emptyForm = (): FormState => ({
    title: "",
    description: "",
    datePrecision: "DATE_TIME",
    startsAt: "",
    endsAt: "",
    phase: "OTHER",
    criticality: "IMPORTANT",
});

function toLocalDateTimeInput(value: string | null | undefined) {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T09:00`;
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const pad = (part: number) => String(part).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formFromEvent(event: MepaTimelineExperienceEvent | null): FormState {
    if (!event) return emptyForm();
    const precision = event.datePrecision === "DATE" ? "DATE" : "DATE_TIME";
    return {
        title: event.title,
        description: event.description ?? "",
        datePrecision: precision,
        startsAt: precision === "DATE"
            ? String(event.startsAt ?? "").slice(0, 10)
            : toLocalDateTimeInput(event.startsAt),
        endsAt: precision === "DATE"
            ? String(event.endsAt ?? "").slice(0, 10)
            : toLocalDateTimeInput(event.endsAt),
        phase: event.phase,
        criticality: event.criticality,
    };
}

function serializeTemporalValue(value: string, precision: "DATE" | "DATE_TIME") {
    if (!value) return "";
    if (precision === "DATE") return value;
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : value;
}

export type TimelineManualEventDialogProps = {
    open: boolean;
    event?: MepaTimelineExperienceEvent | null;
    loading?: boolean;
    error?: string | null;
    onClose: () => void;
    onSubmit: (input: MepaManualTimelineEventInput) => Promise<boolean> | boolean;
};

export default function TimelineManualEventDialog({
    open,
    event = null,
    loading = false,
    error = null,
    onClose,
    onSubmit,
}: TimelineManualEventDialogProps) {
    const [form, setForm] = useState<FormState>(() => formFromEvent(event));
    const [localError, setLocalError] = useState<string | null>(null);
    const editing = Boolean(event?.manual?.editable);

    useEffect(() => {
        if (!open) return;
        setForm(formFromEvent(event));
        setLocalError(null);
    }, [event, open]);

    const phaseOptions = useMemo(() => PHASES.map((phase) => ({
        value: phase,
        label: timelinePhaseLabel(phase),
    })), []);

    const precisionOptions = useMemo(() => [
        { value: "DATE_TIME" as const, label: "Data e ora" },
        { value: "DATE" as const, label: "Solo data" },
    ], []);

    const canSubmit = form.title.trim().length >= 3 && Boolean(form.startsAt);

    const handleConfirm = async () => {
        if (!canSubmit) {
            setLocalError("Inserisci almeno titolo e data dell'evento.");
            return;
        }
        setLocalError(null);
        const success = await onSubmit({
            title: form.title.trim(),
            description: form.description.trim() || null,
            startsAt: serializeTemporalValue(form.startsAt, form.datePrecision),
            endsAt: form.endsAt ? serializeTemporalValue(form.endsAt, form.datePrecision) : null,
            datePrecision: form.datePrecision,
            phase: form.phase,
            criticality: form.criticality,
        });
        if (success) onClose();
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={editing ? "Modifica evento" : "Aggiungi evento"}
            titleIcon={editing ? <FiEdit3Icon className="text-sky-500" /> : <FiCalendarIcon className="text-sky-500" />}
            confirmText={editing ? "Salva modifiche" : "Aggiungi evento"}
            cancelText="Annulla"
            onConfirm={() => void handleConfirm()}
            loading={loading}
            color="primary"
            size="2xl"
            disableBackdropClose={loading}
        >
            <div className="space-y-5">
                <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-sky-100">
                    <p className="font-bold">Evento interno della gara</p>
                    <p className="mt-1 opacity-75">Gli eventi aggiunti dagli utenti restano separati dalle scadenze ufficiali estratte dai documenti e possono essere modificati o rimossi in qualsiasi momento.</p>
                </div>

                <section className="space-y-3">
                    <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">Dettagli</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400">Dai all'evento un nome immediatamente riconoscibile nelle tre viste.</p>
                    </div>
                    <FDInput
                        label="Titolo evento"
                        animatedLabel={false}
                        value={form.title}
                        onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                        placeholder="Es. Scadenza offerta da verificare, validità garanzia"
                        fullWidth
                        radius="xl"
                    />
                    <FDTextArea
                        label="Descrizione"
                        value={form.description}
                        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                        placeholder="Contesto, obiettivo o note utili per il team..."
                        helperText={`${form.description.length}/4000`}
                        maxLength={4000}
                        rows={4}
                        fullWidth
                        radius="xl"
                    />
                </section>

                <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/55">
                    <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-sky-600 shadow-sm dark:bg-neutral-800 dark:text-sky-300"><FiClockIcon /></span>
                        <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">Quando</p>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400">Puoi registrare una scadenza puntuale o un periodo di validità indicando inizio e fine.</p>
                        </div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                        <FDSelect
                            label="Precisione"
                            animatedLabel={false}
                            options={precisionOptions}
                            value={form.datePrecision}
                            onChange={(value) => setForm((current) => ({
                                ...current,
                                datePrecision: (value as "DATE" | "DATE_TIME") ?? "DATE_TIME",
                                startsAt: "",
                                endsAt: "",
                            }))}
                            radius="xl"
                            fullWidth
                        />
                        <FDInput
                            type={form.datePrecision === "DATE" ? "date" : "datetime-local"}
                            label="Inizio"
                            animatedLabel={false}
                            value={form.startsAt}
                            onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))}
                            fullWidth
                            radius="xl"
                        />
                        <FDInput
                            type={form.datePrecision === "DATE" ? "date" : "datetime-local"}
                            label="Fine (opzionale)"
                            animatedLabel={false}
                            value={form.endsAt}
                            onChange={(event) => setForm((current) => ({ ...current, endsAt: event.target.value }))}
                            fullWidth
                            radius="xl"
                        />
                    </div>
                </section>

                <section className="grid gap-3 md:grid-cols-2">
                    <FDSelect
                        label="Fase della gara"
                        animatedLabel={false}
                        options={phaseOptions}
                        value={form.phase}
                        onChange={(value) => setForm((current) => ({ ...current, phase: (value as MepaTimelinePhase) ?? "OTHER" }))}
                        radius="xl"
                        fullWidth
                    />
                    <FDSelect
                        label="Priorità"
                        animatedLabel={false}
                        options={CRITICALITIES}
                        value={form.criticality}
                        onChange={(value) => setForm((current) => ({ ...current, criticality: (value as MepaTimelineCriticality) ?? "IMPORTANT" }))}
                        radius="xl"
                        fullWidth
                    />
                </section>

                {localError || error ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-200">{localError ?? error}</div>
                ) : null}
            </div>
        </FDDialog>
    );
}
