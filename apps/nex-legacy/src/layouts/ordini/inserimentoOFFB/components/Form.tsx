import React, { useState, useCallback, useRef, useEffect, ChangeEvent } from 'react';
import { FDButton } from '@nex/fd-ui';
import { FDBox } from '@nex/fd-ui';
import { FDInput } from '@nex/fd-ui';
import { FDSelect, type FDSelectOption } from '@nex/fd-ui';
import { insertOrdineOFFB, isPositiveOrderInteger, type OrdineOFFB, type InsertOFFBResponse } from '../fetchdata';
// icons
import { IoAddOutline } from "react-icons/io5";

/** Struttura per la validazione di ogni campo */
interface FieldState<T> {
    value: T;
    error: boolean;
    message: string;
}

/** Stato completo del form */
interface FormState {
    tipo: FieldState<string>;
    numero: FieldState<string>;
    quantita: FieldState<string>;
    email: FieldState<string>;
    descrizione: FieldState<string>;
    note: FieldState<string>;
}

/** Opzioni per il select tipo ordine */
const tipoOptions: FDSelectOption<string>[] = [
    { value: 'OF', label: 'OF' },
    { value: 'FB', label: 'FB' },
];

/** Crea lo stato iniziale del form */
const createInitialState = (email: string): FormState => ({
    tipo: { value: 'OF', error: false, message: '' },
    numero: { value: '', error: false, message: '' },
    quantita: { value: '', error: false, message: '' },
    email: { value: email, error: false, message: '' },
    descrizione: { value: '', error: false, message: '' },
    note: { value: '', error: false, message: '' },
});

/** Funzioni di validazione per ogni campo */
const validators: Record<keyof FormState, (value: string) => { valid: boolean; message: string }> = {
    tipo: (value) => ({
        valid: ['OF', 'FB'].includes(value),
        message: 'Si può inserire solo un ordine FB o OF',
    }),
    email: (value) => {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return {
            valid: value.length > 5 && value.length < 254 && emailRegex.test(value),
            message: 'Deve essere un indirizzo mail valido',
        };
    },
    numero: (value) => ({
        valid: isPositiveOrderInteger(value),
        message: 'Deve essere un numero intero positivo (max 2147483647)',
    }),
    quantita: (value) => ({
        valid: isPositiveOrderInteger(value),
        message: 'Deve essere un numero intero positivo (max 2147483647)',
    }),
    descrizione: (value) => ({
        valid: value.trim().length > 4 && value.length <= 100,
        message: value.length > 100
            ? 'La richiesta non può superare 100 caratteri'
            : 'La richiesta deve contenere almeno 5 caratteri',
    }),
    note: (value) => ({ valid: value.length <= 4600, message: 'Le note non possono superare 4600 caratteri' }),
};

export function TesisForm({ email: userEmail, token }: { email: string; token: string }) {
    const [formState, setFormState] = useState<FormState>(() => createInitialState(userEmail));
    const [globalError, setGlobalError] = useState<string>('');
    const [outcome, setOutcome] = useState<InsertOFFBResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [reviewRequired, setReviewRequired] = useState(false);
    const inFlight = useRef<AbortController | null>(null);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; inFlight.current?.abort(); };
    }, []);

    /** Gestisce il cambio di un campo */
    const handleChange = useCallback((field: keyof FormState, value: string) => {
        if (inFlight.current) return;
        const validation = validators[field](value);
        setFormState(prev => ({
            ...prev,
            [field]: {
                value: field === 'email' ? value.toLowerCase() : value,
                error: !validation.valid,
                message: validation.valid ? '' : validation.message,
            },
        }));
        setGlobalError('');
        setOutcome(prev => prev?.kind === 'unknown' || prev?.kind === 'forbidden' || prev?.kind === 'conflict' || prev?.kind === 'auditPending' ? prev : null);
    }, []);

    /** Gestisce l'invio del form */
    const handleSubmit = useCallback(async () => {
        if (inFlight.current || reviewRequired || outcome?.kind === "forbidden") return;
        // Valida tutti i campi
        let hasErrors = false;
        const newState = { ...formState };

        for (const key of Object.keys(formState) as (keyof FormState)[]) {
            const validation = validators[key](formState[key].value);
            if (!validation.valid) {
                hasErrors = true;
                newState[key] = {
                    ...newState[key],
                    error: true,
                    message: validation.message,
                };
            }
        }

        if (hasErrors) {
            setFormState(newState);
            setGlobalError('Ci sono alcuni campi vuoti o non validi, ricontrolla per favore');
            return;
        }

        // Prepara i dati per l'invio
        const ordine: OrdineOFFB = {
            tipo: formState.tipo.value as OrdineOFFB["tipo"],
            numero: Number(formState.numero.value),
            quantita: Number(formState.quantita.value),
            email: formState.email.value,
            descrizione: formState.descrizione.value,
            note: formState.note.value,
        };

        const controller = new AbortController();
        inFlight.current = controller; // synchronous lock before the first await
        setLoading(true);
        setGlobalError('');
        setOutcome(null);
        try {
            const result = await insertOrdineOFFB(ordine, controller.signal, token);
            if (!mounted.current || controller.signal.aborted) return;
            setOutcome(result);
            if (result.kind === 'success' || result.kind === 'auditPending') {
                setFormState(createInitialState(userEmail));
            } else if (result.kind === 'unknown' || result.kind === 'conflict') {
                setReviewRequired(true);
            }
        } catch {
            if (mounted.current && !controller.signal.aborted) {
                setOutcome({ kind: "unknown", message: "Esito non confermato. Verifica la presenza dell’ordine in Tesis prima di riprovare." });
                setReviewRequired(true);
            }
        } finally {
            if (inFlight.current === controller) inFlight.current = null;
            if (mounted.current && !controller.signal.aborted) setLoading(false);
        }
    }, [formState, userEmail, token, reviewRequired, outcome]);

    return (
        <FDBox fullWidth radius="lg" pad="sm">
            <div className="w-full h-full flex flex-col gap-4">
                {/* Griglia campi principali */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-[360px] md:min-w-[500px] lg:min-w-[768px] max-w-[800px] mx-auto">
                    <div className="flex flex-col gap-1">
                        <span className="text-xs ml-1.5">
                            Tipo di Ordine <span className="nex-op-danger">*</span>
                        </span>
                        <FDSelect
                            disabled={loading}
                            radius="md"
                            size="sm"
                            options={tipoOptions}
                            value={formState.tipo.value}
                            onChange={(v) => handleChange('tipo', v as string)}
                            error={formState.tipo.error}
                            helperText={formState.tipo.message}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-xs ml-1.5">
                            Numero Ordine <span className="nex-op-danger">*</span>
                        </span>
                        <FDInput
                            disabled={loading}
                            radius="md"
                            size="sm"
                            type="text"
                            value={formState.numero.value}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => handleChange('numero', e.target.value)}
                            error={formState.numero.error}
                            helperText={formState.numero.message}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-xs ml-1.5">
                            Quantità <span className="nex-op-danger">*</span>
                        </span>
                        <FDInput
                            disabled={loading}
                            radius="md"
                            size="sm"
                            type="number"
                            value={formState.quantita.value}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => handleChange('quantita', e.target.value)}
                            error={formState.quantita.error}
                            helperText={formState.quantita.message}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-xs ml-1.5">
                            Mail apertura ticket <span className="nex-op-danger">*</span>
                        </span>
                        <FDInput
                            disabled={loading}
                            radius="md"
                            size="sm"
                            type="email"
                            value={formState.email.value}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => handleChange('email', e.target.value)}
                            error={formState.email.error}
                            helperText={formState.email.message}
                        />
                    </div>
                </div>

                {/* Textarea richiesta e note */}
                <div className="flex min-w-[360px] md:min-w-[500px] lg:min-w-[768px] max-w-[800px] mx-auto flex-col sm:flex-row gap-3 w-full">
                    <div className="w-full sm:w-[50%] flex flex-col gap-1">
                        <span className="text-xs ml-1.5">
                            Richiesta <span className="nex-op-danger">*</span>
                        </span>
                        <textarea
                            disabled={loading}
                            name="descrizione"
                            className={`border rounded-md w-full h-32 p-2 text-sm resize-none nex-op-finance-field ${formState.descrizione.error ? 'nex-op-panel-danger-border' : 'nex-op-field-border'
                                }`}
                            placeholder='Inserire il codice prodotto oppure richiesta lavorazione "assemblaggio", "installazione" ecc.. (Max 100 caratteri)'
                            value={formState.descrizione.value}
                            maxLength={100}
                            onChange={(e) => handleChange('descrizione', e.target.value)}
                        />
                        {formState.descrizione.error && (
                            <span className="text-xs nex-op-danger ml-1.5">{formState.descrizione.message}</span>
                        )}
                    </div>
                    <div className="w-full sm:w-[50%] flex flex-col gap-1">
                        <span className="text-xs ml-1.5">Note</span>
                        <textarea
                            disabled={loading}
                            maxLength={4600}
                            name="note"
                            className="border rounded-md w-full h-32 p-2 text-sm resize-none nex-op-finance-field nex-op-field-border"
                            value={formState.note.value}
                            onChange={(e) => handleChange('note', e.target.value)}
                        />
                    </div>
                </div>

                {/* Messaggi di stato */}
                {outcome && (
                    <p role={outcome.kind === 'success' ? 'status' : 'alert'} className={
                        outcome.kind === 'success' ? "nex-op-panel-success-text nex-op-panel-success-bg p-3 rounded-md text-sm text-center" :
                        outcome.kind === 'auditPending' || outcome.kind === 'unknown' || outcome.kind === 'conflict' ? "nex-op-panel-warning-bg nex-op-warning p-3 rounded-md text-sm text-center" :
                        "nex-op-danger nex-op-panel-danger-bg p-3 rounded-md text-sm text-center"
                    }>{outcome.message}</p>
                )}
                {reviewRequired && (
                    <FDButton variant="solid" color="primary" onClick={() => { setReviewRequired(false); setOutcome(null); }}>
                        Ho verificato l’esito in Tesis
                    </FDButton>
                )}
                {globalError && (
                    <p role="alert" className="nex-op-danger nex-op-panel-danger-bg p-3 rounded-md text-sm text-center">
                        ✕ {globalError}
                    </p>
                )}

                <p className="text-xs nex-op-muted text-center">
                    I campi contrassegnati con <span className="nex-op-danger">*</span> sono obbligatori.
                </p>

                {/* Bottone submit */}
                <FDButton
                    variant="solid"
                    radius="md"
                    color="primary"
                    className="w-full sm:w-min mx-auto"
                    rightIcon={IoAddOutline({})}
                    onClick={handleSubmit}
                    disabled={loading || reviewRequired || outcome?.kind === "forbidden"}
                >
                    {loading ? 'Inserimento...' : 'Inserisci'}
                </FDButton>
            </div>
        </FDBox>
    );
}

export default TesisForm;