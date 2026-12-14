// src/layouts/queryAS400/components/shared/results-viewer.tsx
/**
 * Viewer tabellare dei risultati di esecuzione query (saved o ad-hoc).
 * Renderizza i dati direttamente tramite TableVirtualized.
 */

import React, { useMemo } from "react";
import { FDBox } from "@nex/fd-ui";
import { MdFileDownload } from "react-icons/md";
import type { ExecResult } from "../../types";
import { downloadCsvFromRows } from "utils/exportCsv";
import { TableVirtualized } from "components/Virtualized/table";
import { FDButton } from "@nex/fd-ui";
import { clsx } from "@nex/fd-ui";
import { IoExpandOutline } from "react-icons/io5";
import { LiaCompressArrowsAltSolid } from "react-icons/lia";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type ResultsViewerProps = {
    result: ExecResult;
    mode?: "auto" | "plain" | "virtualized";
    virtualizeAt?: number;
    className?: string;
    reduceButton?: boolean;
    expanded: boolean;
    setExpanded: (expanded: boolean) => void;
};

type ResultRow = Record<string, any>;

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Stima una larghezza colonna in base a label e sample valori.
 * @param label
 * @param sample
 * @returns
 */
function estimateWidth(label: string, sample: string[]): number {
    const base = Math.max(
        8 * label.length,
        ...sample.map((value) => (value?.length ?? 0) * 10)
    );
    return Math.min(Math.max(base, 100), 350);
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Rendering risultati query con toolbar (download, expand/collapse).
 * @returns
 */
function ResultsViewerBase({
    result,
    mode = "auto",
    virtualizeAt = 1200,
    className,
    reduceButton,
    expanded,
    setExpanded,
}: ResultsViewerProps) {
    void mode;
    void virtualizeAt;

    // righe risultato normalizzate
    const rows = useMemo(() => result?.rows ?? [], [result]);
    // schema colonne derivato dalla prima riga
    const cols = useMemo(() => (rows.length > 0 ? Object.keys(rows[0]) : []), [rows]);
    // chiave schema per forzare remount tabella quando cambiano colonne
    const schemaKey = useMemo(() => JSON.stringify(cols), [cols]);

    /**
     * Costruisce configurazione colonne TableVirtualized con larghezza stimata.
     */
    const columns = useMemo(() => {
        if (cols.length === 0) return [];

        const safeRows = rows as ResultRow[];
        const sampleIndices = [0, Math.floor(safeRows.length / 2), safeRows.length - 1].filter(
            (index) => index >= 0 && index < safeRows.length
        );

        const sampleMap = Object.fromEntries(
            cols.map((col) => [
                col,
                sampleIndices.map((index) => String(safeRows[index]?.[col] ?? "")),
            ])
        ) as Record<string, string[]>;

        return cols.map((label) => ({
            key: label,
            label,
            type: "default",
            sort: false,
            sortType: "string",
            width: estimateWidth(label, sampleMap[label]),
            maxWidth: 350,
            onHover: true,
            sx: { textAlign: "center" },
            sxText: {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                textOverflow: "ellipsis",
                WebkitLineClamp: "1",
            },
        }));
    }, [cols, rows]);

    // meta risultato per label/testi toolbar
    const isSaved = result?.mode === "saved";
    const displayTitle = (result as any)?.title ?? (result as any)?.titolo ?? "";

    /**
     * Esporta le righe correnti in CSV con separatore `;`.
     */
    const downloadCSV = React.useCallback(() => {
        if (!rows.length || !cols.length) return;

        const base =
            (displayTitle || (isSaved ? "query-salvata" : "query-adhoc")).toString().trim() ||
            (isSaved ? "query-salvata" : "query-adhoc");

        downloadCsvFromRows(rows, {
            columns: cols,
            filenameBase: base,
            delimiter: ";",
            decimalComma: true,
            bom: true,
            includeHeader: true,
        });
    }, [rows, cols, displayTitle, isSaved]);

    return (
        result && <div className={clsx("flex flex-col min-h-0", expanded ? "flex-50" : "shrink-0", className)}>
            <FDBox
                radius="md"
                variant="gradient-simple"
                border={true}
                pad="sm"
                className="flex items-center justify-between"
            >
                <div className="flex items-center gap-6">
                    <span className="text-sm">{`Risultati: ${result?.count} righe`}</span>
                    <span className="text-sm">{`${isSaved ? "query salvata" : "ad-hoc"} ${displayTitle ? displayTitle : ""} `}</span>
                </div>
                <div className="flex items-center gap-2">
                    {rows.length > 0 && (
                        <FDButton
                            rightIcon={MdFileDownload({})}
                            size="small"
                            radius="md"
                            variant="outline"
                            color="neutral"
                            onClick={downloadCSV}
                            dataTour="queriesAS400-resultsList-downloadBtn"
                        >
                            Scarica
                        </FDButton>
                    )}
                    {reduceButton && (
                        <FDButton
                            size="small"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            rightIcon={expanded ? LiaCompressArrowsAltSolid({}) : IoExpandOutline({})}
                            onClick={expanded ? () => setExpanded(false) : () => setExpanded(true)}
                        >
                            {expanded ? "Riduci" : "Espandi"}
                        </FDButton>
                    )}
                </div>
            </FDBox>

            {rows.length === 0 ? (
                <FDBox variant="ghost" className="p-3 text-sm nex-op-doc-box-muted">
                    {result ? "nessuna riga" : "nessun risultato da mostrare"}
                </FDBox>
            ) : expanded && (
                <div className="flex-1 min-h-[240px] overflow-hidden rounded-md " data-tour="queriesAS400-resultsList">
                    <TableVirtualized
                        key={schemaKey}
                        data={rows}
                        setData={() => { }}
                        columns={columns as any}
                        results={result?.count ?? rows.length}
                        loadStatus={false}
                        footer={false}
                        minColWidth={100}
                        tableType="bottom-line"
                        height="100%"
                        className="h-full overflow-hidden"
                    />
                </div>
            )}
        </div>

    );
}

export default React.memo(ResultsViewerBase);
