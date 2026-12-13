import React, { useMemo, useRef, useState } from "react";
import { FiCheck, FiDownload, FiEye, FiFolder, FiMoreHorizontal, FiTrash2 } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { MepaDocumentFolder, MepaTenderDocument } from "../../types";
import { folderPathLabel } from "./documentFolderTree";
import { documentWorkspaceFolderId, WORKSPACE_FALLBACK_FOLDER_ID } from "./DocumentFolderMoveButton";

type Props = {
    document: MepaTenderDocument;
    folders: MepaDocumentFolder[];
    workspaceReference: boolean;
    disabled?: boolean;
    moveBusy?: boolean;
    downloadBusy?: boolean;
    deleteBusy?: boolean;
    readOnly?: boolean;
    onPreview: () => void | Promise<void>;
    onDownload: () => void | Promise<void>;
    onMove: (folderId: string | null) => void | Promise<void>;
    onDelete: () => void | Promise<void>;
};

export function DocumentRowActionsMenu({
    document,
    folders,
    workspaceReference,
    disabled = false,
    moveBusy = false,
    downloadBusy = false,
    deleteBusy = false,
    readOnly = false,
    onPreview,
    onDownload,
    onMove,
    onDelete,
}: Props) {
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const [open, setOpen] = useState(false);
    const currentFolderId = documentWorkspaceFolderId(document);

    const moveDestinations = useMemo(() => [
        { folderId: WORKSPACE_FALLBACK_FOLDER_ID, name: "Documenti workspace" },
        ...folders.map((folder) => ({ folderId: folder.folderId, name: folderPathLabel(folders, folder.folderId) })),
    ], [folders]);

    const canMove = !readOnly && workspaceReference && (folders.length > 0 || currentFolderId !== WORKSPACE_FALLBACK_FOLDER_ID);

    return (
        <>
            <FDButton
                ref={triggerRef as any}
                size="sm"
                radius="full"
                variant="ghost"
                color="neutral"
                icon={<FiMoreHorizontal />}
                title="Opzioni documento"
                aria-label={`Opzioni documento ${document.documentTitle ?? document.originalFileName ?? document.documentId}`}
                dataTooltipId="general-mepa-ai-tooltip"
                dataTooltipContent="Opzioni documento"
                disabled={disabled}
                className="!h-8 !w-8 !min-w-0 !p-0"
                onClick={() => setOpen((value) => !value)}
            />
            <ContextMenu
                openFor={open ? document.documentId : null}
                pos={triggerRef as any}
                placement="bottom-end"
                onClose={() => setOpen(false)}
                menuButtons={[
                    {
                        title: "Anteprima",
                        icon: <FiEye />,
                        disabled,
                        onClick: () => void onPreview(),
                    },
                    {
                        title: downloadBusy ? "Download in corso..." : "Scarica originale",
                        icon: <FiDownload />,
                        disabled: disabled || downloadBusy,
                        onClick: () => void onDownload(),
                    },
                    ...(canMove
                        ? [{
                            title: moveBusy ? "Spostamento in corso..." : "Sposta in...",
                            icon: <FiFolder />,
                            disabled: disabled || moveBusy,
                            childrenMenu: [{
                                component: (
                                    <div className="flex min-w-[220px] flex-col gap-1 p-1">
                                        {moveDestinations.map((destination) => {
                                            const selected = destination.folderId === currentFolderId;
                                            return (
                                                <FDButton
                                                    key={destination.folderId}
                                                    size="sm"
                                                    radius="xl"
                                                    variant={selected ? "soft" : "ghost"}
                                                    color={selected ? "primary" : "neutral"}
                                                    icon={selected ? <FiCheck /> : <FiFolder />}
                                                    fullWidth
                                                    disabled={selected || moveBusy}
                                                    className="justify-start"
                                                    onClick={() => {
                                                        setOpen(false);
                                                        void onMove(destination.folderId === WORKSPACE_FALLBACK_FOLDER_ID ? null : destination.folderId);
                                                    }}
                                                >
                                                    <span className="max-w-[240px] whitespace-normal break-words text-left">{destination.name}</span>
                                                </FDButton>
                                            );
                                        })}
                                    </div>
                                ),
                            }],
                        }]
                        : []),
                    ...(!readOnly ? [{
                        title: deleteBusy ? "Eliminazione..." : "Elimina documento",
                        icon: <FiTrash2 />,
                        disabled: disabled || deleteBusy,
                        className: "text-red-600 dark:text-red-300",
                        separator: true,
                        onClick: () => void onDelete(),
                    }] : []),
                ]}
            />
        </>
    );
}
