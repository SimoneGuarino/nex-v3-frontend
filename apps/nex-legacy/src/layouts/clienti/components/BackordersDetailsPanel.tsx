import React from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { getData as getBackordersDetailsData } from "../fetchData/backorders/detailsData";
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
    const [rows, setRows] = React.useState<any[]>([]); //righe tabella dettaglio
    const [total, setTotal] = React.useState<number>(0); //totale record dal BE
    const [loading, setLoading] = React.useState(false); //stato loading fetch
    const offsetRef = React.useRef(0); //offset paging per infinite scroll
    const abortController = React.useRef<AbortController | null>(null); //abort fetch

    /**
     * Costruisce il body per la rotta di dettaglio backorders (cmp + agentCodes + ccli).
     * @returns
     */
    const makeBody = React.useCallback(() => {
        const body: any = { cmp: companySelected };
        if (agentCodes?.length) body.agentCodes = agentCodes;
        if (customerCode) body.ccli = customerCode;
        return body;
    }, [companySelected, agentCodes, customerCode]);

    /**
     * Fetch prima pagina (quando la modale si apre).
     * Resetta offset e righe prima di chiamare il BE.
     * @returns
     */
    const fetchFirstPage = React.useCallback(async () => {
        if (!open) return;
        if (!userContext?.token) return;
        if (!customerCode) return;

        setLoading(true);
        offsetRef.current = 0;
        setRows([]);

        await getBackordersDetailsData({
            userContext,
            abortController,
            body: makeBody(),
            offset: offsetRef,
            setData: setRows,
            setErr: () => { },
            ChangeLoadStatus: () => { },
            setTotal,
        });

        setLoading(false);
    }, [open, userContext?.token, customerCode, makeBody]);

    // gestione apertura/chiusura modale
    React.useEffect(() => {
        if (open && customerCode) {
            fetchFirstPage();
        } else if (!open) {
            setRows([]);
            setTotal(0);
            offsetRef.current = 0;
        }
    }, [open, customerCode, fetchFirstPage]);

    /**
     * Infinite scroll: carica altre righe finché non raggiunge il totale.
     * @returns Promise<boolean>
     */
    const infiniteScroll = React.useCallback(() => {
        if (!userContext?.token) return Promise.resolve(false);
        if (!open) return Promise.resolve(false);
        if (loading || (total && rows.length >= total)) return Promise.resolve(false);

        return getBackordersDetailsData({
            userContext,
            abortController,
            body: makeBody(),
            offset: offsetRef,
            setData: setRows,
            setErr: () => { },
            ChangeLoadStatus: () => { },
            setTotal,
        }) as unknown as Promise<any>;
    }, [userContext?.token, open, loading, total, rows.length, makeBody]);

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
