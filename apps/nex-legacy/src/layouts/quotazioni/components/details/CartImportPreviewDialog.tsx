import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import type { ImportFromFileSummary } from "../../fetchdata/cart/UploadCartFromFileAPI";

export function CartImportPreviewDialog(props: {
    preview: ImportFromFileSummary | null;
    fileName?: string;
    loading: boolean;
    onCancel: () => void;
    onConfirm: () => void;
    onDownloadRejected: () => void;
}) {
    const { preview, fileName, loading, onCancel, onConfirm, onDownloadRejected } = props;
    const summary = preview?.summary;
    const rejected = (summary?.invalidRows?.length ?? 0) + (summary?.notFound?.length ?? 0) + (summary?.ambiguous?.length ?? 0);
    return (
        <FDDialog
            open={Boolean(preview)} title="Verifica importazione prodotti" size="2xl"
            onClose={onCancel} disableBackdropClose={loading} loading={loading}
            confirmText={preview?.alreadyImported ? "Sì, importa nuovamente" : "Conferma e importa"} cancelText="Annulla"
            onConfirm={onConfirm} hideActions={false}
            customActions={
                <>
                    <FDButton variant="outline" color="neutral" onClick={onCancel} disabled={loading}>Chiudi</FDButton>
                    <FDButton color="primary" onClick={onConfirm}
                        disabled={loading || !summary || (summary.distinctProducts ?? summary.importedCount) === 0}
                        loading={loading}>
                        {preview?.alreadyImported ? "Sì, importa nuovamente" : "Conferma e importa"}
                    </FDButton>
                </>
            }
        >
            {summary && (
                <div className="space-y-4 text-sm">
                    <p className="text-neutral-600 dark:text-neutral-300">
                        File: <span className="font-semibold break-all">{fileName || "—"}</span>. Questa anteprima non ha modificato la quotazione.
                        Confermando, le quantità saranno <strong>sommate</strong> a quelle già presenti.
                    </p>
                    {preview?.alreadyImported && (
                        <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-amber-950 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-100">
                            <p className="font-semibold">Questo file è già stato importato in questa quotazione.</p>
                            <p className="mt-1">
                                Vuoi procedere e importarlo nuovamente? L'importazione precedente rimane nello storico,
                                anche se nel frattempo hai eliminato i prodotti dal carrello.
                                Se confermi, le quantità saranno nuovamente aggiunte a quelle mostrate qui sotto.
                            </p>
                            <p className="mt-2 text-xs">Se non vuoi ripetere l'operazione, scegli Chiudi.</p>
                        </div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {[
                            ["Righe file", summary.totalRows],
                            ["Nuovi prodotti", summary.newProducts ?? "—"],
                            ["Già nel carrello", summary.updatedProducts ?? "—"],
                            ["Scarti", rejected],
                        ].map(([label, count]) => (
                            <div key={String(label)} className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
                                <div className="text-xs text-neutral-500 dark:text-neutral-400">{label}</div>
                                <div className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{count}</div>
                            </div>
                        ))}
                    </div>
                    <p className="text-neutral-700 dark:text-neutral-200">
                        <strong>{summary.distinctProducts ?? summary.importedCount}</strong> prodotti distinti riconosciuti;
                        {typeof summary.totalUnitsToAdd === "number" && <> <strong>{summary.totalUnitsToAdd}</strong> unità da aggiungere;</>}
                        {" "}<strong>{summary.missingBuyer?.length ?? 0}</strong> prodotti senza buyer.
                    </p>
                    <p className="text-neutral-600 dark:text-neutral-300">
                        Match: codice catalogo <b>{summary.matchedBy?.CodicePulito ?? 0}</b>,
                        codice produttore <b>{summary.matchedBy?.CodiceProduttore ?? 0}</b>,
                        EAN <b>{summary.matchedBy?.CodiceEAN ?? 0}</b>.
                    </p>
                    {(summary.distinctProducts ?? summary.importedCount) === 0 && (
                        <div className="rounded-xl border border-red-200 dark:border-red-900 p-3 text-red-800 dark:text-red-200">
                            Nessun prodotto importabile. Correggi il file e riprova: non e' possibile confermare.
                        </div>
                    )}
                    {rejected > 0 && (
                        <div className="rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/20 p-3">
                            <p className="text-amber-900 dark:text-amber-200">Le righe scartate non saranno inserite. Controlla il report prima di confermare.</p>
                            <FDButton color="neutral" variant="outline" className="mt-2" onClick={onDownloadRejected}>Scarica scarti CSV</FDButton>
                        </div>
                    )}
                    {rejected > 0 && (
                        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-neutral-100 dark:bg-neutral-800">
                                    <tr><th className="p-2">Riga</th><th className="p-2">Codice</th><th className="p-2">Motivo dello scarto</th></tr>
                                </thead>
                                <tbody>
                                    {[
                                        ...(summary.invalidRows ?? []).map(row => ({ ...row, reason: row.reason || "Riga non valida" })),
                                        ...(summary.notFound ?? []).map(row => ({ ...row, reason: "Codice non presente nel catalogo" })),
                                        ...(summary.ambiguous ?? []).map(row => ({ ...row, reason: "Codice associato a più prodotti" })),
                                    ].sort((a, b) => a.rowIndex - b.rowIndex).slice(0, 10).map((row, index) => (
                                        <tr key={`${row.rowIndex}-${index}`} className="border-t border-neutral-100 dark:border-neutral-800">
                                            <td className="p-2">{row.rowIndex}</td>
                                            <td className="p-2 max-w-40 break-all">{row.codice || "—"}</td>
                                            <td className="p-2">{row.reason}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {rejected > 10 && <p className="px-3 py-2 text-xs text-neutral-500">Prime 10 righe scartate; scarica il CSV per l'elenco completo.</p>}
                        </div>
                    )}
                    {(summary.missingBuyer?.length ?? 0) > 0 && (
                        <div className="rounded-xl border border-amber-300/70 p-3 text-amber-800 dark:text-amber-200">
                            Alcuni prodotti sono senza buyer. Dovranno essere assegnati prima di aprire la quotazione.
                        </div>
                    )}
                    {Boolean(preview?.previewItems?.length) && (
                        <div className="overflow-auto max-h-64 border border-neutral-200 dark:border-neutral-700 rounded-xl">
                            <table className="w-full text-xs text-left">
                                <thead className="sticky top-0 bg-neutral-100 dark:bg-neutral-800">
                                    <tr><th className="p-2">Prodotto</th><th className="p-2">Esito</th><th className="p-2">Descrizione</th><th className="p-2 text-right">Attuale</th><th className="p-2 text-right">Da aggiungere</th><th className="p-2 text-right">Risultante</th><th className="p-2">Buyer</th><th className="p-2">Match</th></tr>
                                </thead>
                                <tbody>
                                    {preview?.previewItems?.map((item) => (
                                        <tr key={item.productId} className="border-t border-neutral-100 dark:border-neutral-800">
                                            <td className="p-2 font-medium">{item.codice}</td>
                                            <td className="p-2 whitespace-nowrap">{item.operation === "INCREMENT" ? "Già presente" : item.operation === "NEW" ? "Nuovo" : "—"}</td>
                                            <td className="p-2 max-w-48 truncate" title={item.descrizione}>{item.descrizione || "—"}</td>
                                            <td className="p-2 text-right tabular-nums">{item.currentQuantity ?? "—"}</td>
                                            <td className="p-2 text-right tabular-nums font-semibold">+{item.quantita}</td>
                                            <td className="p-2 text-right tabular-nums font-semibold">{item.resultingQuantity ?? "—"}</td>
                                            <td className="p-2">{item.codice_buyer || "Non assegnato"}</td>
                                            <td className="p-2">{item.matchedBy}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {preview?.previewTruncated && <p className="text-xs text-neutral-500">Visualizzati i primi 100 prodotti distinti.</p>}
                    <p className="text-xs text-neutral-500">
                        Ogni conferma viene protetta dai doppi invii accidentali. Puoi reimportare lo stesso file
                        solo dopo aver visualizzato l'avviso e confermato volontariamente.
                        Se il catalogo o il carrello cambiano fra anteprima e conferma, ripeti la verifica.
                    </p>
                </div>
            )}
        </FDDialog>
    );
}
