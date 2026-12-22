import { fidoJson } from "layouts/fido/shared/fidoTransport";
import { CreateAndDownloadExcel } from "utils/dwdFile";
import { BaseFidoFetchParams, ExportExcelIndicatorsResponse } from "../types/fidoRequestTypes";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface ExportExcelIndicatorsParams extends BaseFidoFetchParams { }

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Recupera ed esporta in Excel gli indicatori delle richieste fido per l'utente corrente.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @returns void
 */
export async function exportExcelIndicators({
    userContext,
    abortController,
}: ExportExcelIndicatorsParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;
    try {
        const res = await fidoJson<ExportExcelIndicatorsResponse>(userContext, 
            `${import.meta.env.VITE_API_CUSTOMERSFIDO}fido-indicators/export`,
            "GET",
            null,
            abortController
        );

        if (res) {
            const fileName = "Indicatori" + new Date().toLocaleDateString().split("/").join("_");
            await CreateAndDownloadExcel(res, fileName);
        }
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "exportExcelIndicators"
        );
    }
}
