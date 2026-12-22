import React from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { getData as getBackordersDetailsData } from "../fetchData/backorders/detailsData";
import { useBackordersPages } from "../fetchData/backorders/useBackordersPages";
import { FDDialog } from "@nex/fd-ui";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type BackordersDetailsPanelProps = {
    open: boolean; //stato apertura modale
    onClose: () => void; //chiusura modale
    userContext: { [key: string]: any }; //contesto utente (token/permessi)
    companySelected?: any; //params.common.companySelected
    agentCodes?: string[]; //params.common.agentCodes
    customerCode?: string | null; //codice cliente selezionato
    customerLabel?: string | null; //ragione sociale (solo display)
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Modale con tabella virtualizzata dei backorders (dettaglio cliente).
 * Quando si apre: resetta paging e fa fetch prima pagina; supporta infinite scroll.
 * @returns
 */
export const BackordersDetailsPanel: React.FC<BackordersDetailsPanelProps> = ({
    open,
    onClose,
    userContext,
    companySelected,
    agentCodes,
    customerCode,
    customerLabel,
}) => {
    const body = { cmp: companySelected ?? 0, ...(agentCodes?.length ? { agentCodes } : {}), ccli: customerCode };
    const authz = userContext?.details?.authz;
    const sessionKey = JSON.stringify([userContext?.details?._id ?? userContext?.details?.id, authz?.tenant, authz?.activeGroupId, authz?.version, authz?.caps, authz?.denied]);
    const { rows, setRows, total, loading, next: infiniteScroll } = useBackordersPages(
        getBackordersDetailsData, body, Boolean(open && customerCode && userContext?.token && authz?.activeGroupId), sessionKey
    );

    if (!open) return null;

    return (
        <>
            <FDDialog
                open={open}
                onClose={onClose}
                hideActions
                title={`Dettaglio backorders cliente ${customerCode ? `${customerCode}` : ""} ${customerLabel ? ` - ${customerLabel}` : ""}`}
                size="full"
            >
                <TableVirtualized
                    data={rows}
                    setData={setRows}
                    tableName="Backorder Details"
                    textCenter
                    results={total}
                    loadStatus={loading}
                    whereToFindData={false}
                    footer
                    infiniteScroll={{ func: infiniteScroll }}
                    className="h-full"
                />
            </FDDialog>

        </>

    );
};
