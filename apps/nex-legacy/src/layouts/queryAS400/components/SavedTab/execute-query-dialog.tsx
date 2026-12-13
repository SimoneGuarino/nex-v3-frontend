import React, { useEffect, useMemo, useState } from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import type { QueryExecutionTarget, QueryExecutionValues } from "../../types";
import {
    QUERY_AS400_TOUR_MOCK_CUSTOMER_CODE,
    isQueryAS400TourMockQueryId,
} from "../../tour/mock-query";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Props = {
    open: boolean;
    target: QueryExecutionTarget | null;
    loading?: boolean;
    onClose: () => void;
    onConfirm: (values: QueryExecutionValues) => void;
};

type RuntimeDialogValues = Record<string, string | string[]>;

function getSingleRuntimeValue(value: RuntimeDialogValues[string]): string {
    return typeof value === "string" ? value : "";
}

function getMultiRuntimeValues(value: RuntimeDialogValues[string]): string[] {
    const source = Array.isArray(value)
        ? value
        : typeof value === "string" && value.trim()
            ? [value]
            : [];

    const seen = new Set<string>();
    const out: string[] = [];

    for (const item of source) {
        const normalized = String(item ?? "").trim();
        if (!normalized || seen.has(normalized)) continue;
        seen.add(normalized);
        out.push(normalized);
    }

    return out;
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Dialog compilazione parametri runtime prima dell'esecuzione query.
 * Gestisce validazione tipi obbligatori e trasformazione payload.
 * @returns
 */
export default function ExecuteQueryDialog({
    open,
    target,
    loading,
    onClose,
    onConfirm,
}: Props) {
    // valori inseriti dall'utente per ogni parametro runtime
    const [values, setValues] = useState<RuntimeDialogValues>({});

    // reset input quando il dialog viene chiuso
    useEffect(() => {
        if (!open) setValues({});
    }, [open]);

    /**
     * Precompila il campo testo nel flusso tour con un codice cliente demo.
     * Trigger: apertura dialog su query mock.
     */
    useEffect(() => {
        if (!open || !target) return;
        if (target.mode !== "saved" || !isQueryAS400TourMockQueryId(target.id)) return;

        const textParam = target.params.find((param) => param.type === "STRING");
        if (!textParam) return;

        setValues((prev) => ({
            ...prev,
            [textParam.key]: prev[textParam.key] ?? QUERY_AS400_TOUR_MOCK_CUSTOMER_CODE,
        }));
    }, [open, target]);

    /**
     * Validazione derivata per parametro:
     * - required non valorizzati
     * - type NUMBER non numerico
     * - type SELECT fuori opzioni consentite
     */
    const errors = useMemo(() => {
        const out: Record<string, string> = {};
        for (const p of target?.params ?? []) {
            const singleValue = getSingleRuntimeValue(values[p.key]).trim();
            const multiValues = getMultiRuntimeValues(values[p.key]);

            if (p.type === "SELECT" && p.multiOptions) {
                if (p.required && multiValues.length === 0) {
                    out[p.key] = "Campo obbligatorio";
                    continue;
                }

                if (multiValues.length > 0) {
                    const options = p.selectOptions ?? [];
                    if (multiValues.some((value) => !options.some((o) => o.value === value))) {
                        out[p.key] = "Valore non ammesso";
                    }
                }
                continue;
            }

            if (p.required && !singleValue) out[p.key] = "Campo obbligatorio";
            if (p.type === "NUMBER" && singleValue && Number.isNaN(Number(singleValue))) {
                out[p.key] = "Inserisci un numero valido";
            }
            if (p.type === "SELECT" && singleValue) {
                const options = p.selectOptions ?? [];
                if (!options.some((o) => o.value === singleValue)) {
                    out[p.key] = "Valore non ammesso";
                }
            }
        }
        return out;
    }, [target, values]);

    /**
     * Costruisce payload finale e invia conferma al parent.
     * Converte NUMBER in numero, gli opzionali vuoti in stringa vuota.
     */
    const submit = () => {
        if (!target) return;
        if (Object.keys(errors).length > 0) return;

        const payload: QueryExecutionValues = {};
        for (const p of target.params) {
            if (p.type === "SELECT" && p.multiOptions) {
                const selectedValues = getMultiRuntimeValues(values[p.key]);
                if (selectedValues.length === 0) {
                    if (!p.required) payload[p.key] = [];
                    continue;
                }

                payload[p.key] = selectedValues;
                continue;
            }

            const raw = getSingleRuntimeValue(values[p.key]).trim();
            if (!raw) {
                if (!p.required) payload[p.key] = "";
                continue;
            }
            if (p.type === "NUMBER") {
                payload[p.key] = Number(raw);
                continue;
            }
            payload[p.key] = raw;
        }
        onConfirm(payload);
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={`Compila i campi per: ${target?.titolo || (target?.mode === "adhoc" ? "Query ad-hoc" : "report")
                }`}
            confirmText={target?.mode === "adhoc" ? "Esegui query" : "Esegui report"}
            loading={loading}
            onConfirm={submit}
            color="success"
            dataTour="queriesAS400-execDialog"
            confirmDataTour="queriesAS400-execDialog-execBtn"
        >
            <div className="flex flex-col gap-3 pt-2">
                {(target?.params ?? []).map((p) => {
                    const commonLabel = `${p.label}${p.required ? " *" : ""}`;

                    if (p.type === "DATE") {
                        return (
                            <FDDate
                                key={p.key}
                                label={commonLabel}
                                value={getSingleRuntimeValue(values[p.key]) || undefined}
                                onChange={(val) =>
                                    setValues((prev) => ({
                                        ...prev,
                                        [p.key]: typeof val === "string" ? val : "",
                                    }))
                                }
                                helperText={
                                    p.dateFormat
                                        ? `Formato destinazione: ${p.dateFormat}`
                                        : undefined
                                }
                                fullWidth
                                radius="md"
                            />
                        );
                    }

                    if (p.type === "SELECT") {
                        const isMulti = Boolean(p.multiOptions);
                        const options: FDSelectOption<string>[] = (p.selectOptions ?? []).map(
                            (o) => ({
                                value: o.value,
                                label: o.label,
                            })
                        );

                        return (
                            <FDSelect
                                key={p.key}
                                label={commonLabel}
                                multiple={isMulti}
                                value={
                                    isMulti
                                        ? getMultiRuntimeValues(values[p.key])
                                        : getSingleRuntimeValue(values[p.key]) || undefined
                                }
                                options={options}
                                onChange={(value) =>
                                    setValues((prev) => ({
                                        ...prev,
                                        [p.key]: isMulti
                                            ? (Array.isArray(value)
                                                ? value.filter(
                                                    (item): item is string => typeof item === "string"
                                                )
                                                : typeof value === "string" && value.trim()
                                                    ? [value]
                                                    : [])
                                            : typeof value === "string"
                                                ? value
                                                : "",
                                    }))
                                }
                                error={errors[p.key]}
                                fullWidth
                                radius="md"
                                placeholder=""
                            />
                        );
                    }

                    return (
                        <FDInput
                            placeholder=""
                            key={p.key}
                            type={p.type === "NUMBER" ? "number" : "text"}
                            label={commonLabel}
                            value={getSingleRuntimeValue(values[p.key])}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                setValues((prev) => ({ ...prev, [p.key]: e.target.value }))
                            }
                            error={errors[p.key]}
                            fullWidth
                            radius="md"
                        />
                    );
                })}
            </div>
        </FDDialog>
    );
}
