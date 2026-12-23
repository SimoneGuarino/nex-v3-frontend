import { useOptionalUserPanel } from "context/UserPanelContext";
import { customerSystem, normalizeOpenRequest } from "../userPanel/uiModel";
import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { saveProfilazione } from "./fetchdata";
import { resolvePanelScope } from "./customerProfile/resolvePanelScope";
import { projectExternalCustomerSnapshot } from "./customerProfile/access";
import { ProfilePanelContent } from "./customerProfile/ProfilePanelContent";
import type { CustomerProfileWorkspaceTab } from "./customerProfile/workspaceAccess";
import { CustomerProfileSummaryCard } from "./customerProfile/CustomerProfileSummaryCard";
import { CustomerAttachmentsSummaryCard } from "./customerAttachments/CustomerAttachmentsSummaryCard";
import { CustomerAttachmentsPanel } from "./customerAttachments/CustomerAttachmentsPanel";
import { useCustomerAttachmentsOverview } from "./customerAttachments/useCustomerAttachmentsOverview";
import { SidePanelShell } from "@nex/fd-ui";

import { CustomersPanelDetailsContent } from "./components/CustomersPanelDetailsContent";
import { CustomersPanelPaymentsFooter } from "./components/CustomersPanelPaymentsFooter";
import { CustomersPanelPrimaryFooter } from "./components/CustomersPanelPrimaryFooter";
import { CustomersPanelSummaryContent } from "./components/CustomersPanelSummaryContent";
import { CustomersPanelTitle } from "./components/CustomersPanelTitle";
import { SectionActionButton } from "./components/sectionUi";
import { useCustomersPanelController } from "./hooks/useCustomersPanelController";
import { useCustomersPanelPaymentsState } from "./hooks/useCustomersPanelPaymentsState";
import type { AnyRecord, CustomerFullPayload, CustomerStatementPayload, CustomersPanelProps, PaymentsDetailsPayload } from "./types";
import { useCustomersPanelInteractionLock } from "./tour-system-utils/useCustomersPanelInteractionLock";

import { useUserContext } from "context/UserContext";

import { getDetailsPanelMeta } from "./helpers/panelSections";
import { cn } from "./helpers/panelUtils";

/**
 * Orchestratore principale del CustomersPanel.
 *
 * Responsabilita:
 * - render del pannello "summary" (primario)
 * - apertura del pannello "details" (secondario) in base a `activeSection`
 * - wiring tra stato/fetch e componenti di presentazione
 *
 * Checklist rapida per aggiungere una nuova section:
 * 1) estendere i tipi in `types.ts` (`DetailsSection` e, se serve, `LoadingSection`)
 * 2) agganciare fetch + payload in `fetchdata/index.ts`
 * 3) registrare la card summary in `CustomersPanelSummaryContent`
 * 4) registrare il case details in `CustomersPanelDetailsContent`
 * 5) definire titolo/scroll del pannello secondario in `helpers/panelSections.ts`
 */


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
const FullCustomersPanel: React.FC<CustomersPanelProps> = ({
    cliente,
    openFor,
    onClose,
    onCustomerProfileSummaryChange,
    requestBody = null,
    sizeClassName = "max-w-xl lg:max-w-2xl",
    closeOnBackdrop = true,
    closeOnEsc = true,
    tourMockPayload = null,
    interactionLockConfig,
    className,
    zIndexClassName = "z-20",
}) => {
    const navigate = useNavigate();
    const open = Boolean(openFor);
    const [profileInitialTab, setProfileInitialTab] = React.useState<CustomerProfileWorkspaceTab>("INTERVIEW");

    /**
     * Nota:
     * il controller gestisce direttamente il ramo `tourMockPayload`
     * (incluso il fetch-state delle section), quindi la UI resta pulita.
     */
    const controller = useCustomersPanelController({
        open,
        customerCode: cliente,
        tourMockPayload,
        requestBody,
    });

    const {
        loading,
        hasErr,
        loadingStates,
        sectionFetchStates,
        data,
        secondaryOpen,
        activeSection,
        openDetails,
        closeSecondary,
        setPanelData,
        anagrafica,
        creditsProfile,
        creditsYears,
        profilazioneReport,
    } = controller;
    // Stato locale dedicato esclusivamente al dettaglio "payments"
    // (reload manuale, loading tabella, statistiche footer).
    const {
        reloadToken: paymentsReloadToken,
        triggerReload: triggerPaymentsReload,
        detailsLoading: paymentsDetailsLoading,
        setDetailsLoading: setPaymentsDetailsLoading,
        setFooterStats: setPaymentsFooterStats,
        currentFooterStats,
    } = useCustomersPanelPaymentsState({
        activeSection,
        customerCode: cliente,
        paymentsDetails: data.paymentsDetails,
    });

    /**
     * Wiring lock tour delegato a hook utility:
     * il componente resta focalizzato su rendering/stato locale pannello.
     */
    const {
        lockBodyInteractions,
        disablePrimaryClose,
        effectiveCloseOnBackdrop,
        effectiveCloseOnEsc,
    } = useCustomersPanelInteractionLock({
        closeOnBackdrop,
        closeOnEsc,
        interactionLockConfig,
    });

    const attachmentsOverview = useCustomerAttachmentsOverview(open && !tourMockPayload, String(cliente).trim());
    const [openAddresses, setOpenAddresses] = React.useState(false);
    const [userContext] = useUserContext();
    const userPanel = useOptionalUserPanel();
    const agentRequest = typeof anagrafica?.CODICE_AGENTE === "string" ? normalizeOpenRequest({target:{kind:"agent",agentCode:anagrafica.CODICE_AGENTE},initialSystem:customerSystem(requestBody),sourceLabel:`Cliente ${cliente}`}) : null;

    const customerTitle = anagrafica?.RAGIONE_SOCIALE
        ? `${cliente} - ${String(anagrafica.RAGIONE_SOCIALE ?? "").trim()}`
        : String(cliente ?? "").trim() || "Cliente";

    // Metadati UI del pannello secondario, centralizzati in una helper
    // per mantenere uniforme il comportamento tra sezioni.
    const detailsMeta = React.useMemo(
        () => getDetailsPanelMeta(activeSection, customerTitle),
        [activeSection, customerTitle]
    );

    const handleDocumentiClick = React.useCallback(() => {
        navigate(`/documentiPDF?cc=${encodeURIComponent(cliente)}`);
    }, [navigate, cliente]);

    const handleSaveProfilazione = React.useCallback(
        (profilazionePayload: AnyRecord) => {
            const abortController = new AbortController();
            return saveProfilazione({
                abortController,
                customerCode: cliente,
                body: {},
                profilazionePayload,
                setData: setPanelData,
            });
        },
        [cliente, setPanelData]
    );

    const handlePaymentsDataChange = React.useCallback((payload: PaymentsDetailsPayload) => {
        setPanelData((prev: CustomerFullPayload) => prev.paymentsDetails?.scopeKey === payload.scopeKey ? { ...prev, paymentsDetails: payload } : prev);
    }, [setPanelData]);

    const handleStatementChange = React.useCallback(
        (updater: (prev: CustomerStatementPayload | null) => CustomerStatementPayload | null) => {
            setPanelData((prev: any) => ({
                ...prev,
                statement: updater((prev?.statement ?? null) as CustomerStatementPayload | null),
            }));
        },
        [setPanelData]
    );

    React.useEffect(() => {
        if (!open || !effectiveCloseOnEsc || userPanel?.activeRequest) return;

        // ESC chiude prima il pannello secondario, poi (solo se assente)
        // chiude il pannello principale.
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            if (secondaryOpen) {
                closeSecondary();
                return;
            }
            onClose();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, closeOnEsc, effectiveCloseOnEsc, secondaryOpen, closeSecondary, onClose, userPanel?.activeRequest]);

    const handleBackdropClick = () => {
        if (!effectiveCloseOnBackdrop) return;
        if (secondaryOpen) {
            closeSecondary();
            return;
        }
        onClose();
    };

    // Azioni header del pannello secondario.
    // Ogni section puo aggiungere azioni contestuali tramite guardie su `activeSection`.
    const secondaryHeaderActions = (
        <>
            {activeSection === "payments" && (
                <SectionActionButton
                    onClick={triggerPaymentsReload}
                    disabled={paymentsDetailsLoading}
                >
                    <span>{paymentsDetailsLoading ? "Aggiorno..." : "Ricarica"}</span>
                </SectionActionButton>
            )}
        </>
    );

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        className={cn("fixed inset-0", zIndexClassName, "nex-op-portfolio-backdrop")}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.16 } }}
                        exit={{ opacity: 0, transition: { duration: 0.16 } }}
                        onClick={handleBackdropClick}
                    />

                    <div
                        className={cn("fixed inset-0", zIndexClassName, "flex justify-end pointer-events-none")}
                        role="dialog"
                        aria-modal="true"
                    >
                        <div data-tour="scheda-cliente"
                            className={cn(
                                "relative h-full w-full ml-auto pointer-events-none nex-workspace-customer-chromatic",
                                "transition-[max-width] duration-300 ease-[cubic-bezier(0.22,0.61,0.36,1)]",
                                secondaryOpen ? "max-w-6xl" : sizeClassName
                            )}
                        >
                            <div
                                className={cn("absolute inset-y-0 right-0 w-full z-20 pointer-events-auto", className ?? "")}
                                onClick={(event) => event.stopPropagation()}
                            >
                                <SidePanelShell
                                    title={
                                        <CustomersPanelTitle
                                            customerTitle={customerTitle}
                                            loading={loading}
                                            hasErr={hasErr}
                                            hasAnagrafica={Boolean(anagrafica)}
                                        />
                                    }
                                    onClose={onClose}
                                    // Lock della X nel pannello principale in base allo step tour attivo.
                                    closeDisabled={disablePrimaryClose}
                                    // Lock delle interazioni nel body principale (cards summary).
                                    lockBodyInteractions={lockBodyInteractions}
                                    animateVariant={secondaryOpen ? "background" : "visible"}
                                    contentState={secondaryOpen ? "background" : "front"}
                                    footer={
                                        <CustomersPanelPrimaryFooter
                                            updatedAt={creditsProfile?.Aggiornato}
                                            // warningsCount={data.warnings?.length ?? 0} @deprecated
                                            onDocumentiClick={handleDocumentiClick}
                                            onOpenAddresses={() => setOpenAddresses(true)}
                                            addressesOpen={openAddresses}
                                            onCloseAddresses={() => setOpenAddresses(false)}
                                            customerCode={cliente}
                                            userContext={(userContext ?? {}) as AnyRecord}
                                            customerLabel={String(anagrafica?.RAGIONE_SOCIALE ?? "")}
                                            onOpenNotes={() => openDetails("notes")}
                                            // I bottoni footer devono rispettare il lock tour attivo.
                                            lockBodyInteractions={lockBodyInteractions}
                                        />
                                    }
                                >
                                    <CustomersPanelSummaryContent
                                        loading={loading}
                                        hasErr={hasErr}
                                        loadingStates={loadingStates}
                                        sectionFetchStates={sectionFetchStates}
                                        data={data}
                                        customerCode={cliente}
                                        anagrafica={anagrafica}
                                        creditsProfile={creditsProfile}
                                        creditsYears={creditsYears}
                                        profilazioneReport={profilazioneReport}
                                        showLegacyProfile={Boolean(tourMockPayload)}
                                        attachmentsSummaryCard={!tourMockPayload ? (
                                            <CustomerAttachmentsSummaryCard {...attachmentsOverview} onOpen={() => openDetails("attachments")} onRetry={attachmentsOverview.refresh} />
                                        ) : null}
                                        profileSummaryCard={!tourMockPayload ? (
                                            <CustomerProfileSummaryCard
                                                customerCode={String(cliente).trim()}
                                                detailsOpen={secondaryOpen && activeSection === "profilazione"}
                                                onOpen={() => { setProfileInitialTab("INTERNAL"); openDetails("profilazione"); }}
                                                onOpenInterview={() => { setProfileInitialTab("INTERVIEW"); openDetails("profilazione"); }}
                                            />
                                        ) : null}
                                        onOpenDetails={openDetails}
                                        onStatementChange={handleStatementChange}
                                        trailingAction={!tourMockPayload && agentRequest && userPanel?.available && !loading && !hasErr && !lockBodyInteractions ? (
                                            <SectionActionButton onClick={() => {closeSecondary();userPanel.openUserPanel(agentRequest);}}>Scheda agente · {anagrafica?.CODICE_AGENTE}</SectionActionButton>
                                        ) : null}
                                    />
                                </SidePanelShell>
                            </div>

                            <AnimatePresence>
                                {secondaryOpen && (
                                    <div className="absolute inset-y-0 right-0 z-30 pointer-events-auto w-[92%]">
                                        <SidePanelShell
                                            title={detailsMeta.title}
                                            animateVariant="visible"
                                            contentState="front"
                                            onClose={closeSecondary}
                                            /**
                                             * Anche il pannello secondario (details) deve rispettare lo stesso lock
                                             * per evitare bypass interattivi durante gli step bloccati.
                                             */
                                            closeDisabled={disablePrimaryClose}
                                            lockBodyInteractions={lockBodyInteractions}
                                            headerActions={secondaryHeaderActions}
                                            footer={
                                                activeSection === "payments" && currentFooterStats ? (
                                                    <CustomersPanelPaymentsFooter stats={currentFooterStats} />
                                                ) : undefined
                                            }
                                            bodyScrollable={activeSection === "profilazione" && !tourMockPayload ? false : detailsMeta.bodyScrollable}
                                            bodyClassName={detailsMeta.bodyClassName}
                                        >
                                            {activeSection === "profilazione" && !tourMockPayload ? (
                                                <ProfilePanelContent customerCode={String(cliente).trim()} accessContext="OWN" initialTab={profileInitialTab} anagrafica={anagrafica} creditsProfile={creditsProfile} creditSafe={data.creditSafe} onSummaryChange={onCustomerProfileSummaryChange} />
                                            ) : activeSection === "attachments" && !tourMockPayload ? (
                                                <CustomerAttachmentsPanel customerCode={String(cliente).trim()} onChanged={attachmentsOverview.refresh} />
                                            ) : <CustomersPanelDetailsContent
                                                activeSection={activeSection}
                                                loadingStates={loadingStates}
                                                customerCode={cliente}
                                                anagrafica={anagrafica}
                                                creditsProfile={creditsProfile}
                                                creditsYears={creditsYears}
                                                creditSafe={data.creditSafe}
                                                profilazioneReport={profilazioneReport}
                                                backordersSummary={data.backordersSummary}
                                                backordersDetails={data.backordersDetails}
                                                paymentsDetails={data.paymentsDetails}
                                                sconti={data.sconti}
                                                statement={data.statement}
                                                paymentsReloadToken={paymentsReloadToken}
                                                onPaymentsLoadingChange={setPaymentsDetailsLoading}
                                                onPaymentsStatsChange={setPaymentsFooterStats}
                                                onPaymentsDataChange={handlePaymentsDataChange}
                                                onSaveProfilazione={handleSaveProfilazione}
                                                userContext={(userContext ?? {}) as AnyRecord}
                                                onStatementChange={handleStatementChange}
                                            />}
                                        </SidePanelShell>
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
};

/** Unknown scope stays unmounted until the server confirms the full context. */
const ScopedCustomersPanel: React.FC<CustomersPanelProps> = (props) => {
    const code = String(props.cliente ?? "").trim();
    const [scope, setScope] = React.useState<"OWN" | "PROFILE_EXTERNAL" | null>(null);
    const [error, setError] = React.useState("");
    React.useEffect(() => {
        if (props.tourMockPayload) return;
        const controller = new AbortController();
        resolvePanelScope(code, props.accessContext, controller, props.requestBody)
            .then(value => { if (!controller.signal.aborted) setScope(value); })
            .catch(() => { if (!controller.signal.aborted) setError("Impossibile verificare il contesto cliente"); });
        return () => controller.abort();
    }, [code, props.accessContext, props.requestBody, props.tourMockPayload]);
    React.useEffect(() => {
        if (props.tourMockPayload || scope === "OWN" || props.closeOnEsc === false) return;
        const handler = (event: KeyboardEvent) => { if (event.key === "Escape") props.onClose(); };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [scope, props.onClose, props.closeOnEsc, props.tourMockPayload]);
    if (props.tourMockPayload || scope === "OWN") return <FullCustomersPanel {...props} />;
    return <>
        <div className={cn("fixed inset-0 nex-op-portfolio-backdrop", props.zIndexClassName ?? "z-20")} onClick={props.closeOnBackdrop === false ? undefined : props.onClose} />
        <div role="dialog" aria-modal="true" className={cn("fixed inset-y-0 right-0 w-full max-w-6xl nex-workspace-customer-chromatic", props.zIndexClassName ?? "z-20", props.className ?? "")}>
            <SidePanelShell title={`Cliente ${code}`} onClose={props.onClose} bodyScrollable={false}>
                {error ? <p className="p-4 text-sm">{error}</p> : scope === "PROFILE_EXTERNAL" ?
                    <ProfilePanelContent customerCode={code} accessContext="PROFILE_EXTERNAL" customerSnapshot={props.customerSnapshot} onSummaryChange={props.onCustomerProfileSummaryChange} /> :
                    <p className="p-4 text-sm">Verifica accesso cliente...</p>}
            </SidePanelShell>
        </div>
    </>;
};

export const CustomersPanel: React.FC<CustomersPanelProps> = (props) => {
    const [user] = useUserContext();
    const bodyJson = JSON.stringify(props.requestBody ?? null);
    const stableRequestBody = React.useMemo(() => JSON.parse(bodyJson) as AnyRecord | null, [bodyJson]);
    const snapshotJson = JSON.stringify(projectExternalCustomerSnapshot(props.customerSnapshot, props.cliente));
    const stableSnapshot = React.useMemo(() => JSON.parse(snapshotJson) as AnyRecord | null, [snapshotJson]);
    if (!props.openFor || ((!user?.token || !user?.details?.authz) && !props.tourMockPayload)) return null;
    const authz = user?.details?.authz;
    // Remount immediately on identity, authorization group, scope, or customer change.
    const identity = JSON.stringify([user?.details?._id ?? user?.details?.id ?? user?.details?.username, authz?.tenant, authz?.version, authz?.activeGroupId ?? authz?.activeGroup?.key, authz?.activeGroupKey, authz?.caps, authz?.denied, props.cliente, props.accessContext, bodyJson, Boolean(props.tourMockPayload)]);
    return <ScopedCustomersPanel key={identity} {...props} requestBody={stableRequestBody} customerSnapshot={stableSnapshot} />;
};
