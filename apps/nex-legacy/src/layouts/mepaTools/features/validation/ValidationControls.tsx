import { InfoMini } from "../../components/shared/InfoMini";
import { severityClass } from "../../utils/status";
import { FDIconButton } from "@nex/fd-ui";
import * as FaIcons from "react-icons/ai";

const AiOutlineLike = FaIcons.AiOutlineLike as React.FC<{ className?: string }>;
const AiFillLike = FaIcons.AiFillLike as React.FC<{ className?: string }>;
const AiOutlineDislike = FaIcons.AiOutlineDislike as React.FC<{ className?: string }>;
const AiFillDislike = FaIcons.AiFillDislike as React.FC<{ className?: string }>;

/**
 * Compact validation card for a single AI-generated criticality.
 *
 * The card deliberately receives a loose `item` because dossier sections may be
 * produced by different agents over time. The component normalizes only the
 * fields it needs for display and delegates governance decisions to the parent
 * through `onValidate`.
 */
export function CriticalityCard({ _key, item, targetId, onValidate }: { _key: string; item: any; targetId?: string; onValidate?: (params: any) => void }) {
    const severity = String(item?.severity ?? item?.priority ?? "MEDIUM").toUpperCase();
    const id = targetId ?? String(item?.id ?? item?.key ?? item?.title ?? "criticality");

    return (
        <div key={_key} className="mb-2 rounded-2xl border nex-op-border p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{item?.title ?? "Criticità"}</p>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ${severityClass(severity)}`}>{severity}</span>
            </div>
            <p className="mt-2 text-xs leading-5 nex-op-secondary">{item?.description ?? item?.rationale ?? "Dettaglio non disponibile."}</p>
            <EvidenceHint evidenceRefs={item?.evidenceRefs} />
            <ValidationActions status={item?.validationStatus} targetType="CRITICALITY" targetId={id} onValidate={onValidate} />
        </div>
    );
}

/**
 * Compact validation card for one suggested operational action.
 *
 * Suggested actions are not automatically applied: the card exposes validate,
 * review and reject decisions so human-in-the-loop governance remains explicit.
 */
export function ActionCard({ _key, item, targetId, onValidate }: { _key: string; item: any; targetId?: string; onValidate?: (params: any) => void }) {
    const priority = String(item?.priority ?? "MEDIUM").toUpperCase();
    const id = targetId ?? String(item?.id ?? item?.key ?? item?.title ?? "action");

    return (
        <div key={_key} className="mb-2 rounded-2xl border nex-op-border p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{item?.title ?? "Azione suggerita"}</p>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ${severityClass(priority)}`}>{priority}</span>
            </div>
            <p className="mt-1 text-xs font-medium nex-op-secondary">Owner: {item?.ownerRole ?? "UFFICIO_GARE"}</p>
            <p className="mt-2 text-xs leading-5 nex-op-secondary">{item?.rationale ?? item?.description ?? "Dettaglio non disponibile."}</p>
            <ValidationActions status={item?.validationStatus} targetType="SUGGESTED_ACTION" targetId={id} onValidate={onValidate} />
        </div>
    );
}

/**
 * Small aggregate strip for human validation progress.
 *
 * It is intentionally presentation-only: totals are read from backend/read
 * model data and never recalculated here, avoiding UI/business-rule drift.
 */
export function ValidationSummary({ summary }: { summary?: { total?: number; validated?: number; corrected?: number; rejected?: number; needsReview?: number } }) {
    const total = summary?.total ?? 0;

    return (
        <div className="grid grid-cols-2 gap-2 text-xs">
            <InfoMini label="Totale" value={String(total)} />
            <InfoMini label="Validate" value={String(summary?.validated ?? 0)} />
            <InfoMini label="Corrette" value={String(summary?.corrected ?? 0)} />
            <InfoMini label="Rigettate" value={String(summary?.rejected ?? 0)} />
        </div>
    );
}

/**
 * Visual status badge for AI/human validation state.
 *
 * Unknown states fall back to a neutral style so newly introduced backend states
 * do not break rendering during progressive deployments.
 */
export function ValidationStatusBadge({ value }: { value?: string }) {
    const normalized = String(value ?? "AI_PROPOSED").toUpperCase();
    const cls = normalized === "VALIDATED" ? "nex-op-status-success" : normalized === "CORRECTED" ? "nex-op-status-info" : normalized === "REJECTED" ? "nex-op-status-danger" : "nex-op-status-neutral";

    return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${cls}`}>{normalized}</span>;
}

/**
 * Reusable action bar for human-in-the-loop validation.
 *
 * `targetType`, `targetId` and optional `sectionKey` are passed through without
 * interpretation. This makes the component reusable for criticalities, actions,
 * product rows and future AI outputs while keeping backend validation contracts
 * centralized in the controller/container.
 */
export function ValidationActions({ status, targetType, targetId, sectionKey, onValidate }: { status?: string; targetType: string; targetId: string; sectionKey?: string | null; onValidate?: (params: any) => void }) {
    if (!onValidate) return null;
    const normalized = String(status ?? "AI_PROPOSED").toUpperCase();
    const isValidated = normalized === "VALIDATED";
    const isRejected = normalized === "REJECTED";

    return (
        <div className="mt-3 flex flex-wrap">
            <FDIconButton
                variant="text"
                dataTooltipId='general-mepa-ai-tooltip'
                dataTooltipContent={`Risposta giusta`}
                className={isValidated ? "nex-op-validation-approved" : ""}
                icon={isValidated ? <AiFillLike className="nex-op-product-icon-inherit" /> : <AiOutlineLike className="nex-op-product-icon-inherit" />}
                onClick={() => onValidate({ targetType, targetId, sectionKey, decision: isValidated ? "NEEDS_REVIEW" : "VALIDATED" })}
            />
            <FDIconButton
                variant="text"
                dataTooltipId='general-mepa-ai-tooltip'
                dataTooltipContent={`Risposta sbagliata`}
                className={isRejected ? "nex-op-validation-rejected" : ""}
                icon={isRejected ? <AiFillDislike className="nex-op-product-icon-inherit" /> : <AiOutlineDislike className="nex-op-product-icon-inherit" />}
                onClick={() => onValidate({ targetType, targetId, sectionKey, decision: isRejected ? "NEEDS_REVIEW" : "REJECTED" })}
            />
        </div>
    );
}

/**
 * Renders the first available evidence reference as an interactive source link.
 *
 * The component communicates with the global evidence controller through a
 * custom DOM event. That keeps deeply nested dossier/product cards decoupled
 * from modal state and avoids prop-drilling evidence handlers through every tab.
 */
export function EvidenceHint({ evidenceRefs }: { evidenceRefs?: Array<Record<string, unknown>> }) {
    if (!Array.isArray(evidenceRefs) || !evidenceRefs.length) return null;
    const first = evidenceRefs[0];
    const chunkId = first?.chunkId ? String(first.chunkId) : "";
    const label = `${String(first.documentTitle ?? first.documentId ?? "documento")} ${first.page ? `· pag. ${first.page}` : ""} ${chunkId ? `· chunk ${chunkId.slice(0, 8)}` : ""}`;

    if (!chunkId) return <p className="mt-2 text-[11px] nex-op-info">Fonte: {label}</p>;

    return (
        <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("nex:mepa:evidence:open", { detail: { chunkId } }))}
            className="mt-2 text-left text-[11px] font-semibold underline-offset-2 hover:underline nex-op-accent nex-op-focus"
        >
            Fonte: {label}
        </button>
    );
}
