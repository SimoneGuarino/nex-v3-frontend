import { FDButton } from "@nex/fd-ui";
import { ContextMenu, type ContextMenuCloseReason as CloseReason } from "@nex/fd-ui";
// I hook gestiscono apertura, focus e calcoli derivati; memo evita render quando la tabella carica altre righe.
import { memo, useEffect, useMemo, useRef, useState, type FC, type MouseEvent } from "react";
import { MdCheck, MdKeyboardArrowDown, MdRemove } from "react-icons/md";
import type { SupplierColumnCatalogItem } from "../../fetchdata/orphanUnmatchedData";

const MdKeyboardArrowDownIcon = MdKeyboardArrowDown as FC<{ size?: number; "aria-hidden"?: boolean | "true" | "false" }>;
// MdCheckIcon rende visibile una selezione completa senza introdurre componenti MUI.
const MdCheckIcon = MdCheck as FC<{ size?: number; "aria-hidden"?: boolean | "true" | "false" }>;
// MdRemoveIcon rappresenta lo stato parziale dell'azione Mostra tutti.
const MdRemoveIcon = MdRemove as FC<{ size?: number; "aria-hidden"?: boolean | "true" | "false" }>;

// SupplierFieldsHeaderMenuProps mantiene separati catalogo, stato e azioni controllate dalla tabella.
interface SupplierFieldsHeaderMenuProps {
    // catalog contiene soltanto supplier e metadati delle intestazioni disponibili.
    catalog: SupplierColumnCatalogItem[];
    // selectedSuppliers elenca i corrieri le cui colonne sono attualmente visibili.
    selectedSuppliers: string[];
    // loading mostra un riscontro mentre viene caricata la singola richiesta del catalogo.
    loading: boolean;
    // disabled segue il blocco generale delle interazioni della pagina Costi.
    disabled: boolean;
    // onToggle attiva o disattiva tutte le colonne di un corriere.
    onToggle: (supplier: string) => void;
    // onSelectAll abilita tutti i corrieri presenti nel periodo.
    onSelectAll: () => void;
    // onClear torna alle sole colonne operative iniziali.
    onClear: () => void;
}

// SelectionMarkProps descrive i due stati visuali della casella NEX.
interface SelectionMarkProps {
    // checked indica una selezione completa.
    checked: boolean;
    // indeterminate indica che è attiva soltanto una parte dei corrieri.
    indeterminate?: boolean;
}

// SelectionMark usa gli stessi token cromatici NEX del menu senza dipendere da librerie UI esterne.
function SelectionMark({ checked, indeterminate = false }: SelectionMarkProps) {
    // active applica lo stesso colore sia alla selezione completa sia a quella parziale.
    const active = checked || indeterminate;

    return (
        <span
            aria-hidden="true"
            className={`grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors ${
                active
                    ? "border-purple-500 bg-purple-600 text-white"
                    : "border-neutral-500 bg-transparent text-transparent"
            }`}
        >
            {indeterminate ? <MdRemoveIcon size={13} aria-hidden="true" /> : <MdCheckIcon size={13} aria-hidden="true" />}
        </span>
    );
}

// SupplierFieldsHeaderMenu mostra una voce per corriere usando esclusivamente componenti e stile NEX.
export function SupplierFieldsHeaderMenu({ catalog, selectedSuppliers, loading, disabled, onToggle, onSelectAll, onClear }: SupplierFieldsHeaderMenuProps) {
    // triggerRef permette a ContextMenu di ancorarsi al pulsante e di restituirgli il focus.
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    // panelRef individua la prima azione disponibile quando il menu viene aperto da tastiera.
    const panelRef = useRef<HTMLDivElement | null>(null);
    // focusFirstItemOnOpenRef distingue l'apertura da tastiera da quella tramite mouse.
    const focusFirstItemOnOpenRef = useRef(false);
    // open controlla esclusivamente la visibilità del menu e non modifica i dati della tabella.
    const [open, setOpen] = useState(false);

    // suppliers riduce le intestazioni a una sola voce per corriere con il relativo conteggio.
    const suppliers = useMemo(() => {
        // countBySupplier evita un elenco lungo quanto il numero totale delle colonne.
        const countBySupplier = new Map<string, number>();
        // Ogni metadato incrementa il conteggio del proprio supplier senza whitelist statiche.
        catalog.forEach((item) => countBySupplier.set(item.supplier, (countBySupplier.get(item.supplier) ?? 0) + 1));
        // L'ordine alfabetico resta stabile anche quando vengono importati nuovi corrieri.
        return [...countBySupplier.entries()].sort(([left], [right]) => left.localeCompare(right, "it-IT"));
    }, [catalog]);

    // selected rende costante il controllo delle checkbox durante la costruzione del menu.
    const selected = useMemo(() => new Set(selectedSuppliers), [selectedSuppliers]);
    // allSelected stabilisce quale azione globale deve essere mostrata.
    const allSelected = suppliers.length > 0 && suppliers.every(([supplier]) => selected.has(supplier));
    // partiallySelected alimenta lo stato accessibile mixed quando è attivo solo un sottoinsieme.
    const partiallySelected = !allSelected && suppliers.some(([supplier]) => selected.has(supplier));

    // Il focus iniziale rende il menu utilizzabile senza mouse.
    useEffect(() => {
        // Il click del mouse conserva il focus sul trigger ed evita il cambio visuale ritardato della prima riga.
        if (!open || !focusFirstItemOnOpenRef.current) return;

        // requestAnimationFrame attende che il pannello nel portal sia stato montato.
        const focusFrame = requestAnimationFrame(() => {
            // preventScroll impedisce al focus sul portal di spostare la viewport durante il posizionamento.
            panelRef.current?.querySelector<HTMLButtonElement>('button[role="menuitemcheckbox"]:not(:disabled)')?.focus({ preventScroll: true });
        });

        // Il cleanup annulla il lavoro se il menu viene richiuso immediatamente.
        return () => cancelAnimationFrame(focusFrame);
    }, [open]);

    // Un blocco delle interazioni chiude anche un menu già aperto.
    useEffect(() => {
        // setOpen viene eseguito soltanto quando il blocco è effettivamente attivo.
        if (disabled) setOpen(false);
    }, [disabled]);

    // openMenu alterna apertura e chiusura senza propagare il click alla testata del riquadro.
    const openMenu = (event: MouseEvent<HTMLButtonElement>) => {
        // stopPropagation isola il controllo dalle azioni del contenitore.
        event.stopPropagation();
        // detail vale zero per l'attivazione da tastiera: soltanto in quel caso il focus entra nel menu.
        focusFirstItemOnOpenRef.current = !open && event.detail === 0;
        // L'aggiornamento funzionale gestisce correttamente anche click ravvicinati.
        setOpen((current) => !current);
    };

    // closeMenu uniforma click esterno, ridimensionamento ed Escape gestiti da ContextMenu.
    const closeMenu = (_event?: unknown, reason?: CloseReason) => {
        // Il pannello viene chiuso per qualsiasi motivo comunicato dal componente condiviso.
        setOpen(false);
        // Escape restituisce il focus al pulsante che ha aperto il menu.
        if (reason === "escapeKeyDown") requestAnimationFrame(() => triggerRef.current?.focus());
    };

    // runGlobalAction sceglie tra selezione completa e ripristino dello stato iniziale.
    const runGlobalAction = () => {
        // Quando tutto è visibile il comando globale nasconde i campi fattura.
        if (allSelected) onClear();
        // Negli altri casi completa la selezione dei corrieri disponibili.
        else onSelectAll();
    };

    // panel viene passato al ContextMenu NEX e resta separato dal pulsante di apertura.
    const panel = (
        <div ref={panelRef} className="w-72 max-w-[calc(100vw-2rem)]" aria-label="Mostra colonne dei file corriere">
            <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={allSelected ? true : partiallySelected ? "mixed" : false}
                disabled={loading || suppliers.length === 0}
                onClick={runGlobalAction}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-[#2e2e2e] focus:bg-[#2e2e2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/70 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <SelectionMark checked={allSelected} indeterminate={partiallySelected} />
                <span className="font-medium">{allSelected ? "Nascondi tutti i corrieri" : "Mostra tutti i corrieri"}</span>
            </button>

            <div className="my-2 border-t border-[#353535]" />

            {loading ? (
                <div className="flex items-center gap-3 px-3 py-2 text-sm text-neutral-300" role="status">
                    <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-500 border-t-purple-400" />
                    <span>Caricamento corrieri…</span>
                </div>
            ) : null}

            {!loading && suppliers.length === 0 ? (
                <p className="px-3 py-2 text-sm text-neutral-400">Nessun campo fattura disponibile</p>
            ) : null}

            <div className="max-h-72 overflow-y-auto overscroll-contain">
                {suppliers.map(([supplier, fieldCount]) => {
                    // isSelected controlla sia la casella visiva sia aria-checked.
                    const isSelected = selected.has(supplier);

                    return (
                        <button
                            key={supplier}
                            type="button"
                            role="menuitemcheckbox"
                            aria-checked={isSelected}
                            onClick={() => onToggle(supplier)}
                            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-[#2e2e2e] focus:bg-[#2e2e2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/70"
                        >
                            <SelectionMark checked={isSelected} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-white">{supplier}</span>
                                <span className="block text-xs text-neutral-400">{fieldCount} colonne</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <>
            <FDButton
                ref={triggerRef}
                asMotion={false}
                type="button"
                radius="md"
                variant="outline"
                size="small"
                color="neutral"
                rightIcon={<MdKeyboardArrowDownIcon size={16} aria-hidden="true" />}
                disabled={disabled}
                onClick={openMenu}
                aria-haspopup="menu"
                aria-expanded={open}
                dataTour="shipment-supplier-fields"
            >
                Campi fattura{selected.size > 0 ? ` (${selected.size})` : ""}
            </FDButton>

            <ContextMenu
                openFor={open}
                pos={triggerRef}
                panel={panel}
                onClose={closeMenu}
                placement="bottom-end"
                offset={6}
                repositionOnScroll
                stopMouseDownPropagation
                // Il video evidenzia un flash della spring di ContextMenu: questo pannello deve apparire subito stabile.
                disableOpenAnimation
                ignoreOutsideClickSelectors={['[data-tour="shipment-supplier-fields"]', '[data-fd-select-portal="true"]']}
                aria-label="Mostra colonne dei file corriere"
            />
        </>
    );
}

// Il default memoizzato evita di ridisegnare il menu durante lo scroll quando le sue props non cambiano.
export default memo(SupplierFieldsHeaderMenu);
