import { ShippingCostDetailsResponse } from "layouts/shipmentCosts/fetchdata/detailsData";
import { toText } from "layouts/shipmentCosts/helpers/details";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface ResumeCardProps {
    title: string;
    details: ShippingCostDetailsResponse | null;
    highlightInternal: boolean;
    highlightReport: boolean;
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function ResumeCard({ title, details, highlightInternal, highlightReport }: ResumeCardProps) {
    const hasInternal = Boolean(details?.internalOrder);
    const hasReport = (details?.normalizedRows?.length ?? 0) > 0;

    return (
        <div className="rounded-xl border border-neutral-300/70 dark:border-neutral-700/70 px-3 py-2 bg-white/40 dark:bg-neutral-900/35">
            <p className="text-sm font-semibold">{title}</p>
            <div className="mt-2 space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                <div className="flex items-center justify-between gap-2">
                    <span>Ordine</span>
                    <span className="font-medium">{toText(details?.orderNumber)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Corriere</span>
                    <span className="font-medium">{toText(details?.supplier)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Mese</span>
                    <span className="font-medium">{toText(details?.competenceMonth)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Ordine Interno</span>
                    <span className={`font-semibold ${highlightInternal ? "text-emerald-500" : ""}`}>
                        {hasInternal ? (highlightInternal ? "Usato" : "Disponibile") : "Assente"}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Report Corriere</span>
                    <span className={`font-semibold ${highlightReport ? "text-emerald-500" : ""}`}>
                        {hasReport ? (highlightReport ? "Usato" : "Disponibile") : "Assente"}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default ResumeCard