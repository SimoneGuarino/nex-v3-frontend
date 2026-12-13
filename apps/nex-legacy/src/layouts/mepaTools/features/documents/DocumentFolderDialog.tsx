import React, { useEffect, useState } from "react";
import { FiEdit3, FiFolderPlus, FiTrash2 } from "react-icons/fi";
import { FDConfirmationDialog, FDInput } from "@nex/fd-ui";
import type { MepaDocumentFolder } from "../../types";

type Mode = "CREATE" | "RENAME" | "DELETE";

type Props = {
    open: boolean;
    mode: Mode;
    folder?: MepaDocumentFolder | null;
    busy?: boolean;
    parentName?: string | null;
    onClose: () => void;
    onConfirm: (name?: string) => void | Promise<void>;
};

export function DocumentFolderDialog({ open, mode, folder, busy = false, parentName, onClose, onConfirm }: Props) {
    const [name, setName] = useState("");

    useEffect(() => {
        if (!open) return;
        setName(mode === "RENAME" ? String(folder?.name ?? "") : "");
    }, [open, mode, folder?.folderId, folder?.name]);

    if (mode === "DELETE") {
        return (
            <FDConfirmationDialog
                open={open}
                onClose={onClose}
                onConfirm={() => onConfirm()}
                title="Elimina cartella"
                description={<>La cartella <b>{folder?.name ?? "selezionata"}</b> verrà eliminata.</>}
                details={folder?.documentCount
                    ? `${folder.documentCount} file verranno spostati automaticamente in “Documenti workspace”. Nessun file sarà eliminato.`
                    : "La cartella è vuota. Nessun documento verrà modificato."}
                confirmText="Elimina cartella"
                tone="danger"
                loading={busy}
                icon={<FiTrash2 />}
            />
        );
    }

    const create = mode === "CREATE";
    return (
        <FDConfirmationDialog
            open={open}
            onClose={onClose}
            onConfirm={() => onConfirm(name.trim())}
            title={create ? (parentName ? "Crea sottocartella" : "Crea nuova cartella") : "Rinomina cartella"}
            description={create
                ? parentName ? `Crea una sottocartella in ${parentName}. Il corpus AI non cambia.` : "Crea uno spazio organizzativo per i documenti workspace. La cartella non modifica il corpus AI della gara."
                : "Il nuovo nome sarà visibile a tutti gli utenti che lavorano sulla pratica."}
            confirmText={create ? "Crea cartella" : "Salva nome"}
            tone="primary"
            loading={busy}
            confirmDisabled={!name.trim() || name.trim() === folder?.name}
            icon={create ? <FiFolderPlus /> : <FiEdit3 />}
        >
            <FDInput
                value={name}
                onChange={(event: any) => setName(String(event?.target?.value ?? ""))}
                label="Nome cartella"
                placeholder="Es. Preventivi fornitori"
                maxLength={80}
                autoFocus
            />
        </FDConfirmationDialog>
    );
}
