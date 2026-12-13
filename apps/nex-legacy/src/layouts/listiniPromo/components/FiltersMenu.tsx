// src/layouts/listiniPromo/components/FiltersMenu.tsx
import React from "react";

import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";

import { IoCloseSharp } from "react-icons/io5";
import { ContextMenu } from "@nex/fd-ui";

import { useTour } from "tour/TourProvider";

import {
    normalizeWarehouseFilterCodes,
    type WarehouseFiltersResponse,
    type WarehouseSearchFilters,
} from "../fetchdatas/promos/warehouseData";

import WarehouseCustomerSelect from "./WarehouseCustomerSelect";

const CloseIcon = IoCloseSharp as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
/**
 * Filtro prodotto selezionato dalla ricerca mirata (AdvancedSearch).
 * Se presente, viene mostrato nel menu e può essere rimosso con la "x".
 */
type SelectedProductFilter = {
    code: string; //codice prodotto
    label: string; //label leggibile (codice + descrizione)
    codiceListino?: string; //eventuale listino associato (se disponibile)
} | null;

/**
 * Props del pannello filtri (ContextMenu) usato nella pagina ListiniPromo.
 */
type Props = {
    open: boolean;//true se il menu è aperto
    anchorRef: React.MutableRefObject<HTMLDivElement | null>; //ref elemento ancora per posizionare il menu
    onClose: () => void; //callback chiusura menu
    mode?: "promo" | "warehouse";

    // Sezione promo
    listinoOptions: FDSelectOption<string>[]; //opzioni listini disponibili per la promo corrente
    selectedListino?: string[]; //listino selezionato (shape storica array)
    onListinoChange: (value?: string[] | null) => void; //callback cambio listino (manteniamo compatibilità)
    selectedProductFilter: SelectedProductFilter; //prodotto selezionato da ricerca mirata (se presente)
    onClearProductFilter: () => void; //callback rimozione filtro prodotto
    /**
     * Applica i filtri nel dettaglio promo/listini.
     *
     * Nota UX:
     * questo pulsante riguarda i filtri del dettaglio (es. listino/prodotto),
     * non la selezione periodo/promo iniziale, che resta in TopBar.
     */
    onApplyPromoFilters?: () => void;

    // Sezione warehouse
    warehouseFilterOptions?: WarehouseFiltersResponse["filters"] | null;
    warehouseFiltersValue?: WarehouseSearchFilters;
    onWarehouseFiltersChange?: (next: WarehouseSearchFilters) => void;
    onApplyWarehouseFilters?: () => void;
    warehouseFiltersLoading?: boolean; // Opzioni di linee/gruppi/famiglie in ricalcolo.
    /**
     * Se true mostra un badge numerico "1" vicino al filtro listino.
     *
     * Questo badge indica in modo semplice che il listino e' stato
     * preimpostato automaticamente dal sistema, non scelto manualmente.
     */
    showPresetListinoBadge?: boolean;
    /** reset di tutti i filtri del pannello + refetch */
    onResetFilters: () => void; //callback reset completo filtri

    onlyAvailable: boolean; // Valore dello switch disponibilità nella modalità corrente.
    onOnlyAvailableChange: (value: boolean) => void; // Aggiorna la bozza dello switch disponibilità nella modalità corrente.

    applyLoading: boolean; // Indica che è già in corso l'applicazione dei filtri.
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Menu contestuale dei filtri per ListiniPromo:
 * - mostra (se presente) il prodotto selezionato da ricerca mirata e permette di rimuoverlo
 * - filtro listino nel contesto promo
 * - pulsante reset (reset filtri + chiusura menu)
 * @returns
 */
/**
 * Converte opzioni tecniche in opzioni FDSelect.
 *
 * Manteniamo qui la conversione per non sporcare il parent con dettagli
 * di visualizzazione dei menu.
 */
function toOptions(items?: { code: string; description: string }[]): FDSelectOption<string>[] {
    return (items ?? []).map((item) => ({
        value: item.code,
        label: item.description ? `${item.code} - ${item.description}` : item.code,
    }));
}

const FiltersMenu: React.FC<Props> = ({
    open,
    anchorRef,
    onClose,
    mode = "promo",
    listinoOptions,
    selectedListino,
    onListinoChange,
    selectedProductFilter,
    onClearProductFilter,
    onApplyPromoFilters,
    warehouseFilterOptions,
    warehouseFiltersValue,
    onWarehouseFiltersChange,
    onApplyWarehouseFilters,
    warehouseFiltersLoading = false,
    showPresetListinoBadge = false,
    onResetFilters,
    onlyAvailable,
    onOnlyAvailableChange,
    applyLoading
}) => {
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions = isOpen && activeStepSelector === '[data-tour="listiniPromo-filters-panel"]';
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

    const warehouseSelectedListino = Array.isArray(warehouseFiltersValue?.listino)
        ? warehouseFiltersValue?.listino[0]
        : warehouseFiltersValue?.listino;

    /**
     * Indica se nel pannello magazzino è presente almeno un criterio che identifica o restringe realmente i prodotti.
     */
    const hasWarehouseProductFilter = Boolean(
        (warehouseFiltersValue?.brands?.length ?? 0) > 0 ||
        (warehouseFiltersValue?.lines?.length ?? 0) > 0 ||
        (warehouseFiltersValue?.groups?.length ?? 0) > 0 ||
        (warehouseFiltersValue?.families?.length ?? 0) > 0 ||
        warehouseFiltersValue?.productCode?.trim() ||
        warehouseFiltersValue?.description?.trim()
    );

    return (
        <ContextMenu
            openFor={open}
            pos={anchorRef}
            onClose={(_e?: any, reason?: CloseReason) => {
                if (shouldIgnoreClose(reason)) return;
                onClose();
            }}
            placement="left-start"
            panel={
                <div className="w-[360px] max-w-full space-y-4" data-tour="listiniPromo-filters-panel">
                    {lockInteractions && (
                        <div
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 10,
                                pointerEvents: "auto",
                            }}
                            onClickCapture={(e) => e.stopPropagation()}
                        />
                    )}
                    {/* Header */}
                    <div className="text-sm font-medium">Filtri</div>

                    {mode === "promo" && selectedProductFilter && (
                        <div className="flex items-center justify-between text-xs mb-1">
                            <p className="opacity-80">Prodotto selezionato</p>
                            <div className="flex items-center space-x-2 max-w-[180px]">
                                <span className="truncate" title={selectedProductFilter.label}>
                                    {selectedProductFilter.label}
                                </span>
                                <FDIconButton
                                    icon={<CloseIcon size={14} />}
                                    onClick={onClearProductFilter}
                                    size="small"
                                    variant="danger"
                                />
                            </div>
                        </div>
                    )}

                    {mode === "promo" && (
                        <>
                            <div className="flex items-center justify-start gap-3 mt-1">
                                <FDSwitch
                                    disabled={lockInteractions || applyLoading}
                                    checked={onlyAvailable} // Bozza promo (promoOnlyAvailableDraft); Applica esegue la ricerca.
                                    onChange={onOnlyAvailableChange}
                                    size="md"
                                    color="primary"
                                    ariaLabel={
                                        onlyAvailable
                                            ? "Mostra anche i prodotti non disponibili"
                                            : "Mostra solo i prodotti disponibili"
                                    }
                                />
                                <span
                                    className={`text-sm font-medium ${onlyAvailable ? "text-white" : "text-neutral-500 dark:text-neutral-400"
                                        }`}
                                >
                                    Solo prodotti disponibili
                                </span>
                            </div>
                            <div className="flex flex-col w-full">
                                <div className="flex items-center gap-2 ml-2 mb-1">
                                    <p className="text-xs">Listini</p>
                                    {showPresetListinoBadge && (
                                        <span
                                            className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-semibold text-white"
                                            data-tooltip-id="ListiniPromo-tooltip"
                                            data-tooltip-content="Listino preimpostato automaticamente"
                                        >
                                            1
                                        </span>
                                    )}
                                </div>
                                <FDSelect
                                    options={listinoOptions}
                                    /**
                                     * UX fix:
                                     * nel flusso Promo/Listini usiamo un listino alla volta.
                                     * La vecchia multi-select creava confusione perché il
                                     * comportamento reale applicava di fatto il primo valore.
                                     *
                                     * Mostriamo quindi una select singola; verso il parent
                                     * manteniamo comunque la shape storica `string[]`.
                                     */
                                    value={selectedListino?.[0]}
                                    onChange={(v) => {
                                        if (typeof v === "string") {
                                            onListinoChange([v]);
                                            return;
                                        }
                                        onListinoChange(null);
                                    }}
                                    fullWidth
                                    radius="md"
                                    color="dark"
                                    clearable
                                    size="sm"
                                    placeholder={
                                        listinoOptions.length ? "Filtra per listino" : "Nessun listino disponibile"
                                    }
                                />
                            </div>
                        </>
                    )}

                    {mode === "warehouse" && (
                        <>
                            <div className="flex items-center justify-start gap-3 mt-1">
                                <FDSwitch
                                    disabled={lockInteractions || applyLoading}
                                    checked={onlyAvailable} // Valore della bozza magazzino.
                                    onChange={onOnlyAvailableChange} // Aggiorna solamente la bozza; Applica eseguirà la ricerca.
                                    size="md"
                                    color="primary"
                                    ariaLabel={
                                        onlyAvailable
                                            ? "Mostra anche i prodotti non disponibili"
                                            : "Mostra solo i prodotti disponibili"
                                    }
                                />
                                <span
                                    className={`text-sm font-medium ${onlyAvailable ? "text-white" : "text-neutral-500 dark:text-neutral-400"
                                        }`}
                                >
                                    Solo prodotti disponibili
                                </span>
                            </div>
                            <div className="flex items-center justify-start gap-3 mt-1">
                                <FDSwitch
                                    disabled={lockInteractions || applyLoading}
                                    checked={warehouseFiltersValue?.onlyOnPromo === true}
                                    onChange={(checked) => {
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            onlyOnPromo: checked,
                                        });
                                    }}
                                    size="md"
                                    color="primary"
                                    ariaLabel={
                                        warehouseFiltersValue?.onlyOnPromo
                                            ? "Mostra anche i prodotti non in promo"
                                            : "Mostra solo i prodotti in promo"
                                    }
                                />

                                <span
                                    className={`text-sm font-medium ${warehouseFiltersValue?.onlyOnPromo
                                            ? "text-white"
                                            : "text-neutral-500 dark:text-neutral-400"
                                        }`}
                                >
                                    Solo prodotti in promo
                                </span>
                            </div>
                            <div className="flex flex-col gap-3">
                                <FDSelect
                                    options={toOptions(warehouseFilterOptions?.brands)}
                                    value={warehouseFiltersValue?.brands ?? []}
                                    multiple
                                    onChange={(v) => {
                                        // Ogni modifica dei brand azzera linee, gruppi e famiglie.
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            brands: normalizeWarehouseFilterCodes(v),
                                            lines: [],
                                            groups: [],
                                            families: [],
                                        });
                                    }}
                                    placeholder="Brand (uno o più)"
                                    fullWidth
                                    searchable
                                    clearable
                                    size="sm"
                                    color="dark"
                                    radius="md"
                                />

                                <FDSelect
                                    options={toOptions(warehouseFilterOptions?.lines)}
                                    value={warehouseFiltersValue?.lines ?? []}
                                    multiple
                                    onChange={(v) => {
                                        // Ogni modifica delle linee azzera gruppi e famiglie.
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            lines: normalizeWarehouseFilterCodes(v),
                                            groups: [],
                                            families: [],
                                        });
                                    }}
                                    placeholder="Linea (una o più)"
                                    fullWidth
                                    searchable
                                    clearable
                                    size="sm"
                                    color="dark"
                                    radius="md"
                                    loading={warehouseFiltersLoading}
                                    disabled={warehouseFiltersLoading}
                                />

                                <FDSelect
                                    options={toOptions(warehouseFilterOptions?.groups)}
                                    value={warehouseFiltersValue?.groups ?? []}
                                    multiple
                                    // Ogni modifica dei gruppi azzera le famiglie.
                                    onChange={(v) => {
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            groups: normalizeWarehouseFilterCodes(v),
                                            families: [],
                                        });
                                    }}
                                    placeholder="Gruppo (uno o più)"
                                    fullWidth
                                    searchable
                                    clearable
                                    size="sm"
                                    color="dark"
                                    radius="md"
                                    loading={warehouseFiltersLoading}
                                    disabled={warehouseFiltersLoading}
                                />

                                <FDSelect
                                    options={toOptions(warehouseFilterOptions?.families)}
                                    value={warehouseFiltersValue?.families ?? []}
                                    multiple
                                    onChange={(v) =>
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            families: normalizeWarehouseFilterCodes(v),
                                        })
                                    }
                                    placeholder="Famiglia (una o più)"
                                    color="dark"
                                    fullWidth
                                    searchable
                                    clearable
                                    size="sm"
                                    radius="md"
                                    loading={warehouseFiltersLoading}
                                    disabled={warehouseFiltersLoading}
                                />

                                <FDInput
                                    value={warehouseFiltersValue?.productCode ?? ""}
                                    onChange={(e) =>
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            productCode: e.target.value || undefined,
                                        })
                                    }
                                    placeholder="Codice prodotto"
                                    color="dark"
                                    fullWidth
                                    clearable
                                    size="sm"
                                    radius="md"
                                />

                                <FDInput
                                    value={warehouseFiltersValue?.description ?? ""}
                                    onChange={(e) =>
                                        onWarehouseFiltersChange?.({
                                            ...(warehouseFiltersValue ?? {}),
                                            description: e.target.value || undefined,
                                        })
                                    }
                                    placeholder="Descrizione prodotto"
                                    color="dark"
                                    fullWidth
                                    clearable
                                    size="sm"
                                    radius="md"
                                />
                                <div className="flex flex-col gap-1">
                                    <span className="text-xs opacity-80 ml-1">Cliente</span>

                                    <WarehouseCustomerSelect
                                        value={warehouseFiltersValue?.customer}
                                        size="sm"
                                        color="dark"
                                        placeholder="Cerca per codice o ragione sociale"
                                        disabled={applyLoading}
                                        onChange={(customer) => {
                                            onWarehouseFiltersChange?.({
                                                ...(warehouseFiltersValue ?? {}),
                                                customer,
                                            });
                                        }}
                                    />
                                </div>

                                {/**
                 * Filtro Listino nel DETTAGLIO magazzino.
                 */}
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2 ml-1">
                                        <span className="text-xs opacity-80">Listino</span>
                                        {showPresetListinoBadge && (
                                            <span
                                                className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-semibold text-white"
                                                data-tooltip-id="ListiniPromo-tooltip"
                                                data-tooltip-content="Listino preimpostato automaticamente"
                                            >
                                                1
                                            </span>
                                        )}
                                    </div>
                                    <FDSelect
                                        options={listinoOptions}
                                        value={warehouseSelectedListino}
                                        onChange={(v) => {
                                            onWarehouseFiltersChange?.({
                                                ...(warehouseFiltersValue ?? {}),
                                                listino: typeof v === "string" ? v : undefined,
                                            });
                                        }}
                                        fullWidth
                                        radius="md"
                                        color="dark"
                                        clearable
                                        searchable
                                        size="sm"
                                        placeholder={
                                            listinoOptions.length
                                                ? "Seleziona il listino da visualizzare"
                                                : "03 - Default (preimpostato)"
                                        }
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    <div className="flex w-full justify-end items-center mt-1 gap-2">
                        <FDButton
                            disabled={
                                lockInteractions ||
                                applyLoading ||
                                (mode === "warehouse" && !hasWarehouseProductFilter) ||
                                (mode === "warehouse" && warehouseFiltersLoading)
                            }
                            variant="solid"
                            color="primary"
                            size="small"
                            onClick={() => {
                                if (mode === "warehouse") {
                                    onApplyWarehouseFilters?.();
                                } else if (mode === "promo") {
                                    onApplyPromoFilters?.();
                                }
                                onClose();
                            }}
                        >
                            Applica
                        </FDButton>
                        <FDButton
                            disabled={lockInteractions || applyLoading}
                            variant="outline"
                            color="dark"
                            size="small"
                            onClick={() => {
                                onResetFilters();
                                onClose();
                            }}
                        >
                            Reset
                        </FDButton>
                    </div>
                </div>
            }
        />
    );
};;

export default FiltersMenu;
