import React from "react";
import { EmptyState } from "../../components/shared/EmptyState";
import { readinessBadgeClass, readinessChecklistClass, readinessChecklistLabel } from "../../utils/status";
import type { MepaTenderReadiness } from "../../types";

/**
 * Pre-quotation readiness widget.
 *
 * Readiness is derived server-side and only rendered here. This prevents the UI
 * from duplicating business rules that decide if a tender can move to quotation.
 */
/**
 * Readiness checklist for the selected MEPA workspace.
 *
 * The card intentionally renders server-produced readiness checks instead of
 * recomputing completeness on the client. This keeps business validation rules
 * in service-ai/backend and makes the UI resilient to new checklist items.
 */
export function ReadinessCard({ readiness }: { readiness?: MepaTenderReadiness | null }) {
    if (!readiness) return <EmptyState text="Readiness operativa non ancora calcolata. Aggiorna il workspace dopo il completamento dell'analisi." />;

    const primaryActions = readiness.nextRecommendedActions?.slice(0, 3) ?? [];
    const checklist = readiness.checklist ?? [];

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-2xl border nex-op-border nex-op-panel-subtle p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.14em] nex-op-muted">Stato pre-quotazione</p>
                        <p className="mt-1 text-lg font-semibold nex-op-text">{readiness.label}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${readinessBadgeClass(readiness.status)}`}>{readiness.status}</span>
                </div>
                <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold nex-op-muted">
                        <span>Score operativo</span>
                        <span>{readiness.score}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full nex-op-progress-track">
                        <div className="h-full rounded-full nex-op-progress-active" style={{ width: `${Math.max(0, Math.min(100, readiness.score))}%` }} />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
                {checklist.map((item) => (
                    <div key={item.key} className={`rounded-2xl border p-3 ${readinessChecklistClass(item.status)}`}>
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold">{item.label}</p>
                                <p className="mt-1 text-xs leading-5 opacity-80">{item.description}</p>
                            </div>
                            <span className="shrink-0 rounded-full nex-op-panel-surface px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em]">{readinessChecklistLabel(item.status)}</span>
                        </div>
                    </div>
                ))}
            </div>

            {primaryActions.length > 0 && (
                <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] nex-op-muted">Prossime azioni</p>
                    <ul className="space-y-2 text-sm nex-op-secondary">
                        {primaryActions.map((action, index) => <li key={`${action}-${index}`}>• {action}</li>)}
                    </ul>
                </div>
            )}
        </div>
    );
}
