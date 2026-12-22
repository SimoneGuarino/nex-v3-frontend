import { enqueueSnackbar } from "components/MessageBox";
import { fetchBackordersCsv } from "./api";
import type { ChangeLoadStatusArgs } from "layouts/clienti/types/load";

export async function exportBackordersCSV({ userContext, abortController, body, ChangeLoadStatus, setErr }: {
    userContext: { [key: string]: any };
    abortController: { current: AbortController | null };
    body: Record<string, any>;
    ChangeLoadStatus: (args: ChangeLoadStatusArgs) => void;
    setErr: (prev: boolean) => void;
}): Promise<boolean> {
    if (!userContext?.token) { ChangeLoadStatus({ from: "export_data", bool: false }); return false; }
    abortController.current?.abort();
    const controller = new AbortController();
    abortController.current = controller;
    try {
        const file = await fetchBackordersCsv(body, controller.signal);
        if (controller.signal.aborted || abortController.current !== controller) return false;
        const url = URL.createObjectURL(file.blob);
        try {
            const link = document.createElement("a");
            link.href = url; link.download = file.filename;
            document.body.appendChild(link);
            try { link.click(); } finally { link.remove(); }
        } finally { URL.revokeObjectURL(url); }
        return true;
    } catch (error) {
        if (!controller.signal.aborted && abortController.current === controller) {
            enqueueSnackbar(error instanceof Error ? error.message : "Impossibile esportare i Backorders", { title: "Ops..", type: "error" });
            setErr(true);
        }
        return false;
    } finally {
        if (abortController.current === controller) {
            abortController.current = null;
            ChangeLoadStatus({ from: "export_data", bool: false });
        }
    }
}
