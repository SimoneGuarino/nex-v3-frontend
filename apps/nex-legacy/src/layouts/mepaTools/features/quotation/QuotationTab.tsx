import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    FiAlertCircle as FiAlertCircleRaw,
    FiArrowRight as FiArrowRightRaw,
    FiCheckCircle as FiCheckCircleRaw,
    FiChevronDown as FiChevronDownRaw,
    FiChevronUp as FiChevronUpRaw,
    FiFileText as FiFileTextRaw,
} from "react-icons/fi";

import { FDButton } from "@nex/fd-ui";
import { getCartData } from "layouts/quotazioni/fetchdata/cart/getCartData";
import { getOwnQuotationDetailsData } from "layouts/quotazioni/fetchdata/get/getOwnQuotationDetailsData";
import type { CartProductDTO, QuotationCartRowDTO, TextRequestCartDTO } from "layouts/quotazioni/types/qts_product";
import type { QuotazioneDTO } from "layouts/quotazioni/types/quotations";
import { getLinkedQuotationStatusPresentation } from "./quotationBridgeStatus";
import { EmptyState } from "../../components/shared/EmptyState";
import { useMepaVisibleWindowResume } from "../../hooks/useMepaVisibleWindowResume";
import { Panel } from "../../components/shared/Panel";
import type {
    MepaTenderListItem,
    TenderQuoteHandoff,
    TenderQuoteHandoffDescriptiveItem,
} from "../../types";

const FiAlertCircle = FiAlertCircleRaw as React.FC<{ className?: string }>;
const FiArrowRight = FiArrowRightRaw as React.FC<{ className?: string }>;
const FiCheckCircle = FiCheckCircleRaw as React.FC<{ className?: string }>;
const FiChevronDown = FiChevronDownRaw as React.FC<{ className?: string }>;
const FiChevronUp = FiChevronUpRaw as React.FC<{ className?: string }>;
const FiFileText = FiFileTextRaw as React.FC<{ className?: string }>;

type SyncedQuotationState = {
    quotation: QuotazioneDTO | null;
    cart: QuotationCartRowDTO[];
    loading: boolean;
    error: string | null;
    syncedAt: string | null;
};

type QuotationTabProps = {
    selectedTender: MepaTenderListItem;
    handoffPreview?: TenderQuoteHandoff | null;
    loading?: string | null;
};

function BridgeMetricCard({
    label,
    value,
    tone = "slate",
}: {
    label: string;
    value: string;
    tone?: "slate" | "blue" | "emerald" | "amber" | "rose";
}) {
    const toneClasses = {
        slate: "border-slate-200 bg-slate-50 text-slate-700 dark:border-neutral-800 dark:bg-neutral-950/70 dark:text-neutral-200",
        blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/20 dark:text-blue-200",
        emerald: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/20 dark:text-emerald-200",
        amber: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-200",
        rose: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/20 dark:text-rose-200",
    } satisfies Record<string, string>;

    return (
        <div className={`rounded-2xl border px-4 py-3 ${toneClasses[tone]}`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
    );
}

/**
 * Sezione espandibile riusata anche nel tab quotazione.
 *
 * Usiamo lo stesso pattern del bridge dialog per dare continuita visiva
 * tra la modale di create e il riepilogo della gara MEPA.
 */
function ExpandableSection({
    open,
    onToggle,
    title,
    subtitle,
    icon,
    tone,
    children,
}: {
    open: boolean;
    onToggle: () => void;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    tone: "blue" | "emerald" | "amber" | "rose";
    children: React.ReactNode;
}) {
    const toneMap = {
        blue: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-100",
        emerald: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-100",
        amber: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100",
        rose: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-100",
    } as const;

    return (
        <section className={`self-start rounded-2xl border px-4 py-3 ${toneMap[tone]}`}>
            <button
                type="button"
                onClick={onToggle}
                className="flex w-full items-start justify-between gap-3 text-left"
            >
                <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 shrink-0">{icon}</span>
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">{subtitle}</p>
                        <p className="mt-2 text-base font-semibold leading-5">{title}</p>
                    </div>
                </div>
                <span className="mt-0.5 shrink-0 opacity-80">
                    {open ? FiChevronUp({ className: "h-4 w-4" }) : FiChevronDown({ className: "h-4 w-4" })}
                </span>
            </button>
            {open ? <div className="mt-4 space-y-2 border-t border-current/15 pt-4">{children}</div> : null}
        </section>
    );
}

/**
 * Stato iniziale della vista specchio MEPA -> Quotazioni.
 *
 * Lo teniamo in un helper dedicato cosi possiamo resettare la sync live
 * ogni volta che cambia il collegamento alla quotazione reale.
 */
function createEmptySyncedQuotationState(): SyncedQuotationState {
    return {
        quotation: null,
        cart: [],
        loading: false,
        error: null,
        syncedAt: null,
    };
}

/**
 * Adatta il fetch dettagli di Quotazioni a una Promise semplice.
 *
 * Il helper originale usa callback: qui lo trasformiamo per poter leggere
 * dettagli testata e carrello in parallelo senza duplicare la logica API.
 */
function loadLinkedQuotationDetails(
    quotationId: string,
    abortController: AbortController,
): Promise<QuotazioneDTO | null> {
    return new Promise((resolve, reject) => {
        void getOwnQuotationDetailsData({
            abortController,
            quotationId,
            HandleComplete: (payload) => resolve(payload?.data ?? null),
            HandleError: (errorMessage) => reject(new Error(errorMessage)),
        });
    });
}

/**
 * Adatta il fetch carrello di Quotazioni a una Promise semplice.
 *
 * In questo modo il tab MEPA puo mostrare le righe reali presenti oggi
 * nella pratica collegata, non solo la fotografia iniziale del bridge.
 */
function loadLinkedQuotationCart(
    quotationId: string,
    abortController: AbortController,
): Promise<QuotationCartRowDTO[]> {
    return new Promise((resolve, reject) => {
        void getCartData({
            abortController,
            quotationId,
            HandleComplete: (payload) => resolve(payload?.data ?? []),
            HandleError: (errorMessage) => reject(new Error(errorMessage)),
        });
    });
}

/**
 * Type guard per riconoscere le righe descrittive del carrello reale.
 *
 * Il carrello puo contenere sia prodotti sia richieste testuali: tenerle
 * distinte aiuta sia i contatori sia il rendering read-only nel tab MEPA.
 */
function isTextRequestRow(item: QuotationCartRowDTO): item is TextRequestCartDTO {
    return item?.kind === "TEXT_REQUEST";
}

/**
 * Type guard complementare per riconoscere le righe prodotto.
 *
 * Tenerlo separato rende piu leggibile il codice dei riepiloghi.
 */
function isProductRow(item: QuotationCartRowDTO): item is CartProductDTO {
    return item?.kind !== "TEXT_REQUEST";
}

/**
 * Rende leggibile il motivo per cui una riga MEPA entrerà come richiesta descrittiva.
 *
 * Manteniamo il focus sul caso più importante: la riga validata senza prodotto
 * selezionato, che non va persa ma viene lavorata testualmente in Quotazioni.
 */
function bridgeDescriptiveReasonLabel(item: TenderQuoteHandoffDescriptiveItem): string {
    switch (item.descriptiveReason) {
        case "NO_SELECTED_PRODUCT":
            return "Riga validata senza prodotto selezionato.";
        case "SERVICE_OR_SOLUTION":
            return "Servizio o soluzione da lavorare come testo.";
        case "NON_CATALOG_REQUIREMENT":
            return "Necessità non riconducibile a un prodotto di catalogo.";
        case "CATALOG_MATCH_NOT_USABLE":
            return "Match catalogo non utilizzabile.";
        default:
            return "Riga trasferita come richiesta descrittiva.";
    }
}

/**
 * Tab di raccordo tra gara MEPA e modulo Quotazioni.
 *
 * Questa vista usa lo snapshot handoff governato per mostrare riepilogo,
 * avvisi e link della quotazione già collegata. Dopo la creazione legge
 * soltanto stato, avanzamento e conteggi aggiornati: il dettaglio delle righe
 * e tutte le operazioni restano nel modulo Quotazioni.
 */
export const QuotationTab = React.memo(function QuotationTab({
    selectedTender,
    handoffPreview,
    loading,
}: QuotationTabProps) {
    const navigate = useNavigate();
    const linkedQuotation = handoffPreview?.existingLinkedQuotation ?? null;
    const syncRequestIdRef = useRef(0);
    const syncAbortRef = useRef<{ details: AbortController; cart: AbortController } | null>(null);

    const [syncedQuotationState, setSyncedQuotationState] = useState<SyncedQuotationState>(createEmptySyncedQuotationState);
    const [preCreateDescriptiveExpanded, setPreCreateDescriptiveExpanded] = useState(false);

    const blocked = !handoffPreview?.canCreateQuotation;

    /**
     * Legge la quotazione reale collegata e il suo carrello attuale.
     *
     * Questo e il cuore del bridge in lettura: se stato o righe cambiano
     * dentro Quotazioni, il tab MEPA rilegge la sorgente vera e si aggiorna.
     */
    const loadSyncedQuotationState = useCallback(async (options?: { silent?: boolean }) => {
        const quotationId = String(linkedQuotation?.quotationId ?? "").trim();

        if (!quotationId) {
            syncAbortRef.current?.details.abort();
            syncAbortRef.current?.cart.abort();
            setSyncedQuotationState(createEmptySyncedQuotationState());
            return;
        }

        syncAbortRef.current?.details.abort();
        syncAbortRef.current?.cart.abort();

        const detailsAbort = new AbortController();
        const cartAbort = new AbortController();
        syncAbortRef.current = { details: detailsAbort, cart: cartAbort };

        const requestId = syncRequestIdRef.current + 1;
        syncRequestIdRef.current = requestId;

        setSyncedQuotationState((current) => ({
            ...current,
            loading: options?.silent ? !current.quotation : true,
            error: options?.silent ? current.error : null,
        }));

        try {
            const [quotation, cart] = await Promise.all([
                loadLinkedQuotationDetails(quotationId, detailsAbort),
                loadLinkedQuotationCart(quotationId, cartAbort),
            ]);

            if (syncRequestIdRef.current !== requestId) {
                return;
            }

            setSyncedQuotationState({
                quotation,
                cart,
                loading: false,
                error: null,
                syncedAt: new Date().toISOString(),
            });
        } catch (error) {
            if (detailsAbort.signal.aborted || cartAbort.signal.aborted) {
                return;
            }

            if (syncRequestIdRef.current !== requestId) {
                return;
            }

            setSyncedQuotationState((current) => ({
                ...current,
                loading: false,
                error: error instanceof Error ? error.message : "Non riesco a sincronizzare la quotazione reale.",
            }));
        }
    }, [linkedQuotation?.quotationId]);

    /**
     * Prima sync al mount e ogni volta che cambia il collegamento.
     *
     * Se rientriamo sulla stessa gara dopo aver lavorato in Quotazioni,
     * ricarichiamo subito i dati reali e scartiamo eventuali snapshot stale.
     */
    useEffect(() => {
        void loadSyncedQuotationState();

        return () => {
            syncAbortRef.current?.details.abort();
            syncAbortRef.current?.cart.abort();
        };
    }, [loadSyncedQuotationState]);

    /**
     * Risincronizza quando il tab torna visibile o riceve focus.
     *
     * Questo copre il caso pratico piu frequente: aggiorno la pratica
     * in Quotazioni, torno in MEPA e voglio vedere subito i dati nuovi.
     */
    useMepaVisibleWindowResume(
        () => {
            void loadSyncedQuotationState({ silent: true });
        },
        {
            enabled: Boolean(linkedQuotation?.quotationId),
            debounceMs: 250,
        },
    );

    /**
     * Il riepilogo visibile deve aggregare i numeri lato bridge e lato pratica.
     *
     * Dopo la create, i contatori prodotto e descrittive devono seguire la
     * quotazione reale. Prima della create mostriamo invece i numeri ufficiali
     * del bridge, inclusi i casi in cui una riga validata senza prodotto
     * entrerà come richiesta descrittiva nella pratica Quotazioni.
     */
    const summaryCounts = useMemo(() => {
        const rawCounts = handoffPreview?.counts ?? {
            catalogItems: 0,
            descriptiveItems: 0,
            excludedItems: 0,
            warnings: 0,
        };

        const hasLiveMirror = Boolean(linkedQuotation?.quotationId && syncedQuotationState.quotation);
        const liveCatalogItems = syncedQuotationState.cart.filter(isProductRow).length;
        const liveDescriptiveItems = syncedQuotationState.cart.filter(isTextRequestRow).length;

        return {
            catalogItems: hasLiveMirror
                ? liveCatalogItems
                : handoffPreview?.catalogItems.length ?? rawCounts.catalogItems,
            descriptiveItems: hasLiveMirror
                ? liveDescriptiveItems
                : handoffPreview?.descriptiveItems.length ?? rawCounts.descriptiveItems,
            excludedItems: handoffPreview?.excludedItems.length ?? rawCounts.excludedItems,
            warnings: handoffPreview?.warnings.length ?? rawCounts.warnings,
        };
    }, [
        handoffPreview,
        linkedQuotation?.quotationId,
        syncedQuotationState.cart,
        syncedQuotationState.quotation,
    ]);

    /**
     * Dati da mostrare nel box principale della quotazione collegata.
     *
     * Se la sync live e disponibile usiamo titolo, progressivo e stato reali.
     * Se l'aggiornamento non è disponibile, manteniamo la fotografia iniziale del collegamento.
     */
    const linkedQuotationHero = useMemo(() => ({
        quotationId: linkedQuotation?.quotationId ?? null,
        progNum: syncedQuotationState.quotation?.prog_num ?? linkedQuotation?.quotationProgNum ?? null,
        title: syncedQuotationState.quotation?.titolo ?? linkedQuotation?.quotationTitle ?? "Quotazione collegata",
        status: syncedQuotationState.quotation?.stato ?? linkedQuotation?.status ?? "N/D",
        syncedAt: syncedQuotationState.syncedAt,
    }), [
        linkedQuotation?.quotationId,
        linkedQuotation?.quotationProgNum,
        linkedQuotation?.quotationTitle,
        linkedQuotation?.status,
        syncedQuotationState.quotation,
        syncedQuotationState.syncedAt,
    ]);
    const linkedQuotationStatusPresentation = useMemo(
        () => getLinkedQuotationStatusPresentation(linkedQuotationHero.status),
        [linkedQuotationHero.status],
    );

    const blockerMessage = useMemo(() => {
        if (linkedQuotation?.quotationId) {
            return null;
        }
        if (handoffPreview?.blockingReasons?.length) {
            return handoffPreview.blockingReasons[0];
        }
        if (!handoffPreview) {
            return "Sto ancora preparando il riepilogo della quotazione da creare.";
        }
        return `La gara ${selectedTender?.title ?? ""} non ha ancora una quotazione collegata.`;
    }, [handoffPreview, linkedQuotation?.quotationId, selectedTender?.title]);

    return (
        <Panel title="Quotazione collegata" icon={FiFileText({ className: "text-blue-500" })} className="dark:border-white/10 dark:bg-neutral-950/70">
            <div className="space-y-5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {/* I box mostrano i numeri reali della quotazione quando il bridge e gia stato creato. */}
                    <BridgeMetricCard label="Righe prodotto" value={String(summaryCounts.catalogItems)} tone="blue" />
                    <BridgeMetricCard label="Righe descrittive" value={String(summaryCounts.descriptiveItems)} tone="emerald" />
                    <BridgeMetricCard label="Righe escluse" value={String(summaryCounts.excludedItems)} tone="rose" />
                    <BridgeMetricCard label="Warnings" value={String(summaryCounts.warnings)} tone="amber" />
                </div>

                {linkedQuotation?.quotationId ? (
                    <div className={`rounded-[24px] border p-5 shadow-sm transition-colors duration-300 ${linkedQuotationStatusPresentation.cardClassName}`}>
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="space-y-2">
                                <div className={`inline-flex items-center gap-2 rounded-full border border-current/15 bg-white/70 px-3 py-1 text-xs font-semibold dark:bg-neutral-950/50 ${linkedQuotationStatusPresentation.titleClassName}`}>
                                    {FiCheckCircle({ className: "h-4 w-4" })}
                                    Quotazione collegata
                                </div>
                                <p className={`text-lg font-semibold ${linkedQuotationStatusPresentation.titleClassName}`}>
                                    Quotazione n. {linkedQuotationHero.progNum ?? linkedQuotationHero.quotationId}
                                </p>
                                <p className={`text-lg font-semibold ${linkedQuotationStatusPresentation.titleClassName}`}>
                                    Titolo: {linkedQuotationHero.title}
                                </p>
                                <p className={`text-sm font-bold ${linkedQuotationStatusPresentation.titleClassName}`}>
                                    {linkedQuotationStatusPresentation.label}
                                </p>
                                <p className={`text-xs ${linkedQuotationStatusPresentation.mutedTextClassName}`}>
                                    {linkedQuotationHero.syncedAt
                                        ? `Vista MEPA sincronizzata con Quotazioni alle ${new Date(linkedQuotationHero.syncedAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}.`
                                        : "Vista MEPA in sola lettura collegata alla pratica reale di Quotazioni."}
                                </p>
                            </div>
                            <FDButton
                                color="primary"
                                variant="solid"
                                radius="2xl"
                                icon={FiArrowRight({})}
                                onClick={() => navigate(`/quotazioni/${linkedQuotation.quotationId}`)}
                            >
                                Apri quotazione
                            </FDButton>
                        </div>
                        {syncedQuotationState.error ? (
                            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100">
                                {/* Se l'aggiornamento fallisce, lo segnaliamo senza nascondere la quotazione collegata. */}
                                Non riesco a leggere in questo momento i dati aggiornati di Quotazioni. Sto mostrando l'ultima fotografia disponibile del bridge.
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <div className={`rounded-[24px] border p-5 ${blocked ? "border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20" : "border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/20"}`}>
                        <div className="flex items-start gap-3">
                            {FiAlertCircle({ className: `mt-0.5 h-5 w-5 shrink-0 ${blocked ? "text-amber-600 dark:text-amber-300" : "text-blue-600 dark:text-blue-300"}` })}
                            <div>
                                <p className={`text-sm font-semibold ${blocked ? "text-amber-900 dark:text-amber-100" : "text-blue-900 dark:text-blue-100"}`}>
                                    {blocked ? "La quotazione non è ancora pronta" : "Nessuna quotazione creata per ora"}
                                </p>
                                <p className={`mt-1 text-sm ${blocked ? "text-amber-800 dark:text-amber-200" : "text-blue-800 dark:text-blue-200"}`}>
                                    {blockerMessage}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {handoffPreview?.warnings?.length ? (
                    <div className="rounded-[24px] border border-dashed border-amber-200 bg-amber-50/80 p-5 dark:border-amber-900/70 dark:bg-amber-950/20">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-xs font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-neutral-950/60 dark:text-amber-200">
                                {FiAlertCircle({ className: "h-4 w-4" })}
                                Warnings
                            </div>

                            <ul className="mt-2 space-y-1 text-sm text-amber-800 dark:text-amber-100">
                                {handoffPreview.warnings.map((warning, index) => (
                                    <li key={`${warning}-${index}`}>{warning}</li>
                                ))}
                            </ul>
                            <div>
                            </div>
                        </div>
                    </div>
                ) : null}

                <div className="grid grid-cols-1 gap-5">
                    {!linkedQuotation?.quotationId ? (
                        <section className="rounded-[24px] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-900/70">
                            {/* In MEPA non esiste più il CRUD descrittivo locale.
                                Restano però visibili le righe che il backend convertirà
                                automaticamente in richieste descrittive in Quotazioni. */}
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                Passaggio operativo verso Quotazioni
                            </p>
                            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-300">
                                Dopo aver creato la quotazione da questa gara, continuerai a lavorare nella pagina Quotazioni.
                                Le richieste descrittive manuali si aggiungono solo lì, ma le righe validate senza prodotto
                                selezionato continueranno a essere trasferite automaticamente come richieste descrittive.
                            </p>
                            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-4 text-sm text-slate-600 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-300">
                                In questo workspace restano la validazione prodotti, il riepilogo del bridge e l'apertura della quotazione collegata.
                            </div>
                            <div className="mt-4">
                                <ExpandableSection
                                    open={preCreateDescriptiveExpanded}
                                    onToggle={() => setPreCreateDescriptiveExpanded((current) => !current)}
                                    title="Righe che diventeranno richieste descrittive"
                                    subtitle={`${summaryCounts.descriptiveItems} righe testuali previste dal bridge`}
                                    icon={FiFileText({ className: "h-4 w-4 text-emerald-500" })}
                                    tone="emerald"
                                >
                                    <p className="text-sm text-slate-600 dark:text-neutral-300">
                                        Questo elenco è solo informativo: non stai creando richieste descrittive da MEPA,
                                        ma verificando le righe che il backend porterà in Quotazioni come testo.
                                    </p>
                                    <div className="mt-4 space-y-3">
                                        {handoffPreview?.descriptiveItems?.length ? handoffPreview.descriptiveItems.map((item) => (
                                            <div key={item.extractedItemId} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/70">
                                                <div className="flex items-center gap-2">
                                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                                        RICHIESTA DESCRITTIVA
                                                    </span>
                                                </div>
                                                <p className="mt-2 font-medium text-slate-900 dark:text-white">
                                                    {item.normalizedDescription || item.originalDescription}
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
                                                    {bridgeDescriptiveReasonLabel(item)}
                                                </p>
                                            </div>
                                        )) : (
                                            <EmptyState text="Non ci sono righe che passeranno come richieste descrittive." />
                                        )}
                                    </div>
                                </ExpandableSection>
                            </div>
                        </section>
                    ) : null}
                </div>

                {!linkedQuotation?.quotationId && !handoffPreview ? (
                    <EmptyState text="Il riepilogo della futura quotazione non è ancora disponibile per questa gara." />
                ) : null}
            </div>
        </Panel>
    );
});
