import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { RiResetLeftFill } from "react-icons/ri";
import { IoSearchSharp } from "react-icons/io5";
import { ShipmentCostsFilters } from "../../filters";
import {
    DEFAULT_SHIPMENT_COSTS_YEAR,
    SHIPMENT_COSTS_CARRIER_OPTIONS,
    SHIPMENT_COSTS_MONTH_OPTIONS,
    SHIPMENT_COSTS_YEAR_OPTIONS,
} from "../../constants";
import { useShipmentAgentOptions } from "../../hooks/useShipmentAgentOptions";
import { useEffect, useState } from "react";
import { getShipmentCarriersData, ShipmentCarrierOption } from "../../fetchdata/carriersData";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface FiltersMenuProps {
    hasCap: boolean;
    isReady: boolean;
    filters: ShipmentCostsFilters;
    setFilters: (
        updater: ShipmentCostsFilters | ((prev: ShipmentCostsFilters) => ShipmentCostsFilters)
    ) => void;
    onApplyFilters: () => void;
    onResetFilters: () => void;
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function FiltersMenu({
    hasCap,
    isReady,
    filters,
    setFilters,
    onApplyFilters,
    onResetFilters,
}: FiltersMenuProps) {
    // La lista contiene una voce distinta per ogni codice principale o aggiuntivo assegnato agli agenti.
    const agentOptions = useShipmentAgentOptions();
    // Le opzioni storiche restano un fallback temporaneo in caso di errore di rete.
    const [carrierOptions, setCarrierOptions] = useState<ShipmentCarrierOption[]>(
        SHIPMENT_COSTS_CARRIER_OPTIONS.map((option) => ({ ...option, configured: true }))
    );

    /**
     * Aggiorna i vettori quando cambia il periodo o lo scope commerciale.
     */
    useEffect(() => {
        const abortController = new AbortController();
        getShipmentCarriersData(filters, abortController)
            .then((options) => {
                if (Array.isArray(options)) setCarrierOptions(options);
            })
            .catch(() => {
                // Il fallback mantiene utilizzabili i filtri legacy durante errori transitori.
            });
        return () => abortController.abort();
    }, [filters]);

    return (
        <div className="min-w-[320px] flex flex-col space-y-4">
            {/* Header */}
            <div className="text-sm font-medium">Filter</div>

            <div className="flex flex-col w-full" data-tour="shipment-filters-fb">
                <span className="text-xs ml-1.5">Numero ordine</span>
                <FDInput
                    type="text"
                    radius="md"
                    size="sm"
                    color="dark"
                    placeholder="Inserisci il numero ordine..."
                    value={filters.orderNumber}
                    onChange={(event) =>
                        setFilters((prev) => ({
                            ...prev,
                            orderNumber: event.target.value,
                        }))
                    }
                />
            </div>

            <div className="flex flex-col w-full" data-tour="shipment-filters-corriere">
                <span className="text-xs ml-1.5">Corriere</span>
                <FDSelect
                    options={carrierOptions.map((option) => ({
                        value: option.value,
                        // L'etichetta rende espliciti i vettori privi di integrazione.
                        label: option.configured
                            ? option.label
                            : `${option.label} · non configurato`,
                    }))}
                    value={filters.supplier || undefined}
                    onChange={(value) =>
                        setFilters((prev) => ({
                            ...prev,
                            supplier: typeof value === "string" ? value : "",
                        }))
                    }
                    radius="md"
                    size="sm"
                    color="dark"
                    placeholder="Seleziona il corriere"
                />
            </div>

            <div className="flex flex-col w-full" data-tour="shipment-filters-periodo">
                <div className="flex w-full text-xs justify-between">
                    <span className="ml-1.5">Anno</span>
                    <span className="mr-1.5">Mese</span>
                </div>
                <div className="w-full grid grid-cols-2 gap-1">
                    <FDSelect
                        options={[...SHIPMENT_COSTS_YEAR_OPTIONS]}
                        value={filters.year}
                        onChange={(value) => {
                            const nextYear = typeof value === "string" ? value : DEFAULT_SHIPMENT_COSTS_YEAR;
                            setFilters((prev) => ({
                                ...prev,
                                year: nextYear || DEFAULT_SHIPMENT_COSTS_YEAR,
                            }));
                        }}
                        clearable={false}
                        radius="md"
                        size="sm"
                        color="dark"
                        placeholder="Seleziona l'anno"
                    />
                    <FDSelect
                        options={[...SHIPMENT_COSTS_MONTH_OPTIONS]}
                        value={filters.month || undefined}
                        onChange={(value) =>
                            setFilters((prev) => ({
                                ...prev,
                                month: typeof value === "string" ? value : "",
                            }))
                        }
                        radius="md"
                        size="sm"
                        color="dark"
                        placeholder="Seleziona il mese"
                    />
                </div>
            </div>

            {(hasCap && isReady) && (
                <div className="flex flex-col w-full">
                    {/* L'etichetta chiarisce che il valore tecnico selezionato è uno specifico codice agente. */}
                    <span className="text-xs ml-1.5">Codice agente</span>
                    <FDSelect
                        options={agentOptions}
                        value={filters.agentCode || undefined}
                        onChange={(value) =>
                            setFilters((prev) => ({
                                ...prev,
                                agentCode: typeof value === "string" ? value : "",
                            }))
                        }
                        radius="md"
                        size="sm"
                        color="dark"
                        // Il placeholder distingue la ricerca per codice dalla selezione generica di una persona.
                        placeholder="Seleziona il codice agente"
                        searchable
                    />
                </div>
            )}

            <div className="w-full flex justify-end items-center gap-1" data-tour="shipment-filters-pulsanti">
                <FDButton
                    size="small"
                    radius="md"
                    variant="outline"
                    color="dark"
                    rightIcon={RiResetLeftFill({})}
                    // Il callback azzera sia i campi sia i risultati, quindi Reset è un'azione completa e immediata.
                    onClick={onResetFilters}
                >
                    Reset
                </FDButton>

                <FDButton
                    size="small"
                    radius="md"
                    variant="solid"
                    color="primary"
                    rightIcon={IoSearchSharp({})}
                    onClick={onApplyFilters}
                >
                    Applica Filtri
                </FDButton>
            </div>
        </div>

    );
}

export default FiltersMenu;
