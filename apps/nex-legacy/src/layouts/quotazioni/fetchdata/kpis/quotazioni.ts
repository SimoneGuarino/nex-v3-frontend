import { FetchData } from "examples/Fetch";
import { Stato } from "layouts/quotazioni/types/quotations";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";
import { appendKpiCommonQuery, type KpiCommonQuery } from "./common";

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export type KpiQuotazioniQuery = KpiCommonQuery;

export interface KpiQuotazioniResponse {
  period: {
    label: string;
    from: string;
    to: string;
    prevFrom: string;
    prevTo: string;
  };
  scope: any;
  kpi: {
    totalQuotations: number;
    previousTotalQuotations: number;
    trendPct: number | null;
    statuses: Record<Stato, number>;
    negative: number;
    positive: number;
    waitingForBuyer?: number;
    waitingForAgent?: number;
    // Nuove metriche di chiusura finale (workflow attuale: OK/KO).
    // Questi campi sono opzionali per compatibilità con ambienti/risposte BE
    // che non li espongono ancora.
    closedOutcomes?: number;
    previousClosedOutcomes?: number;
    // Metriche legacy mantenute per compatibilità storica.
    // Usate dal FE come fallback per non mostrare card vuote su dataset vecchi.
    legacyClosedOutcomes?: number;
    previousLegacyClosedOutcomes?: number;
    seriesDaily: Array<{ date: string; count: number }>;
    seriesDailyPrevious?: Array<{ date: string; count: number }>;
  };
}

export interface GetKpiQuotazioniProps {
  abortController: AbortLike;
  user?: UserState | null;
  query?: KpiQuotazioniQuery;
  HandleComplete: (payload: KpiQuotazioniResponse) => void;
  HandleError: (errorMessage: string) => void;
  ChangeLoadStatus?: (args: { from: string; bool: boolean }) => void;
}

const isObjectId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v.trim());

const buildUrl = (base: string, query?: KpiQuotazioniQuery) => {
  const url = new URL(`${base}quotations/kpis/quotazioni`);

  if (!query) return url;

  // Aggiunge stato, tipologia, valore, Buyer, Commerciale, progressivo e range della lista.
  appendKpiCommonQuery(url, query);

  return url;
};

export async function getKpiQuotazioni({
  abortController,
  query,
  HandleComplete,
  HandleError,
  ChangeLoadStatus,
}: GetKpiQuotazioniProps): Promise<void> {
  const FROM = "getKpiQuotazioni";
  try {
    ChangeLoadStatus?.({ from: FROM, bool: true });

    // se passano agentId/buyerCode, validiamo solo “soft” (il BE gestisce i permessi)
    if (query?.agenteId && !isObjectId(query.agenteId)) {
      HandleError("agenteId non valido.");
      return;
    }

    const base = import.meta.env.VITE_API_ORDERS ?? import.meta.env.VITE_API_ORDER ?? "";
    const url = buildUrl(base, query);

    const res = await FetchData<KpiQuotazioniResponse>(
      url.toString(),
      "GET",
      null,
      abortController
    );

    HandleComplete(res);
  } catch (err: unknown) {
    const e = err as { name?: string; message?: any };
    if (e?.name !== "AbortError") {
      const backendMsg =
        typeof e?.message === "string"
          ? e.message
          : e?.message?.msg || "Errore durante il recupero KPI quotazioni.";
      console.error("[getKpiQuotazioni] error:", err);
      HandleError(backendMsg);
    }
  } finally {
    ChangeLoadStatus?.({ from: FROM, bool: false });
  }
}
