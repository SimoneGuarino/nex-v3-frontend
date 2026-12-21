import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiBriefcase, FiEdit3, FiInfo, FiLock, FiMail, FiPhone, FiRotateCcw, FiSave, FiUser, FiX } from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import type { RubricaEditableField, RubricaItem } from "../fetchdatas/getRubricaData";
import {
    GetRubricaEditContextAPI,
    type RubricaEditContext,
} from "../fetchdatas/getRubricaEditContext";
import {
    RubricaApiError,
    UpdateRubricaAPI,
} from "../fetchdatas/updateRubricaData";

const EDITABLE_FIELDS: RubricaEditableField[] = [
    "nome",
    "cognome",
    "interno",
    "numeroSede",
    "mobile",
    "email",
    "sede",
    "divisione",
    "bu",
    "funzione",
];

type DraftValues = Record<RubricaEditableField, string>;

type FieldDefinition = {
    field: RubricaEditableField;
    label: string;
    type?: React.HTMLInputTypeAttribute;
    placeholder?: string;
};

const SECTIONS: Array<{
    title: string;
    description: string;
    icon: React.ReactNode;
    fields: FieldDefinition[];
}> = [
    {
        title: "Contatti",
        description: "Recapiti visualizzati nella Rubrica LSD.",
        icon: <FiPhone />,
        fields: [
            { field: "interno", label: "Interno", placeholder: "Interno" },
            { field: "numeroSede", label: "Numero sede", placeholder: "Numero sede" },
            { field: "mobile", label: "Mobile", type: "tel", placeholder: "Numero mobile" },
            { field: "email", label: "Email contatto", type: "email", placeholder: "Email visualizzata in Rubrica" },
        ],
    },
    {
        title: "Organizzazione",
        description: "Informazioni organizzative informative della Rubrica.",
        icon: <FiBriefcase />,
        fields: [
            { field: "sede", label: "Sede" },
            { field: "divisione", label: "Divisione" },
            { field: "bu", label: "BU" },
            { field: "funzione", label: "Funzione" },
        ],
    },
    {
        title: "Identità Rubrica",
        description: "Nome e cognome visualizzati. L'identità tecnica dell'account non viene modificata.",
        icon: <FiUser />,
        fields: [
            { field: "nome", label: "Nome" },
            { field: "cognome", label: "Cognome" },
        ],
    },
];

function hasOwn(obj: unknown, key: string): boolean {
    return Boolean(obj) && typeof obj === "object" && Object.prototype.hasOwnProperty.call(obj, key);
}

function displayValue(value: string | null | undefined): string {
    return value ?? "";
}

function payloadValue(value: string): string | null {
    const normalized = value.trim();
    return normalized === "" ? null : normalized;
}

function initDraft(context: RubricaEditContext): DraftValues {
    return EDITABLE_FIELDS.reduce((acc, field) => {
        acc[field] = displayValue(context.effective[field]);
        return acc;
    }, {} as DraftValues);
}

interface RubricaEditDialogProps {
    open: boolean;
    item: RubricaItem | null;
    onClose: () => void;
    onSaved: (item: RubricaItem) => void;
}

export default function RubricaEditDialog({ open, item, onClose, onSaved }: RubricaEditDialogProps) {
    const [context, setContext] = useState<RubricaEditContext | null>(null);
    const [draft, setDraft] = useState<DraftValues | null>(null);
    const [resetFields, setResetFields] = useState<Set<RubricaEditableField>>(new Set());
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const saveAbortRef = useRef<AbortController | null>(null);

    const loadContext = useCallback(async () => {
        if (!open || !item?.id) return;
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setLoading(true);
        setLoadError(null);
        setContext(null);
        setDraft(null);

        try {
            const next = await GetRubricaEditContextAPI(item.id, controller);
            if (controller.signal.aborted) return;
            setContext(next);
            setDraft(initDraft(next));
            setResetFields(new Set());
        } catch (error: any) {
            if (controller.signal.aborted || error?.name === "AbortError") return;
            const message = error?.message || "Impossibile caricare i dati del contatto.";
            setLoadError(message);
            enqueueSnackbar(message, { title: "Rubrica", type: "error" });
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [item?.id, open]);

    useLayoutEffect(() => {
        setSaving(false);
        if (open) void loadContext();
        return () => {
            abortRef.current?.abort();
            saveAbortRef.current?.abort();
            saveAbortRef.current = null;
        };
    }, [open, loadContext]);

    const mutation = useMemo(() => {
        const changes: Partial<Record<RubricaEditableField, string | null>> = {};
        const resets: RubricaEditableField[] = [];
        if (!context || !draft) return { changes, resets, dirty: false };

        for (const field of EDITABLE_FIELDS) {
            if (resetFields.has(field)) {
                if (hasOwn(context.overrides, field)) resets.push(field);
                continue;
            }

            const next = payloadValue(draft[field]);
            const original = context.effective[field] ?? null;
            if (next !== original) changes[field] = next;
        }

        return {
            changes,
            resets,
            dirty: Object.keys(changes).length > 0 || resets.length > 0,
        };
    }, [context, draft, resetFields]);

    const handleChange = useCallback((field: RubricaEditableField, value: string) => {
        setDraft((prev) => prev ? { ...prev, [field]: value } : prev);
        setResetFields((prev) => {
            if (!prev.has(field)) return prev;
            const next = new Set(prev);
            next.delete(field);
            return next;
        });
    }, []);

    const handleReset = useCallback((field: RubricaEditableField) => {
        if (!context) return;

        if (resetFields.has(field)) {
            setDraft((prev) => prev ? { ...prev, [field]: displayValue(context.effective[field]) } : prev);
            setResetFields((prev) => {
                const next = new Set(prev);
                next.delete(field);
                return next;
            });
            return;
        }

        if (!hasOwn(context.overrides, field)) return;
        setDraft((prev) => prev ? { ...prev, [field]: displayValue(context.source[field]) } : prev);
        setResetFields((prev) => new Set(prev).add(field));
    }, [context, resetFields]);

    const handleSave = useCallback(async () => {
        if (!context || !item?.id || !mutation.dirty || saving || saveAbortRef.current) return;
        const controller = new AbortController();
        saveAbortRef.current = controller;
        setSaving(true);

        try {
            const result = await UpdateRubricaAPI(item.id, {
                expectedVersion: context.version,
                changes: mutation.changes,
                resetFields: mutation.resets,
            }, controller);
            if (controller.signal.aborted) return;

            onSaved(result.item);
            enqueueSnackbar(
                result.auditPersisted
                    ? "Informazioni Rubrica aggiornate correttamente."
                    : "Informazioni aggiornate; il log audit richiede verifica tecnica.",
                {
                    title: "Rubrica",
                    type: result.auditPersisted ? "success" : "warning",
                }
            );
            onClose();
        } catch (error: any) {
            if (controller.signal.aborted || error?.name === "AbortError") return;

            if (error instanceof RubricaApiError && error.status === 409) {
                enqueueSnackbar(
                    "Il contatto è cambiato mentre lo stavi modificando. Ho ricaricato i dati più recenti.",
                    { title: "Conflitto di modifica", type: "warning" }
                );
                await loadContext();
                return;
            }

            enqueueSnackbar(error?.message || "Errore durante il salvataggio.", {
                title: "Rubrica",
                type: "error",
            });
        } finally {
            if (saveAbortRef.current === controller) {
                saveAbortRef.current = null;
                if (!controller.signal.aborted) setSaving(false);
            }
        }
    }, [context, item?.id, loadContext, mutation, onClose, onSaved, saving]);

    const title = item
        ? `Modifica contatto · ${[item.nome, item.cognome].filter(Boolean).join(" ")}`
        : "Modifica contatto";

    return (
        <FDDialog
            open={open}
            onClose={saving ? () => undefined : onClose}
            title={title}
            titleIcon={<FiEdit3 className="nex-op-accent" />}
            size="3xl"
            hideActions
            disableBackdropClose={saving}
            className="w-full"
        >
            {loading && (
                <div className="flex min-h-56 items-center justify-center text-sm nex-op-muted">
                    Caricamento informazioni…
                </div>
            )}

            {!loading && loadError && (
                <div className="flex min-h-56 flex-col items-center justify-center gap-4 text-center">
                    <FiInfo className="text-2xl nex-op-danger" />
                    <p className="max-w-md text-sm nex-op-secondary">{loadError}</p>
                    <FDButton variant="outline" color="neutral" onClick={() => void loadContext()}>
                        Riprova
                    </FDButton>
                </div>
            )}

            {!loading && !loadError && context && draft && (
                <div className="space-y-6">
                    <div className="rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg p-4 text-sm nex-op-info">
                        <div className="flex gap-3">
                            <FiInfo className="mt-0.5 shrink-0" />
                            <div>
                                <p className="font-medium">Le modifiche sono override della sola Rubrica.</p>
                                <p className="mt-1 opacity-80">
                                    Username/login, codici Buyer e codici Agente restano invariati nei sistemi NEX e nei processi di importazione.
                                </p>
                            </div>
                        </div>
                    </div>

                    {SECTIONS.map((section) => (
                        <section key={section.title} className="space-y-3">
                            <div className="flex items-start gap-2">
                                <span className="mt-0.5 nex-op-muted">{section.icon}</span>
                                <div>
                                    <h3 className="text-sm font-semibold nex-op-text">{section.title}</h3>
                                    <p className="text-xs nex-op-muted">{section.description}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {section.fields.map(({ field, label, type, placeholder }) => {
                                    const persistedOverride = hasOwn(context.overrides, field);
                                    const pendingReset = resetFields.has(field);
                                    const personalized = persistedOverride && !pendingReset;
                                    const sourceLabel = displayValue(context.source[field]) || "—";

                                    return (
                                        <div key={field} className="rounded-xl border nex-op-border p-3">
                                            <FDInput
                                                fullWidth
                                                size="sm"
                                                radius="md"
                                                variant="outline"
                                                animatedLabel={false}
                                                label={label}
                                                type={type}
                                                placeholder={placeholder}
                                                value={draft[field]}
                                                disabled={saving}
                                                onChange={(event) => handleChange(field, event.target.value)}
                                            />

                                            <div className="mt-2 flex min-h-8 items-center justify-between gap-2 text-[11px]">
                                                <div className="min-w-0">
                                                    <motion.span
                                                        key={pendingReset ? "reset" : personalized ? "override" : "source"}
                                                        initial={{ opacity: 0, y: 2 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        className={
                                                            pendingReset
                                                                ? "font-medium nex-op-warning"
                                                                : personalized
                                                                    ? "font-medium nex-op-accent"
                                                                    : "nex-op-muted"
                                                        }
                                                    >
                                                        {pendingReset ? "Ripristino al salvataggio" : personalized ? "Personalizzato" : "Sistema"}
                                                    </motion.span>
                                                    {(personalized || pendingReset) && (
                                                        <p className="truncate nex-op-muted" title={sourceLabel}>
                                                            Sistema: {sourceLabel}
                                                        </p>
                                                    )}
                                                </div>

                                                {(persistedOverride || pendingReset) && (
                                                    <button
                                                        type="button"
                                                        disabled={saving}
                                                        onClick={() => handleReset(field)}
                                                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 nex-op-muted transition nex-op-hover nex-op-hover-text disabled:opacity-50"
                                                        title="Ripristina il valore proveniente dal sistema"
                                                    >
                                                        <FiRotateCcw />
                                                        {pendingReset ? "Annulla" : "Ripristina"}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ))}

                    <section className="space-y-3">
                        <div className="flex items-start gap-2">
                            <FiLock className="mt-0.5 nex-op-muted" />
                            <div>
                                <h3 className="text-sm font-semibold nex-op-text">Codici operativi</h3>
                                <p className="text-xs nex-op-muted">
                                    Buyer e Agenti sono governati dai domini operativi NEX e sono sempre in sola lettura dalla Rubrica.
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                            {([
                                ["Agente 1", context.readOnly.agente1],
                                ["Agente 2", context.readOnly.agente2],
                                ["Agente 3", context.readOnly.agente3],
                                ["Agente 4", context.readOnly.agente4],
                                ["Buyer", context.readOnly.buyer],
                            ] as Array<[string, string | null | undefined]>).map(([label, value]) => (
                                <div key={label} className="rounded-lg nex-op-panel-subtle px-3 py-2">
                                    <p className="text-[10px] uppercase tracking-wide nex-op-muted">{label}</p>
                                    <p className="mt-1 truncate text-sm font-medium nex-op-secondary">{value || "—"}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <div className="sticky bottom-0 -mx-5 -mb-4 flex items-center justify-end gap-2 border-t nex-op-border nex-op-doc-sticky px-5 py-4 backdrop-blur">
                        <FDButton variant="outline" color="neutral" onClick={onClose} disabled={saving} icon={<FiX />}>
                            Annulla
                        </FDButton>
                        <FDButton
                            variant="solid"
                            color="primary"
                            onClick={() => void handleSave()}
                            disabled={!mutation.dirty || saving}
                            loading={saving}
                            icon={<FiSave />}
                        >
                            Salva modifiche
                        </FDButton>
                    </div>
                </div>
            )}
        </FDDialog>
    );
}
