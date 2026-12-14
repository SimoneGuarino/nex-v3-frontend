/**
 * descrizione: Titolo header del pannello note.
 * compito:     mostra customerCode/ragione sociale e badge di validita codice.
 */
import React from "react";

type CustomerNotesPanelTitleProps = {
    title?: React.ReactNode;
    customerCode: string | null;
    ragioneSociale?: string | null;
};

export const CustomerNotesPanelTitle: React.FC<CustomerNotesPanelTitleProps> = ({
    title,
    customerCode,
    ragioneSociale,
}) => {
    /** Fallback automatico quando il parent non fornisce un titolo custom. */
    const resolvedTitle = title ?? `${customerCode || "-"} - ${ragioneSociale || "-"}`;
    /** Il badge cambia stile/stato in base alla validita del codice cliente. */
    const hasCustomerCode = Boolean(customerCode);

    return (
        <div className="flex min-w-0 items-center gap-2">
            <span className="truncate">{resolvedTitle}</span>
            <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${hasCustomerCode
                    ? "nex-op-panel-success-border nex-op-panel-success-bg nex-op-panel-success-text"
                    : "nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning"
                    }`}
            >
                {hasCustomerCode ? "Cliente valido" : "Codice non valido"}
            </span>
        </div>
    );
};

export default CustomerNotesPanelTitle;
