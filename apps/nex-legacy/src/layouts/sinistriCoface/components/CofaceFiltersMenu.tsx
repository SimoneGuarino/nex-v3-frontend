import React from "react";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import type { CofaceFiltersDraft } from "../types";
import {
    COFACE_DEFAULT_YEAR,
    getCofaceYearOptions,
    normalizeCofaceCompetenceYears,
} from "../utils";
import {
    buildCustomerOptions,
    buildCustomerSelectOptions,
    getCustomerCode,
    renderCustomerSelectOption,
    resolveSelectedCustomer,
    type CofaceCustomerSelectOption,
} from "../selectHelpers";
// tour system
import { useTour } from "tour/TourProvider";
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type CofaceFiltersMenuProps = {
    open: boolean;
    anchorRef: React.RefObject<HTMLButtonElement | null>;
    draftFilters: CofaceFiltersDraft;
    setDraftFilters: React.Dispatch<React.SetStateAction<CofaceFiltersDraft>>;
    customerLookupOptions: CustomerQuickDetailsDTO[];
    customerLookupLoading: boolean;
    onCustomerLookupSearch: (value: string) => void;
    onApply: () => void;
    onReset: () => void;
    onClose: () => void;
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Menu contestuale dei filtri della board pratiche.
 * Mantiene una cache cliente locale per non perdere la selezione fuori lookup.
 * @returns
 */
export function CofaceFiltersMenu({
    open,
    anchorRef,
    draftFilters,
    setDraftFilters,
    customerLookupOptions,
    customerLookupLoading,
    onCustomerLookupSearch,
    onApply,
    onReset,
    onClose,
}: CofaceFiltersMenuProps) {
    // cache locale delle anagrafiche cliente gia viste
    const customerCacheRef = React.useRef<Map<string, CustomerQuickDetailsDTO>>(new Map());

    // unione lookup + cache + selezione corrente per evitare option vuote
    const customerOptions = React.useMemo<CustomerQuickDetailsDTO[]>(() => {
        return buildCustomerOptions({
            customers: customerLookupOptions,
            selectedCode: draftFilters.customerCode,
            selectedName: draftFilters.customerCode,
            cache: customerCacheRef.current,
        });
    }, [customerLookupOptions, draftFilters.customerCode]);

    // cliente attualmente selezionato nel draft filtri
    const selectedCustomer = React.useMemo(() => {
        return resolveSelectedCustomer({
            customers: customerOptions,
            selectedCode: draftFilters.customerCode,
            selectedName: draftFilters.customerCode,
            cache: customerCacheRef.current,
        });
    }, [customerOptions, draftFilters.customerCode]);

    // conversione nel formato richiesto da FDSelect
    const customerSelectOptions = React.useMemo(
        () => buildCustomerSelectOptions(customerOptions),
        [customerOptions]
    );

    const yearOptions = React.useMemo(() => getCofaceYearOptions(), []);

    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.filtersPanel;

    return (
        <ContextMenu
            openFor={open}
            pos={anchorRef}
            onClose={onClose}
            placement="bottom-end"
            panel={
                <div className="flex w-[380px] max-w-[90vw] flex-col gap-3 p-1" data-tour="filters-panel">
                    {/* Header */}
                    <div className="text-sm font-medium">Filtri</div>

                    <div className="grid grid-cols-1 gap-2">
                        <div className="flex flex-col gap-1">
                            <span className="pl-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Anni
                            </span>
                            <FDSelect
                                options={yearOptions}
                                value={draftFilters.competenceYears}
                                onChange={(value: any) =>
                                    setDraftFilters((prev) => {
                                        const nextYears = normalizeCofaceCompetenceYears(
                                            Array.isArray(value) ? value : [],
                                            Number(prev.competenceYears.at(-1) ?? COFACE_DEFAULT_YEAR)
                                        );

                                        return {
                                            ...prev,
                                            competenceYears: nextYears,
                                        };
                                    })
                                }
                                color="dark"
                                variant="outline"
                                radius="md"
                                size="sm"
                                fullWidth
                                clearable={false}
                                multiple
                                disabled={lockInteractions}
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="pl-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Cliente
                            </span>
                            <FDSelect
                                options={customerSelectOptions as any}
                                value={selectedCustomer as any}
                                onChange={(value: any) =>
                                    setDraftFilters((prev) => ({
                                        ...prev,
                                        customerCode: getCustomerCode(value),
                                    }))
                                }
                                placeholder="Cerca per ragione sociale, P.IVA, CF o codice cliente..."
                                color="dark"
                                variant="outline"
                                radius="md"
                                size="sm"
                                fullWidth
                                disabled={lockInteractions}
                                clearable
                                searchable
                                loading={customerLookupLoading}
                                onSearchChange={onCustomerLookupSearch}
                                menuMaxHeight={320}
                                virtualized={false}
                                getOptionKey={(option: any) => (option as CofaceCustomerSelectOption).id}
                                renderOption={(option: any, selected: boolean) =>
                                    renderCustomerSelectOption(
                                        option as CofaceCustomerSelectOption,
                                        selected
                                    )
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="pl-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Agente
                            </span>
                            <FDInput
                                value={draftFilters.agentName}
                                onChange={(event) =>
                                    setDraftFilters((prev) => ({
                                        ...prev,
                                        agentName: event.target.value,
                                    }))
                                }
                                placeholder="Nome agente"
                                color="dark"
                                variant="outline"
                                radius="md"
                                size="sm"
                                fullWidth
                                disabled={lockInteractions}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                        <FDButton
                            disabled={lockInteractions}
                            variant="outline"
                            color="dark"
                            size="small"
                            onClick={() => {
                                onReset();
                                onClose();
                            }}
                        >
                            Reset
                        </FDButton>
                        <FDButton
                            disabled={lockInteractions}
                            variant="solid"
                            color="primary"
                            size="small"
                            onClick={() => {
                                onApply();
                                onClose();
                            }}
                        >
                            Applica
                        </FDButton>
                    </div>
                </div>
            }
        />
    );
}

export default CofaceFiltersMenu;