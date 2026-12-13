import React, { useRef, useState } from "react";
import { FiArrowLeft, FiChevronRight, FiFolder, FiFolderPlus, FiGrid, FiHome, FiList, FiMoreHorizontal, FiEdit3, FiTrash2 } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { MepaDocumentFolder } from "../../types";
import { folderBreadcrumb } from "./documentFolderTree";

export const folderLaneId = (folderId: string): `FOLDER:${string}` => `FOLDER:${folderId}`;
export type DocumentViewMode = "GRID" | "LIST";

type Props = {
    selectedLane: string;
    folders: MepaDocumentFolder[];
    onSelect: (lane: string) => void;
    onCreateFolder: () => void;
    viewMode: DocumentViewMode;
    onViewMode: (mode: DocumentViewMode) => void;
    readOnly?: boolean;
};

export function DocumentFolderNavigation({ selectedLane, folders, onSelect, onCreateFolder, viewMode, onViewMode, readOnly = false }: Props) {
    const folderId = selectedLane.startsWith("FOLDER:") ? selectedLane.slice(7) : null;
    const path = folderBreadcrumb(folders, folderId);
    const parent = path.length > 1 ? folderLaneId(path[path.length - 2].folderId) : folderId ? "WORKSPACE_REFERENCE" : "ALL";
    const workspace = selectedLane === "WORKSPACE_REFERENCE" || Boolean(folderId);
    return <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-neutral-800 dark:bg-neutral-900">
        <nav aria-label="Percorso documenti" className="flex min-w-0 flex-wrap items-center gap-1">
            <FDButton size="sm" variant="ghost" color="neutral" icon={<FiArrowLeft />} disabled={selectedLane === "ALL"} title="Cartella superiore" onClick={() => onSelect(parent)} />
            <FDButton size="sm" variant="ghost" color="neutral" icon={<FiHome />} onClick={() => onSelect("ALL")}>Documenti</FDButton>
            {workspace && <><FiChevronRight className="text-slate-400" /><FDButton size="sm" variant="ghost" color="neutral" onClick={() => onSelect("WORKSPACE_REFERENCE")}>Workspace</FDButton></>}
            {selectedLane === "TENDER_CORPUS" && <><FiChevronRight className="text-slate-400" /><span className="px-2 text-sm font-semibold">Documenti gara</span></>}
            {selectedLane === "ALL_FILES" && <><FiChevronRight className="text-slate-400" /><span className="px-2 text-sm font-semibold">Tutti i file</span></>}
            {path.map((folder, i) => <React.Fragment key={folder.folderId}><FiChevronRight className="text-slate-400" />{i === path.length - 1 ? <span className="px-2 text-sm font-semibold" title={folder.name}>{folder.name}</span> : <FDButton size="sm" variant="ghost" color="neutral" onClick={() => onSelect(folderLaneId(folder.folderId))}>{folder.name}</FDButton>}</React.Fragment>)}
        </nav>
        <div className="flex flex-wrap items-center gap-1">
            <FDButton size="sm" variant="ghost" color="neutral" onClick={() => onSelect("ALL_FILES")}>Tutti i file</FDButton>
            {!readOnly && selectedLane !== "TENDER_CORPUS" && selectedLane !== "ALL_FILES" && <FDButton size="sm" variant="outline" color="neutral" icon={<FiFolderPlus />} onClick={onCreateFolder}>{folderId ? "Nuova sottocartella" : "Nuova cartella"}</FDButton>}
            <FDButton size="sm" variant={viewMode === "GRID" ? "soft" : "ghost"} color="neutral" icon={<FiGrid />} title="Vista griglia" aria-label="Vista griglia" aria-pressed={viewMode === "GRID"} onClick={() => onViewMode("GRID")} />
            <FDButton size="sm" variant={viewMode === "LIST" ? "soft" : "ghost"} color="neutral" icon={<FiList />} title="Vista elenco" aria-label="Vista elenco" aria-pressed={viewMode === "LIST"} onClick={() => onViewMode("LIST")} />
        </div>
    </div>;
}

export function DocumentFolderTile({ name, subtitle, onOpen, folder, readOnly = false, hasChildren = false, onRename, onDelete, viewMode, corpus = false, dropLane, dropActive = false }: {
    name: string; subtitle: string; onOpen: () => void; folder?: MepaDocumentFolder; readOnly?: boolean;
    dropLane?: string; dropActive?: boolean;
    hasChildren?: boolean; onRename?: () => void; onDelete?: () => void; viewMode: DocumentViewMode; corpus?: boolean;
}) {
    const ref = useRef<HTMLButtonElement | null>(null);
    const [open, setOpen] = useState(false);
    return <div data-document-drop-lane={dropLane} className={`relative flex items-center gap-2 rounded-2xl border p-3 transition ${dropActive ? "border-sky-500 bg-sky-50 ring-2 ring-sky-400 dark:bg-sky-950/40" : "border-slate-200 bg-white hover:border-sky-300 dark:border-neutral-800 dark:bg-neutral-900"} ${viewMode === "GRID" ? "min-h-[116px]" : ""}`}>
        <FDButton variant="ghost" color="neutral" radius="xl" fullWidth onClick={onOpen} title={`Apri ${name}`} className="!h-auto !min-w-0 !justify-start !px-1 !py-2">
            <span className={`flex min-w-0 flex-1 ${viewMode === "GRID" ? "flex-col items-start gap-2" : "items-center gap-3"}`}>
                <FiFolder aria-hidden className={`shrink-0 ${viewMode === "GRID" ? "h-10 w-10" : "h-7 w-7"} ${corpus ? "fill-blue-100 text-blue-600 dark:fill-blue-900" : "fill-amber-100 text-amber-500 dark:fill-amber-900"}`} />
                <span className="min-w-0 text-left"><span className="block truncate text-sm font-semibold" title={name}>{name}</span><span className="block text-xs font-normal text-slate-500 dark:text-neutral-400">{subtitle}</span></span>
            </span>
        </FDButton>
        {folder && !readOnly && <><FDButton ref={ref as any} size="sm" variant="ghost" color="neutral" radius="full" icon={<FiMoreHorizontal />} aria-label={`Azioni cartella ${name}`} onClick={() => setOpen(v => !v)} className="!h-8 !w-8 !min-w-0 !p-0" />
            <ContextMenu openFor={open ? folder.folderId : null} pos={ref as any} placement="bottom-end" onClose={() => setOpen(false)} menuButtons={[
                { title: "Rinomina cartella", icon: <FiEdit3 />, onClick: () => { setOpen(false); onRename?.(); } },
                { title: hasChildren ? "Elimina (contiene sottocartelle)" : "Elimina cartella", icon: <FiTrash2 />, disabled: hasChildren, onClick: () => { setOpen(false); onDelete?.(); } },
            ]} /></>}
    </div>;
}
