import React from "react";
import { ContextMenu } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import type { WarehouseFilterOption } from "../fetchdatas/promos/warehouseData";
import { useTour } from "tour/TourProvider";

type CsvMenuProps = {
    open: boolean;
    anchorRef: React.MutableRefObject<HTMLDivElement | null>;
    warehouses?: WarehouseFilterOption[] | null;
    selectedWarehouses?: string[];
    loading?: boolean;
    onChangeWarehouses: (values: string[]) => void;
    onDownload: () => void;
    onClose: () => void;
};

/**
 * Converte i magazzini ricevuti dal backend nel formato usato dalla FDSelect.
 *
 * La select mostra codice e descrizione, ma conserva come valore solo il codice:
 * e' il dato che le rotte CSV si aspettano nei query param.
 */
function toWarehouseOptions(items?: WarehouseFilterOption[] | null): FDSelectOption<string>[] {
    return (items ?? []).map((item) => ({
        value: item.code,
        label: item.description ? `${item.code} - ${item.description}` : item.code,
    }));
}

/**
 * Menu aperto dal pulsante "Download CSV".
 *
 * Il filtro magazzino vive qui per entrambi i flussi:
 * - Promo/Listini;
 * - Interroga magazzino.
 *
 * La selezione e' multipla e serve solo a limitare il file scaricato, senza
 * modificare i risultati gia' mostrati a video.
 */
export default function CsvMenu({
    open,
    anchorRef,
    warehouses,
    selectedWarehouses = [],
    loading = false,
    onChangeWarehouses,
    onDownload,
    onClose,
}: CsvMenuProps) {

    //lockInteraction e shouldIgnoreClose
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && activeStepSelector === '[data-tour="listiniPromo-download-warehouse"]';

    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    //funzione per ignorare la chiusura dei menu contestuali durante il tour
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!isOpen) return false;
        // se chiudo da codice (no reason) → NON bloccare
        if (!reason) return false;
        // durante il tour: ignora solo click fuori ed ESC
        return (
            reason === "backdropClick" ||
            reason === "clickAway" ||
            reason === "escapeKeyDown" ||
            reason === "itemClick"
        );
    };
    //
    return (
        <ContextMenu panelPresentation="adaptive"
            openFor={open}
            pos={anchorRef}
            onClose={(_e?: any, reason?: CloseReason) => {
                if (shouldIgnoreClose(reason)) return;
                onClose();
            }}
            placement="bottom-end"
            panel={
                <div
                    className="w-[360px] max-w-full space-y-3"
                    data-tour="listiniPromo-download-warehouse"
                >
                    <div className="flex flex-col gap-1">
                        <span className="text-sm font-medium">Download CSV</span>
                        <span className="text-xs nex-op-muted">
                            Seleziona uno o più magazzini per esportare solamente le relative colonne e calcolare il totale su di essi.
                            I prodotti non verranno filtrati. Senza selezione vengono esportati tutti i magazzini.
                        </span>
                    </div>

                    <FDSelect
                        options={toWarehouseOptions(warehouses)}
                        value={selectedWarehouses}
                        onChange={(value) => {
                            /**
                             * FDSelect in modalita' multipla restituisce un array.
                             * Ogni altro valore viene trattato come selezione vuota.
                             */
                            onChangeWarehouses(Array.isArray(value) ? value : []);
                        }}
                        placeholder="Tutti i magazzini"
                        color="dark"
                        fullWidth
                        searchable
                        clearable
                        multiple
                        size="sm"
                        radius="md"
                        disabled={lockInteractions}
                    />

                    <div className="flex justify-end gap-2">
                        <FDButton
                            disabled={lockInteractions}
                            variant="outline"
                            color="dark"
                            size="small"
                            onClick={onClose}
                        >
                            Annulla
                        </FDButton>
                        <FDButton
                            disabled={lockInteractions}
                            variant="solid"
                            color="primary"
                            size="small"
                            loading={loading}
                            onClick={onDownload}
                        >
                            Scarica CSV
                        </FDButton>
                    </div>
                </div>
            }
        />
    );
}
