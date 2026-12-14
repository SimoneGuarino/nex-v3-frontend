import React, { useEffect, useId, useRef, useState } from "react";
import { FiCheck, FiSearch } from "react-icons/fi";
import { searchWorkplaneCustomers, searchWorkplaneSuppliers } from "../customerProductApi";
import type { WorkplaneCustomerOption, WorkplanePartyType } from "../types";

type Props = {
    partyType?: WorkplanePartyType;
    value: string;
    onChange: (id: string) => void;
    disabled?: boolean;
    /** Optional server-provided snapshot for an edit form. Never used as an authority for writes. */
    initialSelection?: WorkplaneCustomerOption | null;
};

/** Search-only client picker. No financial data or commercial delegation context is requested. */
export default function WorkplaneCustomerPicker({ partyType = "CUSTOMER", value, onChange, disabled = false, initialSelection = null }: Props) {
    const label = partyType === "SUPPLIER" ? "Fornitore" : "Cliente";
    const searchId = useId();
    const resultsId = useId();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<WorkplaneCustomerOption[]>([]);
    const [selected, setSelected] = useState<WorkplaneCustomerOption | null>(initialSelection);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const inFlight = useRef<AbortController | null>(null);

    useEffect(() => {
        const term = query.trim();
        if (disabled || term.length < 2) {
            setResults([]);
            setLoading(false);
            setError("");
            return;
        }
        const controller = new AbortController();
        inFlight.current = controller;
        let active = true;
        setLoading(false);
        setError("");
        const timer = setTimeout(() => {
            if (!active) return;
            setLoading(true);
            (partyType === "SUPPLIER"
                    ? searchWorkplaneSuppliers(term, { signal: controller.signal })
                    : searchWorkplaneCustomers(term, { signal: controller.signal }))
                .then((items) => {
                    if (active && !controller.signal.aborted) setResults(items);
                })
                .catch((reason: unknown) => {
                    if (active && !controller.signal.aborted) {
                        setResults([]);
                        setError(reason instanceof Error ? reason.message : `Ricerca ${label.toLowerCase()} non disponibile.`);
                    }
                })
                .finally(() => { if (active && !controller.signal.aborted) setLoading(false); });
        }, 300);
        return () => { active = false; clearTimeout(timer); controller.abort(); if (inFlight.current === controller) inFlight.current = null; };
    }, [query, disabled, partyType]);

    const display = selected?.id === value ? `${selected.codiceCliente} — ${selected.ragioneSociale}`
        : initialSelection?.id === value ? `${initialSelection.codiceCliente} — ${initialSelection.ragioneSociale}`
            : value ? `${label} selezionato; effettuare una ricerca per verificarlo.` : `Nessun ${label.toLowerCase()} selezionato`;

    return (
        <div className="min-w-0 space-y-2">
            <label htmlFor={searchId} className="block text-xs font-semibold nex-op-secondary">{label} <span aria-hidden="true">*</span></label>
            <div className="rounded-xl border nex-op-border nex-op-panel-subtle p-3">
                <div className="flex items-center gap-2 text-sm nex-op-text">
                    <FiCheck aria-hidden="true" className={value ? "shrink-0 nex-op-panel-success-text" : "shrink-0 nex-op-muted"} />
                    <span className="min-w-0 break-words font-medium">{display}</span>
                </div>
            </div>
            <div className="relative min-w-0">
                <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 nex-op-muted" />
                <input id={searchId} type="search" autoComplete="off" maxLength={120} value={query} disabled={disabled}
                    aria-controls={resultsId} aria-label={`Cerca ${label.toLowerCase()} per codice o ragione sociale`}
                    placeholder="Cerca per codice o ragione sociale (almeno 2 caratteri)"
                    className="min-h-11 w-full min-w-0 rounded-xl border nex-op-field-border nex-op-panel-surface nex-op-text nex-op-collab-field-focus nex-op-workplane-focus nex-op-collab-placeholder py-2.5 pl-10 pr-3 text-sm outline-none focus-visible:ring-2 disabled:opacity-60"
                    onChange={(event) => { inFlight.current?.abort(); setQuery(event.target.value); }} />
            </div>
            {loading && <p role="status" className="text-xs nex-op-info">Ricerca {label.toLowerCase()} in corso…</p>}
            {error && <p role="alert" className="rounded-lg nex-op-status-danger p-2 text-xs">{error}</p>}
            <div id={resultsId} aria-label={`Risultati ricerca ${label.toLowerCase()}`} className="max-h-60 space-y-1 overflow-y-auto overscroll-contain">
                {results.map((customer) => (
                    <button key={customer.id} type="button" aria-pressed={value === customer.id} disabled={disabled}
                        className={`flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 nex-op-workplane-focus disabled:opacity-50 ${value === customer.id ? "nex-op-status-accent" : "nex-op-border nex-op-collab-option-hover"}`}
                        onClick={() => { inFlight.current?.abort(); setSelected(customer); onChange(customer.id); setQuery(""); setResults([]); setError(""); }}>
                        <span className="min-w-0 break-words nex-op-text">{customer.codiceCliente} — {customer.ragioneSociale}</span>
                        {value === customer.id && <FiCheck aria-hidden="true" className="shrink-0 nex-op-accent" />}
                    </button>
                ))}
                {!loading && !error && query.trim().length >= 2 && results.length === 0 && <p role="status" className="p-2 text-xs nex-op-muted">Nessun {label.toLowerCase()} trovato.</p>}
            </div>
        </div>
    );
}
