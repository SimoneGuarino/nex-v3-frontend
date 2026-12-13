import React, { useId, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import type { MepaTimelineExperienceEvent, MepaTemporalReviewInput } from "../../domain/timeline.types";
import { FDButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";

const FiChevronDownIcon = FiChevronDown as React.FC<{ className?: string }>;

export function TimelineEvidenceReviewForm({ event, disabled, canSubmit, saving, blockReason, onRefreshAccess, refreshingAccess, onSubmit }: {
    event: MepaTimelineExperienceEvent;
    disabled: boolean;
    canSubmit: boolean;
    saving: boolean;
    blockReason?: string | null;
    onRefreshAccess?: () => void;
    refreshingAccess?: boolean;
    onSubmit: (review: MepaTemporalReviewInput) => void;
}) {
    const candidate = event.reviewCandidate;
    const [expanded, setExpanded] = useState(false);
    const panelId = useId();
    const [action, setAction] = useState<MepaTemporalReviewInput["action"]>("CONFIRM");
    const [note, setNote] = useState("");
    const [date, setDate] = useState(candidate?.value.dateValue ?? "");
    const [numeric, setNumeric] = useState(String(candidate?.value.numericValue ?? ""));
    if (!candidate) return null;
    const correctDate = candidate.value.valueType === "DATE";
    const correctDuration = candidate.value.valueType === "DURATION" && Boolean(candidate.value.unit);
    const valid = note.trim().length > 0 && note.trim().length <= 2000 && (action !== "CORRECT" || (correctDate ? Boolean(date.trim()) : correctDuration && numeric.trim() !== "" && Number.isFinite(Number(numeric)) && Number(numeric) > 0 && Number(numeric) <= 1000000));
    return <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900">
        <h4>
            <button
                id={`${panelId}-trigger`}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setExpanded(current => !current)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:text-white dark:hover:bg-neutral-800"
            >
                <span>Revisione dell'evidenza</span>
                <FiChevronDownIcon className={`h-4 w-4 shrink-0 text-slate-500 transition-transform motion-reduce:transition-none dark:text-neutral-400 ${expanded ? "rotate-180" : ""}`} />
            </button>
        </h4>
        <div id={panelId} role="region" aria-labelledby={`${panelId}-trigger`} hidden={!expanded}>
            {expanded ? <div className="space-y-3 border-t border-slate-200 px-3 pb-3 pt-3 dark:border-neutral-800">
                <p className="text-[11px] leading-5 text-slate-600 dark:text-neutral-300">Verifica la fonte, il valore e le condizioni di applicabilità. Una durata validata può restare in attesa della data di riferimento.</p>
                {blockReason ? <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">{blockReason}</p> : null}
                {onRefreshAccess ? <FDButton variant="outline" color="neutral" size="xs" radius="xl" disabled={refreshingAccess} onClick={onRefreshAccess}>Aggiorna autorizzazioni</FDButton> : null}
                <FDSelect
                    label="Esito" animatedLabel={false} fullWidth size="sm" radius="xl" color="light"
                    options={[
                        { value: "CONFIRM", label: "Conferma informazione" },
                        { value: "CORRECT", label: "Correggi valore e valida", disabled: !correctDate && !correctDuration },
                        { value: "REJECT", label: "Scarta informazione" },
                    ]}
                    value={action} disabled={disabled} searchable={false} clearable={false} menuPortal
                    onChange={value => { if (value === "CONFIRM" || value === "CORRECT" || value === "REJECT") setAction(value); }}
                />
                {action === "CORRECT" && correctDate ? <FDInput
                    label="Data corretta (ISO)" animatedLabel={false} fullWidth size="sm" radius="xl" color="light"
                    value={date} disabled={disabled} onChange={e => setDate(e.target.value)}
                    placeholder="2026-12-15 oppure 2026-12-15T12:00:00+01:00"
                    helperText="Per una data e ora, indica anche il fuso orario."
                /> : null}
                {action === "CORRECT" && correctDuration ? <FDInput
                    label={`Durata corretta (${candidate.value.unit})`} animatedLabel={false} fullWidth size="sm" radius="xl" color="light"
                    type="number" min="0.000001" max="1000000" step="any" value={numeric} disabled={disabled} onChange={e => setNumeric(e.target.value)}
                /> : null}
                <FDTextArea
                    label="Motivazione (obbligatoria)" animatedLabel={false} fullWidth size="sm" radius="xl" color="light"
                    rows={3} maxLength={2000} showCount disabled={disabled} value={note} onChange={e => setNote(e.target.value)}
                    placeholder="Indica il riscontro nella fonte e il motivo della decisione."
                />
                <p className="text-[10px] leading-4 text-slate-500">La revisione viene applicata direttamente al calendario, senza rieseguire gli agent. Se il tipo o la relazione sono errati, scarta il candidato. La correzione mantiene categoria e unità.</p>
                <div className="flex flex-wrap gap-2">
                    <FDButton variant="solid" color="primary" size="xs" radius="xl" type="button" loading={saving} disabled={disabled || !canSubmit || saving || !valid} onClick={() => onSubmit({ claimId: candidate.claimId, action, note: note.trim(), ...(action === "CORRECT" && correctDate ? {dateValue:date.trim()} : {}), ...(action === "CORRECT" && correctDuration ? {numericValue:Number(numeric)} : {}) })}>{saving ? "Salvataggio in corso…" : "Salva revisione"}</FDButton>
                </div>
            </div> : null}
        </div>
    </section>;
}
