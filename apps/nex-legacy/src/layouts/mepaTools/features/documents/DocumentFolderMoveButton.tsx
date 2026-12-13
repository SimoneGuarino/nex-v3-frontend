import React, { useRef, useState } from "react";
import { FiCheck, FiFolder } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { MepaDocumentFolder, MepaTenderDocument } from "../../types";
import { folderPathLabel } from "./documentFolderTree";

export const WORKSPACE_FALLBACK_FOLDER_ID = "system:workspace";

export function documentWorkspaceFolderId(document: MepaTenderDocument): string {
    return String(document.workspaceMetadata?.folderId ?? "").trim() || WORKSPACE_FALLBACK_FOLDER_ID;
}

type Props = {
    document: MepaTenderDocument;
    folders: MepaDocumentFolder[];
    busy?: boolean;
    onMove: (folderId: string | null) => void | Promise<void>;
};

export function DocumentFolderMoveButton({ document, folders, busy = false, onMove }: Props) {
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const [open, setOpen] = useState(false);
    const current = documentWorkspaceFolderId(document);
    const destinations = [
        { folderId: WORKSPACE_FALLBACK_FOLDER_ID, name: "Documenti workspace" },
        ...folders.map((folder) => ({ folderId: folder.folderId, name: folderPathLabel(folders, folder.folderId) })),
    ];

    return (
        <>
            <FDButton
                ref={triggerRef as any}
                size="sm"
                radius="xl"
                variant="outline"
                color="neutral"
                icon={<FiFolder />}
                title="Sposta in cartella"
                disabled={busy}
                onClick={() => setOpen((value) => !value)}
            />
            <ContextMenu
                openFor={open ? document.documentId : null}
                pos={triggerRef as any}
                placement="bottom-end"
                onClose={() => setOpen(false)}
                menuButtons={destinations.map((destination) => ({
                    title: destination.name,
                    icon: destination.folderId === current ? <FiCheck /> : <FiFolder />,
                    disabled: destination.folderId === current,
                    onClick: () => void onMove(destination.folderId === WORKSPACE_FALLBACK_FOLDER_ID ? null : destination.folderId),
                }))}
            />
        </>
    );
}
