import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUserContext } from "context/UserContext";
import { useContextCommands } from "runtime/navigation/useContextCommands";
import type { ContextCommand } from "@nex/shared-platform";
import { enqueueSnackbar } from "components/MessageBox";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { Tooltip } from "react-tooltip";
import { useAuthz } from "authz/useAuthz";
import { CAPS, resolveMepaDeveloperAccess } from "authz/caps";
import { TenderDelegationsPanel } from "./features/collaboration/TenderDelegationsPanel";
import { AIContext } from "context/AIContext";
import { NewTenderWizard } from "./components/NewTenderWizard";
import { MepaPageHeader, TenderListScreen } from "./features/shell";
import { useMepaTenderListController } from "./hooks/useMepaTenderListController";
import { normalizeTender } from "./utils/tender";

/**
 * MEPA tender portfolio route.
 *
 * This page intentionally owns only list-level concerns: tender discovery,
 * creation and navigation to the canonical details URL. Workspace orchestration
 * lives in the dedicated details page.
 */
export default function MepaTools() {
    const navigate = useNavigate();
    const [commandUser] = useUserContext();
    const {
        setOpen: setGlobalAiOpen,
        setAiScope,
        setAiPresentationMode,
        setConversation,
    } = useContext(AIContext);
    const abortController = useRef<AbortController | null>(null);
    const [delegationsOpen, setDelegationsOpen] = useState(false);

    const {
        filteredTenders,
        query,
        setQuery, filters, setFilters, dashboard,
        newTenderOpen,
        setNewTenderOpen,
        loadTenders, loadMore, nextCursor, total, coverage, mode, view, setView, availableViews, loading, error,
    } = useMepaTenderListController({
        abortController,
    });

    const { hasCap, isReady } = useAuthz();
    const canManageDelegations = isReady && hasCap(CAPS.MEPA_TENDERS_MANAGE_DELEGATIONS);
    const canCreateTender = mode === "LEGACY" || (mode === "M3" && hasCap(CAPS.MEPA_TENDERS_CREATE));
    const canUseAi = isReady && hasCap(CAPS.BUYER_ASSISTANT_USE);
    const commandItems = useMemo<ContextCommand[]>(() => {
        if (!isReady || mode !== "M3" || !availableViews.includes(view) || loading || error || newTenderOpen || delegationsOpen) return [];
        return [
            { id: "context:mepa:search", label: "Cerca gare MEPA", context: "MEPA · Ricerca nella vista corrente", kind: "action", queryPrefix: "gara", run: setQuery },
            { id: "context:mepa:refresh", label: "Aggiorna gare", context: "MEPA · Portfolio", kind: "action", run: () => { void loadTenders(); } },
            ...(canCreateTender ? [{ id: "context:mepa:create", label: "Nuova gara", context: "MEPA · Apri wizard", kind: "action" as const, run: () => setNewTenderOpen(true) }] : []),
            ...(canManageDelegations ? [{ id: "context:mepa:delegations", label: "Sostituzioni gare", context: "MEPA · Gestione", kind: "action" as const, run: () => setDelegationsOpen(true) }] : []),
            ...(canUseAi ? [{ id: "context:mepa:ai", label: "Apri NEX AI", context: "MEPA · Assistente esistente", kind: "action" as const, run: () => setGlobalAiOpen(true) }] : []),
        ];
    }, [isReady, mode, availableViews, view, loading, error, newTenderOpen, delegationsOpen, canCreateTender, canManageDelegations, canUseAi, setQuery, loadTenders, setNewTenderOpen, setGlobalAiOpen]);
    useContextCommands("mepa", "/legacy/commerciale/gare_mepa_ai", commandUser?.token, commandUser?.details, commandItems);

    useEffect(() => {
        if (!canManageDelegations) setDelegationsOpen(false);
    }, [canManageDelegations]);
    const isDev = resolveMepaDeveloperAccess({
        isReady,
        hasCap,
        runtimeMode: import.meta.env.MODE,
    });


    useEffect(() => {
        setAiScope({ kind: "GENERAL" });
        setAiPresentationMode("FLOATING");
        setConversation(null);
        setGlobalAiOpen(false);

        return () => {
            setAiScope({ kind: "GENERAL" });
            setAiPresentationMode("FLOATING");
            setConversation(null);
            setGlobalAiOpen(false);
        };
    }, [
        setAiPresentationMode,
        setAiScope,
        setConversation,
        setGlobalAiOpen,
    ]);

    const handleOpenWorkspace = useCallback(
        (tender: { _id: string }) => {
            if (!tender?._id) return;
            navigate(
                `/commerciale/gare_mepa_ai/${encodeURIComponent(tender._id)}`,
            );
        },
        [navigate],
    );

    const handleWizardCreated = useCallback(
        (createdTender: any) => {
            const tender = normalizeTender(createdTender?.tender ?? createdTender);
            if (!tender._id) return;

            setNewTenderOpen(false);
            enqueueSnackbar?.(
                "Workspace gara creato. Analisi agentica in corso in background.",
                {
                    variant: "success",
                } as any,
            );
            navigate(
                `/commerciale/gare_mepa_ai/${encodeURIComponent(tender._id)}`,
                {
                    state: {
                        initialTender: tender,
                    },
                },
            );
        },
        [navigate, setNewTenderOpen],
    );

    return (
        <DashboardLayout>
            <div className="min-h-screen px-3 py-4 nex-op-text sm:px-4 sm:py-5 lg:px-6 lg:py-6 nex-op-portfolio-canvas">
                <div className="mx-auto flex max-w-[1500px] flex-col gap-6">
                    <MepaPageHeader
                        isDev={isDev}
                        pageMode="list"
                        selectedTender={null}
                        snapshot={null}
                        loading={null}
                        onBackToList={() => navigate("/commerciale/gare_mepa_ai")}
                        onCreateTender={() => setNewTenderOpen(true)}
                        onRefreshWorkspace={loadTenders}
                        onOpenQuotation={() => undefined}
                        onOpenShare={() => undefined}
                        canCreateTender={canCreateTender}
                    />

                    <TenderListScreen
                        mode={mode}
                        view={view}
                        onChangeView={setView}
                        availableViews={availableViews}
                        total={total}
                        coverage={coverage}
                        loading={loading}
                        error={error}
                        canLoadMore={Boolean(nextCursor)}
                        onLoadMore={loadMore}
                        onOpenDelegations={canManageDelegations ? () => setDelegationsOpen(true) : undefined}
                        isDev={isDev}
                        tenders={filteredTenders}
                        query={query}
                        setQuery={setQuery}
                        filters={filters}
                        onChangeFilters={setFilters}
                        dashboard={dashboard}
                        onOpenWorkspace={handleOpenWorkspace}
                        onRefresh={loadTenders}
                    />
                </div>

                {canManageDelegations && (
                    <TenderDelegationsPanel open={delegationsOpen} onClose={() => setDelegationsOpen(false)} onChanged={loadTenders} />
                )}
                <NewTenderWizard
                    open={newTenderOpen}
                    onClose={() => setNewTenderOpen(false)}
                    abortController={abortController}
                    onCreated={handleWizardCreated}
                />
                <Tooltip
                    id="general-mepa-ai-tooltip"
                    place="bottom"
                    className="z-50 max-w-[15vw] min-w-[150px] !rounded-md !text-xs text-center"
                />
            </div>
        </DashboardLayout>
    );
}
