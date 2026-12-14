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
                    <p className="nex-op-secondary">
                        File: <span className="font-semibold break-all">{fileName || "—"}</span>. Questa anteprima non ha modificato la quotazione.
                        Confermando, le quantità saranno <strong>sommate</strong> a quelle già presenti.
                    </p>
                    {preview?.alreadyImported && (
                        <div role="alert" className="rounded-xl border nex-op-status-warning p-4">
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
                            <div key={String(label)} className="rounded-xl border nex-op-border p-3">
                                <div className="text-xs nex-op-secondary">{label}</div>
                                <div className="text-lg font-semibold nex-op-text">{count}</div>
                            </div>
                        ))}
                    </div>
                    <p className="nex-op-text">
                        <strong>{summary.distinctProducts ?? summary.importedCount}</strong> prodotti distinti riconosciuti;
                        {typeof summary.totalUnitsToAdd === "number" && <> <strong>{summary.totalUnitsToAdd}</strong> unità da aggiungere;</>}
                        {" "}<strong>{summary.missingBuyer?.length ?? 0}</strong> prodotti senza buyer.
                    </p>
                    <p className="nex-op-secondary">
                        Match: codice catalogo <b>{summary.matchedBy?.CodicePulito ?? 0}</b>,
                        codice produttore <b>{summary.matchedBy?.CodiceProduttore ?? 0}</b>,
                        EAN <b>{summary.matchedBy?.CodiceEAN ?? 0}</b>.
                    </p>
                    {(summary.distinctProducts ?? summary.importedCount) === 0 && (
                        <div className="rounded-xl border nex-op-panel-danger-border p-3 nex-op-danger">
                            Nessun prodotto importabile. Correggi il file e riprova: non e' possibile confermare.
                        </div>
                    )}
                    {rejected > 0 && (
                        <div className="rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3">
                            <p className="nex-op-warning">Le righe scartate non saranno inserite. Controlla il report prima di confermare.</p>
                            <FDButton color="neutral" variant="outline" className="mt-2" onClick={onDownloadRejected}>Scarica scarti CSV</FDButton>
                        </div>
                    )}
                    {rejected > 0 && (
                        <div className="rounded-xl border nex-op-border overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="nex-op-panel-subtle">
                                    <tr><th className="p-2">Riga</th><th className="p-2">Codice</th><th className="p-2">Motivo dello scarto</th></tr>
                                </thead>
                                <tbody>
                                    {[
                                        ...(summary.invalidRows ?? []).map(row => ({ ...row, reason: row.reason || "Riga non valida" })),
                                        ...(summary.notFound ?? []).map(row => ({ ...row, reason: "Codice non presente nel catalogo" })),
                                        ...(summary.ambiguous ?? []).map(row => ({ ...row, reason: "Codice associato a più prodotti" })),
                                    ].sort((a, b) => a.rowIndex - b.rowIndex).slice(0, 10).map((row, index) => (
                                        <tr key={`${row.rowIndex}-${index}`} className="border-t nex-op-border">
                                            <td className="p-2">{row.rowIndex}</td>
                                            <td className="p-2 max-w-40 break-all">{row.codice || "—"}</td>
                                            <td className="p-2">{row.reason}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {rejected > 10 && <p className="px-3 py-2 text-xs nex-op-secondary">Prime 10 righe scartate; scarica il CSV per l'elenco completo.</p>}
                        </div>
                    )}
                    {(summary.missingBuyer?.length ?? 0) > 0 && (
                        <div className="rounded-xl border nex-op-panel-warning-border p-3 nex-op-warning">
                            Alcuni prodotti sono senza buyer. Dovranno essere assegnati prima di aprire la quotazione.
                        </div>
                    )}
                    {Boolean(preview?.previewItems?.length) && (
                        <div className="overflow-auto max-h-64 border nex-op-border rounded-xl">
                            <table className="w-full text-xs text-left">
                                <thead className="sticky top-0 nex-op-panel-subtle">
                                    <tr><th className="p-2">Prodotto</th><th className="p-2">Esito</th><th className="p-2">Descrizione</th><th className="p-2 text-right">Attuale</th><th className="p-2 text-right">Da aggiungere</th><th className="p-2 text-right">Risultante</th><th className="p-2">Buyer</th><th className="p-2">Match</th></tr>
                                </thead>
                                <tbody>
                                    {preview?.previewItems?.map((item) => (
                                        <tr key={item.productId} className="border-t nex-op-border">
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
                    {preview?.previewTruncated && <p className="text-xs nex-op-secondary">Visualizzati i primi 100 prodotti distinti.</p>}
                    <p className="text-xs nex-op-secondary">
                        Ogni conferma viene protetta dai doppi invii accidentali. Puoi reimportare lo stesso file
                        solo dopo aver visualizzato l'avviso e confermato volontariamente.
                        Se il catalogo o il carrello cambiano fra anteprima e conferma, ripeti la verifica.
                    </p>
                </div>
            )}
        </FDDialog>
    );
}
