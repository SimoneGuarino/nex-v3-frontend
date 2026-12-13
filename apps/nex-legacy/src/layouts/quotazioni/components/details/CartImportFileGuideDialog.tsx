import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";

/** Un solo tracciato canonico, compatibile con il parser CSV di Orders. */
export const QUOTATION_CART_IMPORT_TEMPLATE = "\uFEFFcodiceProduttore;quantita\r\n";

export function downloadQuotationCartImportTemplate(): void {
    const blob = new Blob([QUOTATION_CART_IMPORT_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "modello_importazione_quotazione.csv";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
    } finally {
        // Aspetta il tick successivo per permettere al browser di avviare il download.
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }
}

/** Mostrato PRIMA del file picker: specifica d'uso, esempio e template. */
export function CartImportFileGuideDialog({ open, onClose, onChooseFile }: {
    open: boolean;
    onClose: () => void;
    onChooseFile: () => void;
}) {
    return (
        <FDDialog
            open={open}
            title="Importazione massiva prodotti"
            size="2xl"
            onClose={onClose}
            onConfirm={onChooseFile}
            confirmText="Seleziona file"
            cancelText="Annulla"
        >
            <div className="space-y-4 text-sm">
                <p className="text-neutral-700 dark:text-neutral-200">
                    Per aggiungere più prodotti alla quotazione, carica un file con <strong>un prodotto per riga</strong>.
                    Prima del salvataggio potrai verificare codici, quantità ed eventuali righe scartate.
                </p>
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
                    <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 font-semibold">Colonne del file</div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/30">
                                <tr><th className="px-3 py-2">Colonna</th><th className="px-3 py-2">Obbligatoria</th><th className="px-3 py-2">Come compilarla</th></tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                <tr><td className="px-3 py-2 font-mono font-medium">codiceProduttore</td><td className="px-3 py-2">Sì</td><td className="px-3 py-2">Codice articolo, codice del produttore oppure EAN presente nel catalogo NEX</td></tr>
                                <tr><td className="px-3 py-2 font-mono font-medium">quantita</td><td className="px-3 py-2">No</td><td className="px-3 py-2">Numero intero positivo, per esempio 3. Se vuota, viene utilizzato 1</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3 space-y-2">
                    <div className="font-semibold">Esempio di contenuto CSV</div>
                    <pre className="overflow-x-auto rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-3 text-xs leading-6 text-neutral-800 dark:text-neutral-100">{"codiceProduttore;quantita\nARTICOLO-001;3\nARTICOLO-002;5"}</pre>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        I codici mostrati sono solo illustrativi: sostituiscili con codici reali del catalogo.
                    </p>
                    <FDButton variant="outline" color="neutral" onClick={downloadQuotationCartImportTemplate}>
                        Scarica modello CSV vuoto
                    </FDButton>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
                        <div className="font-semibold mb-1">Formati e limiti</div>
                        <p>CSV (UTF-8, separatore <code>;</code> oppure <code>,</code>), Excel <code>.xlsx</code> o <code>.xls</code>. Massimo <strong>2 MB</strong> e <strong>10.000 righe</strong>. Per Excel viene letto soltanto il primo foglio.</p>
                    </div>
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
                        <div className="font-semibold mb-1">Attenzione ai codici</div>
                        <p>In Excel imposta la colonna dei codici come <strong>Testo</strong>, soprattutto per EAN e codici con zeri iniziali. Non usare formule o quantità decimali.</p>
                    </div>
                </div>
                <div className="rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/20 px-3 py-3 text-amber-900 dark:text-amber-100">
                    <strong>Come vengono aggiunti i prodotti:</strong> se un articolo è già nel carrello, la quantità del file si <strong>somma</strong> a quella esistente. Eventuali codici ripetuti nel file vengono accorpati. Lo stesso identico file già importato nella quotazione non applica nuovamente le quantità, anche se successivamente il carrello viene modificato.
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Il servizio riconosce anche le intestazioni codice, codice_produttore, qty e qta. Per evitare errori usa il modello scaricabile e non rinominare le colonne.
                </p>
            </div>
        </FDDialog>
    );
}
