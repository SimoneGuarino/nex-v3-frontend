import { cleanText } from "layouts/shipmentCosts/helpers/details";
import { ReactNode } from "react";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export type DetailTone = "neutral" | "success" | "danger";

export interface DetailRow {
    label: string;
    value: string | ReactNode;
    tone?: DetailTone;
    layout?: "inline" | "stacked";
}

interface DetailsCardProps {
    icon: ReactNode;
    title: string;
    subtitle: string;
    rows: DetailRow[];
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * sanifica i campi e ritorna solo quelli effettivamente valorizzati
 * @param value 
 * @returns 
 */
function isValidRowValue(value: string | ReactNode): boolean {
    if (typeof value !== "string") return true;
    const normalized = cleanText(value);
    if (!normalized) return false;
    return normalized !== "/" && normalized !== "N.D.";
}

/**
 * in base al tono restituisce il colore del testo
 * @param tone 
 * @returns 
 */
export function toneClass(tone: DetailTone) {
    if (tone === "success") return "text-emerald-500";
    if (tone === "danger") return "text-rose-400";
    return "text-neutral-800 dark:text-neutral-100";
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function DetailsCard({ icon, title, subtitle, rows }: DetailsCardProps) {
    const validRows = rows.filter((row) => isValidRowValue(row.value));
    if (validRows.length === 0) return null;

    return (
        <section className="rounded-xl border border-neutral-300/70 dark:border-neutral-700/70 px-3 py-3 bg-white/40 dark:bg-neutral-900/35">
            <header className="flex items-center gap-2 mb-2">
                <span className="shrink-0 text-[1.05rem] text-sky-600 dark:text-sky-400">{icon}</span>
                <div>
                    <p className="font-semibold leading-tight">{title}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{subtitle}</p>
                </div>
            </header>

            <div className="space-y-2">
                {validRows.map((row, index) => (
                    <div
                        key={`${title}-${row.label}-${index}`}
                        className={`${row.layout === "stacked"
                            ? "block"
                            : "grid grid-cols-[minmax(0,1fr)_auto] gap-2"
                            } border-b border-neutral-200 py-1.5 last:border-b-0 last:pb-0 dark:border-neutral-800`}
                    >
                        <span className="text-[0.74rem] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            {row.label}
                        </span>
                        {row.layout === "stacked" ? (
                            <div className={`mt-1 min-w-0 text-left text-sm font-medium ${toneClass(row.tone ?? "neutral")}`}>
                                {row.value}
                            </div>
                        ) : (
                            <span className={`text-right text-sm font-medium ${toneClass(row.tone ?? "neutral")}`}>
                                {row.value}
                            </span>
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}

export default DetailsCard
