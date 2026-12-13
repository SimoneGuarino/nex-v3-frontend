// src/layouts/queryAS400/components/save-adhoc-dialog.tsx
/**
 * SaveAdhocDialog:
 * dialog di conferma salvataggio query ad-hoc con riepilogo metadata, SQL,
 * visibilita (tags/ruoli) e numero parametri runtime.
 */
import React from "react";
import { FDDialog } from "@nex/fd-ui";
import { useSurfaceTokens } from "../../hooks/use-surface-tokens";
import type { QueryParamDef } from "../../types";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type RoleOption = { id: number; ruolo: string };

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export default function SaveAdhocDialog({
    open,
    onClose,
    onConfirm,
    loading,
    titolo,
    sql,
    descrizione,
    tags,
    params,
    rolesOptions,
}: {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    loading?: boolean;
    titolo: string;
    sql: string;
    descrizione: string;
    tags: string[];
    params: QueryParamDef[];
    rolesOptions?: RoleOption[];
}) {
    // token grafici coerenti con tema corrente
    const { borderColor, mutedText, codeBg } = useSurfaceTokens();

    /**
     * Risolve etichetta ruolo da role id, con fallback sul valore raw.
     * @param val
     * @returns
     */
    const labelForTag = (val: string) =>
        rolesOptions?.find((r) => String(r.id) === val)?.ruolo ?? val;

    /**
     * Pill visuale per tag ruolo.
     * @returns
     */
    const TagPill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
        <span
            className="inline-block h-5 leading-5 text-[11px] uppercase tracking-[0.3px] px-2 rounded-full whitespace-nowrap"
            style={{ border: `1px solid ${String(borderColor)}`, color: String(mutedText) }}
        >
            {children}
        </span>
    );

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Confermi il salvataggio?"
            confirmText="Salva"
            loading={loading}
            onConfirm={onConfirm}
            color="primary"
        >
            <div className="flex flex-col gap-2 text-sm">
                <p className="mt-2">
                    <b>Titolo:</b>{" "}
                    {titolo ? <span>{titolo}</span> : <i>(vuoto)</i>}
                </p>

                <p className="break-words whitespace-pre-wrap">
                    <b>Query:</b>{" "}
                    <code
                        className="rounded px-1"
                        style={{ background: String(codeBg) }}
                    >
                        {sql || "(vuota)"}
                    </code>
                </p>

                <p>
                    <b>Descrizione:</b>{" "}
                    {descrizione.trim() ? <span>{descrizione}</span> : <i>-</i>}
                </p>

                <p>
                    <b>Campi runtime da compilare:</b> <span>{params.length}</span>
                </p>

                <p>
                    <b>Visibilita:</b>{" "}
                    {tags.length === 0 ? (
                        <i>pubblica (tutti i ruoli)</i>
                    ) : (
                        <span>limitata ai ruoli selezionati</span>
                    )}
                </p>

                {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                            <TagPill key={t}>{`${labelForTag(t)} (${t})`}</TagPill>
                        ))}
                    </div>
                )}
            </div>
        </FDDialog>
    );
}
