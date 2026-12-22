import { useState, memo, useEffect } from 'react';
import Stack from '@mui/material/Stack';
import VirtualizedBuyerFilter from './virtualizedBuyerFilter';
import MDTypography from "components/MDTypography";
import Divider from '@mui/material/Divider';
import { readContributionBuyers, isContributionCurrent } from '../../table/fetchData/api';
import { enqueueSnackbar } from 'components/MessageBox';

function AdminFilter({ buyerTarget, setBuyerTarget, canSelectBudgetBuyer, requestContext }) {
    const [data, setData] = useState([]);
    useEffect(() => {
        if (!canSelectBudgetBuyer) return;
        const request = new AbortController();
        readContributionBuyers(requestContext, request).then(rows => {
            if (isContributionCurrent(requestContext, request)) setData(rows);
        }).catch(error => {
            if (isContributionCurrent(requestContext, request))
                enqueueSnackbar(error?.message || "Impossibile recuperare i buyer.", { title: "Errore Contribuzione", type: "error" });
        });
        return () => request.abort();
    }, [requestContext, canSelectBudgetBuyer]);

    if (!canSelectBudgetBuyer) return null;
    return (
        <Stack sx={{width:'inherit', p: 2}}>
            <Divider style={{ background: 'var(--nex-color-border)', width: '100%' }} />
            <MDTypography variant="h6" sx={{mb: 1}}>Seleziona buyer</MDTypography>
            <VirtualizedBuyerFilter data={data} buyerTarget={buyerTarget} setBuyerTarget={setBuyerTarget} />
        </Stack>
    );
}

export default memo(AdminFilter);
