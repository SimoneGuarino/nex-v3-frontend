import React, { useContext, useEffect, useLayoutEffect, useState, useRef, useMemo, Fragment } from "react";
import { UserContext } from "../../context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { contributionScopeKey, resolveContributionPolicy } from "./scope";
import { readContributionWorkspace, requestContributionBOIMP, isContributionCurrent } from "./table/fetchData/api";
import { CreateAndDownloadExcel } from "utils";
import { enqueueSnackbar } from "components/MessageBox";
import Grid from "@mui/material/Grid";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { Tooltip } from "react-tooltip";
import { Contribuzione } from "./table";
import ErrorIMG from 'assets/images/5203299_trasparent.webp';
import { GeneralError } from "components/NoData/generalError";
import { Fade, Skeleton, Stack } from "@mui/material";

const cookieNameColumns = "contribuzione_settings";

function ContributionScopeBoundary() {
    const [userContext] = useContext(UserContext);
    const { hasCap } = useAuthz();
    const scope = contributionScopeKey(userContext, hasCap);
    const policy = resolveContributionPolicy(hasCap);
    const token = userContext?.token;
    const [sessionLifetime, setSessionLifetime] = useState({ token, epoch: 0 });
    if (sessionLifetime.token !== token) {
        setSessionLifetime({ token, epoch: sessionLifetime.epoch + 1 });
    }
    const requestContext = useMemo(() => ({ token, scope }), [token, scope]);
    if (!scope) return null;
    // The full workspace owns its rows, metadata, filters and pending requests.
    return <Tables key={JSON.stringify([scope, sessionLifetime.epoch])} requestContext={requestContext} policy={policy} />;
}

function Tables({ requestContext, policy }) {
    const [products, setProducts] = useState([]);
    const [metadata, setMetadata] = useState({ categories: { brand: [], categories: [] },
        budgetState: { buyerId: null, rows: [], status: "loading" } });
    const [mainLoad, setMainLoad] = useState(true);
    const [err, setErr] = useState(false);
    const [BOIMPPanelVisibility, setBOIMPPanelVisibility] = useState(false);
    const [onDownload, setOnDownload] = useState(false);
    const exportRequest = useRef(null);
    const [contributionsCompanyList, setContributionsCompanyList] = useState([]);

    useEffect(() => {
        const request = new AbortController();
        readContributionWorkspace(requestContext, request, null, "disp=1", cookieNameColumns).then(result => {
            if (!isContributionCurrent(requestContext, request)) return;
            setProducts(result.products);
            setMetadata({ categories: result.categories, budgetState: result.budgetState });
            setMainLoad(false);
        }).catch(error => {
            if (!isContributionCurrent(requestContext, request)) return;
            console.error(error);
            setErr(true);
            request.abort();
        });
        return () => request.abort();
    }, [requestContext]);
    useLayoutEffect(() => () => {
        exportRequest.current?.abort();
        exportRequest.current = null;
    }, [requestContext]);

    const CancelBOIMP = () => {
        exportRequest.current?.abort();
        exportRequest.current = null;
        setOnDownload(false);
        setBOIMPPanelVisibility(false);
    };
    const ChangeBOIMPPanleVisibility = () => {
        if (BOIMPPanelVisibility) return CancelBOIMP();
        if (policy.canExport) setBOIMPPanelVisibility(true);
    };
    const FetchBOIMP = async (data, buyerId) => {
        if (!policy.canExport || (buyerId && !policy.canSelectBudgetBuyer) ||
            exportRequest.current || !data.length) return;
        const request = new AbortController();
        if (!isContributionCurrent(requestContext, request)) return;
        exportRequest.current = request;
        setOnDownload(true);
        try {
            const result = await requestContributionBOIMP(requestContext, request, buyerId, data);
            if (!isContributionCurrent(requestContext, request)) return;
            await CreateAndDownloadExcel(result, 'BOIMP');
            if (isContributionCurrent(requestContext, request)) setBOIMPPanelVisibility(false);
        } catch (error) {
            if (!isContributionCurrent(requestContext, request)) return;
            enqueueSnackbar(error?.message || "Impossibile scaricare il BOIMP.", { title: "Errore BOIMP", type: "error" });
        } finally {
            if (exportRequest.current === request) {
                exportRequest.current = null;
                if (isContributionCurrent(requestContext, request)) setOnDownload(false);
            }
        }
    };

    return (
        <Fragment>
            <DashboardLayout>
                <Grid item xs={12} style={{ height: '100%', overflow: "hidden" }}>
                    {!err ?
                        !mainLoad ?
                            <Contribuzione requestContext={requestContext} policy={policy}
                                dataOrigin_={products} setDataOrigin_={setProducts} FetchBOIMP={FetchBOIMP}
                                ChangeBOIMPPanleVisibility={ChangeBOIMPPanleVisibility} CancelBOIMP={CancelBOIMP}
                                onDownload={onDownload} BOIMPPanelVisibility={BOIMPPanelVisibility}
                                metadata={metadata} setMetadata={setMetadata} cookieNameColumns={cookieNameColumns}
                                contributionsCompanyList={contributionsCompanyList}
                                setContributionsCompanyList={setContributionsCompanyList} />


                            : <Fade in={true}>
                                <Stack alignItems='center' justifyContent='center' gap={2}>
                                    <Stack gap={1} width='100%'>
                                        <Skeleton height={`50px`}
                                            sx={{ borderRadius: 3, width: '100%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant="rounded" />
                                        <Skeleton height={`80px`}
                                            sx={{ borderRadius: 3, width: '100%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant="rounded" />
                                    </Stack>

                                    <Stack direction='row' width='100%' gap={2} flexWrap='wrap'>
                                        {new Array(6).fill("").map((_, index) => (
                                            <Skeleton key={index} height={`330px`}
                                                sx={{ borderRadius: 3, width: '49.1%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant="rounded" />
                                        ))}

                                    </Stack>
                                </Stack>
                            </Fade>
                        : <GeneralError img={ErrorIMG} />}
                </Grid>
            </DashboardLayout>
            <Tooltip id="general-compare-tooltip" place="bottom" style={{
                maxWidth: "15vw", minWidth: 150, fontSize: '0.87rem', zIndex: 9999,
                textAlign: 'center'
            }} />
        </Fragment>
    );
}

export default React.memo(ContributionScopeBoundary)