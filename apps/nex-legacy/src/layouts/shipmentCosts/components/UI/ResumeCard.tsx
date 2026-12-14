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
        <div className="rounded-xl border nex-op-border px-3 py-2 nex-op-panel-translucent">
            <p className="text-sm font-semibold">{title}</p>
            <div className="mt-2 space-y-1.5 text-xs nex-op-secondary">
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
                    <span className={`font-semibold ${highlightInternal ? "nex-op-panel-success-text" : ""}`}>
                        {hasInternal ? (highlightInternal ? "Usato" : "Disponibile") : "Assente"}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Report Corriere</span>
                    <span className={`font-semibold ${highlightReport ? "nex-op-panel-success-text" : ""}`}>
                        {hasReport ? (highlightReport ? "Usato" : "Disponibile") : "Assente"}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default ResumeCard