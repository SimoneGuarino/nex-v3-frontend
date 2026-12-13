import React from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { getInterviewPaymentMethods } from "./api";
import { distributorPaymentSelection, removeManualPaymentRow, type DistributorPaymentOption } from "./distributorPaymentOptions";
import type { CustomerProfileInterviewDistributor } from "./types";

export function readDistributors(value: unknown): CustomerProfileInterviewDistributor[] {
    if (!Array.isArray(value)) return [];
    return value.filter((row) => !!row && typeof row === "object" && !Array.isArray(row) && "supplierName" in row)
        .map((row) => ({
            supplierName: typeof row.supplierName === "string" ? row.supplierName : "",
            estimatedAnnualVolume: typeof row.estimatedAnnualVolume === "number" ? row.estimatedAnnualVolume : null,
            creditLimit: typeof row.creditLimit === "number" ? row.creditLimit : null,
            // Preserve values recorded by older interviews, which stored the NEX catalog code.
            paymentTerms: typeof row.paymentTerms === "string" ? row.paymentTerms
                : typeof row.paymentMethodCode === "string" ? row.paymentMethodCode : null,
        }));
}

const parseAmount = (text: string): number | null => {
    const value = text.trim();
    if (!value) return null;
    // The UI accepts decimal comma, but not thousands separators (avoid silent misinterpretation).
    const number = Number(value.replace(",", "."));
    return Number.isFinite(number) && number >= 0 ? number : null;
};

export const DistributorRowsEditor: React.FC<{
    customerCode: string;
    rows: CustomerProfileInterviewDistributor[];
    disabled: boolean;
    onChange: (rows: CustomerProfileInterviewDistributor[]) => void;
}> = ({ customerCode, rows, disabled, onChange }) => {
    const [paymentOptions, setPaymentOptions] = React.useState<DistributorPaymentOption[]>([]);
    const [paymentLoading, setPaymentLoading] = React.useState(true);
    const [paymentError, setPaymentError] = React.useState(false);
    const [paymentRetry, setPaymentRetry] = React.useState(0);
    const [manualPaymentRows, setManualPaymentRows] = React.useState<Set<number>>(() => new Set());

    React.useEffect(() => {
        const controller = new AbortController();
        setPaymentOptions([]);
        setPaymentLoading(true);
        setPaymentError(false);
        void getInterviewPaymentMethods(customerCode, controller)
            .then(({ items }) => {
                if (!Array.isArray(items) || !items.length) throw new Error("Catalogo non disponibile");
                if (!controller.signal.aborted) setPaymentOptions(items);
            })
            .catch(() => {
                if (!controller.signal.aborted) setPaymentError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setPaymentLoading(false);
            });
        return () => controller.abort();
    }, [customerCode, paymentRetry]);

    const edit = (index: number, field: keyof CustomerProfileInterviewDistributor, value: string | number | null) =>
        onChange(rows.map((row, i) => i === index ? { ...row, [field]: value } : row));
    return <div className="space-y-3" aria-label="Altri distributori">
        {paymentError && (
            <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                <span>Catalogo metodi di pagamento non disponibile. I valori esistenti sono conservati; puoi usare Altro per inserire il metodo manualmente.</span>
                <button type="button" className="font-semibold underline" onClick={() => { setPaymentError(false); setPaymentLoading(true); setPaymentRetry((value) => value + 1); }}>Riprova</button>
            </div>
        )}
        {rows.map((row, index) => {
            const payment = distributorPaymentSelection(paymentOptions, row.paymentTerms,
                manualPaymentRows.has(index), !paymentLoading && !paymentError);
            return <div key={index} className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-700 dark:bg-neutral-800/20">
                <div className="flex items-center justify-between">
                    <strong className="text-xs text-neutral-700 dark:text-neutral-200">Distributore {index + 1}</strong>
                    <button type="button" aria-label={`Rimuovi distributore ${index + 1}`} disabled={disabled} onClick={() => {
                        setManualPaymentRows((previous) => removeManualPaymentRow(previous, index));
                        onChange(rows.filter((_, i) => i !== index));
                    }} className="rounded-lg p-2 text-neutral-500 hover:text-red-600 disabled:opacity-50"><FiTrash2 /></button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <FDInput label="Nome distributore" size="sm" fullWidth value={row.supplierName} disabled={disabled} onChange={(e) => edit(index, "supplierName", e.target.value)} />
                    <FDInput label="Giro indicativo annuo (€)" type="number" size="sm" fullWidth value={row.estimatedAnnualVolume ?? ""} disabled={disabled} onChange={(e) => edit(index, "estimatedAnnualVolume", parseAmount(e.target.value))} />
                    <FDInput label="Fido accordato (€)" type="number" size="sm" fullWidth value={row.creditLimit ?? ""} disabled={disabled} onChange={(e) => edit(index, "creditLimit", parseAmount(e.target.value))} />
                    <div className="space-y-1">
                        <FDSelect
                            label="Modalità di pagamento"
                            placeholder={paymentLoading ? "Caricamento metodi…" : "Seleziona un metodo..."}
                            options={payment.options}
                            value={payment.value}
                            size="sm"
                            radius="md"
                            fullWidth
                            searchable
                            clearable
                            menuPortal
                            disabled={disabled}
                            onChange={(value) => {
                                const manual = value === payment.otherValue;
                                setManualPaymentRows((previous) => {
                                    const next = new Set(previous);
                                    if (manual) next.add(index); else next.delete(index);
                                    return next;
                                });
                                // Selecting the UI-only option does not change the saved value.
                                if (!manual) edit(index, "paymentTerms", typeof value === "string" ? value : null);
                            }}
                        />
                        {payment.manual && <FDInput
                            label="Specifica modalità di pagamento"
                            placeholder="Inserisci il metodo di pagamento..."
                            size="sm"
                            fullWidth
                            maxLength={300}
                            value={row.paymentTerms ?? ""}
                            disabled={disabled}
                            onChange={(e) => edit(index, "paymentTerms", e.target.value || null)}
                            helperText="Il valore viene salvato solo per questo distributore."
                        />}
                    </div>
                </div>
            </div>;
        })}
        <button type="button" disabled={disabled || rows.length >= 30} onClick={() => onChange([...rows, { supplierName: "", estimatedAnnualVolume: null, creditLimit: null, paymentTerms: null }])} className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-50 dark:border-sky-900 dark:bg-sky-950/20 dark:text-sky-300"><FiPlus /> Aggiungi distributore</button>
        <p className="text-[11px] text-neutral-500">Inserisci almeno il nome del distributore; giro, fido e modalità di pagamento possono essere completati successivamente. Se il metodo di pagamento non è in elenco, seleziona Altro. Importi in EUR.</p>
    </div>;
};
