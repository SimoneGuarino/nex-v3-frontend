import React, { useEffect, useId, useRef, useState } from "react";
import { FiPackage, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { searchWorkplaneProductsPage } from "../customerProductApi";
import { appendProductDraft, productDraftFromOption, removeProductDraft } from "../operationalDraft";
import type { WorkplaneProductDraft } from "../operationalDraft";
import type { WorkplaneProductOption, WorkplaneProductDisposition, WorkplaneAnomalyType } from "../types";
import { FDBox } from "@nex/fd-ui";
import { CiBoxes } from "react-icons/ci";

type Props = { value: WorkplaneProductDraft[]; onChange: (rows: WorkplaneProductDraft[]) => void; disabled?: boolean };
const dispositionOptions = [
    { value: "unknown", label: "Da definire" }, { value: "RESALE", label: "Vendita come integro" },
    { value: "REL", label: "REL — ricondizionamento e rivendita scontata" },
    { value: "SCRAP", label: "Rottamazione" },
    { value: "RETURN_TO_SUPPLIER", label: "Reso a fornitore" },
    { value: "THEFT_WAREHOUSE", label: "Magazzino furti" },
];
const anomalyOptions = [
    { value: "unknown", label: "Da definire" },
    { value: "DAMAGED", label: "Danneggiato" },
    { value: "MISSING", label: "Mancanza" },
    { value: "EXCESS", label: "Eccedenza" },
];

/** One catalog search for the entire list, not one HTTP request per product row. */
export default function WorkplaneProductLines({ value, onChange, disabled = false }: Props) {
    const inputId = useId();
    const resultsId = useId();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<WorkplaneProductOption[]>([]);
    const [nextOffset, setNextOffset] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [rowError, setRowError] = useState("");
    const inFlight = useRef<AbortController | null>(null);
    const searchVersion = useRef(0);

    useEffect(() => {
        const version = ++searchVersion.current;
        const term = query.trim();
        inFlight.current?.abort();
        setResults([]);
        setNextOffset(null);
        setLoadingMore(false);
        setError("");
        if (disabled || value.length >= 100 || term.length < 2) {
            setLoading(false);
            return;
        }
        const controller = new AbortController();
        inFlight.current = controller;
        // Includes debounce time so an empty-state message never flickers while typing.
        setLoading(true);
        const timer = setTimeout(() => {
            searchWorkplaneProductsPage(term, { signal: controller.signal })
                .then(page => {
                    if (searchVersion.current !== version || controller.signal.aborted) return;
                    setResults(page.items);
                    setNextOffset(page.nextOffset);
                })
                .catch((reason: unknown) => {
                    if (searchVersion.current !== version || controller.signal.aborted) return;
                    setError(reason instanceof Error ? reason.message : "Catalogo prodotti non disponibile.");
                })
                .finally(() => {
                    if (searchVersion.current === version && !controller.signal.aborted) setLoading(false);
                    if (inFlight.current === controller) inFlight.current = null;
                });
        }, 300);
        return () => {
            clearTimeout(timer);
            controller.abort();
            if (inFlight.current === controller) inFlight.current = null;
        };
    }, [query, disabled, value.length]);

    const loadMore = async () => {
        if (disabled || loading || loadingMore || value.length >= 100 || nextOffset === null) return;
        const version = searchVersion.current;
        const controller = new AbortController();
        inFlight.current = controller;
        setLoadingMore(true);
        setError("");
        try {
            const page = await searchWorkplaneProductsPage(query.trim(), {
                signal: controller.signal, offset: nextOffset,
            });
            if (version !== searchVersion.current || controller.signal.aborted) return;
            setResults(previous => {
                const ids = new Set(previous.map(option => option.id));
                return [...previous, ...page.items.filter(option => {
                    if (ids.has(option.id)) return false;
                    ids.add(option.id);
                    return true;
                })];
            });
            setNextOffset(page.nextOffset);
        } catch (reason) {
            if (version === searchVersion.current && !controller.signal.aborted) {
                setError(reason instanceof Error ? reason.message : "Impossibile caricare altri prodotti.");
            }
        } finally {
            if (version === searchVersion.current && !controller.signal.aborted) setLoadingMore(false);
            if (inFlight.current === controller) inFlight.current = null;
        }
    };

    const addProduct = (option: WorkplaneProductOption) => {
        if (disabled) return;
        try {
            inFlight.current?.abort();
            searchVersion.current++;
            onChange(appendProductDraft(value, productDraftFromOption(option, () => crypto.randomUUID())));
            setQuery(""); setResults([]); setNextOffset(null); setError(""); setRowError("");
        } catch (reason) { setRowError(reason instanceof Error ? reason.message : "Impossibile aggiungere il prodotto."); }
    };
    const updateRow = (localId: string, changes: Partial<WorkplaneProductDraft>) => {
        if (disabled) return;
        onChange(value.map(row => row.localId === localId ? { ...row, ...changes } : row));
        setRowError("");
    };
    return (
        <>
            <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-neutral-700 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><CiBoxes aria-hidden="true" size={21} /></span>
                <div className="min-w-0 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Prodotti della spedizione</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Da 1 a 100 righe · ogni articolo può avere una destinazione diversa.</p></div>
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-950/40 dark:text-sky-200">{value.length} prodotti</span>
            </header>
            <div className="min-w-0 space-y-2 sm:p-5">
                <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Aggiungi prodotto dal catalogo</label>
                <div className="relative">
                    <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-slate-400" />
                    <input id={inputId} type="search" autoComplete="off" value={query} maxLength={120} disabled={disabled || value.length >= 100}
                        aria-controls={resultsId} placeholder="Codice o descrizione (almeno 2 caratteri)"
                        className="min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-200 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                        onChange={(event) => { searchVersion.current++; inFlight.current?.abort(); setQuery(event.target.value); }} />
                </div>
                {loading && <p role="status" className="text-xs text-sky-700 dark:text-sky-300">Ricerca prodotti in corso…</p>}
                {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
                {rowError && <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">{rowError}</p>}
                <div id={resultsId} aria-label="Risultati catalogo prodotti" className="max-h-52 space-y-1 overflow-y-auto overscroll-contain">
                    {results.map((option) => (
                        <button key={option.id} type="button" disabled={disabled || value.length >= 100}
                            className="flex min-h-11 w-full min-w-0 items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                            onClick={() => addProduct(option)}>
                            <FiPlus aria-hidden="true" className="mt-0.5 shrink-0 text-sky-600" />
                            <span className="min-w-0 flex-1 break-words"><strong>{option.code}</strong>{option.description && <span className="block text-xs text-slate-500 dark:text-slate-400">{option.description}</span>}</span>
                            {option.disabled && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">Disabilitato</span>}
                        </button>
                    ))}
                    {!loading && !loadingMore && !error && query.trim().length >= 2 && results.length === 0 && nextOffset === null && <p role="status" className="p-2 text-xs text-slate-500">Nessun prodotto trovato per questa ricerca.</p>}
                    {nextOffset !== null && !disabled && value.length < 100 && <button type="button" onClick={loadMore} disabled={loading || loadingMore}
                        className="min-h-11 w-full rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 dark:border-sky-800 dark:text-sky-300 dark:hover:bg-neutral-800">
                        {loadingMore ? "Caricamento…" : "Carica altri prodotti"}
                    </button>}
                </div>
                {value.length === 0 && <p role="status" className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-neutral-700">Nessun prodotto selezionato. Aggiungi almeno un articolo per creare la pratica.</p>}
                <div className="space-y-3">
                    {value.map((row, index) => (
                        <section key={row.localId} aria-label={`Prodotto ${index + 1}: ${row.productCode}`} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-neutral-700 dark:bg-neutral-800/30 sm:p-4">
                            <div className="mb-3 flex min-w-0 items-start justify-between gap-2">
                                <div className="flex min-w-0 items-start gap-2"><FiPackage aria-hidden="true" className="mt-0.5 shrink-0 text-sky-600" />
                                    <div className="min-w-0"><h5 className="break-all text-sm font-bold text-slate-900 dark:text-white">{row.productCode}</h5>
                                        {row.productDescription && <p className="break-words text-xs text-slate-500 dark:text-slate-400">{row.productDescription}</p>}</div>
                                </div>
                                <button type="button" disabled={disabled} aria-label={`Rimuovi prodotto ${index + 1}: ${row.productCode}`}
                                    className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-rose-200 px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300"
                                    onClick={() => onChange(removeProductDraft(value, row.localId))}><FiTrash2 aria-hidden="true" /> Rimuovi</button>
                            </div>
                            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                                <FDInput label={`Valore dichiarato · prodotto ${index + 1}`} type="text" inputMode="decimal" maxLength={64} fullWidth disabled={disabled}
                                    helperText="Valore per riga, non unitario; usa la virgola o il punto come separatore decimale (es. 23,49)."
                                    value={row.declaredValue ?? ""} onChange={(event) => updateRow(row.localId, { declaredValue: event.target.value || null })} />
                                <FDInput label={`Quantità · prodotto ${index + 1}`} type="number" min={1} step={1} fullWidth disabled={disabled}
                                    value={row.quantity ?? ""} onChange={(event) => updateRow(row.localId, { quantity: event.target.value === "" ? null : Number(event.target.value) })} />
                                <FDInput label={`Seriale · prodotto ${index + 1}`} type="text" maxLength={160} fullWidth disabled={disabled}
                                    value={row.serialNumber ?? ""} onChange={(event) => updateRow(row.localId, { serialNumber: event.target.value || null })} />
                                <FDSelect label={`Tipo anomalia · prodotto ${index + 1}`} fullWidth menuPortal disabled={disabled}
                                    value={row.anomalyType ?? (row.damaged === true ? "DAMAGED" : "unknown")} options={anomalyOptions}
                                    onChange={(selected) => updateRow(row.localId, {
                                        anomalyType: selected === "DAMAGED" || selected === "MISSING" || selected === "EXCESS" ? selected as WorkplaneAnomalyType : null,
                                        damaged: selected === "DAMAGED" ? true : null,
                                    })} />
                                <div className="sm:col-span-2">
                                    <FDSelect label={`Destinazione · prodotto ${index + 1}`} fullWidth menuPortal disabled={disabled}
                                        value={row.disposition ?? "unknown"} options={dispositionOptions}
                                        onChange={(selected) => updateRow(row.localId, { disposition: selected === "RESALE" || selected === "REL" || selected === "SCRAP" || selected === "RETURN_TO_SUPPLIER" || selected === "THEFT_WAREHOUSE" ? selected as WorkplaneProductDisposition : null })} />
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">REL è una classificazione: nessun codice o movimento di magazzino viene creato automaticamente.</p>
                                </div>
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </>
    );
}
