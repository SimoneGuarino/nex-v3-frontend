import { enqueueSnackbar } from "components/MessageBox";
import { downloadSwotFile } from "./download";

interface UserContext {
    details?: {
        username: string;
    };
    token: string;
}

export async function DataAPI(
    userContext: UserContext,
    abortController: any,
    utenteId: string,
    format: "xlsx" | "csv", scope: string
): Promise<void> {
    if (!userContext?.details) return;

    try {
        {
            const fileName =
                "Report_" +
                utenteId +
                "_" +
                new Date().toLocaleDateString().split("/").join("_") +
                `.${format}`;
            await downloadSwotFile(`${import.meta.env.VITE_API_STOCKS}swot/export/${encodeURIComponent(utenteId)}?format=${format}`,
                fileName, userContext.token, scope, abortController.current ??= new AbortController(), "POST",
                format === "csv" ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        }
    } catch (error: any) {
        if (error.name !== "AbortError") {
            console.error(error);
            let errorMsg =
                "Sembra che al momento non sia possibile contattare il server, riprova più tardi!";
            if (error?.msg || error?.message) {
                errorMsg = error.msg || error.message;
            }
            enqueueSnackbar(errorMsg, {
                title: "Ops.. Errore in risposta dal server",
                type: "error",
            });
        }
        throw error; // Rilancia errore al chiamante
    }
}

