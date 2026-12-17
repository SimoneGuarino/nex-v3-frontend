// src/layouts/compare/virtualziedTable/fetchData/CSVDataRequest.ts
import { CreateAndDownloadCSV } from "utils/dwdFile";
import { FetchData } from "examples/Fetch";
import { RetriveSupplierFromCookies } from "utils/retriveSupplierFromCookies";
import type { MutableRefObject } from "react";
import { getAuthToken } from "utils/auth/authToken";
import { enqueueSnackbar } from "components/MessageBox";

// tipi minimi utili
type UserContextLike = {
    token?: string;
    details?: { username?: string } | null | undefined;
} | null;

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

type SupplierFilter = { Name: string };

// l’endpoint ritorna una stringa CSV (JSON-parsed string)
type CSVResponse = string;

export async function CSVDataRequest(
    userContext: UserContextLike,
    buyerTarget: string | null,
    abortController: AbortLike,
    query: string,
    isCurrent: () => boolean = () => true
): Promise<void> {
    const token = getAuthToken();
    if (!userContext?.details || !token || !isCurrent()) return;
    const current = () => getAuthToken() === token && isCurrent();

    try {
        const __dist: SupplierFilter[] = RetriveSupplierFromCookies("stored_settings");
        const res = await FetchData<CSVResponse>(
            `${import.meta.env.VITE_API_PRODUCTS}tablecsv?skip=0&${query}`,
            "POST",
            {
                csv: 1,
                byid: buyerTarget,
                __dist,
            },
            abortController
        );

        if (!current()) return;
        if (typeof res !== "string" || !res.length) throw new Error("CSV non valido");

        const fileName =
            "export_focelda_comp_" +
            new Date().toLocaleDateString().split("/").join("_");

        CreateAndDownloadCSV(res, fileName);
    } catch (error: any) {
        if (current() && error?.name !== "AbortError") {
            enqueueSnackbar(error?.message?.msg ?? "Esportazione CSV non riuscita.", { title: "Ops..", type: "error" });
        }
    }
}
