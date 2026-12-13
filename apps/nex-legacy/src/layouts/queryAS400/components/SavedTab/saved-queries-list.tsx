import React from "react";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { TableVirtualized } from "components/Virtualized/table";
import { MdPlayArrow, MdEdit, MdDelete } from "react-icons/md";
import { useSurfaceTokens } from "../../hooks/use-surface-tokens";
import type { QueryAS400 } from "../../types";
import { FDSkeleton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { IoExpandOutline } from "react-icons/io5";
import { LiaCompressArrowsAltSolid } from "react-icons/lia";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Props = {
    queries: QueryAS400[];
    loading: boolean;
    onExec: (q: QueryAS400) => void;
    onEdit: (q: QueryAS400) => void;
    onDelete: (q: QueryAS400) => void;
    execLoadingId: string | null;
    canManage?: boolean;
    rolesMap?: Record<string, string>;
    expanded: boolean;
    onExpandedChange: (next: boolean) => void;
    tourMockQueryId?: string;
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Tabella virtualizzata delle query salvate con azioni execute/edit/delete.
 * Supporta riga mock dedicata al tour guidato.
 * @returns
 */
function SavedQueriesListBase({
    queries,
    loading,
    onExec,
    onEdit,
    onDelete,
    execLoadingId,
    canManage = false,
    rolesMap,
    expanded,
    onExpandedChange,
    tourMockQueryId,
}: Props) {
    // token grafici condivisi (tema)
    const { mutedText, borderColor } = useSurfaceTokens();
    /**
     * Verifica se la riga corrente corrisponde alla query mock usata dal tour.
     * @param row
     * @returns
     */
    const isMockRow = (row: QueryAS400) => !!tourMockQueryId && row.id === tourMockQueryId;

    /**
     * Pill stilizzata per visualizzare i tag ruolo.
     * @returns
     */
    const TagPill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
        <span
            className="inline-block h-5 leading-5 text-[11px] uppercase tracking-[0.3px] px-2 rounded-full whitespace-nowrap"
            style={{ border: `1px solid ${String(borderColor)}`, color: String(mutedText) }}
        >
            {children}
        </span>
    );

    /**
     * Render tags query:
     * - nessun tag => pubblica (tutti)
     * - tags presenti => mappa role id -> label
     * @param tags
     * @returns
     */
    const renderTags = (tags?: string[]) => {
        const values = Array.isArray(tags) ? tags.filter(Boolean) : [];
        if (values.length === 0) {
            return <TagPill>tutti</TagPill>;
        }

        return (
            <div className="flex gap-1.5 flex-wrap justify-center">
                {values.map((value) => {
                    const label = rolesMap?.[value] ?? value;
                    return <TagPill key={value}>{label}</TagPill>;
                })}
            </div>
        );
    };

    // definizione colonne tabella query salvate
    const columns = [
        {
            label: "Opzioni",
            key: "__options__",
            width: canManage ? 190 : 88,
            sort: false,
            type: "custom",
            render: ({ row }: { row: QueryAS400 }) => {
                const isRowLoading = execLoadingId === row.id;
                const rowIsMock = isMockRow(row);

                return (
                    <div className="w-full flex items-center justify-center gap-2">
                        <FDIconButton
                            dataTooltipId="queriesAs400-tooltip"
                            dataTooltipContent="Esegui report"
                            icon={MdPlayArrow({ size: 16 })}
                            onClick={() => onExec(row)}
                            disabled={!!execLoadingId}
                            loading={isRowLoading}
                            aria-label="esegui report"
                            dataTour={rowIsMock ? "queriesAS400-query-play" : undefined}
                        />


                        {canManage && !rowIsMock && (
                            <>
                                <FDIconButton
                                    dataTooltipId="queriesAs400-tooltip"
                                    dataTooltipContent="Modifica query"
                                    icon={MdEdit({ size: 16 })}
                                    onClick={() => onEdit(row)}
                                    aria-label="modifica"
                                />

                                <FDIconButton
                                    dataTooltipId="queriesAs400-tooltip"
                                    dataTooltipContent="Elimina query"
                                    variant="danger"
                                    icon={MdDelete({ size: 16 })}
                                    onClick={() => onDelete(row)}
                                    aria-label="elimina"
                                />

                            </>
                        )}
                    </div>
                );
            },
        },
        {
            label: "Titolo",
            key: "titolo",
            width: 260,
            sort: false,
            type: "custom",
            render: ({ row }: { row: QueryAS400 }) => (
                <div
                    className="w-full min-w-0 text-center text-sm"
                    data-tour={isMockRow(row) ? "queriesAS400-query" : undefined}
                    data-tooltip-id="queriesAs400-tooltip"
                    data-tooltip-content={row.titolo}
                >
                    <p
                        className="w-full overflow-hidden text-ellipsis"
                        style={{
                            display: "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: "2",
                        }}
                    >
                        {row.titolo}
                    </p>
                </div>
            ),
        },
        {
            label: "Tags",
            key: "tags",
            width: 240,
            sort: false,
            type: "custom",
            render: ({ row }: { row: QueryAS400 }) => (
                <div className="w-full min-w-0 text-center">
                    {renderTags(row.tags)}
                </div>
            ),
        },
        {
            label: "Descrizione",
            key: "descrizione",
            width: 420,
            sort: false,
            onHover: true,
            type: "string",
            sxText: {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                height: 'auto !important',
                textOverflow: "ellipsis",
                WebkitLineClamp: "2"
            },
        },
    ];

    return (
        <div
            className={`w-full ${expanded ? "flex flex-50 min-h-0 overflow-hidden flex-col" : "shrink-0"}`}
            data-tour="queriesAS400-savedList"
        >
            <FDBox
                radius="md"
                variant="gradient-simple"
                border={true}
                pad="sm"
                className="flex items-center justify-between"
            >
                <div className="flex items-center gap-2">
                    <span className="text-[0.9em] font-semibold">Queries salvate:</span>
                    <p className="text-sm mt-1">
                        {loading ? "caricamento..." : `${queries.length} elementi`}
                    </p>
                </div>
                <FDButton
                    size="small"
                    radius="md"
                    color="neutral"
                    variant="outline"
                    rightIcon={expanded ? LiaCompressArrowsAltSolid({}) : IoExpandOutline({})}
                    onClick={() => onExpandedChange(!expanded)}
                    dataTour="queriesAS400-savedList-reduceBtn"
                >
                    {expanded ? "Riduci" : "Espandi"}
                </FDButton>
            </FDBox >

            {
                loading ? (
                    <div className="flex-1 min-h-0 overflow-hidden">
                        <FDSkeleton className="w-full h-full" />
                    </div>
                ) : expanded && (
                    <div className="flex-1 min-h-0 overflow-hidden rounded-md">
                        <TableVirtualized
                            data={queries}
                            setData={() => { }}
                            textCenter
                            columns={columns as any}
                            results={queries.length}
                            loadStatus={false}
                            footer={false}
                            minColWidth={100}
                            tableType="bottom-line"
                            whereToFindData={false}
                            height="100%"
                            className="h-full overflow-hidden"
                        />
                    </div>
                )
            }
        </div >
    );
}

const SavedQueriesList = React.memo(SavedQueriesListBase);
export default SavedQueriesList;
