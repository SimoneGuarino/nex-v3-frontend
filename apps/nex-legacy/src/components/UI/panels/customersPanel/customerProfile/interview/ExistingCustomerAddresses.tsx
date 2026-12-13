import * as React from "react";
import { FiChevronDown, FiChevronUp, FiSearch } from "react-icons/fi";
import type { CustomerProfileInterviewAddressCandidate } from "./types";

const INITIAL_COUNT = 10;
const LOAD_MORE_COUNT = 20;

/** Search all AS400 addresses, not just the currently displayed subset. */
export function filterInterviewAddresses(
    items: CustomerProfileInterviewAddressCandidate[],
    query: string
): CustomerProfileInterviewAddressCandidate[] {
    const tokens = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("it-IT").trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return items;
    return items.filter((item) => {
        const searchable = [item.code, item.description, item.businessName, item.address,
            item.postalCode, item.city, item.province, item.phone, item.displayValue]
            .filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("it-IT");
        return tokens.every((token) => searchable.includes(token));
    });
}

export function ExistingCustomerAddresses({ items, customerCode, disabled, onSelect }: {
    items: CustomerProfileInterviewAddressCandidate[];
    customerCode: string | number;
    disabled: boolean;
    onSelect: (item: CustomerProfileInterviewAddressCandidate) => void;
}) {
    const [expanded, setExpanded] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const [limit, setLimit] = React.useState(INITIAL_COUNT);
    React.useEffect(() => {
        setExpanded(false);
        setQuery("");
        setLimit(INITIAL_COUNT);
    }, [customerCode]);
    const filtered = React.useMemo(() => filterInterviewAddresses(items, query), [items, query]);
    const visible = filtered.slice(0, limit);
    const remaining = Math.max(0, filtered.length - visible.length);
    const sectionId = React.useId();

    return (
        <section className="w-full min-w-0 rounded-xl border border-neutral-200 bg-neutral-50/60 p-3 dark:border-neutral-700 dark:bg-neutral-900/40" aria-label="Sedi già presenti">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-300">Sedi già presenti</h4>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] text-neutral-500" aria-live="polite">
                        {expanded && filtered.length !== items.length
                            ? `${filtered.length} di ${items.length} sedi · mostrate ${visible.length}`
                            : `${items.length} sedi`}
                    </span>
                    <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={sectionId}
                        onClick={() => setExpanded((current) => !current)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 transition hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-sky-300"
                    >
                        {expanded ? <><FiChevronUp aria-hidden="true" /> Nascondi sedi</> : <><FiChevronDown aria-hidden="true" /> Mostra sedi</>}
                    </button>
                </div>
            </div>
            {expanded && <div id={sectionId}>
            <label className="relative mt-2 block max-w-xl">
                <span className="sr-only">Cerca tra le sedi già presenti</span>
                <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={14} />
                <input
                    type="search"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); setLimit(INITIAL_COUNT); }}
                    placeholder="Cerca sede, città, CAP, provincia o codice…"
                    className="w-full min-w-0 rounded-lg border border-neutral-200 bg-white py-2 pl-9 pr-3 text-xs text-neutral-800 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:ring-sky-900/40"
                />
            </label>
            <div className="mt-2 max-h-52 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-lg" role="group" aria-label="Seleziona una sede esistente">
                {visible.length ? (
                    <div className="grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {visible.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                disabled={disabled}
                                title={item.displayValue}
                                onClick={() => onSelect(item)}
                                className="min-w-0 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left text-[11px] leading-4 text-neutral-700 transition hover:border-sky-300 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/30"
                            >
                                <span className="block break-words">{item.displayValue}</span>
                            </button>
                        ))}
                    </div>
                ) : <p className="p-3 text-xs text-neutral-500">Nessuna sede trovata. Prova con altri termini.</p>}
            </div>
            {remaining > 0 && (
                <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-[10px] text-neutral-500">Altre {remaining} sedi disponibili</span>
                    <button type="button" onClick={() => setLimit((count) => count + LOAD_MORE_COUNT)}
                        className="shrink-0 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-sky-300">
                        Carica altre {Math.min(LOAD_MORE_COUNT, remaining)} sedi
                    </button>
                </div>
            )}
            </div>}
        </section>
    );
}
