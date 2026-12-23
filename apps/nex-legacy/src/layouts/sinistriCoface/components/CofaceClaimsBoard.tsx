import React, { useMemo, useRef, useState } from "react";
import { BsPeople } from "react-icons/bs";
import { FiCalendar, FiDatabase, FiEdit2, FiPaperclip, FiTrash2 } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { buildCofaceClaimCardModel, type CofaceClaimCardRow } from "../claimBoardModel";
import type { CofaceClaimListItem } from "../types";
import { FDBox } from "@nex/fd-ui";
//tour system
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";
import { useTour } from "tour/TourProvider";


// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const BsPeopleIcon = BsPeople as React.FC<{ size?: number; className?: string }>;
const FiCalendarIcon = FiCalendar as React.FC<{ size?: number; className?: string }>;
const FiEdit2Icon = FiEdit2 as React.FC<{ size?: number; className?: string }>;
const FiPaperclipIcon = FiPaperclip as React.FC<{ size?: number; className?: string }>;
const FiTrash2Icon = FiTrash2 as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const CLAIM_BOARD_TABS = [
    { key: "summary", label: "Sintesi" },
    { key: "economics", label: "Economici" },
    { key: "details", label: "Dettagli" },
] as const;

type ClaimBoardTabKey = typeof CLAIM_BOARD_TABS[number]["key"];


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export type CofaceClaimsBoardProps = {
    items: CofaceClaimListItem[];
    loading: boolean;
    onOpenCustomer: (customerCode: string) => void;
    onEdit: (claim: CofaceClaimListItem) => void;
    onDelete: (claim: CofaceClaimListItem) => void;
    canUpdate: boolean;
    canDelete: boolean;
    tourActiveTab?: ClaimBoardTabKey;
    onTourActiveTabChange?: (tab: ClaimBoardTabKey) => void;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Join minimale className.
 * @param parts
 * @returns
 */
function clsx(...parts: Array<string | false | null | undefined>) {
    return parts.filter(Boolean).join(" ");
}

/**
 * Converte id pratica in frammento DOM safe per aria-controls e tab ids.
 * @param value
 * @returns
 */
function toDomIdFragment(value: string): string {
    return (value || "claim").replace(/[^a-zA-Z0-9_-]/g, "-");
}


// ——————————————————————————————————————————————————————————
// SUB COMPONENTS
// ——————————————————————————————————————————————————————————
/**
 * Skeleton iniziale della board quando non esistono ancora elementi renderizzabili.
 * @returns
 */
function ClaimBoardLoadingSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_value, index) => (
                <div
                    key={`coface-claims-skeleton-${index}`}
                    className="overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface shadow-sm"
                >
                    <div className="space-y-4 p-5">
                        <div className="flex items-center gap-2">
                            <div className="h-7 w-24 animate-pulse rounded-full nex-op-skeleton" />
                            <div className="h-7 w-20 animate-pulse rounded-full nex-op-skeleton" />
                        </div>
                        <div className="h-7 w-2/3 animate-pulse rounded-xl nex-op-skeleton" />
                        <div className="h-4 w-1/2 animate-pulse rounded-xl nex-op-skeleton" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 border-y nex-op-border p-5">
                        {Array.from({ length: 4 }, (_item, metricIndex) => (
                            <div key={`metric-${metricIndex}`} className="space-y-2">
                                <div className="h-3 w-24 animate-pulse rounded nex-op-skeleton" />
                                <div className="h-6 w-28 animate-pulse rounded nex-op-skeleton" />
                            </div>
                        ))}
                    </div>
                    <div className="flex items-center gap-3 p-5">
                        <div className="h-4 w-28 animate-pulse rounded nex-op-skeleton" />
                        <div className="h-4 w-20 animate-pulse rounded nex-op-skeleton" />
                    </div>
                </div>
            ))}
        </div>
    );
}

/**
 * Riga di dettaglio riusata nei tab economici e dettagli.
 * @param param0
 * @returns
 */
function DetailRow({ row }: { row: CofaceClaimCardRow }) {
    return (
        <div
            className={clsx(
                "rounded-2xl border px-3.5 py-3",
                row.isEmpty
                    ? "nex-op-border nex-op-panel-subtle"
                    : "nex-op-border nex-op-panel-surface"
            )}
        >
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] nex-op-muted">
                {row.label}
            </div>
            <div
                className={clsx(
                    "mt-1 text-sm leading-relaxed",
                    row.isEmpty
                        ? "nex-op-muted"
                        : "font-medium nex-op-text"
                )}
            >
                {row.value}
            </div>
        </div>
    );
}

/**
 * Card singola pratica con tab keyboard-accessible e azioni cliente/modifica/delete.
 * @returns
 */
function ClaimCard({
    idx,
    claim,
    onOpenCustomer,
    onEdit,
    onDelete,
    canUpdate,
    canDelete,
    tourActiveTab,
    onTourActiveTabChange,
}: Omit<CofaceClaimsBoardProps, "items" | "loading"> & { claim: CofaceClaimListItem, idx: number }) {
    // view-model derivato per evitare logica di presentazione nel JSX
    const model = useMemo(() => buildCofaceClaimCardModel(claim), [claim]);
    // tab attiva della singola card e stato clamp note
    const [activeTab, setActiveTab] = useState<ClaimBoardTabKey>("summary");
    const [noteExpanded, setNoteExpanded] = useState(false);
    // refs dei tab per focus management da tastiera
    const tabRefs = useRef<Record<ClaimBoardTabKey, HTMLButtonElement | null>>({
        summary: null,
        economics: null,
        details: null,
    });

    const domId = toDomIdFragment(model.id);
    // clamp note per evitare card troppo alte su dataset verbosi
    const noteNeedsClamp = model.note.length > 220;
    const visibleNote = model.noteEmpty
        ? "Nessuna nota"
        : noteExpanded || !noteNeedsClamp
            ? model.note
            : `${model.note.slice(0, 220).trimEnd()}...`;

    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && (activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.claimDialogBox || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.deleteButtonPractice);

    // Quando il tour è aperto, la tab mostrata dalla card non dipende
    // piu dal suo stato locale: la decide il controller centrale del tour.
    const resolvedActiveTab = isOpen && tourActiveTab ? tourActiveTab : activeTab;

    // Attivazione tab con riallineamento del focus.
    // Se il tour è aperto, aggiorniamo lo stato centrale usato anche dalle actions;
    // altrimenti resta il normale comportamento locale della card.
    const activateTab = (nextTab: ClaimBoardTabKey) => {
        if (isOpen && onTourActiveTabChange) {
            onTourActiveTabChange(nextTab);
        } else {
            setActiveTab(nextTab);
        }
        tabRefs.current[nextTab]?.focus();
    };

    // supporto tastiera stile tablist WAI-ARIA
    const handleTabKeyDown = (
        event: React.KeyboardEvent<HTMLButtonElement>,
        currentTab: ClaimBoardTabKey
    ) => {
        const index = CLAIM_BOARD_TABS.findIndex((tab) => tab.key === currentTab);

        switch (event.key) {
            case "ArrowLeft":
            case "ArrowUp": {
                event.preventDefault();
                const previous = CLAIM_BOARD_TABS[(index - 1 + CLAIM_BOARD_TABS.length) % CLAIM_BOARD_TABS.length];
                activateTab(previous.key);
                break;
            }
            case "ArrowRight":
            case "ArrowDown": {
                event.preventDefault();
                const next = CLAIM_BOARD_TABS[(index + 1) % CLAIM_BOARD_TABS.length];
                activateTab(next.key);
                break;
            }
            case "Home":
                event.preventDefault();
                activateTab(CLAIM_BOARD_TABS[0].key);
                break;
            case "End":
                event.preventDefault();
                activateTab(CLAIM_BOARD_TABS[CLAIM_BOARD_TABS.length - 1].key);
                break;
            case "Enter":
            case " ":
                event.preventDefault();
                activateTab(currentTab);
                break;
            default:
                break;
        }
    };

    return (
        <FDBox key={claim._id} variant="gradient-simple" shadow="sm" border={true} radius="xl" pad="md" fullWidth className="overflow-hidden" data-claim-card-id={claim._id} data-tour="claim-dialog-box">
            <div className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full border nex-op-status-info px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]">
                            {model.primaryPill}
                        </span>
                    </div>
                    <h3 className="mt-4 truncate text-xl font-semibold tracking-tight nex-op-text">
                        {model.title}
                    </h3>
                    {model.metaItems.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm nex-op-muted">
                            {model.metaItems.map((item) => (
                                <span key={item}>{item}</span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <FDIconButton
                        data-tour="clienti-button"
                        asMotion={false}
                        variant="outline"
                        rounded="md"
                        ariaLabel={
                            model.customerCode
                                ? `Apri cliente ${model.customerCode}`
                                : "Cliente non collegato"
                        }
                        icon={<BsPeopleIcon />}
                        onClick={() => model.customerCode && onOpenCustomer(model.customerCode)}
                        disabled={!model.customerCode || lockInteractions}
                        dataTooltipId="coface-general-tooltip"
                        dataTooltipContent={
                            model.customerCode ? "Scheda Cliente" : "Cliente non collegato"
                        }
                    />
                    {!canUpdate && <FDIconButton
                        asMotion={false}
                        variant="outline"
                        rounded="md"
                        ariaLabel={`Consulta allegati pratica ${model.title}`}
                        icon={<FiPaperclipIcon />}
                        onClick={() => onEdit(claim)}
                        disabled={lockInteractions}
                        dataTooltipId="coface-general-tooltip"
                        dataTooltipContent="Consulta allegati"
                    />}
                    {canUpdate && <FDIconButton
                        data-tour="modifiche-button"
                        asMotion={false}
                        variant="outline"
                        rounded="md"
                        ariaLabel={`Modifica pratica ${model.title}`}
                        icon={<FiEdit2Icon />}
                        onClick={() => onEdit(claim)}
                        disabled={!canUpdate || lockInteractions}
                        dataTooltipId="coface-general-tooltip"
                        dataTooltipContent={canUpdate ? "Modifica pratica" : "Modifica non disponibile"}
                    />}
                    {canDelete && <FDIconButton
                        data-tour="delete-button-practice"
                        asMotion={false}
                        variant="outline"
                        rounded="md"
                        ariaLabel={`Elimina pratica ${model.title}`}
                        icon={<FiTrash2Icon />}
                        onClick={() => onDelete(claim)}
                        disabled={!canDelete || lockInteractions}
                        dataTooltipId="coface-general-tooltip"
                        dataTooltipContent={canDelete ? "Elimina pratica" : "Eliminazione non disponibile"}
                    />}
                </div>
            </div>


            <div className="border-t nex-op-border px-5 py-4">
                <div className="overflow-x-auto">
                    <div
                        className="flex min-w-max items-center gap-1 rounded-[22px] border nex-op-border nex-op-panel-subtle p-1.5"
                        role="tablist"
                        aria-label={`Sezioni pratica ${model.title}`}
                    >
                        {CLAIM_BOARD_TABS.map((tab) => {
                            const isActive = resolvedActiveTab === tab.key;
                            const tabId = `coface-claim-tab-${domId}-${tab.key}`;
                            const panelId = `coface-claim-panel-${domId}-${tab.key}`;

                            return (
                                <FDButton
                                    data-tour={
                                        tab.key === "economics"
                                            ? "tab-practice-economics"
                                            : tab.key === "details"
                                                ? "tab-practice-details"
                                                : undefined
                                    }
                                    disabled={lockInteractions}
                                    key={tab.key}
                                    asMotion={false}
                                    radius="xl"
                                    size="small"
                                    color={isActive ? "primary" : "neutral"}
                                    variant={isActive ? "solid" : "textHover"}
                                    className={clsx(
                                        "shrink-0 border",
                                        isActive ? "nex-op-coface-tab-active shadow-sm" : "border-transparent"
                                    )}
                                    role="tab"
                                    id={tabId}
                                    aria-selected={isActive}
                                    aria-controls={panelId}
                                    tabIndex={isActive ? 0 : -1}
                                    onClick={() => activateTab(tab.key)}
                                    onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) =>
                                        handleTabKeyDown(event, tab.key)
                                    }
                                    ref={(node: HTMLButtonElement | null) => {
                                        tabRefs.current[tab.key] = node;
                                    }}
                                >
                                    {tab.label}
                                </FDButton>
                            );
                        })}
                    </div>
                </div>
            </div>

            <section
                data-tour={
                    resolvedActiveTab === "summary"
                        ? "info-practice"
                        : resolvedActiveTab === "economics"
                            ? "info-practice-economics"
                            : "info-practice-details"
                }
                id={`coface-claim-panel-${domId}-${resolvedActiveTab}`}
                role="tabpanel"
                aria-labelledby={`coface-claim-tab-${domId}-${resolvedActiveTab}`}
                className="px-5 pb-5"
            >
                {resolvedActiveTab === "summary" && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            {model.summaryMetrics.map((metric) => (
                                <div
                                    key={metric.key}
                                    className="rounded-2xl border nex-op-border nex-op-panel-surface px-4 py-3"
                                >
                                    <div className="text-xs font-medium nex-op-muted">
                                        {metric.label}
                                    </div>
                                    <div
                                        className={clsx(
                                            "mt-1 text-xl font-semibold tracking-tight",
                                            metric.tone === "primary"
                                                ? "nex-op-info"
                                                : "nex-op-text"
                                        )}
                                    >
                                        {metric.value}
                                    </div>
                                    {metric.helper && (
                                        <div className="mt-1 text-xs nex-op-muted">
                                            {metric.helper}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t nex-op-border nex-op-muted pt-4 text-xs">
                            <span className="inline-flex items-center gap-1.5">
                                <FiCalendarIcon size={14} />
                                Segnalato: {model.reportedAtLabel}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <FiPaperclipIcon size={14} />
                                {model.attachmentsLabel}
                            </span>
                        </div>
                    </div>
                )}

                {resolvedActiveTab === "economics" && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {model.economicRows.map((row) => (
                            <DetailRow key={row.key} row={row} />
                        ))}
                    </div>
                )}

                {resolvedActiveTab === "details" && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {model.detailRows.map((row) => (
                                <DetailRow key={row.key} row={row} />
                            ))}
                        </div>

                        <div className="rounded-[24px] border nex-op-border nex-op-panel-surface px-4 py-4">
                            <div className="flex items-center justify-between gap-2">
                                <div className="text-sm font-semibold nex-op-text">
                                    Note
                                </div>
                                {!model.noteEmpty && noteNeedsClamp && (
                                    <FDButton
                                        asMotion={false}
                                        size="small"
                                        variant="textHover"
                                        color="primary"
                                        onClick={() => setNoteExpanded((current) => !current)}
                                    >
                                        {noteExpanded ? "Mostra meno" : "Mostra tutto"}
                                    </FDButton>
                                )}
                            </div>
                            <p
                                className={clsx(
                                    "mt-2 whitespace-pre-wrap text-sm leading-6",
                                    model.noteEmpty
                                        ? "italic nex-op-muted"
                                        : "nex-op-secondary"
                                )}
                            >
                                {visibleNote}
                            </p>
                        </div>
                    </div>
                )}
            </section>
        </FDBox>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENTS
// ——————————————————————————————————————————————————————————
/**
 * Board a card delle pratiche COFACE.
 * Gestisce loading iniziale, stato vuoto e aggiornamento parziale in background.
 * @returns
 */
export function CofaceClaimsBoard({
    items,
    loading,
    onOpenCustomer,
    onEdit,
    onDelete,
    canUpdate,
    canDelete,
    tourActiveTab,
    onTourActiveTabChange,
}: CofaceClaimsBoardProps) {
    if (loading && items.length === 0) {
        return <ClaimBoardLoadingSkeleton />;
    }

    if (!loading && items.length === 0) {
        return (
            <div className="rounded-[28px] border border-dashed nex-op-panel-border-strong nex-op-panel-subtle px-6 py-12 text-center shadow-sm">
                <div className="text-base font-semibold nex-op-text">
                    Nessuna pratica trovata
                </div>
                <div className="mt-2 text-sm nex-op-muted">
                    Prova a modificare i filtri o seleziona un altro anno di competenza.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {loading && items.length > 0 && (
                <div className="text-xs font-medium uppercase tracking-[0.12em] nex-op-muted">
                    Aggiornamento pratiche in corso...
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.map((claim, idx) => (
                    <ClaimCard
                        idx={idx}
                        key={claim._id}
                        claim={claim}
                        onOpenCustomer={onOpenCustomer}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        tourActiveTab={tourActiveTab}
                        onTourActiveTabChange={onTourActiveTabChange}
                    />
                ))}
            </div>
        </div>
    );
}

export default CofaceClaimsBoard;