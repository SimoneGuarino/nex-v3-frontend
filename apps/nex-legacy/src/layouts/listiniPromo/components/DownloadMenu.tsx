import React from "react";
import { FiDownload } from "react-icons/fi";
import { ContextMenu } from "@nex/fd-ui";

// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————

const FiDownloadIcon = FiDownload as React.FC<{ size?: number }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type DownloadMenuProps = {
    open: boolean; // Indica se il menu è aperto.
    anchorRef: React.MutableRefObject<HTMLDivElement | null>; // Elemento del DOM al quale ancorare il menu.
    loading?: boolean; // Disabilita le azioni mentre è già in corso un download.
    pdfDisabled?: boolean;  // Se true, la voce "Scarica PDF" resta visibile ma non può essere cliccata.
    onSelectCsv: () => void; // Azioni eseguite se l'utente sceglie il formato CSV
    onSelectPdf: () => void; // Azioni eseguite se l'utente sceglie il formato PDF
    onClose: () => void; // Azioni alla chiusura del menu
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————

/**
 * Primo livello del menu Download.
 * Permette di scegliere il formato prima di aprire le eventuali opzioni specifiche del CSV o del PDF.
 */
export default function DownloadMenu({
    open,
    anchorRef,
    loading = false,
    pdfDisabled = false,
    onSelectCsv,
    onSelectPdf,
    onClose,
}: DownloadMenuProps) {
    return (
        <ContextMenu
            data-tour="listiniPromo-download-menu"
            openFor={open}
            pos={anchorRef}
            placement="bottom-end"
            onClose={() => onClose()}
            menuButtons={[
                {
                    title: "Scarica CSV",
                    icon: <FiDownloadIcon size={16} />,
                    disabled: loading,
                    onClick: onSelectCsv,
                    "data-tour": "listiniPromo-download-csv",
                },
                {
                    title: "Scarica PDF",
                    icon: <FiDownloadIcon size={16} />,
                    disabled: loading || pdfDisabled,
                    onClick: onSelectPdf,
                    "data-tour": "listiniPromo-download-pdf",
                },
            ]}
        />
    );
}