import { isKeyInObject } from "utils/data/typeGuards";
import { enqueueSnackbar } from "components/MessageBox";
import { FetchData } from "examples/Fetch";
import { ChangeLoadStatusArgs } from "layouts/clienti/types/load";
import { getCustomerProfileSummaries } from "components/UI/panels/customersPanel/customerProfile/api";

export function getData({
    userContext,
    abortController,
    body,
    offset,
    setData,
    setErr,
    ChangeLoadStatus,
    setTotal,
}: {
    userContext: { [key: string]: any };
    abortController: any;
    body: { [key: string]: any };
    offset: any;
    setData: (updater: any) => void;
    setErr: (prev: boolean) => void;
    ChangeLoadStatus: ({ from, bool }: ChangeLoadStatusArgs) => void;
    setTotal?: (n: number) => void;
}): Promise<any> {
    // ✅ gate autenticazione
    if (!isKeyInObject(userContext, "token", "s", { minLength: 1 })) {
        return Promise.resolve(false);
    }

    const PAGE_SIZE = 50;

    const ofs =
        offset && typeof offset.current === "number" && offset.current >= 0
            ? offset.current
            : 0;

    const url = `${import.meta.env.VITE_API_CUSTOMERSFIDO}customers/anagrafica?ofs=${ofs}`;
    const payload = { ...body, limit: PAGE_SIZE };

    return FetchData(url, "POST", payload, abortController)
        .then(async (res: any) => {
            // Fido remains authoritative only for the customer registry page.
            // Profiling data is deliberately discarded and re-hydrated from Registry,
            // which is the sole owner of the Customer Profile domain.
            const rawItems = Array.isArray(res?.items) ? res.items : [];
            const items = rawItems.map((row: any) => {
                if (!row || typeof row !== "object") return row;
                const { profilingSummary: _ignoredProfilingSummary, ...customerRow } = row;
                return customerRow;
            });

            const customerCodes = items
                .map((row: any) => String(row?.CODICE_CLIENTE ?? "").trim())
                .filter(Boolean);

            let enrichedItems = items;
            if (customerCodes.length) {
                try {
                    const summaries = await getCustomerProfileSummaries(
                        customerCodes,
                        abortController?.current ?? abortController
                    );
                    const summaryByCode = new Map(
                        summaries.items
                            .filter((item) => item.available && item.summary)
                            .map((item) => [String(item.customerCode).trim(), item.summary] as const)
                    );
                    enrichedItems = items.map((row: any) => {
                        const code = String(row?.CODICE_CLIENTE ?? "").trim();
                        return {
                            ...row,
                            profilingSummary: summaryByCode.get(code) ?? null,
                        };
                    });
                } catch (profileError: any) {
                    if (profileError?.name === "AbortError") throw profileError;
                    console.warn(
                        "[Anagrafica] summary Profilazione NEX non disponibile dal Registry",
                        profileError
                    );
                    enrichedItems = items.map((row: any) => ({ ...row, profilingSummary: null }));
                }
            }

            if (typeof setTotal === "function" && Number.isFinite(res?.total)) {
                setTotal(Number(res.total));
            }

            setData((prev: any[]) => (ofs === 0 ? enrichedItems : [...(prev || []), ...enrichedItems]));
            ChangeLoadStatus({ from: "infiniteScroll", bool: false });
            // Reset search flag quando la prima pagina finisce (ofs === 0)
            if (ofs === 0) {
                ChangeLoadStatus({ from: "search", bool: false });
            }

            offset.current = ofs + items.length;
            return true;
        })
        .catch((error: any) => {
            if (error.name !== "AbortError") {
                ChangeLoadStatus({ from: "infiniteScroll", bool: false });
                ChangeLoadStatus({ from: "search", bool: false });
                console.error(error);
                let error_ =
                    "Sembra che ci sia stato un problema nel retrive dei dati nella tabella, perfavore contatta un tecnico.";
                if (error && (error?.msg || error?.message)) error_ = error.msg || error.message;
                enqueueSnackbar(error_, { title: "Ops..", type: "error" });
                setErr(true);
            }
            throw error;
        });
};