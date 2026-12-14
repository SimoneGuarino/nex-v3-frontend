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
        <section className="rounded-2xl border nex-op-border nex-op-panel-translucent p-4 shadow-sm" aria-labelledby="top-customers-panel-title">
            <h3 id="top-customers-panel-title" className="text-sm font-bold nex-op-text">Top clienti</h3>
            <p className="mt-1 text-xs nex-op-muted">Il primo posto resta verde; il cliente aperto viene evidenziato in azzurro.</p>
            <div className="mt-3 space-y-2" role="list" aria-label="Top clienti">
                {visibleCustomers.map((customer, index) => {
                    // La prima posizione mantiene il verde anche quando l'utente consulta un altro cliente.
                    const isFirstCustomer = index === 0;
                    // L'azzurro NEX distingue il cliente aperto soltanto quando non coincide con il primo.
                    const isSelectedCustomer = customer.code === selectedCode;
                    const rowClasses = isFirstCustomer
                        ? "nex-op-panel-success-border nex-op-panel-success-bg nex-op-analytics-success-hover"
                        : isSelectedCustomer
                            ? "nex-op-panel-info-border nex-op-panel-info-bg nex-op-analytics-info-hover"
                            : "nex-op-border nex-op-analytics-info-border-hover nex-op-analytics-info-hover";
                    return (
                    <div key={customer.code} role="listitem">
                        <button type="button" className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 nex-op-analytics-focus ${rowClasses}`} onClick={() => onSelect(customer)} aria-label={`Mostra il dettaglio di ${customer.label}`} aria-current={isSelectedCustomer ? "true" : undefined}>
                            {/* La posizione deriva dalla classifica originale e resta corretta cambiando cliente. */}
                            <span className="flex h-7 w-7 items-center justify-center rounded-full nex-op-panel-subtle text-xs font-bold nex-op-secondary">{customers.findIndex((item) => item.code === customer.code) + 1}</span>
                            <span className="min-w-0">
                                <span className="flex min-w-0 items-center gap-2">
                                    <span className="block truncate text-xs font-semibold nex-op-text">{customer.label}</span>
                                    {/* Le etichette descrivono posizione e selezione senza usare il termine ambiguo principale. */}
                                    {isFirstCustomer && <span className="shrink-0 rounded-full nex-op-panel-success-bg px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-panel-success-text">1° in classifica</span>}
                                    {isSelectedCustomer && !isFirstCustomer && <span className="shrink-0 rounded-full nex-op-panel-info-bg px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-info">Selezionato</span>}
                                </span>
                                <span className="mt-0.5 block text-[11px] nex-op-muted">{analyticsFormatters.integer(customer.quotations)} quotazioni · {analyticsFormatters.percent(customer.winRate)} win rate</span>
                            </span>
                            <span className="text-xs font-bold nex-op-panel-success-text">{analyticsFormatters.currency(customer.wonQuotedValue)}</span>
                        </button>
                    </div>
                    );
                })}
            </div>
            <p className="mt-3 text-xs nex-op-muted" aria-live="polite">Visualizzati {visibleCustomers.length} di {rankedCustomers.length} clienti.</p>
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
