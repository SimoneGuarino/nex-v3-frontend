import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { filterTypeOptions } from "layouts/quotazioni/types/quotations";
import { useEffect, useRef, useState, type Dispatch, type FC, type ReactNode, type SetStateAction } from "react";
import { TbChevronDown } from "react-icons/tb";
import type {
    AnalyticsFilterSupport,
    AnalyticsCustomerSelection,
    AnalyticsFiltersDraft,
    AnalyticsGranularity,
} from "../../types/analytics";
import { getDefaultAnalyticsPeriodRange } from "../../utils/analytics";
import { SectionContainer, SectionHeader } from "components/UI/panels/customersPanel/components/sectionUi";

// La stessa icona indica apertura e chiusura senza introdurre asset specifici del menu Analytics.
const ChevronIcon = TbChevronDown as FC<{ size?: number; className?: string }>;

type AnalyticsFiltersDrawerProps = {
    open: boolean;
    onClose: () => void;
    filterSupport: AnalyticsFilterSupport;
    draftFilters: AnalyticsFiltersDraft;
    setDraftFilters: Dispatch<SetStateAction<AnalyticsFiltersDraft>>;
    validationMessage: string;
    agentOptions: FDSelectOption<string>[];
    buyerOptions: FDSelectOption<string>[];
    brandOptions: FDSelectOption<string>[];
    brandOptionsLoading: boolean;
    customerOptions: AnalyticsCustomerSelection[];
    customerLoading: boolean;
    anyLoading: boolean;
    onCustomerSearchChange: (query: string) => void;
    onApply: () => void;
    onReset: () => void;
};

const granularityOptions: FDSelectOption<AnalyticsGranularity>[] = [
    { value: "day", label: "Giorno (max 45 gg)" },
    { value: "week", label: "Settimana (max 180 gg)" },
    { value: "month", label: "Mese" },
];

const tipologiaOptions: FDSelectOption<string>[] = filterTypeOptions.map((value) => ({
    value,
    label: value.replaceAll("_", " "),
}));

function toStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.map((item) => String(item ?? "").trim()).filter(Boolean);
}

function renderCustomerOption(opt: FDSelectOption<AnalyticsCustomerSelection>, selected: boolean) {
    const customer = opt.value;
    return (
        <div className="flex flex-col gap-1 leading-tight">
            <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{customer.ragioneSociale || customer.codiceCliente}</span>
                <div className="flex items-center gap-2">
                    <span className={`inline-block h-2 w-2 rounded-full ${selected ? "nex-op-info-dot" : "bg-transparent"}`} />
                    <span className="rounded-full nex-op-filter-info px-2 py-[2px] text-[10px]">
                        {customer.codiceCliente}
                    </span>
                </div>
            </div>
            <div className="text-[10px] nex-op-muted">
                {customer.ragioneSociale && customer.codiceCliente
                    ? `${customer.ragioneSociale} (${customer.codiceCliente})`
                    : customer.codiceCliente}
            </div>
        </div>
    );
}

function HeaderSectionRightContent({
    count,
}: {
    count: number;
}) {
    return (
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${count > 0 ? "nex-op-pill-info" : "nex-op-pill-neutral"}`}>
            {count} attivi
        </span>
    );
}

type AnalyticsFilterAccordionProps = {
    id: string;
    title: string | ReactNode;
    description: string;
    count?: number;
    children?: ReactNode;
    onClickEvent?: () => void;
    accordionIcon?: ReactNode;
};

/**
 * Mostra un gruppo di filtri inizialmente chiuso mantenendone sempre montato il contenuto.
 * L'espansione è soltanto visuale: non modifica i filtri e non richiede nuove opzioni al backend.
 */
export function AnalyticsFilterAccordion({
    id,
    title,
    description,
    count,
    children,
    onClickEvent,
    accordionIcon,
}: AnalyticsFilterAccordionProps) {
    const [expanded, setExpanded] = useState(false);
    const triggerId = `${id}-trigger`;
    const contentId = `${id}-content`;

    return (
        <SectionContainer clickable={false} pinnedDarkMode={false}>
            <h3>
                <button
                    id={triggerId}
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left 
                    transition-colors nex-op-menu-action cursor-pointer"
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={() => {
                        setExpanded((current) => !current);
                        onClickEvent?.();
                    }}
                >
                    <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold nex-op-text">{title}</span>
                        <span className="mt-1 block text-[11px] font-normal nex-op-muted">{description}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2">
                        {count && <HeaderSectionRightContent count={count} />}
                        {accordionIcon ? accordionIcon : 
                        <ChevronIcon size={17} className={`nex-op-secondary transition-transform duration-200 ${expanded ? "rotate-180" : "rotate-0"}`} />}
                    </span>
                </button>
            </h3>
            {/* hidden esclude i controlli dalla tastiera, ma conserva istanze, selezioni e opzioni già caricate. */}
            {children && <div
                id={contentId}
                role="region"
                aria-labelledby={triggerId}
                hidden={!expanded}
                className="border-t nex-op-border p-4"
            >
                {children}
            </div>}
        </SectionContainer>
    );
}

export function AnalyticsFiltersDrawer({
    open,
    onClose,
    filterSupport,
    draftFilters,
    setDraftFilters,
    validationMessage,
    agentOptions,
    buyerOptions,
    brandOptions,
    brandOptionsLoading,
    customerOptions,
    customerLoading,
    anyLoading,
    onCustomerSearchChange,
    onApply,
    onReset,
}: AnalyticsFiltersDrawerProps) {
    const wasOpenRef = useRef(false);

    useEffect(() => {
        if (!open) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose, open]);

    useEffect(() => {
        if (open && !wasOpenRef.current && !draftFilters.from && !draftFilters.to) {
            const defaultPeriod = getDefaultAnalyticsPeriodRange();
            setDraftFilters((prev) => {
                if (prev.from || prev.to) return prev;
                return {
                    ...prev,
                    from: defaultPeriod.from,
                    to: defaultPeriod.to,
                };
            });
        }

        wasOpenRef.current = open;
    }, [draftFilters.from, draftFilters.to, open, setDraftFilters]);

    const sharedCount = 1
        + draftFilters.tipologie.length
        + (draftFilters.granularity !== "day" ? 1 : 0);
    const agentsCount = draftFilters.agentIds.length + draftFilters.customerSelections.length;
    const buyersCount = draftFilters.buyerCodes.length;

    // La larghezza resta compatta perché il componente vive dentro il menu dei filtri esistente.
    return (
        <div className="relative flex max-h-[calc(100vh-80px)] min-h-0 w-[380px] max-w-full flex-col gap-2 overflow-y-auto">
            <div className="text-sm font-medium">Filtri analytics</div>

            {/* Disclaimer: se l'utente seleziona un filtro, i prodotti ricercati saranno tra quelli che attualmente Focelda possiede nel proprio Database, 
            e non farà riferimento ai prodotti registrati nel database degli altri fornitori */}
            <div className="text-xs nex-op-filter-info nex-op-border border border-dashed p-2 rounded">
                Le statistiche mostrate nel report si basano su dati attualmente presenti nel database NEX, per applicare
                i filtri selezionati è necessario cliccare su <strong>Applica</strong>.
            </div>

            <SectionContainer clickable={false} pinnedDarkMode={false}>
                <SectionHeader
                    title="Comuni"
                    description="Periodo, raggruppamento e tipologie usate in tutto il report."
                    showDot={false}
                    pinnedDarkMode={false}
                    rightContent={
                        <HeaderSectionRightContent count={sharedCount} />
                    }
                />

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 px-4 pb-4">
                    <div className="space-y-1 md:col-span-2">
                        <span className="text-xs nex-op-text">Periodo</span>
                        <FDDate
                            range
                            value={{ from: draftFilters.from || undefined, to: draftFilters.to || undefined }}
                            onChange={(value) => setDraftFilters((prev) => ({
                                ...prev,
                                from: value.from ?? "",
                                to: value.to ?? "",
                            }))}
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                        />
                    </div>

                    <div className="space-y-1">
                        <span className="text-xs nex-op-text">Raggruppamento</span>
                        <FDSelect
                            options={granularityOptions}
                            value={draftFilters.granularity}
                            onChange={(value) => setDraftFilters((prev) => ({
                                ...prev,
                                granularity: (value as AnalyticsGranularity) ?? "day",
                            }))}
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                            menuPortal
                        />
                    </div>

                    <div className="space-y-1">
                        <span className="text-xs nex-op-text">Tipologia</span>
                        <FDSelect
                            options={tipologiaOptions}
                            value={draftFilters.tipologie}
                            onChange={(value) => setDraftFilters((prev) => ({
                                ...prev,
                                tipologie: toStringArray(value) as AnalyticsFiltersDraft["tipologie"],
                            }))}
                            multiple
                            searchable
                            clearable
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                            menuPortal
                        />
                    </div>
                </div>
            </SectionContainer>

            {(filterSupport.canFilterAgentIds || filterSupport.canFilterCustomerCodes) && (
                <AnalyticsFilterAccordion
                    id="analytics-filters-agenti"
                    title="Agenti"
                    description="Seleziona agenti e clienti da includere nel report."
                    count={agentsCount}
                >
                    <div className="space-y-3">
                        {filterSupport.canFilterAgentIds && (
                            <div className="space-y-1">
                                <span className="text-xs nex-op-text">Agenti</span>
                                <FDSelect
                                    options={agentOptions}
                                    value={draftFilters.agentIds}
                                    onChange={(value) => setDraftFilters((prev) => ({
                                        ...prev,
                                        agentIds: toStringArray(value),
                                    }))}
                                    multiple
                                    searchable
                                    clearable
                                    size="sm"
                                    variant="outline"
                                    color="dark"
                                    radius="md"
                                    fullWidth
                                    menuPortal
                                />
                            </div>
                        )}

                        {filterSupport.canFilterCustomerCodes && (
                            <div className="space-y-1">
                                <span className="text-xs nex-op-text">Clienti</span>
                                <FDSelect
                                    options={customerOptions.map((customer) => ({
                                        value: customer,
                                        label: customer.ragioneSociale
                                            ? `${customer.ragioneSociale} (${customer.codiceCliente})`
                                            : customer.codiceCliente,
                                    }))}
                                    value={draftFilters.customerSelections}
                                    onChange={(value) => setDraftFilters((prev) => ({
                                        ...prev,
                                        customerSelections: Array.isArray(value)
                                            ? (value as AnalyticsCustomerSelection[])
                                            : [],
                                    }))}
                                    multiple
                                    searchable
                                    clearable
                                    size="sm"
                                    variant="outline"
                                    color="dark"
                                    radius="md"
                                    fullWidth
                                    loading={customerLoading}
                                    onSearchChange={onCustomerSearchChange}
                                    menuMaxHeight={320}
                                    virtualized={false}
                                    menuPortal
                                    renderOption={(opt, selected) => renderCustomerOption(opt as FDSelectOption<AnalyticsCustomerSelection>, selected)}
                                    placeholder="Ragione sociale, codice, P.IVA..."
                                />
                            </div>
                        )}
                    </div>
                </AnalyticsFilterAccordion>
            )}

            {(filterSupport.canFilterBuyerCodes) && (
                <AnalyticsFilterAccordion
                    id="analytics-filters-buyer"
                    title="Buyer"
                    description="Seleziona i buyer da includere nel report."
                    count={buyersCount}
                >
                    <div className="space-y-1">
                        <span className="text-xs nex-op-text">Buyer</span>
                        <FDSelect
                            options={buyerOptions}
                            value={draftFilters.buyerCodes}
                            onChange={(value) => setDraftFilters((prev) => ({
                                ...prev,
                                buyerCodes: toStringArray(value),
                            }))}
                            multiple
                            searchable
                            clearable
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                            fullWidth
                            menuPortal
                        />
                    </div>
                </AnalyticsFilterAccordion>
            )}

            {(filterSupport.canFilterBrands) && (
                <AnalyticsFilterAccordion
                    id="analytics-filters-brand"
                    title="Brand"
                    description={filterSupport.canFilterMinRequestedRows
                        ? "Seleziona i brand e la soglia minima dei risultati da mostrare."
                        : "Seleziona i brand da includere nel report."}
                    count={draftFilters.brands.length + (filterSupport.canFilterMinRequestedRows && draftFilters.minRequestedRows && draftFilters.minRequestedRows !== "5" ? 1 : 0)}
                >
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <span className="text-xs nex-op-text">Brand</span>
                            <FDSelect
                                options={brandOptions}
                                value={draftFilters.brands}
                                onChange={(value) => setDraftFilters((prev) => ({
                                    ...prev,
                                    brands: toStringArray(value),
                                }))}
                                multiple
                                searchable
                                clearable
                                size="sm"
                                variant="outline"
                                color="dark"
                                radius="md"
                                fullWidth
                                menuPortal
                                loading={brandOptionsLoading}
                                disabled={brandOptionsLoading || brandOptions.length === 0}
                            />
                        </div>

                        {filterSupport.canFilterMinRequestedRows && (
                            <div className="space-y-1">
                                <span className="text-xs nex-op-text">Minimo righe richieste</span>
                                <FDInput
                                    type="number"
                                    size="sm"
                                    variant="outline"
                                    color="dark"
                                    radius="md"
                                    fullWidth
                                    value={draftFilters.minRequestedRows}
                                    onChange={(event) => setDraftFilters((prev) => ({
                                        ...prev,
                                        minRequestedRows: event.target.value.replace(/[^\d]/g, ""),
                                    }))}
                                    placeholder="5"
                                />
                            </div>
                        )}
                    </div>
                </AnalyticsFilterAccordion>
            )}

            {validationMessage && (
                <div className="rounded-3xl border nex-op-pill-warn px-4 py-3 text-sm">
                    {validationMessage}
                </div>
            )}

            {/* Il ripristino applica subito i valori predefiniti, mentre Applica conferma la bozza compilata. */}
            <div className="flex items-center justify-between pt-1">
                <FDButton size="small" radius="md" color="dark" variant="outline" asMotion={false} disabled={anyLoading} onClick={onReset}>
                    Reset
                </FDButton>
                <FDButton size="small" radius="md" color="primary" asMotion={false} disabled={anyLoading} onClick={onApply}>
                    Applica filtri
                </FDButton>
            </div>
        </div>
    );
}

export default AnalyticsFiltersDrawer;
