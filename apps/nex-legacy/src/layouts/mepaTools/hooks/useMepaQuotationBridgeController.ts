import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
    createMepaQuotationFromTender,
    createMepaTenderQuotationHandoff,
    getMepaTenderQuotationHandoffPreview,
} from "../fetchData/mepaAi";
import type {
    CreateMepaQuotationFromTenderResponse,
    TenderQuoteCreateOverrides,
    TenderQuoteHandoff,
} from "../types";

type UseMepaQuotationBridgeControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    tenderId?: string | null;
    setLoading: (value: string | null) => void;
    refreshWorkspaceData: (
        tenderId?: string,
        options?: { force?: boolean; includeReadiness?: boolean },
    ) => Promise<void> | void;
};

/**
 * Coordina nel frontend il collegamento tra gara MEPA e Quotazioni.
 *
 * Questo hook tiene separato il ciclo di vita del bridge dal controller prodotti:
 * preview, handoff definitivo, create Orders e CRUD delle richieste
 * descrittive manuali hanno regole diverse e non devono dipendere dal vecchio
 * contratto `quotation-links`.
 */
export function useMepaQuotationBridgeController({
    abortController,
    tenderId,
    setLoading,
    refreshWorkspaceData,
}: UseMepaQuotationBridgeControllerParams) {
    const [handoffPreview, setHandoffPreview] = useState<TenderQuoteHandoff | null>(null);
    const [lastCreateResult, setLastCreateResult] = useState<CreateMepaQuotationFromTenderResponse | null>(null);
    const [hasLoadedHandoffPreview, setHasLoadedHandoffPreview] = useState(false);
    // Identifica l'ultima preview richiesta: una risposta più vecchia non può sovrascriverla.
    const handoffPreviewRequestIdRef = useRef(0);
    // Identifica la richiesta proprietaria dello spinner, separandola dai refresh silenziosi.
    const handoffVisibleLoadingRequestIdRef = useRef(0);
    // Network-level single-flight guard: lifecycle events, explicit refreshes and
    // user actions can converge on the same preview without duplicating BE work.
    const handoffPreviewInFlightRef = useRef<Promise<TenderQuoteHandoff | null> | null>(null);
    // Il ref cambia subito, senza attendere un nuovo render: due click rapidi
    // non possono quindi avviare due richieste di creazione in parallelo.
    const quotationCreateInFlightRef = useRef(false);

    // Quando cambia gara azzeriamo lo stato locale per evitare preview stale.
    // Le richieste descrittive non fanno piu parte del flusso operativo MEPA,
    // quindi qui manteniamo solo lo snapshot del bridge e l'ultimo esito create.
    useEffect(() => {
        // Invalida subito eventuali risposte ancora in volo appartenenti alla gara precedente.
        handoffPreviewRequestIdRef.current += 1;
        // La nuova gara non deve ereditare lo spinner della preview precedente.
        handoffVisibleLoadingRequestIdRef.current = 0;
        handoffPreviewInFlightRef.current = null;
        setHandoffPreview(null);
        setLastCreateResult(null);
        // Quando cambia gara, l'anteprima precedente non è più affidabile.
        // Azzeriamo anche il flag di caricamento per non mostrare dati della gara precedente.
        setHasLoadedHandoffPreview(false);
    }, [tenderId]);

    /**
     * Carica la preview ufficiale del bridge dal backend AI.
     * Con `silent` aggiorna CTA e modale dopo una mutazione senza mostrare uno spinner globale.
     * Solo la risposta più recente può aggiornare lo stato, evitando regressioni fuori ordine.
     */
    const loadHandoffPreview = useCallback(async (options?: { silent?: boolean }) => {
        if (!tenderId) return null;
        if (handoffPreviewInFlightRef.current) return handoffPreviewInFlightRef.current;

        const task = (async () => {
            // Ogni invocazione riceve un numero progressivo usato per riconoscere le risposte obsolete.
            const requestId = ++handoffPreviewRequestIdRef.current;
            // I refresh conseguenti a modifiche locali devono essere trasparenti per l'utente.
            const silent = options?.silent === true;
            try {
            if (!silent) {
                // Soltanto questa richiesta potrà spegnere lo spinner che sta accendendo.
                handoffVisibleLoadingRequestIdRef.current = requestId;
                setLoading("quotation-handoff-preview");
            }
            const res = await getMepaTenderQuotationHandoffPreview({
                abortController,
                tenderId,
            });
            const nextPreview = res?.data ?? null;
            // Ignora una risposta arrivata dopo che è già partita una preview più recente.
            if (requestId !== handoffPreviewRequestIdRef.current) return null;
            setHandoffPreview(nextPreview);
            // Da questo momento il container puo fidarsi del bridge ufficiale
            // anche quando la risposta dice esplicitamente "nessuna quotazione".
            setHasLoadedHandoffPreview(true);
            return nextPreview;
        } catch (error) {
            // Anche un errore obsoleto va ignorato: non deve mostrare notifiche non più pertinenti.
            if (requestId !== handoffPreviewRequestIdRef.current) return null;
            console.error(error);
            enqueueSnackbar?.("Non riesco a preparare il riepilogo della quotazione da creare.", {
                variant: "warning",
            } as any);
            return null;
            } finally {
                if (!silent && requestId === handoffVisibleLoadingRequestIdRef.current) {
                    // Azzera la proprietà prima di spegnere lo spinner, evitando doppi cleanup.
                    handoffVisibleLoadingRequestIdRef.current = 0;
                    setLoading(null);
                }
            }
        })();

        handoffPreviewInFlightRef.current = task;
        try {
            return await task;
        } finally {
            if (handoffPreviewInFlightRef.current === task) {
                handoffPreviewInFlightRef.current = null;
            }
        }
    }, [abortController, setLoading, tenderId]);

    /**
     * Ricarica tutte le fonti bridge che possono cambiare dopo una create.
     *
     * Aggiorniamo sempre anche il workspace, così intestazione e tab ricevono
     * lo stesso stato aggiornato del backend senza lasciare badge incoerenti.
     * Le richieste descrittive vengono lavorate in Quotazioni: questo controller
     * non mantiene quindi una seconda copia modificabile nel Tender Assistant.
     */
    const refreshBridgeState = useCallback(async () => {
        if (!tenderId) return;
        await Promise.all([
            refreshWorkspaceData(tenderId, { force: true, includeReadiness: true }),
            loadHandoffPreview(),
        ]);
    }, [loadHandoffPreview, refreshWorkspaceData, tenderId]);

    /**
     * Esegue il flusso completo preview ufficiale -> create Orders.
     *
     * Se l'handoff risponde 422 ma porta comunque `data`, manteniamo la preview
     * aggiornata a schermo invece di perdere il contenuto utile al buyer.
     */
    const createLinkedQuotation = useCallback(async (overrides: TenderQuoteCreateOverrides) => {
        if (!tenderId) return { ok: false as const };

        /**
         * Può partire una sola creazione alla volta. Non è un blocco definitivo:
         * se la quotazione collegata viene eliminata, il bridge potrà consentire
         * una nuova creazione mantenendo valide le revisioni già completate.
         */
        if (quotationCreateInFlightRef.current) {
            enqueueSnackbar?.("Creazione della quotazione già in corso.", {
                variant: "info",
            } as any);
            return { ok: false as const, status: 409 };
        }

        quotationCreateInFlightRef.current = true;
        try {
            setLoading("quotation-handoff-create");
            const handoffResult = await createMepaTenderQuotationHandoff({
                abortController,
                tenderId,
            });

            if (handoffResult.data) {
                setHandoffPreview(handoffResult.data);
            }

            if (!handoffResult.ok || !handoffResult.data?.canCreateQuotation) {
                if (handoffResult.status === 422 && handoffResult.data) {
                    enqueueSnackbar?.("Prima di creare la quotazione bisogna completare alcuni controlli della gara.", {
                        variant: "warning",
                    } as any);
                } else {
                    enqueueSnackbar?.(
                        handoffResult.error || "Non riesco a preparare i dati della quotazione.",
                        { variant: "error" } as any,
                    );
                }
                return {
                    ok: false as const,
                    status: handoffResult.status,
                    handoff: handoffResult.data,
                };
            }

            const createResult = await createMepaQuotationFromTender({
                abortController,
                tenderId: handoffResult.data.tenderId,
                handoffKey: handoffResult.data.handoffKey,
                overrides,
            });
            setLastCreateResult(createResult);
            await refreshBridgeState();

            enqueueSnackbar?.(
                createResult.linkStatus === "ALREADY_LINKED"
                    ? `La gara e gia collegata alla quotazione ${createResult.quotationProgNum ?? createResult.quotationId}.`
                    : `La quotazione ${createResult.quotationProgNum ?? createResult.quotationId} e pronta per essere lavorata.`,
                { variant: createResult.linkStatus === "ALREADY_LINKED" ? "info" : "success" } as any,
            );

            return {
                ok: true as const,
                status: createResult.linkStatus === "CREATED" ? 201 : 200,
                handoff: handoffResult.data,
                result: createResult,
            };
        } catch (error) {
            console.error(error);
            /*
             * L'adapter Orders espone il corpo dell'errore nella proprietà payload.
             * Manteniamo anche i fallback usati dagli altri adapter, così i
             * messaggi restano corretti senza legare il controller a un solo client HTTP.
             */
            const errorCode = String(
                (error as any)?.code
                ?? (error as any)?.payload?.code
                ?? (error as any)?.data?.code
                ?? (error as any)?.response?.data?.code
                ?? "",
            );
            const message = errorCode === "MEPA_QUOTATION_LINK_PENDING"
                ? "La quotazione è stata creata, ma il collegamento alla gara è in completamento. Riprova: non verrà creato un duplicato."
                : "Non riesco a creare la quotazione collegata a questa gara.";
            enqueueSnackbar?.(message, {
                variant: "error",
            } as any);
            return { ok: false as const, status: Number((error as any)?.status ?? 500) };
        } finally {
            // Riapriamo il flusso soltanto al termine della richiesta. Finché
            // esiste un link si riapre quella quotazione; dopo la sua eliminazione
            // sarà invece possibile crearne una nuova.
            quotationCreateInFlightRef.current = false;
            setLoading(null);
        }
    }, [abortController, refreshBridgeState, setLoading, tenderId]);

    return {
        handoffPreview,
        hasLoadedHandoffPreview,
        setHandoffPreview,
        lastCreateResult,
        loadHandoffPreview,
        refreshBridgeState,
        createLinkedQuotation,
    };
}
