import { FetchData } from "examples/Fetch";
import { getAuthToken } from "utils/auth/authToken";
import { enqueueSnackbar } from "components/MessageBox";

const rowId = row => String(row?._id ?? row?.dati?._id ?? "");

export async function mutateExclusion(kind, row, setData, userContext, abortController, buyerTarget, isCurrent = () => true) {
    const token = getAuthToken();
    const id = rowId(row);
    if (!userContext?.details || !token || !/^[a-f0-9]{24}$/i.test(id) || !isCurrent()) return;
    const current = () => getAuthToken() === token && isCurrent();
    try {
        const res = await FetchData(import.meta.env.VITE_API_PRODUCTS + "exclude/" + kind + "/items",
            "POST", { IdCompare: id, byid: buyerTarget ?? null }, abortController);
        if (!current()) return;
        if (res?.status !== true) throw new Error("Operazione non riuscita");
        setData(prev => current() ? { ...prev, dati: prev.dati.filter(item => rowId(item) !== id) } : prev);
    } catch (error) {
        if (current() && error?.name !== "AbortError") {
            enqueueSnackbar(error?.message?.msg ?? "Operazione sulle esclusioni non riuscita.", { title: "Ops..", type: "error" });
        }
    }
}
