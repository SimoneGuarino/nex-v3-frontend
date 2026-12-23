/**
 * descrizione: Stato locale dedicato alla section "payments" del CustomersPanel.
 * compito:     gestisce reload manuale, loading tabella detail e statistiche footer.
 */
import React from "react";
import { useUserContext } from "context/UserContext";
import { customerPaymentsScope } from "../helpers/paymentsDetailAccess";
import type { DetailsSection, PaymentsDetailsPayload } from "../types";
import type { PaymentsFooterStats } from "../sections/Payments";

type UseCustomersPanelPaymentsStateArgs = {
    activeSection: DetailsSection;
    customerCode: string | number;
    paymentsDetails: PaymentsDetailsPayload | null;
};

export function useCustomersPanelPaymentsState({
    activeSection,
    customerCode,
    paymentsDetails,
}: UseCustomersPanelPaymentsStateArgs) {
    const [user] = useUserContext();
    const scopeKey = customerPaymentsScope(user, customerCode);
    /** Token incrementale usato come trigger di refetch nel componente Payments. */
    const [reloadToken, setReloadToken] = React.useState(0);
    /** Loading locale della griglia pagamenti dettagliata (non del panel globale). */
    const [detailsLoading, setDetailsLoading] = React.useState(false);
    /** Statistiche footer calcolate dal componente Payments quando disponibili. */
    const [footerStats, setFooterStats] = React.useState<PaymentsFooterStats | null>(null);

    // Fallback usato finche il dettaglio non pubblica stats aggiornate via callback.
    const fallbackFooterStats = React.useMemo<PaymentsFooterStats | null>(() => {
        if (!paymentsDetails || !scopeKey || (paymentsDetails.scopeKey && paymentsDetails.scopeKey !== scopeKey)) return null;
        if (paymentsDetails.failure) return { scopeKey, total: null, shown: null, imponibile: null };

        const items = Array.isArray(paymentsDetails.items) ? paymentsDetails.items : [];
        const imponibile = items.reduce(
            (sum: number, row: any) => sum + (Number(row?.IMPMO ?? 0) || 0),
            0
        );

        return {
            scopeKey,
            total: Number(paymentsDetails.total ?? 0) || 0,
            shown: items.length,
            imponibile,
        };
    }, [paymentsDetails, scopeKey]);

    React.useEffect(() => {
        // Pulizia stato locale quando si lascia la section pagamenti.
        setDetailsLoading(false);
        setFooterStats(null);
    }, [activeSection, scopeKey, paymentsDetails]);

    return {
        reloadToken,
        triggerReload: () => setReloadToken((prev) => prev + 1),
        detailsLoading,
        setDetailsLoading,
        footerStats,
        setFooterStats,
        currentFooterStats: paymentsDetails && !paymentsDetails.failure && scopeKey && footerStats?.scopeKey === scopeKey ? footerStats : fallbackFooterStats,
    };
}
