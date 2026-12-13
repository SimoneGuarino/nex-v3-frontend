import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
    getLatestMepaParticipationFinalAcceptance,
    getMepaParticipationPortfolio,
    qualifyMepaParticipationPortfolio,
    runMepaParticipationFinalAcceptance,
} from "../fetchData/mepaAi";
import type {
    MepaParticipationFinalAcceptanceReport,
    MepaParticipationPortfolioQualification,
    MepaParticipationPortfolioReadModel,
} from "../types";

type UseMepaParticipationPortfolioControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    enabled: boolean;
    canQualify: boolean;
    canFinalize: boolean;
};

export function useMepaParticipationPortfolioController({
    abortController,
    enabled,
    canQualify,
    canFinalize,
}: UseMepaParticipationPortfolioControllerParams) {
    const requestSeqRef = useRef(0);
    const qualificationInFlightRef = useRef(false);
    const finalAcceptanceInFlightRef = useRef(false);
    const [portfolio, setPortfolio] =
        useState<MepaParticipationPortfolioReadModel | null>(null);
    const [qualification, setQualification] =
        useState<MepaParticipationPortfolioQualification | null>(null);
    const [finalAcceptance, setFinalAcceptance] =
        useState<MepaParticipationFinalAcceptanceReport | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadPortfolio = useCallback(async () => {
        if (!enabled) return;
        const requestSeq = ++requestSeqRef.current;
        try {
            setLoading(true);
            setError(null);
            const [portfolioResponse, finalAcceptanceResponse] = await Promise.all([
                getMepaParticipationPortfolio({
                    abortController,
                    limit: 150,
                }),
                getLatestMepaParticipationFinalAcceptance({ abortController }),
            ]);
            if (requestSeq === requestSeqRef.current) {
                setPortfolio(portfolioResponse?.data ?? null);
                setFinalAcceptance(finalAcceptanceResponse?.data ?? null);
            }
        } catch (caught: any) {
            if (requestSeq !== requestSeqRef.current) return;
            console.error(caught);
            setError(
                caught?.body?.error ??
                    caught?.payload?.error ??
                    caught?.message ??
                    "Portfolio preliminare non disponibile.",
            );
        } finally {
            if (requestSeq === requestSeqRef.current) setLoading(false);
        }
    }, [abortController, enabled]);

    const qualificationTenderIds = useCallback(
        () =>
            (portfolio?.items ?? [])
                .filter((item) => item.readiness !== "STALE")
                .slice(0, 10)
                .map((item) => item.tenderId),
        [portfolio?.items],
    );

    const qualifyPortfolio = useCallback(async () => {
        if (!enabled || !canQualify || qualificationInFlightRef.current) return;
        const tenderIds = qualificationTenderIds();
        if (tenderIds.length < 3) {
            enqueueSnackbar?.(
                "Servono almeno tre valutazioni correnti per la qualificazione.",
                { variant: "warning" } as any,
            );
            return;
        }
        qualificationInFlightRef.current = true;
        try {
            setLoading(true);
            const response = await qualifyMepaParticipationPortfolio({
                abortController,
                tenderIds,
            });
            setQualification(response?.data ?? null);
            enqueueSnackbar?.("Qualificazione portfolio completata.", {
                variant:
                    response?.data?.status === "FAIL" ? "warning" : "success",
            } as any);
        } catch (caught: any) {
            console.error(caught);
            enqueueSnackbar?.(
                caught?.body?.error ??
                    caught?.payload?.error ??
                    caught?.message ??
                    "Qualificazione portfolio non disponibile.",
                { variant: "error" } as any,
            );
        } finally {
            qualificationInFlightRef.current = false;
            setLoading(false);
        }
    }, [
        abortController,
        canQualify,
        enabled,
        qualificationTenderIds,
    ]);

    const runFinalAcceptance = useCallback(async () => {
        if (!enabled || !canFinalize || finalAcceptanceInFlightRef.current) return;
        const tenderIds = qualificationTenderIds();
        if (tenderIds.length < 3) {
            enqueueSnackbar?.(
                "Servono almeno tre valutazioni correnti per l’acceptance finale.",
                { variant: "warning" } as any,
            );
            return;
        }
        finalAcceptanceInFlightRef.current = true;
        try {
            setLoading(true);
            const response = await runMepaParticipationFinalAcceptance({
                abortController,
                tenderIds,
            });
            setFinalAcceptance(response?.data ?? null);
            setQualification(response?.data?.portfolioQualification ?? null);
            enqueueSnackbar?.("Acceptance finale M2.6.7 completata.", {
                variant:
                    response?.data?.status === "FAIL" ? "warning" : "success",
            } as any);
        } catch (caught: any) {
            console.error(caught);
            enqueueSnackbar?.(
                caught?.body?.error ??
                    caught?.payload?.error ??
                    caught?.message ??
                    "Acceptance finale non disponibile.",
                { variant: "error" } as any,
            );
        } finally {
            finalAcceptanceInFlightRef.current = false;
            setLoading(false);
        }
    }, [
        abortController,
        canFinalize,
        enabled,
        qualificationTenderIds,
    ]);

    useEffect(() => {
        if (enabled) void loadPortfolio();
        else {
            setPortfolio(null);
            setQualification(null);
            setFinalAcceptance(null);
            setError(null);
        }
    }, [enabled, loadPortfolio]);

    return {
        participationPortfolio: portfolio,
        participationPortfolioQualification: qualification,
        participationFinalAcceptance: finalAcceptance,
        participationPortfolioLoading: loading,
        participationPortfolioError: error,
        loadParticipationPortfolio: loadPortfolio,
        qualifyParticipationPortfolio: qualifyPortfolio,
        runParticipationFinalAcceptance: runFinalAcceptance,
    };
}
