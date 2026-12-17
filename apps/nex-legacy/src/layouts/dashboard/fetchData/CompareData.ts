import { authenticatedFetch } from "@nex/shared-platform";
import { getAuthToken } from "utils/auth/authToken";

export type CompareStats = {
    highter: number;
    lower: number;
    exclution: number;
    totale: number;
};

interface DataAPIProps {
    signal: AbortSignal;
    isCurrent: () => boolean;
    HandleComplete: (response: CompareStats) => void;
    HandleError: (errorMessage: string) => void;
}

export async function ProductsToEditAPI({ signal, isCurrent, HandleComplete, HandleError }: DataAPIProps) {
    const token = getAuthToken();
    const current = () => !signal.aborted && getAuthToken() === token && isCurrent();
    if (!current()) return;
    if (!token) {
        HandleError("Sessione non disponibile.");
        return;
    }
    try {
        const url = `${import.meta.env.VITE_API_USERS}dashboard/JHbokWNPjS2Sr56fJDaI?skip=0&disp=1&dfval=-0.1&dfcat=0`;
        const response = await authenticatedFetch(url, {
            method: "GET", signal, cache: "no-store",
            headers: { Authorization: `Bearer ${token}` },
        }, { source: "compare-dashboard-widget", invalidateOnAuthFailure: false });
        if (!current()) return;
        const res = await response.json() as CompareStats;
        if (!current()) return;
        if (!res || ![res.highter, res.lower, res.exclution, res.totale].every(value =>
            typeof value === "number" && Number.isFinite(value) && value >= 0)) {
            throw new Error("Risposta Comparatore non valida.");
        }
        HandleComplete(res);
    } catch (error) {
        if (!current()) return;
        HandleError("Impossibile recuperare le statistiche del Comparatore.");
    }
}
