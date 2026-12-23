import React from "react";
import type { PaymentsFooterStats } from "../sections/Payments";
import { formatCurrencyIt } from "../helpers/panelUtils";

// Footer contestuale mostrato solo nei dettagli "payments".
// Riceve statistiche aggregate dal componente Payments.
type CustomersPanelPaymentsFooterProps = {
    stats: PaymentsFooterStats;
};

export const CustomersPanelPaymentsFooter: React.FC<CustomersPanelPaymentsFooterProps> = ({
    stats,
}) => (
    <div className="border-t nex-op-border px-5 py-3 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border nex-op-border p-3 nex-op-panel-subtle">
                <p className="text-[11px] nex-op-secondary">Totale movimenti</p>
                <p className="text-[14px] font-semibold nex-op-text mt-1">
                    {stats.total === null ? "N.d." : stats.total}
                </p>
            </div>

            <div className="rounded-lg border nex-op-border p-3 nex-op-panel-subtle">
                <p className="text-[11px] nex-op-secondary">Pagamenti mostrati</p>
                <p className="text-[14px] font-semibold nex-op-text mt-1">
                    {stats.shown === null ? "N.d." : stats.shown}
                </p>
            </div>

            <div className="rounded-lg border nex-op-border p-3 nex-op-panel-subtle">
                <p className="text-[11px] nex-op-secondary">Imponibile movimenti mostrati</p>
                <p className="text-[14px] font-semibold nex-op-text mt-1">
                    {stats.imponibile === null ? "N.d." : formatCurrencyIt(stats.imponibile)}
                </p>
            </div>
        </div>
    </div>
);
