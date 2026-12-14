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
        <section className="w-full min-w-0 rounded-xl border nex-op-border nex-op-panel-subtle p-3" aria-label="Sedi già presenti">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide nex-op-secondary">Sedi già presenti</h4>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] nex-op-muted" aria-live="polite">
                        {expanded && filtered.length !== items.length
                            ? `${filtered.length} di ${items.length} sedi · mostrate ${visible.length}`
                            : `${items.length} sedi`}
                    </span>
                    <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={sectionId}
                        onClick={() => setExpanded((current) => !current)}
                        className="inline-flex items-center gap-1.5 rounded-lg border nex-op-border nex-op-panel-surface px-3 py-1.5 text-xs font-medium nex-op-info transition nex-op-hover focus-visible:outline focus-visible:outline-2 nex-op-profile-outline"
                    >
                        {expanded ? <><FiChevronUp aria-hidden="true" /> Nascondi sedi</> : <><FiChevronDown aria-hidden="true" /> Mostra sedi</>}
                    </button>
                </div>
            </div>
            {expanded && <div id={sectionId}>
            <label className="relative mt-2 block max-w-xl">
                <span className="sr-only">Cerca tra le sedi già presenti</span>
                <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 nex-op-muted" size={14} />
                <input
                    type="search"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); setLimit(INITIAL_COUNT); }}
                    placeholder="Cerca sede, città, CAP, provincia o codice…"
                    className="w-full min-w-0 rounded-lg border nex-op-border nex-op-panel-surface py-2 pl-9 pr-3 text-xs nex-op-text outline-none nex-op-profile-field-focus focus:ring-2 nex-op-profile-ring-color"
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
                                className="min-w-0 rounded-lg border nex-op-border nex-op-panel-surface px-3 py-2 text-left text-[11px] leading-4 nex-op-secondary transition nex-op-profile-accent-border-hover nex-op-hover focus-visible:outline focus-visible:outline-2 nex-op-profile-outline disabled:opacity-50"
                            >
                                <span className="block break-words">{item.displayValue}</span>
                            </button>
                        ))}
                    </div>
                ) : <p className="p-3 text-xs nex-op-muted">Nessuna sede trovata. Prova con altri termini.</p>}
            </div>
            {remaining > 0 && (
                <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-[10px] nex-op-muted">Altre {remaining} sedi disponibili</span>
                    <button type="button" onClick={() => setLimit((count) => count + LOAD_MORE_COUNT)}
                        className="shrink-0 rounded-lg border nex-op-border nex-op-panel-surface px-3 py-1.5 text-xs font-medium nex-op-info nex-op-hover">
                        Carica altre {Math.min(LOAD_MORE_COUNT, remaining)} sedi
                    </button>
                </div>
            )}
            </div>}
        </section>
    );
}
