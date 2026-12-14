import { TbChevronDown } from "react-icons/tb";

// L'icona viene tipizzata localmente per restare compatibile con la versione di react-icons del progetto.
const ChevronIcon = TbChevronDown as React.FC<{ size?: number; className?: string }>;

type AnalyticsCollapsibleSectionProps = {
    id: string;
    title: string;
    summary: string;
    expanded: boolean;
    onToggle: () => void;
    children: React.ReactNode;
};

/**
 * Racchiude una sezione analytics in un blocco espandibile accessibile.
 * Il contenuto resta montato quando viene chiuso, cosi stato locale e dati gia caricati non si perdono.
 */
export function AnalyticsCollapsibleSection({
    id,
    title,
    summary,
    expanded,
    onToggle,
    children,
}: AnalyticsCollapsibleSectionProps) {
    // Identificativi stabili collegano il pulsante al contenuto per le tecnologie assistive.
    const triggerId = `${id}-trigger`;
    const contentId = `${id}-content`;

    return (
        <section className="overflow-hidden rounded-2xl border nex-op-border nex-op-analytics-wash">
            <h2>
                <button
                    id={triggerId}
                    type="button"
                    className={`flex w-full items-center justify-between gap-4 px-4 text-left transition-colors nex-op-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset nex-op-analytics-focus sm:px-5 ${expanded ? "py-2.5" : "py-4"}`}
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={onToggle}
                >
                    <span className="min-w-0">
                        {/* Da aperta, la sezione diventa una barra di contesto e lascia priorita al titolo del contenuto. */}
                        <span className={`block nex-op-text ${expanded ? "text-sm font-semibold" : "text-base font-extrabold"}`}>{title}</span>
                        {/* La descrizione resta accessibile, ma viene mostrata soltanto quando serve a scegliere cosa aprire. */}
                        <span className={expanded ? "sr-only" : "mt-1 block text-sm font-normal nex-op-muted"}>{summary}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border nex-op-border nex-op-panel-subtle px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary">
                        {expanded ? "Comprimi" : "Espandi"}
                        <ChevronIcon
                            size={16}
                            className={`transition-transform duration-200 ${expanded ? "rotate-180" : "rotate-0"}`}
                        />
                    </span>
                </button>
            </h2>
            {/* hidden evita navigazione da tastiera nel contenuto chiuso, mantenendone pero lo stato React. */}
            <div
                id={contentId}
                role="region"
                aria-labelledby={triggerId}
                hidden={!expanded}
                className="border-t nex-op-border p-4 sm:p-5"
            >
                {children}
            </div>
        </section>
    );
}
