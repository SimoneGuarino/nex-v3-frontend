import React from "react";
import { FiCheck, FiPlus, FiSearch, FiX } from "react-icons/fi";
import {
    createProfileVocabularyEntry,
    searchProfileVocabulary,
    type CustomerProfileVocabularyKind,
    type CustomerProfileVocabularyEntry,
} from "./vocabulary";

const keyOf = (value: string): string => value.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it")
    .replace(/[^\p{L}\p{N}]/gu, "");

export const CustomerProfileVocabularyField: React.FC<{
    customerCode: string;
    kind: CustomerProfileVocabularyKind;
    label: string;
    helperText?: string;
    values: string[];
    onChange: (values: string[]) => void;
    /** Opzionale: delega al contenitore la categoria di destinazione. */
    onSelectEntry?: (entry: CustomerProfileVocabularyEntry) => void;
    /** Già selezionati negli altri campi, da non riproporre in ricerca. */
    selectedElsewhere?: string[];
    disabled?: boolean;
}> = ({ customerCode, kind, label, helperText, values, onChange, onSelectEntry, selectedElsewhere = [], disabled = false }) => {
    const [query, setQuery] = React.useState("");
    const [items, setItems] = React.useState<CustomerProfileVocabularyEntry[]>([]);
    const [as400Available, setAs400Available] = React.useState<boolean | null>(null);
    const [focused, setFocused] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const [creating, setCreating] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const inputId = React.useId();
    const searchContainerRef = React.useRef<HTMLDivElement>(null);
    const selectedKeys = React.useMemo(() => {
        const keys = new Set<string>();
        for (const value of [...values, ...selectedElsewhere]) {
            keys.add(keyOf(value));
            // Un focus come "Philips (PED)" seleziona anche "PHILIPS" dal PRF.
            keys.add(keyOf(value.replace(/\([^)]*\)/g, " ")));
            for (const match of value.matchAll(/\(([^)]+)\)/g)) keys.add(keyOf(match[1]));
        }
        return keys;
    }, [values, selectedElsewhere]);
    const trimmedQuery = query.trim();

    React.useEffect(() => {
        if (disabled) return;
        const controller = new AbortController();
        // Non riutilizzare risultati di un cliente/kind/ricerca precedente.
        setItems([]);
        setAs400Available(null);
        const handle = window.setTimeout(() => {
            setLoading(true);
            void searchProfileVocabulary(customerCode, kind, trimmedQuery, controller)
                .then((result) => { if (!controller.signal.aborted) { setItems(result.items); setAs400Available(result.as400Available); setError(null); } })
                .catch((err) => { if (!controller.signal.aborted) setError(err?.message || "Ricerca non disponibile"); })
                .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        }, 280);
        return () => { controller.abort(); window.clearTimeout(handle); };
    }, [customerCode, kind, trimmedQuery, disabled]);

    // Chiude la tendina per click/tap esterni e quando il focus esce dal campo
    // (es. navigazione da tastiera). Non interferisce con le azioni interne.
    React.useEffect(() => {
        if (!focused || disabled) return;

        const isInsideSearch = (event: Event): boolean => {
            const container = searchContainerRef.current;
            if (!container) return false;
            return event.composedPath().includes(container)
                || (event.target instanceof Node && container.contains(event.target));
        };
        const dismissOnOutsideInteraction = (event: Event) => {
            if (!isInsideSearch(event)) setFocused(false);
        };

        document.addEventListener("pointerdown", dismissOnOutsideInteraction, true);
        document.addEventListener("focusin", dismissOnOutsideInteraction, true);
        return () => {
            document.removeEventListener("pointerdown", dismissOnOutsideInteraction, true);
            document.removeEventListener("focusin", dismissOnOutsideInteraction, true);
        };
    }, [focused, disabled]);

    const select = (item: CustomerProfileVocabularyEntry) => {
        if (disabled) return;
        if (!selectedKeys.has(item.key)) {
            try {
                if (onSelectEntry) onSelectEntry(item);
                else onChange([...values, item.label]);
            } catch (err: any) {
                setError(err?.message || "Brand non selezionabile");
                return;
            }
        }
        setQuery("");
        setFocused(false);
    };

    const register = async () => {
        if (disabled || creating || as400Available !== true || trimmedQuery.length < 2) return;
        setCreating(true);
        setError(null);
        try {
            const result = await createProfileVocabularyEntry(customerCode, kind, trimmedQuery);
            if (!selectedKeys.has(result.entry.key)) {
                if (onSelectEntry) onSelectEntry(result.entry);
                else onChange([...values, result.entry.label]);
            }
            setQuery("");
            setFocused(false);
        } catch (err: any) {
            setError(err?.message || "Impossibile registrare la voce");
        } finally { setCreating(false); }
    };

    const exactMatch = items.some((entry) => entry.key === keyOf(trimmedQuery));
    const selectable = items.filter((entry) => !selectedKeys.has(entry.key));

    return (
        <div className="min-w-0 space-y-2">
            <label htmlFor={inputId} className="block text-xs font-semibold text-neutral-800 dark:text-neutral-200">{label}</label>
            {helperText && <p className="text-[11px] leading-4 text-neutral-500 dark:text-neutral-400">{helperText}</p>}
            {values.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label={`${label}: valori selezionati`}>
                    {values.map((value, index) => (
                        <span key={`${keyOf(value)}:${index}`} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
                            <span className="truncate">{value}</span>
                            {!disabled && <button type="button" aria-label={`Rimuovi ${value}`} onClick={() => onChange(values.filter((_, i) => i !== index))} className="rounded p-0.5 hover:bg-sky-100 dark:hover:bg-sky-900"><FiX size={12}/></button>}
                        </span>
                    ))}
                </div>
            )}
            {!disabled && (
                <div
                    ref={searchContainerRef}
                    className="relative"
                    onKeyDownCapture={(event) => {
                        if (focused && event.key === "Escape") {
                            event.stopPropagation();
                            setFocused(false);
                        }
                    }}
                >
                    <div className="flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-2 dark:border-neutral-700 dark:bg-neutral-900">
                        <FiSearch className="shrink-0 text-neutral-400" aria-hidden="true"/>
                        <input
                            id={inputId} type="search" value={query} autoComplete="off"
                            onChange={(event) => { setQuery(event.target.value); setFocused(true); }}
                            onFocus={() => setFocused(true)}
                            placeholder="Cerca una voce già registrata..."
                            aria-expanded={focused} aria-controls={`${inputId}-results`}
                            className="min-w-0 w-full bg-transparent py-2 text-xs text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100"
                        />
                    </div>
                    {focused && (
                        <div id={`${inputId}-results`} className="mt-1 max-h-52 overflow-y-auto rounded-lg border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900" role="group" aria-label={`Risultati ${label}`}>
                            {loading && <p className="px-3 py-2 text-xs text-neutral-500">Ricerca in corso...</p>}
                            {!loading && selectable.map((item) => (
                                <button key={item.key} type="button" onClick={() => select(item)}
                                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs text-neutral-800 hover:bg-sky-50 focus:bg-sky-50 dark:text-neutral-100 dark:hover:bg-neutral-800">
                                    <span className="min-w-0 truncate">{item.label}</span>
                                    <span className="ml-auto flex shrink-0 items-center gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                                        {item.source === "AS400_FOCELDA" ? "Brand Focelda · AS400" : "Voce condivisa"}
                                        <FiCheck className="text-neutral-400" aria-hidden="true" />
                                    </span>
                                </button>
                            ))}
                            {!loading && !selectable.length && <p className="px-3 py-2 text-xs text-neutral-500">Nessun'altra voce disponibile</p>}
                            {!loading && as400Available === false && (
                                <p className="border-t border-amber-200 px-3 py-2 text-xs text-amber-700 dark:border-amber-900 dark:text-amber-300" role="status">
                                    Brand Focelda AS400 temporaneamente non disponibili. Registrazione nuove voci sospesa; le voci condivise restano selezionabili.
                                </p>
                            )}
                            {trimmedQuery.length >= 2 && !exactMatch && as400Available !== false && (
                                <button type="button" disabled={creating || loading || as400Available !== true} onClick={() => void register()}
                                    className="flex w-full items-center gap-2 border-t border-neutral-200 px-3 py-2 text-left text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-50 dark:border-neutral-700 dark:text-sky-400">
                                    <FiPlus aria-hidden="true"/> {creating ? "Registrazione..." : `Registra nuova voce: ${trimmedQuery}`}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
            {error && !disabled && <p className="text-[11px] text-red-600" role="alert">{error}</p>}
        </div>
    );
};
