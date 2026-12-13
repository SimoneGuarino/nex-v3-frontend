/**
 * Pannello laterale riutilizzabile per mostrare il dettaglio di un agente, buyer o brand.
 *
 * Utilizza le metriche già caricate e può ospitare approfondimenti locali, evitando
 * ricaricamenti della dashboard o modifiche involontarie ai filtri globali.
 *
 * Il pannello presenta un titolo, una breve descrizione e un elenco di metriche,
 * e può essere chiuso tramite il pulsante dedicato, il tasto Escape o il backdrop.
 */
import { SidePanelShell } from "@nex/fd-ui";
import { type ReactNode, useEffect, useId } from "react";

export type AnalyticsEntityMetric = {
    /** Nome breve della metrica mostrato sopra al valore. */
    label: string;
    /** Valore già formattato per la lettura dell'utente. */
    value: string;
    /** Informazione facoltativa che aiuta a interpretare il valore. */
    helper?: string;
    /** Separa i valori gia anticipati nell'elenco dagli approfondimenti aggiuntivi. */
    group?: "summary" | "detail";
};

type AnalyticsEntitySidePanelProps = {
    open: boolean;
    title: string;
    subtitle: string;
    metrics: AnalyticsEntityMetric[];
    /** Contenuto facoltativo mostrato dopo le metriche, per approfondimenti gia disponibili. */
    children?: ReactNode;
    /** Contenuto di orientamento mostrato prima di descrizione e metriche. */
    leadingContent?: ReactNode;
    onClose: () => void;
};

/**
 * Mostra il dettaglio già disponibile nel client senza applicare un filtro
 * globale: in questo modo la dashboard non deve eseguire una nuova richiesta.
 */
export function AnalyticsEntitySidePanel({
    open,
    title,
    subtitle,
    metrics,
    children,
    leadingContent,
    onClose,
}: AnalyticsEntitySidePanelProps) {
    // Un identificatore React evita duplicati HTML quando piu sezioni sono presenti nella pagina.
    const panelId = useId();
    // I titoli usano identificatori collegati alle rispettive regioni accessibili.
    const summaryTitleId = `${panelId}-summary-title`;
    const detailTitleId = `${panelId}-detail-title`;
    // Le metriche senza gruppo restano nel riepilogo per mantenere compatibili i pannelli esistenti.
    const summaryMetrics = metrics.filter((metric) => metric.group !== "detail");
    // Gli approfondimenti vengono mostrati in un blocco separato soltanto quando disponibili.
    const detailMetrics = metrics.filter((metric) => metric.group === "detail");
    useEffect(() => {
        // Se il pannello è chiuso non serve registrare alcun comando da tastiera.
        if (!open) return undefined;

        // Escape replica il comportamento del pulsante di chiusura visibile.
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };

        // Il listener viene aggiunto all'apertura e rimosso automaticamente alla chiusura.
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose, open]);

    // Non lascia elementi invisibili o interattivi nel DOM quando il pannello è chiuso.
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[120] flex justify-end bg-neutral-950/50 p-2 backdrop-blur-[2px] sm:p-3"
            role="presentation"
            onMouseDown={(event) => {
                // Chiude soltanto quando il click colpisce il backdrop, non il contenuto.
                if (event.target === event.currentTarget) onClose();
            }}
        >
            {/* La larghezza segue lo standard responsive degli altri SidePanelShell di Quotazioni. */}
            <div className="h-full w-full max-w-xl lg:max-w-2xl" role="dialog" aria-modal="true" aria-label={title}>
                <SidePanelShell title={title} onClose={onClose} bodyClassName="bg-neutral-50/95 dark:bg-neutral-950/80">
                    {/* La navigazione contestuale precede i dati, cosi l'utente sa subito dove si trova. */}
                    {leadingContent && <div className="mb-4">{leadingContent}</div>}
                    {/* L'introduzione separa il contesto dalle metriche e rende più semplice orientarsi nel pannello. */}
                    <div className="rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60">
                        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{subtitle}</p>
                    </div>
                    <section className="mt-4" aria-labelledby={summaryTitleId}>
                        <h3 id={summaryTitleId} className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">Riepilogo</h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {summaryMetrics.map((metric) => (
                                <article key={metric.label} className="min-w-0 rounded-2xl border border-neutral-200 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60">
                                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">{metric.label}</p>
                                    <p className="mt-2 text-xl font-extrabold text-neutral-950 dark:text-neutral-50">{metric.value}</p>
                                    {metric.helper && <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{metric.helper}</p>}
                                </article>
                            ))}
                        </div>
                    </section>
                    {/* Il contenuto visuale segue il riepilogo, prima delle metriche tecniche di approfondimento. */}
                    {children && <div className="mt-4">{children}</div>}
                    {detailMetrics.length > 0 && (
                        <section className="mt-4" aria-labelledby={detailTitleId}>
                            <h3 id={detailTitleId} className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">Approfondimento</h3>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {detailMetrics.map((metric) => (
                                    <article key={metric.label} className="min-w-0 rounded-2xl border border-neutral-200 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60">
                                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">{metric.label}</p>
                                        <p className="mt-2 truncate text-xl font-extrabold text-neutral-950 dark:text-neutral-50">{metric.value}</p>
                                        {metric.helper && <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{metric.helper}</p>}
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}
                </SidePanelShell>
            </div>
        </div>
    );
}
