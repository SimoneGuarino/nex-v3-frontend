import { authenticatedFetch } from "@nex/shared-platform";
import { getAuthToken } from "utils/auth/authToken";
import { enqueueSnackbar } from "components/MessageBox";

type UploadOptions = {
    formData: FormData;
    visibleColumns: readonly string[] | null;
    distributorNames: readonly string[];
    signal: AbortSignal;
    isCurrent: () => boolean;
    setProgress: (progress: number) => void;
};

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    try {
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
    } finally {
        a.remove();
        URL.revokeObjectURL(url);
    }
}

export async function CSVUploadRequest({
    formData,
    visibleColumns,
    distributorNames,
    signal,
    isCurrent,
    setProgress,
}: UploadOptions): Promise<void> {
    const token = getAuthToken();
    const current = () =>
        !signal.aborted &&
        getAuthToken() === token &&
        isCurrent();

    if (!current()) return;

    try {
        if (!token) throw new Error("Sessione non disponibile.");

        const file = formData.get("csvFile");

        if (!(file instanceof File)) {
            throw new Error("File CSV mancante.");
        }

        const body = new FormData();
        body.set("csvFile", file);

        if (!visibleColumns || !distributorNames.length) {
            throw new Error("Colonne fornitori non ancora disponibili.");
        }
        const configured = new Set(distributorNames);
        const suppliers = [...new Set(visibleColumns.filter(label => configured.has(label)))]
            .map(Name => ({ Name }));
        if (!suppliers.length) throw new Error("Selezionare almeno un fornitore visibile.");
        body.set("__dist", JSON.stringify(suppliers));

        setProgress(30);

        const response = await authenticatedFetch(
            import.meta.env.VITE_API_PRODUCTS + "upload/csv",
            {
                method: "POST",
                body,
                signal,
                headers: {
                    Authorization: "Bearer " + token,
                },
            },
            {
                source: "compare-csv-upload",
                invalidateOnAuthFailure: false,
            }
        );

        if (!current()) return;

        if (!/^text\/csv(?:;|$)/i.test(
            response.headers.get("Content-Type") ?? ""
        )) {
            throw new Error("Risposta CSV non valida.");
        }

        const blob = await response.blob();

        if (!current()) return;

        const disposition = response.headers.get("Content-Disposition");

        const filename =
            disposition?.match(/filename="([^"]+)"/i)?.[1] ||
            file.name.replace(/\.csv$/i, "") + "_elaborato.csv";

        setProgress(100);
        triggerDownload(blob, filename);

        enqueueSnackbar("CSV elaborato scaricato", {
            title: "OK",
            type: "success",
        });
    } catch (error: any) {
        if (!current() || error?.name === "AbortError") return;

        enqueueSnackbar(
            error?.message || "Errore durante l'elaborazione del CSV.",
            { title: "Errore", type: "error" }
        );
    }
}
