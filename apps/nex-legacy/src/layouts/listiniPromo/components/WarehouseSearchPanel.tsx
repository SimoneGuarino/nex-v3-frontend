import React, { useMemo, useState } from "react";

import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";

import { enqueueSnackbar } from "components/MessageBox";

import {
    normalizeWarehouseFilterCodes,
    type WarehouseFiltersResponse,
    type WarehouseSearchFilters,
} from "../fetchdatas/promos/warehouseData";

import WarehouseCustomerSelect from "./WarehouseCustomerSelect";

import { useTour } from "tour/TourProvider";

type WarehouseSearchPanelProps = {
    loading?: boolean;

    /**
     * Opzioni dei filtri magazzino restituite dal backend.
     *
     * Arrivano da:
     * GET /products/promo/warehouse/filters
     *
     * Servono a popolare i menu Brand, Linea, Gruppo e Famiglia.
     */
    filterOptions?: WarehouseFiltersResponse["filters"] | null;

    /**
     * Opzioni listino disponibili.
     *
     * Per ora restano esterne per non accoppiare questo pannello a una logica
     * specifica di recupero listini. Se vuote, il campo listino non viene mostrato.
     */
    listinoOptions?: FDSelectOption<string>[];

    /**
     * Valori iniziali/controllati del form.
     *
     * Se il parent passa questi valori, il pannello resta sincronizzato con lo
     * stato globale della pagina (utile per badge filtri e riapertura menu).
     */
    value?: WarehouseSearchFilters;

    /**
     * Callback invocata ad ogni modifica locale del form.
     *
     * Serve al parent per mantenere memoria dei filtri impostati nello step
     * precedente, come richiesto dal requisito.
     */
    onChange?: (filters: WarehouseSearchFilters) => void;

    onSearch: (filters: WarehouseSearchFilters) => void;
    onReset?: () => void;
};

function toSelectOptions(
    options?: { code: string; description: string }[]
): FDSelectOption<string>[] {
    return (options ?? [])
        .filter((item) => item.code)
        .map((item) => ({
            value: item.code,
            label: item.description
                ? `${item.code} – ${item.description}`
                : item.code,
        }));
}

export default function WarehouseSearchPanel({
    loading = false,
    filterOptions,
    value,
    onChange,
    onSearch,
    onReset,
}: WarehouseSearchPanelProps) {
    const { productCode, description, listino, onlyAvailable, onlyOnPromo } = value ?? {};

    const brands = value?.brands ?? [];
    const lines = value?.lines ?? [];
    const groups = value?.groups ?? [];
    const families = value?.families ?? [];

    const [validationError, setValidationError] = useState<string | null>(null);

    /**
     * Trasformiamo le opzioni tecniche del backend nel formato atteso da FDSelect.
     *
     * Questa conversione resta dentro al pannello, così la index non deve sapere
     * come sono fatti i menu interni della maschera magazzino.
     */
    const brandOptions = useMemo<FDSelectOption<string>[]>(
        () => toSelectOptions(filterOptions?.brands),
        [filterOptions?.brands]
    );

    const lineaOptions = useMemo<FDSelectOption<string>[]>(
        () => toSelectOptions(filterOptions?.lines),
        [filterOptions?.lines]
    );

    const gruppoOptions = useMemo<FDSelectOption<string>[]>(
        () => toSelectOptions(filterOptions?.groups),
        [filterOptions?.groups]
    );

    const famigliaOptions = useMemo<FDSelectOption<string>[]>(
        () => toSelectOptions(filterOptions?.families),
        [filterOptions?.families]
    );

    /**
     * La ricerca è valida quando esiste almeno un filtro prodotto tra:
     * - brand
     * - linea
     * - gruppo
     * - famiglia
     * - codice prodotto
     * - descrizione prodotto
     *
     * Il listino e' un filtro aggiuntivo, ma non basta da solo.
     * Gli array vuoti non devono essere considerati filtri attivi.
     */
    const hasProductFilter = Boolean(
        brands.length > 0 ||
        lines.length > 0 ||
        groups.length > 0 ||
        families.length > 0 ||
        (productCode ?? "").trim() ||
        (description ?? "").trim()
    );

    /**
     * Costruisce il payload filtri da mandare alla index.
     *
     * La index userà questi valori per chiamare /warehouse/search.
     */
    const buildFilters = (): WarehouseSearchFilters => ({
        brands,
        lines,
        groups,
        families,
        productCode,
        description,
        customer: value?.customer ?? null,
        listino,
        onlyAvailable: onlyAvailable ?? false,
        onlyOnPromo: onlyOnPromo ?? false,
    });

    /**
     * Notifica al parent lo stato corrente del form.
     *
     * In questo modo il parent può mostrare subito badge conteggio filtri e
     * mantenere i valori anche dopo la ricerca.
     */
    const notifyChange = (next?: WarehouseSearchFilters) => {
        onChange?.(next ?? buildFilters());
    };

    const handleSearch = () => {
        if (!hasProductFilter) {
            const message =
                "Per favore inserisci almeno un parametro di ricerca per interrogare il magazzino.";
            setValidationError(message);
            enqueueSnackbar(message, {
                title: "Nessun parametro di ricerca inserito.",
                type: "warning",
            });
            return;
        }

        setValidationError(null);
        onSearch(buildFilters());
    };

    const handleReset = () => {
        setValidationError(null);
        notifyChange({
            brands: [],
            lines: [],
            groups: [],
            families: [],
            productCode: undefined,
            description: undefined,
            customer: null,
            listino: null,
            onlyAvailable: false,
            onlyOnPromo: false,
        });
        onReset?.();
    };

    React.useEffect(() => {
        if (validationError && hasProductFilter) {
            setValidationError(null);
        }
    }, [validationError, hasProductFilter]);

    //Disable interactions durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions = isOpen && activeStepSelector === '[data-tour="interroga-magazzino"]';

    return (
        <FDBox className="w-full" variant="gradient-simple" border={true} radius="md" pad="md">
            <div className="flex flex-col gap-4" data-tour="listiniPromo-interrogaMagazzino">
                <div className="flex flex-col gap-1">
                    <div className="text-lg font-semibold">Interroga magazzino</div>
                    <div className="text-sm text-neutral-500">
                        Cerca prodotti e disponibilità senza selezionare obbligatoriamente periodo promo o
                        promo.
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    <FDSelect
                        dataTour="listiniPromo-select-brand"
                        dataTourMenuScope="firstOption"
                        dataTourMenu="listiniPromo-select-brand-menu"
                        options={brandOptions}
                        value={brands}
                        multiple
                        onChange={(v) => {
                            const nextBrands = normalizeWarehouseFilterCodes(v);
                            // Ogni modifica dei brand azzera linee, gruppi e famiglie.
                            notifyChange({
                                ...buildFilters(),
                                brands: nextBrands,
                                lines: [],
                                groups: [],
                                families: [],
                            });
                        }}
                        loading={loading}
                        placeholder="Brand (uno o più)"
                        fullWidth
                        searchable
                        clearable
                        radius="md"
                        disabled={loading || lockInteractions}
                    />

                    <FDSelect
                        options={lineaOptions}
                        value={lines}
                        multiple
                        onChange={(v) => {
                            const nextLines = normalizeWarehouseFilterCodes(v);
                            // Ogni modifica delle linee azzera gruppi e famiglie.
                            notifyChange({
                                ...buildFilters(),
                                lines: nextLines,
                                groups: [],
                                families: [],
                            });
                        }}
                        loading={loading}
                        placeholder="Linea (una o più)"
                        fullWidth
                        searchable
                        clearable
                        radius="md"
                        disabled={loading || lockInteractions}
                    />

                    <FDSelect
                        options={gruppoOptions}
                        value={groups}
                        multiple
                        onChange={(v) => {
                            const nextGroups = normalizeWarehouseFilterCodes(v);
                            // Ogni modifica dei gruppi azzera le famiglie.
                            notifyChange({
                                ...buildFilters(),
                                groups: nextGroups,
                                families: [],
                            });
                        }}
                        loading={loading}
                        placeholder="Gruppo (uno o più)"
                        fullWidth
                        searchable
                        clearable
                        radius="md"
                        disabled={loading || lockInteractions}
                    />

                    <FDSelect
                        options={famigliaOptions}
                        value={families}
                        multiple
                        onChange={(v) => {
                            const nextFamilies = normalizeWarehouseFilterCodes(v);
                            notifyChange({
                                ...buildFilters(),
                                families: nextFamilies,
                            });
                        }}
                        loading={loading}
                        placeholder="Famiglia (una o più)"
                        fullWidth
                        searchable
                        clearable
                        radius="md"
                        disabled={loading || lockInteractions}
                    />

                    <FDInput
                        value={productCode}
                        onChange={(e) => {
                            const next = e.target.value;
                            notifyChange({ ...buildFilters(), productCode: next || undefined });
                        }}
                        placeholder="Codice prodotto"
                        variant="outline"
                        radius="md"
                        disabled={loading || lockInteractions}
                    />

                    <FDInput
                        value={description}
                        onChange={(e) => {
                            const next = e.target.value;
                            notifyChange({ ...buildFilters(), description: next || undefined });
                        }}
                        placeholder="Descrizione prodotto"
                        variant="outline"
                        radius="md"
                        disabled={loading || lockInteractions}
                    />
                </div>

                {!!validationError && (
                    <div className="text-sm text-red-600" role="alert" aria-live="polite">
                        {validationError}
                    </div>
                )}
                <div>
                    <WarehouseCustomerSelect
                        value={value?.customer}
                        disabled={loading || lockInteractions}
                        placeholder="Seleziona un cliente cercandolo per codice o ragione sociale"
                        onChange={(customer) => {
                            notifyChange({
                                ...buildFilters(),
                                customer,
                            });
                        }}
                    />
                </div>

                <div className="flex justify-between gap-2 items-end">
                    <div className="flex flex-col gap-2">
                        <FDBox
                            variant="gradient-simple"
                            border={false}
                            radius="md"
                            pad="none"
                            className="flex items-center gap-3 w-max"
                        >
                            <FDSwitch
                                disabled={loading || lockInteractions}
                                checked={onlyAvailable ?? false}
                                onChange={(checked) => {
                                    notifyChange({ ...buildFilters(), onlyAvailable: checked });
                                }}
                                size="md"
                                color="primary"
                                ariaLabel={
                                    onlyAvailable
                                        ? "Mostra anche i prodotti non disponibili"
                                        : "Mostra solo i prodotti disponibili"
                                }
                            />
                            <span
                                className={`text-sm font-medium ${!onlyAvailable ? "text-neutral-500" : "text-neutral-800 dark:text-neutral-200"}`}
                            >
                                Solo disponibili
                            </span>
                        </FDBox>
                        <FDBox
                            variant="gradient-simple"
                            border={false}
                            radius="md"
                            pad="none"
                            className="flex items-center gap-3 w-max"
                        >
                            <FDSwitch
                                disabled={loading || lockInteractions}
                                checked={onlyOnPromo ?? false}
                                onChange={(checked) => {
                                    notifyChange({ ...buildFilters(), onlyOnPromo: checked });
                                }}
                                size="md"
                                color="primary"
                                ariaLabel={
                                    onlyOnPromo
                                        ? "Mostra anche i prodotti non in promo"
                                        : "Mostra solo i prodotti in promo"
                                }
                            />

                            <span
                                className={`text-sm font-medium ${!onlyOnPromo ? "text-neutral-500" : "text-neutral-800 dark:text-neutral-200"}`}
                            >
                                Solo in promo
                            </span>
                        </FDBox>
                    </div>
                    <div className="flex justify-end gap-2">
                        <FDButton
                            variant="outline"
                            color="primary"
                            size="medium"
                            onClick={handleReset}
                            disabled={loading || lockInteractions}
                        >
                            Reset
                        </FDButton>

                        <FDButton
                            data-tour="listiniPromo-start-interrogazione"
                            variant="solid"
                            color="primary"
                            size="medium"
                            disabled={loading || lockInteractions || !hasProductFilter}
                            onClick={handleSearch}
                        >
                            {loading ? "Ricerca..." : "Interroga magazzino"}
                        </FDButton>
                    </div>
                </div>
            </div>
        </FDBox>
    );
}
