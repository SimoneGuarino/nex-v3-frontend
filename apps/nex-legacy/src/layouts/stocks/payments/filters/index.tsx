import React from "react";
import { Skeleton } from "@mui/material";
import type { UserState } from "types/UserContext";
import { enqueueSnackbar } from "components/MessageBox";
import { searchPaymentsAgents, buildPaymentAgentOptions, type PaymentsAgentLookupRow } from "../api/agentLookup";
import { isPaymentsSessionCurrent } from "../api/session";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { icon_search } from "config/icons";
import type { UserChoose, Customer } from "../types";

/** --- Tipi --- */
// Customer è importato da ../types.ts ed è riesportato
export type { Customer };

type LoadStatus = { filters: boolean; search: boolean };

/* Helpers conversione data */
function isoToIt(iso?: string): string | null {
    if (!iso) return null;
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return null;
    return `${d}/${m}/${y}`;
}
function itToIso(it?: string | null): string | undefined {
    if (!it) return undefined;
    const [d, m, y] = it.split("/");
    if (!d || !m || !y) return undefined;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

export function FiltersPanel({
    userContext,
    canFilterByAgent,
    open,
    selectedAgent,
    setSelectedAgent,
    filtersData,
    userChoose,
    setUserChoose,
    loadStatus,
    onApply,
}: {
    userContext: UserState;
    canFilterByAgent: boolean;
    open: boolean;
    selectedAgent: { value: string; label: string } | null;
    setSelectedAgent: React.Dispatch<React.SetStateAction<{ value: string; label: string } | null>>;
    filtersData: Customer[];
    userChoose: UserChoose;
    setUserChoose: React.Dispatch<React.SetStateAction<UserChoose>>;
    loadStatus: LoadStatus;
    onApply: () => void;
}) {
    const [agentSearch, setAgentSearch] = React.useState("");
    const [agentRows, setAgentRows] = React.useState<PaymentsAgentLookupRow[]>([]);
    const [agentLoading, setAgentLoading] = React.useState(false);
    React.useEffect(() => {
        if (!open || !canFilterByAgent || agentSearch.trim().length < 2) {
            setAgentRows([]);
            setAgentLoading(false);
            return;
        }
        const controller = new AbortController();
        setAgentRows([]);
        setAgentLoading(true);
        const timer = window.setTimeout(() => {
            if (controller.signal.aborted || !isPaymentsSessionCurrent(userContext)) return;
            searchPaymentsAgents(agentSearch, controller, userContext).then(items => {
                if (!controller.signal.aborted) setAgentRows(items);
            }).catch(error => {
                if (controller.signal.aborted || error?.name === "AbortError") return;
                setAgentRows([]);
                enqueueSnackbar(error?.status === 403 ? "Ricerca agenti non autorizzata." : "Errore durante la ricerca agenti.", {
                    title: "Ricerca agenti", type: error?.status === 403 ? "warning" : "error",
                });
            }).finally(() => { if (!controller.signal.aborted) setAgentLoading(false); });
        }, 250);
        return () => { window.clearTimeout(timer); controller.abort(); };
    }, [open, canFilterByAgent, agentSearch, userContext]);
    React.useEffect(() => { if (!open) setAgentSearch(""); }, [open]);

    const handleFilterChange = React.useCallback(
        (type: "string" | "bool", from: keyof UserChoose, e: unknown) => {
            switch (type) {
                case "string": {
                    setUserChoose((prev) => ({ ...prev, [from]: (e as string) ?? null }));
                    break;
                }
                case "bool": {
                    setUserChoose((prev) => ({ ...prev, [from]: Boolean(e) }));
                    break;
                }
            }
        },
        [setUserChoose]
    );

    const agentOptions = React.useMemo(() => buildPaymentAgentOptions(
        agentRows, userChoose.acd,
        selectedAgent?.value === userChoose.acd ? selectedAgent?.label : undefined
    ), [agentRows, userChoose.acd, selectedAgent]);

    /* Opzioni CLIENTI per FDSelect (filtrate per agente se presente) */
    const clientOptions: FDSelectOption<string>[] = React.useMemo(() => {
        const selectedAgent = userChoose.acd ? String(userChoose.acd).toUpperCase() : null;
        const base = selectedAgent
            ? (filtersData || []).filter(
                (e) => String(e.CodiceAgente).trim().toUpperCase() === selectedAgent
            )
            : filtersData || [];

        return base
            .map((c) => ({
                value: c.CodiceCliente,
                label: `${c.CodiceCliente} - ${c.RagioneSociale}`,
            }))
            .sort((a, b) => a.label.toUpperCase().localeCompare(b.label.toUpperCase()));
    }, [filtersData, userChoose.acd]);

    /* Valore range per FDDate (accetta ISO), noi convertiamo da/verso dd/MM/yyyy */
    const rangeValue = React.useMemo(
        () => ({
            from: itToIso(userChoose.ird),  // ird = data inizio (DA)
            to: itToIso(userChoose.erd),    // erd = data fine (A)
        }),
        [userChoose.erd, userChoose.ird]
    );


    return (
        <div className="w-[360px] max-w-full space-y-4 p-2">
            {/* Header */}
            <div className="text-sm font-medium nex-op-text">Filtri</div>

            {/* titolo / descrizione */}
            <div className="mb-3" data-tour="payments-filters-mov">
                <p className="text-xs mb-3 nex-op-secondary">
                    Cerca gli elementi per codice di movimento, con possibilità di combinare gli altri filtri per avere una ricerca più specifica.
                </p>
                <FDInput
                    placeholder="Cerca qui un n. di movimento specifico"
                    variant="outline"
                    color="dark"
                    size="sm"
                    rightIcon={icon_search()}
                    fullWidth
                    onChange={(e) => handleFilterChange("string", "nmv", e.target.value)}
                    radius="md"
                />
            </div>

            {/* agente: capability del gruppo attivo, ricerca remota */}
            {canFilterByAgent && (
                <div className="mb-3 flex w-full flex-col gap-1" data-tour="payments-filters-comm">
                    <p className="text-xs nex-op-secondary">
                        Cerca un agente per codice, nome o cognome (almeno 2 caratteri).
                    </p>

                    <FDSelect
                        options={agentOptions}
                        value={userChoose.acd ? String(userChoose.acd).toUpperCase() : null}
                        onChange={(v) => {
                            const val = typeof v === "string" && v.trim() ? v.trim().toUpperCase() : null;
                            setSelectedAgent(agentOptions.find(option => option.value === val) ?? null);
                            setUserChoose(prev => ({
                                ...prev,
                                acd: val,
                                ccd: val === null || prevClientNoLongerMatches(val, prev.ccd, filtersData) ? null : prev.ccd,
                            }));
                        }}
                        onSearchChange={setAgentSearch}
                        loading={agentLoading}
                        searchable
                        clearable
                        placeholder="Cerca agente..."
                        virtualized={false}
                        menuMaxHeight={320}
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="sm"
                        radius="md"
                    />
                </div>
            )}

            {/* cliente -> FDSelect */}
            {!loadStatus.filters ? (
                <div className="mb-3 flex w-full flex-col gap-1" data-tour="docs-filters-cust">
                    <p className="text-xs nex-op-secondary">
                        Seleziona il cliente di interesse o lascia vuoto per selezionarli tutti
                    </p>

                    <FDSelect
                        options={clientOptions}
                        value={userChoose.ccd ?? null}
                        onChange={(v) => {
                            const val = (v as string | undefined) ?? null;
                            setUserChoose((prev) => ({ ...prev, ccd: val }));
                        }}
                        searchable
                        placeholder="Cliente"
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="sm"
                        radius="md"
                    />
                </div>
            ) : (
                <Skeleton sx={{ width: "100%", height: 100, backgroundColor: "var(--nex-color-disabled-bg)" }} />
            )}

            {/* range date (con FDDate range) */}
            <div className="mb-3 flex w-full flex-col gap-2" data-tour="docs-filters-check">
                <p className="text-xs nex-op-secondary">
                    Seleziona un range di date per vedere i pagamenti in quell’arco temporale, ad es. (12/07/2023 a Oggi)
                </p>

                <div className="flex flex-row items-center gap-2">
                    <input
                        type="checkbox"
                        className="h-5 w-5 rounded nex-fd-checkbox-input"
                        checked={Boolean(userChoose.dateRange)}
                        onChange={(e) => {
                            const enabled = e.target.checked;
                            handleFilterChange("bool", "dateRange", enabled);
                            setUserChoose((prev) => ({
                                ...prev,
                                // quando attivi il range, svuota entrambi
                                ird: enabled ? null : prev.ird,
                                erd: enabled ? null : prev.erd,
                            }));
                        }}
                    />
                    <span className="text-xs font-medium nex-op-muted">Attiva filtro date range</span>
                </div>

                {userChoose.dateRange && (
                    <div className="mt-3 flex w-full flex-col gap-2">
                        <FDDate
                            range
                            fromLabel="DA"
                            toLabel="A"
                            value={rangeValue}
                            onChange={(v) =>
                                setUserChoose((prev) => ({
                                    ...prev,
                                    ird: isoToIt(v.from) ?? null,  // ird = data inizio (DA)
                                    erd: isoToIt(v.to) ?? null,    // erd = data fine (A)
                                }))
                            }
                            fullWidth
                            size="sm"
                            variant="outline"
                            color="dark"
                            radius="md"
                        />
                    </div>
                )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
                <FDButton
                    variant="outline"
                    color="dark"
                    size="small"
                    dataTour="payments-filters-reset"
                    onClick={() => {
                        setSelectedAgent(null);
                        setUserChoose((prev) => ({
                            ...prev,
                            nmv: "",
                            acd: null,
                            ccd: null,
                            dateRange: false,
                            ird: null,
                            erd: null,
                        }));
                    }}
                >
                    Reset
                </FDButton>

                <FDButton variant="solid" color="primary" size="small" onClick={onApply} 
                disabled={loadStatus.search || loadStatus.filters}>
                    Applica filtri
                </FDButton>
            </div>
        </div>
    );
}

/* Helper: se cambio agente, ed era selezionato un cliente non appartenente a quell’agente, lo resetto (case-insensitive) */
function prevClientNoLongerMatches(
    newAgent: string | null,
    currentClient: string | null | undefined,
    allCustomers: Customer[]
) {
    if (!newAgent || !currentClient) return false;
    const agent = String(newAgent).toUpperCase();
    const client = String(currentClient);
    return !allCustomers.some(
        (c) => String(c.CodiceAgente).trim().toUpperCase() === agent && String(c.CodiceCliente) === client
    );
};