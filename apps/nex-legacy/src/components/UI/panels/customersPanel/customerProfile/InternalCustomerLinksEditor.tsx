import React from "react";

import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

import { extractProfileApiMessage, searchInternalLinkedCustomerCandidates } from "./api";
import type {
    CustomerProfileLinkType,
    CustomerProfileLinkedCustomerRef,
} from "./types";
import { CUSTOMER_PROFILE_FIELD_HELP } from "./fieldHelp";
import { MultiSelectFieldMeta } from "./MultiSelectFieldMeta";

function customerLabel(customer: CustomerProfileLinkedCustomerRef): string {
    const code = customer.code?.trim() || "Senza codice";
    const name = customer.ragioneSociale?.trim() || "Ragione sociale non disponibile";
    const inactive = customer.attivo === false ? " · Inattivo" : "";
    return `${code} — ${name}${inactive}`;
}

function asOption(customer: CustomerProfileLinkedCustomerRef): FDSelectOption<string> {
    return { value: customer.id, label: customerLabel(customer) };
}

export const InternalCustomerLinksEditor: React.FC<{
    customerCode: string;
    linkType: CustomerProfileLinkType;
    linkedCustomerIds: string[];
    linkedCustomers: CustomerProfileLinkedCustomerRef[];
    linkTypes: Array<"SUBENTRO" | "GRUPPO">;
    disabled?: boolean;
    onChange: (value: { linkType: CustomerProfileLinkType; linkedCustomerIds: string[] }) => void;
}> = ({
    customerCode,
    linkType,
    linkedCustomerIds,
    linkedCustomers,
    linkTypes,
    disabled = false,
    onChange,
}) => {
    const [search, setSearch] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [candidates, setCandidates] = React.useState<CustomerProfileLinkedCustomerRef[]>([]);
    const [selectedCache, setSelectedCache] = React.useState<Map<string, CustomerProfileLinkedCustomerRef>>(new Map());

    React.useEffect(() => {
        setSelectedCache((previous) => {
            const next = new Map(previous);
            linkedCustomers.forEach((customer) => next.set(customer.id, customer));
            return next;
        });
    }, [linkedCustomers]);

    React.useEffect(() => {
        if (disabled || !customerCode || !linkType) {
            setCandidates([]);
            setLoading(false);
            return;
        }
        const abortController = new AbortController();
        const timeout = window.setTimeout(async () => {
            try {
                setLoading(true);
                const result = await searchInternalLinkedCustomerCandidates({
                    customerCode,
                    query: search,
                    limit: 30,
                    abortController,
                });
                setCandidates(result.items ?? []);
                setSelectedCache((previous) => {
                    const next = new Map(previous);
                    for (const customer of result.items ?? []) {
                        next.set(customer.id, customer);
                    }
                    return next;
                });
            } catch (error: any) {
                if (abortController.signal.aborted) return;
                enqueueSnackbar(
                    extractProfileApiMessage(error, "Impossibile cercare i clienti collegabili"),
                    { title: "Ops..", type: "error" }
                );
                setCandidates([]);
            } finally {
                if (!abortController.signal.aborted) setLoading(false);
            }
        }, search.trim() ? 280 : 0);

        return () => {
            window.clearTimeout(timeout);
            abortController.abort();
        };
    }, [customerCode, disabled, linkType, search]);

    const options = React.useMemo(() => {
        const byId = new Map<string, CustomerProfileLinkedCustomerRef>();
        for (const id of linkedCustomerIds) {
            const cached = selectedCache.get(id);
            if (cached) byId.set(id, cached);
        }
        for (const candidate of candidates) byId.set(candidate.id, candidate);
        return Array.from(byId.values()).map(asOption);
    }, [candidates, linkedCustomerIds, selectedCache]);

    const handleLinkTypeChange = React.useCallback((value: unknown) => {
        const nextType: CustomerProfileLinkType = value === "SUBENTRO"
            ? "SUBENTRO"
            : value === "GRUPPO"
                ? "GRUPPO"
                : null;
        if (nextType === linkType) return;
        // Changing relationship semantics must be explicit: do not silently reuse customers
        // selected for a different relationship type.
        onChange({ linkType: nextType, linkedCustomerIds: [] });
        setSearch("");
        setCandidates([]);
    }, [linkType, onChange]);

    const handleCustomersChange = React.useCallback((value: unknown) => {
        if (!linkType) {
            onChange({ linkType: null, linkedCustomerIds: [] });
            return;
        }
        const ids = Array.isArray(value)
            ? Array.from(new Set(value.map(String).filter(Boolean)))
            : typeof value === "string" && value
                ? [value]
                : [];
        onChange({ linkType, linkedCustomerIds: ids });
    }, [linkType, onChange]);

    const customerValue = linkedCustomerIds;

    return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FDSelect
                options={linkTypes.map((value) => ({
                    value,
                    label: value === "SUBENTRO" ? "Collegamenti" : "Gruppo",
                }))}
                value={linkType}
                onChange={handleLinkTypeChange}
                label="Tipo collegamento"
                helperText={CUSTOMER_PROFILE_FIELD_HELP.linkType}
                placeholder="Seleziona..."
                size="sm"
                radius="md"
                fullWidth
                clearable
                searchable={false}
                disabled={disabled}
                menuPortal
            />

            <div className="space-y-2">
                {linkType && (
                    <MultiSelectFieldMeta
                        values={linkedCustomerIds}
                        options={options}
                    />
                )}
                <FDSelect
                    options={options}
                    value={customerValue}
                    onChange={handleCustomersChange}
                    multiple={Boolean(linkType)}
                    label="Clienti collegati"
                    helperText={linkType === "SUBENTRO"
                        ? CUSTOMER_PROFILE_FIELD_HELP.linkedCustomerSubentro
                        : linkType === "GRUPPO"
                            ? CUSTOMER_PROFILE_FIELD_HELP.linkedCustomerGroup
                            : CUSTOMER_PROFILE_FIELD_HELP.linkedCustomer}
                    placeholder={linkType ? "Cerca per codice o ragione sociale..." : "Seleziona prima il tipo di collegamento"}
                    size="sm"
                    radius="md"
                    fullWidth
                    clearable
                    searchable
                    loading={loading}
                    disabled={disabled || !linkType}
                    onSearchChange={setSearch}
                    onMenuOpen={() => {
                        if (!search) setSearch("");
                    }}
                    virtualized
                    itemHeight={42}
                    menuMaxHeight={300}
                    menuPortal
                />
            </div>
        </div>
    );
};

export default InternalCustomerLinksEditor;
