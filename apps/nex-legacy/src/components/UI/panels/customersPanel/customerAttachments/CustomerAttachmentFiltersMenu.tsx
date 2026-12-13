/**
 * Contenuto del ContextMenu filtri documentali.
 * Gestisce il draft controllato dal parent: i campi non influenzano la GET
 * finché l’utente non preme Applica filtri e la validazione non ha successo.
 */

import React from "react";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FiCheck, FiRotateCcw } from "react-icons/fi";
import {
    type AttachmentFilters, type AttachmentSortBy, type AttachmentSortDirection,
    defaultAttachmentFilters, validateAttachmentFilters,
} from "./attachmentSearch";
import type { AttachmentCategory } from "./api";
import type { CustomerAttachmentFileKind } from "./attachmentFileVisual";



// ——————————————————————————————————————————————————————————
// SELECT OPTIONS & FORM CONFIGURATION
// ——————————————————————————————————————————————————————————
// Valori compatibili con i filtri API. __ALL__ è una sentinella solo di UI.

const categoryOptions: FDSelectOption<string>[] = [
    { value: "__ALL__", label: "Tutte le categorie" },
    { value: "ALTRO", label: "Altro" },
    { value: "CONTRATTO", label: "Contratto" },
    { value: "COMMERCIALE", label: "Commerciale" },
    { value: "AMMINISTRATIVO", label: "Amministrativo" },
    { value: "TECNICO", label: "Tecnico" },
];
const typeOptions: FDSelectOption<string>[] = [
    { value: "__ALL__", label: "Tutti i tipi" },
    { value: "pdf", label: "PDF" }, { value: "word", label: "Word" },
    { value: "spreadsheet", label: "Excel / CSV" }, { value: "image", label: "Immagini" },
    { value: "text", label: "Testo" }, { value: "presentation", label: "Presentazioni" },
    { value: "archive", label: "Archivi" }, { value: "other", label: "Altri file" },
];
const sortOptions: FDSelectOption<AttachmentSortBy>[] = [
    { value: "date", label: "Data di caricamento" },
    { value: "name", label: "Nome documento" },
    { value: "size", label: "Dimensione" },
    { value: "category", label: "Categoria" },
    { value: "type", label: "Formato file" },
];
const directionOptions: FDSelectOption<AttachmentSortDirection>[] = [
    { value: "desc", label: "Decrescente" }, { value: "asc", label: "Crescente" },
];
const dateClass = "h-8 min-w-0 w-full rounded-md border border-neutral-600 bg-neutral-800 px-2 text-xs text-white [color-scheme:dark] focus:border-sky-500 focus:outline-none";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Le props distinguono modifica del draft (`onChange`) e applicazione (`onApply`).

/**
 * Form compatto con filtri combinabili per classificazione, formato, date, dimensioni e ordine.
 * Mantiene l’errore di validazione locale al menu, senza cambiare il filtro applicato.
 */
export const CustomerAttachmentFiltersMenu: React.FC<{
    value: AttachmentFilters;
    onChange: (filters: AttachmentFilters) => void;
    onApply: (filters: AttachmentFilters) => void;
}> = ({ value, onChange, onApply }) => {


// ——————————————————————————————————————————————————————————
// LOCAL STATE & FORM HELPERS
// ——————————————————————————————————————————————————————————
// L’unico stato interno è il messaggio di validazione; il draft vive nel parent.

/**
 * Messaggio di errore; cancellato quando un campo viene modificato.
 */
    const [validation, setValidation] = React.useState("");
/**
 * Aggiorna un campo senza modificare l’oggetto value ricevuto dal componente padre.
 */
    const patch = <K extends keyof AttachmentFilters>(key: K, next: AttachmentFilters[K]) => {
        onChange({ ...value, [key]: next }); setValidation("");
    };
/**
 * Template coerente per titolo e controllo, con spaziatura uniforme.
 */
    const field = (title: string, control: React.ReactNode) => (
        <div className="min-w-0 space-y-1.5">
            <p className="text-[11px] font-medium text-neutral-300">{title}</p>
            {control}
        </div>
    );
/**
 * Adapter FDSelect che converte la sentinella Tutti nel valore vuoto del filtro.
 */
    const selector = <T extends string>(options: FDSelectOption<T>[], selected: T, change: (next: T) => void) => (
        <FDSelect fullWidth options={options} value={selected || "__ALL__"} onChange={next => {
            if (typeof next === "string") change((next === "__ALL__" ? "" : next) as T);
        }} size="xs" variant="outline" radius="md" color="dark" clearable={false}
            menuMaxHeight={210} menuZIndex={1700} />
    );


// ——————————————————————————————————————————————————————————
// VALIDATION & USER ACTIONS
// ——————————————————————————————————————————————————————————
// Prima validare il draft; poi delegare al parent il cambio della query server-side.

/**
 * Applica soltanto valori validi; gli errori restano visibili nel ContextMenu.
 */
    const apply = () => {
        const message = validateAttachmentFilters(value);
        if (message) { setValidation(message); return; }
        onApply(value);
    };


// ——————————————————————————————————————————————————————————
// RENDER: CONTEXT MENU FIELDS
// ——————————————————————————————————————————————————————————
// Utilizza FDSelect, input data e dimensione, pulsanti di azzeramento/applicazione.

    return (
        <div className="w-[360px] max-w-[90vw] max-h-[min(76vh,600px)] overflow-y-auto p-3.5 text-white" role="group" aria-label="Filtri allegati cliente">
            <div className="mb-3 flex items-center justify-between gap-2">
                <strong className="text-sm">Filtra documenti</strong>
                <button type="button" className="text-[11px] text-sky-300 hover:text-sky-200"
                    onClick={() => { onChange({ ...defaultAttachmentFilters }); setValidation(""); }}>
                    Ripristina campi
                </button>
            </div>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                {field("Categoria documento", selector(categoryOptions, value.category, v => patch("category", v as AttachmentCategory | "")))}
                {field("Tipologia file", selector(typeOptions, value.fileType, v => patch("fileType", v as CustomerAttachmentFileKind | "")))}
                {field("Dal giorno", <input aria-label="Data caricamento iniziale" type="date" className={dateClass}
                    value={value.dateFrom} max={value.dateTo || undefined} onChange={e => patch("dateFrom", e.target.value)} />)}
                {field("Al giorno", <input aria-label="Data caricamento finale" type="date" className={dateClass}
                    value={value.dateTo} min={value.dateFrom || undefined} onChange={e => patch("dateTo", e.target.value)} />)}
                {field("Dimensione minima (MB)", <input type="number" aria-label="Dimensione minima in MB" min="0" step="0.01"
                    className={dateClass} placeholder="Es. 0.5" value={value.minMB} onChange={e => patch("minMB", e.target.value)} />)}
                {field("Dimensione massima (MB)", <input type="number" aria-label="Dimensione massima in MB" min="0" step="0.01"
                    className={dateClass} placeholder="Es. 10" value={value.maxMB} onChange={e => patch("maxMB", e.target.value)} />)}
                {field("Ordina per", selector(sortOptions, value.sortBy, v => patch("sortBy", v)))}
                {field("Direzione", selector(directionOptions, value.sortDirection, v => patch("sortDirection", v)))}
            </div>
            {validation && <p className="mt-3 rounded-md bg-rose-950/70 p-2 text-[11px] text-rose-200" role="alert">{validation}</p>}
            <div className="mt-4 flex justify-end gap-2 border-t border-neutral-700 pt-3">
                <FDButton asMotion={false} size="xs" radius="md" variant="outline" color="dark"
                    className="!h-8 !px-2.5 !text-xs" icon={<FiRotateCcw size={12} />}
                    onClick={() => { onChange({ ...defaultAttachmentFilters }); setValidation(""); }}>Azzera</FDButton>
                <FDButton asMotion={false} size="xs" radius="md" variant="solid" color="primary"
                    className="!h-8 !px-3 !text-xs" icon={<FiCheck size={12} />} onClick={apply}>Applica filtri</FDButton>
            </div>
        </div>
    );
};
