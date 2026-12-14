/**
 * descrizione: Footer minimale del pannello note.
 * compito:     mostra contesto cliente corrente nel footer della side shell.
 */
import React from "react";

type CustomerNotesPanelFooterProps = {
    customerCode: string | null;
    onClose: () => void;
};

export const CustomerNotesPanelFooter: React.FC<CustomerNotesPanelFooterProps> = ({
    customerCode,
    onClose,
}) => (
    /**
     * Nota: il footer espone solo contesto visuale cliente.
     * `onClose` resta in props per mantenere allineamento con altri footer panel.
     */
    <div className="w-full border-t nex-op-border px-5 py-4">
        <div className="flex items-center justify-between gap-3">
            <div className="text-[11px] nex-op-muted">
                Cliente:{" "}
                <span className="font-medium nex-op-secondary">
                    {customerCode || "-"}
                </span>
            </div>
        </div>
    </div>
);

export default CustomerNotesPanelFooter;
