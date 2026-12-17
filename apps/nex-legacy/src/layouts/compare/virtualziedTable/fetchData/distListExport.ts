import { enqueueSnackbar } from 'components/MessageBox';
import { getAuthToken } from 'utils/auth/authToken';
import { authenticatedFetch } from '@nex/shared-platform';

interface DownloadAPIProps {
    nome: string;
    formato: 'csv' | 'xlsx';
    signal?: AbortSignal;
    isCurrent?: () => boolean;
}

/**
 * Esegue una richiesta GET per scaricare il listino fornitore.
 * @param nome Nome del distributore
 * @param formato Estensione richiesta: 'csv' o 'xlsx'
 * @param signal Segnale di annullamento della richiesta
 */
export async function DownloadDistFileAPI({ nome, formato, signal, isCurrent = () => true }: DownloadAPIProps): Promise<void> {
    const token = getAuthToken();
    const current = () => !signal?.aborted && getAuthToken() === token && isCurrent();
    if (!current()) return;
    if (!token) {
        enqueueSnackbar("Sembra che tu non sia loggato. Perfavore effettua il login.", {
            title: 'Ops...',
            type: 'error',
        });
        return;
    }

    try {
        const url = `${import.meta.env.VITE_API_PRODUCTS}distributors/export/${encodeURIComponent(nome)}/${encodeURIComponent(formato)}`;
        const response = await authenticatedFetch(url, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            signal,
        }, { source: "compare-supplier-export", invalidateOnAuthFailure: false });

        if (!current()) return;
        const blob = await response.blob();
        if (!current()) return;
        const contentDisposition = response.headers.get("Content-Disposition");
        const fileNameMatch = contentDisposition?.match(/filename="(.+)"/);
        const fileName = fileNameMatch?.[1] || `listino_${nome}.${formato}`;

        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);

    } catch (err: any) {
        if (!current() || err?.name === "AbortError") return;
        console.error("Errore imprevisto durante il download:", err);
        enqueueSnackbar(err?.message || "Errore durante il download del listino.", {
            title: 'Errore',
            type: 'error',
        });
    }
}
