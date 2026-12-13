import { FDButton } from "@nex/fd-ui";
import { useEffect, useMemo, useState } from "react";
import type { SummaryTopCustomerItem } from "../../types/analytics";
import { getNextProgressiveListCount } from "../../utils/analyticsProgressiveList";
import { analyticsFormatters } from "./shared";

type AnalyticsTopCustomersListProps = {
    customers: SummaryTopCustomerItem[];
    selectedCode: string;
    onSelect: (customer: SummaryTopCustomerItem) => void;
};

/** Mostra la classifica completa e mantiene visibili sia il primo posto sia il cliente aperto. */
export function AnalyticsTopCustomersList({ customers, selectedCode, onSelect }: AnalyticsTopCustomersListProps) {
    // Una copia memoizzata preserva l'ordine originale ricevuto dal backend.
    const rankedCustomers = useMemo(() => [...customers], [customers]);
    // La prima vista resta breve e puo crescere a gruppi di cinque risultati.
    const [visibleCount, setVisibleCount] = useState(5);
    const visibleCustomers = rankedCustomers.slice(0, visibleCount);
    const remainingCount = Math.max(0, rankedCustomers.length - visibleCustomers.length);

    useEffect(() => {
        // Cambiando cliente il confronto riparte dalla dimensione piu facile da leggere.
        setVisibleCount(5);
    }, [selectedCode]);

    if (rankedCustomers.length === 0) return null;

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60" aria-labelledby="top-customers-panel-title">
            <h3 id="top-customers-panel-title" className="text-sm font-bold text-neutral-950 dark:text-neutral-50">Top clienti</h3>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Il primo posto resta verde; il cliente aperto viene evidenziato in azzurro.</p>
            <div className="mt-3 space-y-2" role="list" aria-label="Top clienti">
                {visibleCustomers.map((customer, index) => {
                    // La prima posizione mantiene il verde anche quando l'utente consulta un altro cliente.
                    const isFirstCustomer = index === 0;
                    // L'azzurro NEX distingue il cliente aperto soltanto quando non coincide con il primo.
                    const isSelectedCustomer = customer.code === selectedCode;
                    const rowClasses = isFirstCustomer
                        ? "border-emerald-300 bg-emerald-50/70 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/25 dark:hover:bg-emerald-950/35"
                        : isSelectedCustomer
                            ? "border-sky-300 bg-sky-50/80 hover:bg-sky-50 dark:border-sky-800 dark:bg-sky-950/30 dark:hover:bg-sky-950/40"
                            : "border-neutral-200 hover:border-sky-300 hover:bg-sky-50/60 dark:border-neutral-800 dark:hover:border-sky-700 dark:hover:bg-sky-950/20";
                    return (
                    <div key={customer.code} role="listitem">
                        <button type="button" className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 ${rowClasses}`} onClick={() => onSelect(customer)} aria-label={`Mostra il dettaglio di ${customer.label}`} aria-current={isSelectedCustomer ? "true" : undefined}>
                            {/* La posizione deriva dalla classifica originale e resta corretta cambiando cliente. */}
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 text-xs font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">{customers.findIndex((item) => item.code === customer.code) + 1}</span>
                            <span className="min-w-0">
                                <span className="flex min-w-0 items-center gap-2">
                                    <span className="block truncate text-xs font-semibold text-neutral-950 dark:text-neutral-50">{customer.label}</span>
                                    {/* Le etichette descrivono posizione e selezione senza usare il termine ambiguo principale. */}
                                    {isFirstCustomer && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">1° in classifica</span>}
                                    {isSelectedCustomer && !isFirstCustomer && <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">Selezionato</span>}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-neutral-500 dark:text-neutral-400">{analyticsFormatters.integer(customer.quotations)} quotazioni · {analyticsFormatters.percent(customer.winRate)} win rate</span>
                            </span>
                            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{analyticsFormatters.currency(customer.wonQuotedValue)}</span>
                        </button>
                    </div>
                    );
                })}
            </div>
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400" aria-live="polite">Visualizzati {visibleCustomers.length} di {rankedCustomers.length} clienti.</p>
            <div className="mt-3 flex gap-2">
                {remainingCount > 0 && (
                    <FDButton size="small" radius="md" color="primary" variant="outline" onClick={() => setVisibleCount((current) => getNextProgressiveListCount(current, rankedCustomers.length))}>Mostra altri {Math.min(5, remainingCount)}</FDButton>
                )}
                {visibleCount > 5 && (
                    <FDButton size="small" radius="md" color="neutral" variant="text" onClick={() => setVisibleCount(5)}>Mostra meno</FDButton>
                )}
            </div>
        </section>
    );
}
