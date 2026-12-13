import type { FDSelectOption } from "@nex/fd-ui";
import type { Agent } from "context/GeneralDataContext";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import { safeString } from "./utils";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
/**
 * Opzione select cliente con id stabile per il rendering FE.
 */
export type CofaceCustomerSelectOption = FDSelectOption<CustomerQuickDetailsDTO> & {
    id: string;
};

/**
 * Opzione select agente con nome gia risolto per helper UI.
 */
export type CofaceAgentSelectOption = FDSelectOption<string> & {
    id: string;
    agentName: string;
};


// ——————————————————————————————————————————————————————————
// CUSTOMER HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Normalizza il valore restituito dai componenti select in una stringa semplice.
 * Accetta valori primitivi o option object.
 * @param value
 * @returns
 */
export function normalizeSelectStringValue(value: unknown): string {
    if (typeof value === "string" || typeof value === "number") return String(value).trim();
    if (value && typeof value === "object") {
        return String((value as any)?.value ?? "").trim();
    }
    return "";
}

/**
 * Costruisce un cliente minimo di fallback quando la lookup non contiene la selezione corrente.
 * @param code
 * @param name
 * @returns
 */
export function buildFallbackCustomer(
    code: string,
    name = ""
): CustomerQuickDetailsDTO {
    return {
        id: `coface-customer-${code}`,
        codiceCliente: code,
        ragioneSociale: name || code,
        partitaIVA: null,
        codiceFiscale: null,
        fido: null,
    };
}

/**
 * Compone la label leggibile del cliente per menu e tooltip.
 * @param customer
 * @returns
 */
export function buildCustomerOptionLabel(customer: CustomerQuickDetailsDTO): string {
    const code = safeString(customer.codiceCliente);
    const name = safeString(customer.ragioneSociale);
    const vat = safeString(customer.partitaIVA);
    const taxCode = safeString(customer.codiceFiscale);

    return [name || code, code && `(${code})`, vat && `(${vat})`, taxCode && `(${taxCode})`]
        .filter(Boolean)
        .join(" ");
}

/**
 * Estrae il codice cliente da qualunque valore ritornato dal select.
 * @param value
 * @returns
 */
export function getCustomerCode(value: unknown): string {
    if (!value) return "";
    if (typeof value === "string" || typeof value === "number") return String(value).trim();
    if (typeof value === "object") {
        const candidate = value as CustomerQuickDetailsDTO & { value?: CustomerQuickDetailsDTO };
        return safeString(candidate.codiceCliente ?? candidate.value?.codiceCliente);
    }
    return "";
}

/**
 * Risolve l'oggetto cliente effettivo a partire dal valore select e dalla lista disponibile.
 * @param value
 * @param customers
 * @returns
 */
export function getCustomerFromSelectValue(
    value: unknown,
    customers: CustomerQuickDetailsDTO[]
): CustomerQuickDetailsDTO | null {
    if (value && typeof value === "object" && !("value" in (value as Record<string, unknown>))) {
        const candidate = value as CustomerQuickDetailsDTO;
        if (safeString(candidate.codiceCliente)) return candidate;
    }

    const code = getCustomerCode(value);
    if (!code) return null;
    return customers.find((item) => safeString(item.codiceCliente) === code) ?? null;
}

/**
 * Unisce risultati lookup, cache locale e selezione corrente in una lista coerente.
 * @param args
 * @returns
 */
export function buildCustomerOptions(args: {
    customers: CustomerQuickDetailsDTO[];
    selectedCode?: string;
    selectedName?: string;
    cache?: Map<string, CustomerQuickDetailsDTO> | null;
}): CustomerQuickDetailsDTO[] {
    const { customers, selectedCode = "", selectedName = "", cache = null } = args;
    const map = new Map<string, CustomerQuickDetailsDTO>();

    customers.forEach((customer) => {
        const code = safeString(customer.codiceCliente);
        if (!code) return;
        cache?.set(code, customer);
        map.set(code, customer);
    });

    const normalizedSelectedCode = safeString(selectedCode);
    if (normalizedSelectedCode && !map.has(normalizedSelectedCode)) {
        map.set(
            normalizedSelectedCode,
            cache?.get(normalizedSelectedCode) ??
            buildFallbackCustomer(normalizedSelectedCode, selectedName)
        );
    }

    return Array.from(map.values());
}

/**
 * Restituisce il cliente selezionato usando prima la lista corrente e poi la cache.
 * @param args
 * @returns
 */
export function resolveSelectedCustomer(args: {
    customers: CustomerQuickDetailsDTO[];
    selectedCode?: string;
    selectedName?: string;
    cache?: Map<string, CustomerQuickDetailsDTO> | null;
}): CustomerQuickDetailsDTO | null {
    const { customers, selectedCode = "", selectedName = "", cache = null } = args;
    const normalizedSelectedCode = safeString(selectedCode);
    if (!normalizedSelectedCode) return null;

    return (
        customers.find((customer) => safeString(customer.codiceCliente) === normalizedSelectedCode) ??
        cache?.get(normalizedSelectedCode) ??
        buildFallbackCustomer(normalizedSelectedCode, selectedName)
    );
}

/**
 * Converte l'elenco clienti nel formato atteso da FDSelect.
 * @param customers
 * @returns
 */
export function buildCustomerSelectOptions(
    customers: CustomerQuickDetailsDTO[]
): CofaceCustomerSelectOption[] {
    return customers.map((customer) => ({
        id: safeString(customer.id) || safeString(customer.codiceCliente),
        value: customer,
        label: buildCustomerOptionLabel(customer),
    }));
}

/**
 * Rendering ricco delle opzioni cliente nel dropdown.
 * @param option
 * @param selected
 * @returns
 */
export function renderCustomerSelectOption(
    option: CofaceCustomerSelectOption,
    selected: boolean
) {
    const customer = option.value;
    const code = safeString(customer.codiceCliente);
    const name = safeString(customer.ragioneSociale) || code;
    const vat = safeString(customer.partitaIVA);
    const taxCode = safeString(customer.codiceFiscale);

    return (
        <div className="flex cursor-pointer flex-col gap-1 leading-tight">
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{name}</span>
                <div className="flex items-center gap-2">
                    <span
                        className={`inline-block h-2 w-2 rounded-full ${selected ? "bg-yellow-500/80" : ""
                            }`}
                    />
                    <span className="rounded-full bg-blue-500/20 px-2 py-[2px] text-[10px] text-blue-200">
                        {code}
                    </span>
                </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                {vat && <span>P.IVA {vat}</span>}
                {taxCode && <span>CF {taxCode}</span>}
            </div>
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// AGENT HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Costruisce la label sintetica del select agenti.
 * @param code
 * @param name
 * @returns
 */
function buildAgentLabel(code: string, name: string): string {
    return [code, name].filter(Boolean).join(" - ") || code;
}

/**
 * Converte gli agenti globali in opzioni ordinabili e con fallback per il dettaglio corrente.
 * @param args
 * @returns
 */
export function buildAgentLookupOptions(args: {
    agents: Agent[];
    fallback?: { code?: string | null; name?: string | null } | null;
}): CofaceAgentSelectOption[] {
    const map = new Map<string, CofaceAgentSelectOption>();

    args.agents.forEach((agent) => {
        const code = safeString(agent?.codici?.agente);
        if (!code || map.has(code)) return;

        const name = [safeString(agent?.nome), safeString(agent?.cognome)]
            .filter(Boolean)
            .join(" ")
            .trim() || safeString(agent?.username);

        map.set(code, {
            id: code,
            value: code,
            label: buildAgentLabel(code, name),
            agentName: name,
        });
    });

    const fallbackCode = safeString(args.fallback?.code);
    if (fallbackCode && !map.has(fallbackCode)) {
        const fallbackName = safeString(args.fallback?.name);
        map.set(fallbackCode, {
            id: `fallback-${fallbackCode}`,
            value: fallbackCode,
            label: buildAgentLabel(fallbackCode, fallbackName),
            agentName: fallbackName,
        });
    }

    return Array.from(map.values()).sort((left, right) =>
        left.label.localeCompare(right.label, "it", { sensitivity: "base" })
    );
}

/**
 * Risolve il nome agente dato il codice selezionato.
 * @param options
 * @param agentCode
 * @returns
 */
export function getAgentNameByCode(
    options: CofaceAgentSelectOption[],
    agentCode: unknown
): string {
    const code = normalizeSelectStringValue(agentCode);
    if (!code) return "";
    return options.find((option) => safeString(option.value) === code)?.agentName ?? "";
}

/**
 * Rendering ricco delle opzioni agente.
 * @param option
 * @param selected
 * @returns
 */
export function renderAgentSelectOption(
    option: CofaceAgentSelectOption,
    selected: boolean
) {
    const code = safeString(option.value);
    const agentName = safeString(option.agentName);
    const primaryLabel = agentName || code;
    const showCodeMetadata = Boolean(agentName && agentName !== code);

    return (
        <div className="flex cursor-pointer flex-col gap-1 leading-tight">
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{primaryLabel}</span>
                <div className="flex items-center gap-2">
                    <span
                        className={`inline-block h-2 w-2 rounded-full ${selected ? "bg-yellow-500/80" : ""
                            }`}
                    />
                    <span className="rounded-full bg-blue-500/20 px-2 py-[2px] text-[10px] text-blue-200">
                        {code}
                    </span>
                </div>
            </div>
            {showCodeMetadata && (
                <div className="flex flex-wrap gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                    <span>Codice agente {code}</span>
                </div>
            )}
        </div>
    );
}