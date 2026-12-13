import { FDDialog } from "@nex/fd-ui";

interface InfoDialoProp {
    open: boolean //stato apertura
    onClose: () => void //aggiorna stato apertura
    title: string //titolo del dialog
    descrizione: string //descrizione del dialog
}

/**
 * piccolo wrapper di FDDialog usato nelle due Unmatched Tables per descrivere cosa indicano le 2 tabelle
 * @param param0 
 * @returns 
 */
export function InfoDialog({ open, onClose, title, descrizione }: InfoDialoProp) {
    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={title}
            cancelText="Chiudi"
            disableBackdropClose
            size="lg"
            children={
                <span>
                    {descrizione}  Se noti delle anomalie puoi contattare il supporto tecnico a <a href="mailto:helpdesk@focelda.it" className="text-blue-500 hover:underline">
                        helpdesk@focelda.it
                    </a>
                </span>
            }
        />
    )
}

export default InfoDialog