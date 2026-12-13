import React, { useEffect, useId, useRef, useState } from 'react';
import { FiActivity, FiAlertCircle, FiCheckCircle, FiCpu, FiFolder, FiLink } from 'react-icons/fi';
import { MdFilterList } from 'react-icons/md';
import { AnalyticsFilterAccordion } from 'layouts/quotazioni/components/analytics/AnalyticsFiltersDrawer';
import { FDDate } from '@nex/fd-ui';
import { FDButton } from '@nex/fd-ui';
import { FDInput } from '@nex/fd-ui';
import { FDSelect } from '@nex/fd-ui';
import { ContextMenu } from '@nex/fd-ui';
import type { PortfolioDashboard, PortfolioExecutionStatus, PortfolioFilters } from '../../collaboration/contracts';
import { normalizePortfolioFilters, portfolioFilterCount, validatePortfolioFilters } from './portfolioFilters';

export function TenderPortfolioIndicators({ dashboard, filters, loading, onChange }: { dashboard: PortfolioDashboard | null; filters: PortfolioFilters; loading: boolean; onChange: (f: PortfolioFilters) => void }) {
    const cards = [
        { key: 'ALL', label: 'Gare nel perimetro', value: dashboard?.total, desc: 'Tutti gli stati', Icon: FiFolder, tone: 'bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300' },
        { key: 'PROCESSING', label: 'In analisi AI', value: dashboard?.states.PROCESSING, desc: 'Elaborazione in corso', Icon: FiCpu, tone: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
        { key: 'READY', label: 'Workspace pronti', value: dashboard?.states.READY, desc: 'Elaborazione terminata', Icon: FiCheckCircle, tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
        { key: 'FAILED', label: 'Elaborazioni fallite', value: dashboard?.states.FAILED, desc: 'Da verificare', Icon: FiAlertCircle, tone: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' },
        { key: 'CONVERTED', label: 'Convertite', value: dashboard?.converted, desc: 'Quotazioni collegate', Icon: FiLink, tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' },
    ];
    return <section aria-label="Indicatori portfolio" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1"><div className="flex items-center gap-2 text-sm font-semibold"><FiActivity className="text-blue-600" /> Riepilogo operativo</div><span className="text-xs text-slate-500">Intero perimetro · filtri applicati esclusi stato e conversione</span></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {cards.map(({ key, label, value, desc, Icon, tone }) => {
                const selected = key === 'CONVERTED' ? filters.converted === 'YES' : key === 'ALL' ? !filters.execution && !filters.converted : filters.execution === key;
                return <button key={key} type="button" disabled={loading || !dashboard} aria-pressed={selected} onClick={() => {
                    if (key === 'CONVERTED') onChange({ ...filters, converted: filters.converted === 'YES' ? undefined : 'YES' });
                    else if (key === 'ALL') onChange({ ...filters, execution: undefined, converted: undefined });
                    else onChange({ ...filters, execution: filters.execution === key ? undefined : key as PortfolioExecutionStatus });
                }} className={`group relative flex min-w-0 flex-col items-start gap-3 rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-default disabled:opacity-70 disabled:hover:translate-y-0 dark:bg-neutral-900 ${selected ? 'border-blue-400 ring-1 ring-blue-400/30' : 'border-slate-200 dark:border-neutral-800'}`}>
                    <div className="flex w-full items-center justify-between gap-1"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon size={18} aria-hidden="true" /></span>{selected && <FiCheckCircle size={14} className="text-blue-600" aria-hidden="true" />}</div>
                    <div><p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{loading ? '—' : value ?? '—'}</p></div><p className="text-xs text-slate-500">{desc}</p>
                </button>;
            })}</div>
        {!dashboard && !loading && <p className="px-1 text-xs text-slate-500">Riepilogo non disponibile. Restringi la ricerca testuale per calcolare gli indicatori sull’intero perimetro.</p>}
        {dashboard && !loading && <p className="px-1 text-xs text-slate-500">Altri stati: {dashboard.states.NOT_STARTED} da elaborare · {dashboard.states.UPDATE_REQUIRED} da aggiornare · {dashboard.states.UNKNOWN} non disponibili. Le convertite sono un sottoinsieme delle gare.</p>}
    </section>;
}

const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;

const stateOptions = [{ value: 'PROCESSING', label: 'Elaborazione AI' }, { value: 'READY', label: 'Workspace pronto' }, { value: 'FAILED', label: 'Elaborazione fallita' }, { value: 'NOT_STARTED', label: 'Da elaborare' }, { value: 'UPDATE_REQUIRED', label: 'Da aggiornare' }, { value: 'UNKNOWN', label: 'Non disponibile' }];
const presence = [{ value: 'KNOWN', label: 'Disponibile' }, { value: 'UNKNOWN', label: 'Non disponibile / da verificare' }];

type FilterProps = { dashboard: PortfolioDashboard | null; filters: PortfolioFilters; onChange: (f: PortfolioFilters) => void; loading: boolean };

export function TenderPortfolioFiltersMenu({ dashboard, filters, onChange, loading }: FilterProps) {
    const [open, setOpen] = useState(false);
    const groupId = useId();
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const closeMenu = () => setOpen(false);
    const [draft, setDraft] = useState<PortfolioFilters>(filters);
    useEffect(() => setDraft(filters), [filters, open]);
    const error = validatePortfolioFilters(draft);
    const count = portfolioFilterCount(filters);
    const groupCount = (...keys: (keyof PortfolioFilters)[]) => keys.filter(key => Boolean(draft[key])).length;
    const normalizedDraft = normalizePortfolioFilters(draft);
    const normalizedApplied = normalizePortfolioFilters(filters);
    const dirty = open && Array.from(new Set([...Object.keys(normalizedDraft), ...Object.keys(normalizedApplied)]))
        .some(key => normalizedDraft[key as keyof PortfolioFilters] !== normalizedApplied[key as keyof PortfolioFilters]);
    const change = <K extends keyof PortfolioFilters,>(key: K, value: PortfolioFilters[K]) => setDraft(old => ({ ...old, [key]: value }));
    const select = (label: string, key: keyof PortfolioFilters, options: { value: string; label: string }[], onValue?: (v: string | undefined) => void) => <FDSelect label={label} animatedLabel={false} size="sm" radius="md" color="dark" fullWidth menuPortal menuZIndex={1700} menuMaxHeight={240} searchable clearable value={draft[key] ?? null} options={options} placeholder="Tutti" onChange={v => { const value = typeof v === 'string' && v ? v : undefined; if (onValue) onValue(value); else setDraft(old => ({ ...old, [key]: value })); }} />;
    const field = (label: string, key: 'minValue' | 'maxValue', disabled = false) => <FDInput label={label} animatedLabel={false} size="sm" radius="md" color="dark" fullWidth type="text" inputMode="decimal" placeholder="Es. 100000,00" value={draft[key] ?? ''} disabled={disabled} onChange={e => change(key, e.currentTarget.value)} />;
    const people = (items: { id: string; label: string }[] | undefined, selected: string | undefined) => { const options = (items ?? []).map(x => ({ value: x.id, label: x.label })); if (selected && !options.some(x => x.value === selected)) options.push({ value: selected, label: 'Utente selezionato (fuori dalla ricerca corrente)' }); return options; };

    return <>
        <FDButton
            ref={triggerRef}
            type="button"
            size="small"
            radius="lg"
            color={dirty ? "warning" : "neutral"}
            variant="outline"
            icon={<MdFilterListIcon size={16} />}
            aria-expanded={open}
            aria-haspopup="menu"
            dataTooltipId="general-mepa-ai-tooltip"
            dataTooltipContent={dirty ? 'Modifiche da applicare' : count > 0 ? `${count} filtri attivi` : 'Filtra le gare nel perimetro autorizzato'}
            onClick={() => setOpen(current => !current)}
            className="shrink-0"
        >
            <span className="flex items-center gap-2">
                <span>Filtri</span>
                {count > 0 && <span className={dirty ? "mb-0.5 text-amber-700 dark:text-amber-300" : "mb-0.5 text-sky-600 dark:text-sky-300"}>({count})</span>}
            </span>
        </FDButton>
        <ContextMenu
            openFor={open ? 'mepa-portfolio-filters' : null}
            pos={triggerRef}
            placement="auto"
            repositionOnScroll
            onClose={closeMenu}
            panel={
                <div className="dark relative flex min-h-0 min-w-0 flex-col gap-2" style={{ width: 'min(380px, calc(100vw - 40px))', maxHeight: 'calc(100vh - 80px)' }}>
                    <div className="shrink-0 text-sm font-medium">Filtri gare</div>
                    <div className="shrink-0 rounded border border-dashed border-sky-700 p-2 text-xs text-sky-500">
                        I filtri agiscono su tutte le gare del perimetro autorizzato. Per confermare le modifiche clicca su <strong>Applica filtri</strong>.
                    </div>
                    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden overscroll-contain">
                        <AnalyticsFilterAccordion id={`${groupId}-value`} title="Valore gara" description="Disponibilità e intervallo degli importi." count={groupCount('valuePresence', 'minValue', 'maxValue')}>
                            <div className="space-y-3">
                                {select('Disponibilità importo', 'valuePresence', presence, v => setDraft(old => ({ ...old, valuePresence: v as PortfolioFilters['valuePresence'], ...(v === 'UNKNOWN' ? { minValue: undefined, maxValue: undefined } : {}) })))}
                                <div className="grid grid-cols-2 gap-2">
                                    {field('Da (€)', 'minValue', draft.valuePresence === 'UNKNOWN')}
                                    {field('A (€)', 'maxValue', draft.valuePresence === 'UNKNOWN')}
                                </div>
                                <p className="text-[11px] leading-4 text-neutral-400">Valore stimato governato, altrimenti base d’asta. Gli importi non confermati sono esclusi dal range.</p>
                            </div>
                        </AnalyticsFilterAccordion>
                        <AnalyticsFilterAccordion id={`${groupId}-deadline`} title="Scadenza" description="Disponibilità e periodo della scadenza." count={groupCount('deadlinePresence', 'deadlineFrom', 'deadlineTo')}>
                            <div className="space-y-3">
                                {select('Disponibilità scadenza', 'deadlinePresence', presence, v => setDraft(old => ({ ...old, deadlinePresence: v as PortfolioFilters['deadlinePresence'], ...(v === 'UNKNOWN' ? { deadlineFrom: undefined, deadlineTo: undefined } : {}) })))}
                                <div className="space-y-1">
                                    <span className="text-xs text-neutral-200">Periodo</span>
                                    <FDDate range value={{ from: draft.deadlineFrom || undefined, to: draft.deadlineTo || undefined }}
                                        onChange={value => setDraft(old => ({ ...old, deadlineFrom: value.from, deadlineTo: value.to }))}
                                        fromLabel="Dal" toLabel="Al (incluso)" size="sm" variant="outline" color="dark" radius="md" fullWidth disabled={draft.deadlinePresence === 'UNKNOWN'} />
                                </div>
                                <p className="text-[11px] leading-4 text-neutral-400">Data del portfolio, fuso Europe/Rome; verifica l’attestazione nel dettaglio.</p>
                            </div>
                        </AnalyticsFilterAccordion>
                        <AnalyticsFilterAccordion id={`${groupId}-team`} title="Team della gara" description="Responsabile, presenza e selezione dei partecipanti." count={groupCount('responsibleId', 'participants', 'participantId')}>
                            <div className="space-y-3">
                                {select('Responsabile', 'responsibleId', people(dashboard?.responsibles, draft.responsibleId))}
                                {select('Presenza partecipanti', 'participants', [{ value: 'WITH', label: 'Con partecipanti' }, { value: 'WITHOUT', label: 'Senza partecipanti' }], v => setDraft(old => ({ ...old, participants: v as PortfolioFilters['participants'], ...(v === 'WITHOUT' ? { participantId: undefined } : {}) })))}
                                {draft.participants !== 'WITHOUT' && select('Partecipante', 'participantId', people(dashboard?.participants, draft.participantId))}
                            </div>
                        </AnalyticsFilterAccordion>
                        <AnalyticsFilterAccordion id={`${groupId}-status`} title="Stato workspace e quotazione" description="Elaborazione AI e conversione in quotazione." count={groupCount('execution', 'converted')}>
                            <div className="space-y-3">
                                {select('Stato workspace', 'execution', stateOptions)}
                                {select('Conversione in quotazione', 'converted', [{ value: 'YES', label: 'Convertite' }, { value: 'NO', label: 'Non convertite' }])}
                            </div>
                        </AnalyticsFilterAccordion>
                    </div>
                    {error && <p role="alert" className="shrink-0 text-xs text-rose-300">{error}</p>}
                    <div className="flex shrink-0 items-center justify-between pt-1">
                        <FDButton type="button" size="small" radius="md" color="dark" variant="outline" asMotion={false} disabled={loading} onClick={() => setDraft({})}>Reset</FDButton>
                        <FDButton type="button" size="small" radius="md" color="primary" asMotion={false} disabled={Boolean(error) || loading} onClick={() => { onChange(normalizePortfolioFilters(draft)); closeMenu(); }}>Applica filtri</FDButton>
                    </div>
                </div>
            }
        />
    </>;
}
