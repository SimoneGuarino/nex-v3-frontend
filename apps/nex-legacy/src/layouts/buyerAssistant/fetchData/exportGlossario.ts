import { enqueueSnackbar } from "components/MessageBox";
import type { AbortRef } from "examples/Fetch/FetchFileDataV2";
import { BuyerAssistantGlossary, assertBuyerAssistantCurrent, isBuyerAssistantCurrent } from "./transport";
import type { BuyerAssistantRequestContext } from "../scope";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export type GlossarioExportFormat = "csv" | "xlsx";

type ChangeLoadStatusArgs = { from: string; bool: boolean };

interface ExportGlossarioProps {
    format?: GlossarioExportFormat;
    abortRef?: AbortRef;
    ChangeLoadStatus?: (args: ChangeLoadStatusArgs) => void;
    setErr?: (value: boolean) => void;
};


// ——————————————————————————————————————————————————————————
// API CALLS
// ——————————————————————————————————————————————————————————
/**
 * esporta il glossario del buyer assistant
 * @param format - formato ('csv' | 'xlsx')
 * @param abortRef - optional abort reference for the request
 * @param ChangeLoadStatus - optional callback to toggle loading states
 * @param setErr - optional setter for error flag
 * @returns Promise<boolean> - true on success, false on failure/abort
 * Endpoint: POST /noPromo/exportGlossario?format=csv|xlsx
 */
export function ExportGlossarioAPI(context: BuyerAssistantRequestContext, {
    format = "csv",
    abortRef,
    ChangeLoadStatus,
    setErr,
}: ExportGlossarioProps): Promise<boolean> {
    const from = "export_glossario";
    const url = `${import.meta.env.VITE_API_PRODUCTS}noPromo/exportGlossario?format=${format}`;

    ChangeLoadStatus?.({ from, bool: true });

    abortRef?.current?.abort();
    const request = new AbortController();
    if (abortRef) abortRef.current = request;
    return BuyerAssistantGlossary(context, url, format, request)
        .then((res) => {
            assertBuyerAssistantCurrent(context, request);
            const fallbackName = `buyer-assistant-glossario.${format}`;
            const filename = res.filename || fallbackName;
            const blobUrl = window.URL.createObjectURL(res.blob);

            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(blobUrl);

            return true;
        })
        .catch((error: any) => {
            if (error?.name === "AbortError" || !isBuyerAssistantCurrent(context, request)) {
                return false;
            }

            console.error(error);
            const msg =
                (error && (error.msg || error.message)) ||
                "Sembra che ci sia stato un problema durante l'export del glossario, perfavore contatta un tecnico.";
            enqueueSnackbar(msg, { title: "Ops..", type: "error" });
            setErr?.(true);
            return false;
        })
        .finally(() => {
            if (isBuyerAssistantCurrent(context, request)) ChangeLoadStatus?.({ from, bool: false });
        });
};