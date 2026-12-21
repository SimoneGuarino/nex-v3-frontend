/**
 * descrizione: Header operativo del manager note.
 * include:     KPI rapidi, filtri locali/server-side e azioni globali.
 */
import React, { useState } from "react";
import { MdRefresh } from "react-icons/md";
import { IoAddOutline } from "react-icons/io5";
import { NOTE_SCOPE_OPTIONS, SORT_PRESET_OPTIONS } from "../constants";
import type { NotesScopeFilter, NotesSummary, SortPresetValue } from "../types";
import { MdExpandLess, MdExpandMore } from "react-icons/md";
import { FDSkeletonPresets, FDSkeletonSwitch, FDButton, FDSelect, FDInput } from "@nex/fd-ui";

type CustomerNotesHeaderProps = {
    rowsCount: number;
    total: number;
    summary: NotesSummary;
    loadingTotal: boolean;
    loadingInitial: boolean;
    loadingMore: boolean;
    searchText: string;
    sortPreset: SortPresetValue;
    scopeFilter: NotesScopeFilter;
    onSearchTextChange: (value: string) => void;
    onSortPresetChange: (value: SortPresetValue) => void;
    onScopeFilterChange: (value: NotesScopeFilter) => void;
    onRefresh: (firstLoad?: boolean) => void;
    canCreateNote: boolean;
    onOpenCreateDialog: () => void;
};

/** Header con metriche, filtri e azioni globali del manager. */
export const CustomerNotesHeader: React.FC<CustomerNotesHeaderProps> = ({
    rowsCount,
    total,
    summary,
    loadingTotal,
    loadingInitial,
    loadingMore,
    searchText,
    sortPreset,
    scopeFilter,
    onSearchTextChange,
    onSortPresetChange,
    onScopeFilterChange,
    onRefresh,
    canCreateNote,
    onOpenCreateDialog,
}) => {
    /** Controlla l'espansione della sezione filtri/metriche avanzate. */
    const [expand, setExpand] = useState(true);
    return (
        <div className="border nex-op-border nex-op-panel-translucent px-5 py-4 backdrop-blur supports-[backdrop-filter]:backdrop-blur rounded-xl">
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide nex-op-muted">
                            Note Cliente
                        </p>
                        <p className="text-sm nex-op-secondary">
                            {rowsCount} note caricate su {total || rowsCount} disponibili
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <FDButton
                            size="small"
                            radius="md"
                            variant="outline"
                            color="neutral"
                            onClick={expand ? () => setExpand(false) : () => setExpand(true)}
                            rightIcon={expand ? MdExpandLess({}) : MdExpandMore({})}
                        >
                            {expand ? "Riduci" : "Espandi"}
                        </FDButton>
                        <FDButton
                            variant="outline"
                            color="neutral"
                            rightIcon={MdRefresh({})}
                            size="small"
                            radius="md"
                            onClick={() => onRefresh(true)}
                            disabled={loadingInitial || loadingMore}
                        >
                            Aggiorna
                        </FDButton>
                        {canCreateNote && (
                            <FDButton
                                variant="solid"
                                color="primary"
                                size="small"
                                radius="md"
                                rightIcon={IoAddOutline({})}
                                onClick={onOpenCreateDialog}
                            >
                                Nuova nota
                            </FDButton>
                        )}
                    </div>
                </div>
                {expand && (
                    <>
                        <div className="grid gap-3 md:grid-cols-4">

                            <FDSkeletonSwitch
                                loading={loadingTotal}
                                skeleton={FDSkeletonPresets.fieldRow("", "full")}
                                className=""
                            >
                                <div className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 nex-op-text">
                                    <p className="text-xs uppercase tracking-wide">Totali</p>
                                    <p className="text-xl font-semibold">{summary.total}</p>
                                </div>
                            </FDSkeletonSwitch>

                            <div className="rounded-xl border nex-op-panel-danger-border nex-op-panel-danger-bg px-3 py-2 nex-op-danger">
                                <p className="text-xs uppercase tracking-wide">Amministrative</p>
                                <p className="text-xl font-semibold">{summary.ammi}</p>
                            </div>
                            <div className="rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-3 py-2 nex-op-info">
                                <p className="text-xs uppercase tracking-wide">Commerciali</p>
                                <p className="text-xl font-semibold">{summary.commerciali}</p>
                            </div>
                            <div className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 nex-op-text">
                                <p className="text-xs uppercase tracking-wide">Visualizzate</p>
                                <p className="text-xl font-semibold">{rowsCount}</p>
                            </div>
                        </div>

                        <div className="grid gap-2 lg:grid-cols-2">
                            <div className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2">
                                <label className="block text-xs font-semibold uppercase tracking-wide nex-op-secondary">
                                    Cerca nota
                                </label>
                                <FDInput
                                    type="text"
                                    color="neutral"
                                    radius="md"
                                    size="sm"
                                    value={searchText}
                                    onChange={(event) => onSearchTextChange(event.target.value)}
                                    placeholder="Cliente, testo nota, utente..."
                                    clearable
                                />
                            </div>

                            <div className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2">
                                <label className=" block text-xs font-semibold uppercase tracking-wide nex-op-secondary">
                                    Ordinamento Nota
                                </label>
                                <FDSelect
                                    options={SORT_PRESET_OPTIONS}
                                    value={sortPreset}
                                    /** Fallback difensivo su preset default in caso di valore non-stringa. */
                                    onChange={(value) =>
                                        onSortPresetChange(
                                            typeof value === "string"
                                                ? (value as SortPresetValue)
                                                : "DATA_NOTA:desc"
                                        )
                                    }
                                    size="sm"
                                    radius="md"
                                    fullWidth
                                />
                            </div>

                            <div className="rounded-xl col-span-2 border nex-op-border nex-op-panel-surface px-3 py-2">
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide nex-op-secondary">
                                    Tipologia
                                </label>
                                <div className="grid grid-cols-3 gap-1 rounded-md nex-op-panel-subtle p-1">
                                    {NOTE_SCOPE_OPTIONS.map((option) => {
                                        const isActive = scopeFilter === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                onClick={() => onScopeFilterChange(option.value)}
                                                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${isActive
                                                    ? "nex-op-panel-selected shadow-sm"
                                                    : "nex-op-secondary nex-op-hover-text"
                                                    }`}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </>
                )}



            </div>
        </div>

    );
};

export default CustomerNotesHeader;
