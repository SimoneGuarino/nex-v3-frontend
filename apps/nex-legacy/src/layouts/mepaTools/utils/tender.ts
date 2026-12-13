import type { MepaTenderListItem } from "../types";
import type { WorkspaceSnapshot } from "../domain/workspace.types";
import { normalizeTenderEconomicSummary } from "./tenderEconomicSummary";
import { normalizeOperationalDeadline } from "./operationalDeadline";

const PRE_WORKSPACE_TENDER_STATUSES = new Set(["DRAFT", "DOCUMENTS_UPLOADED", "FORM_PREFILLED"]);

/**
 * Raccoglie tutte le varianti note del bridge MEPA -> Quotazioni.
 *
 * La lista gara, la readiness e il workspace non espongono sempre la stessa
 * shape durante le fasi di migrazione backend. In particolare possiamo
 * ricevere:
 *
 * - `quotationBridge`: collegamento compatto nel formato storico;
 * - `quotationHandoff`: bridge nuovo e completo;
 * - `readiness.quotationBridge`: collegamento storico incluso nello stato di preparazione;
 * - `readiness.quotationHandoff`: handoff completo dentro la readiness.
 *
 * Avere un unico punto di raccolta evita che una pagina legga correttamente
 * uno di questi rami e un'altra lo ignori, producendo label incoerenti.
 */
function collectTenderQuotationBridges(raw: any) {
    return [
        raw?.quotationBridge,
        raw?.quotationHandoff,
        raw?.readiness?.quotationBridge,
        raw?.readiness?.quotationHandoff,
    ].filter(
        (bridge) => bridge && typeof bridge === "object",
    );
}

/**
 * Recupera l'identificativo della quotazione realmente collegata alla gara.
 *
 * Il backend può restituire le informazioni del bridge in punti diversi del
 * payload, a seconda dell'endpoint utilizzato e della versione del servizio.
 *
 * Per questo motivo controlliamo tutti i bridge disponibili, senza fermarci
 * semplicemente al primo oggetto presente.
 *
 * Non utilizziamo `suggestedNavigation`, perché contiene solamente un
 * suggerimento di navigazione e potrebbe rimanere valorizzato anche dopo
 * l'eliminazione della quotazione.
 */
function resolveTenderQuotationId(raw: any): string | undefined {
    const bridges = collectTenderQuotationBridges(raw);

    /**
     * Prima controlliamo tutti i collegamenti ufficiali.
     *
     * Questo risolve il caso in cui `quotationBridge` esiste ma non contiene
     * il collegamento, mentre `quotationHandoff` o `readiness.quotationHandoff`
     * contengono la quotazione corretta.
     */
    for (const bridge of bridges) {
        const linkedQuotationId = String(
            bridge?.existingLinkedQuotation?.quotationId ??
            bridge?.existingLinkedQuotation?._id ??
            bridge?.existingLinkedQuotation?.id ??
            "",
        ).trim();

        if (linkedQuotationId) {
            return linkedQuotationId;
        }
    }

    /**
     * Verifichiamo se almeno un bridge ha restituito esplicitamente il campo
     * `existingLinkedQuotation`.
     *
     * Se il campo esiste ma vale `null`, il backend sta dichiarando in modo
     * esplicito che non esiste più una quotazione collegata. In questo caso
     * non dobbiamo ripiegare su un vecchio `raw.quotationId`, perché potrebbe
     * essere rimasto stale dopo una cancellazione.
     */
    const hasOfficialQuotationInformation = bridges.some(
        (bridge) =>
            Object.prototype.hasOwnProperty.call(
                bridge,
                "existingLinkedQuotation",
            ),
    );

    if (hasOfficialQuotationInformation) {
        return undefined;
    }

    /**
     * Alcuni endpoint più vecchi o semplificati non restituiscono
     * `existingLinkedQuotation`.
     *
     * Solamente in questi casi utilizziamo i campi legacy, che permettono
     * comunque di riconoscere una quotazione appena creata.
     */
    const legacyQuotationId = String(
        raw?.quotationId ??
        raw?.linkedQuotation?.quotationId ??
        raw?.quotationBridge?.quotationId ??
        raw?.quotationBridge?.existingQuotationId ??
        raw?.readiness?.quotationBridge?.quotationId ??
        raw?.readiness?.quotationBridge?.existingQuotationId ??
        raw?.quotationHandoff?.quotationId ??
        raw?.quotationHandoff?.existingQuotationId ??
        raw?.readiness?.quotationHandoff?.quotationId ??
        raw?.readiness?.quotationHandoff?.existingQuotationId ??
        "",
    ).trim();

    return legacyQuotationId || undefined;
}

/**
 * Controlla se tutte le righe prodotto hanno completato correttamente
 * la fase di revisione.
 *
 * Una riga è considerata pronta per la quotazione quando è:
 *
 * - `VALIDATED`: il contenuto proposto è stato confermato senza modifiche;
 * - `CORRECTED`: il contenuto è stato modificato e poi confermato.
 *
 * Una riga `CORRECTED` non è quindi ancora "da revisionare":
 * rappresenta una revisione già conclusa con una correzione manuale.
 *
 * Restituisce:
 *
 * - `true` quando tutte le righe sono validate oppure corrette;
 * - `false` quando esistono righe da revisionare, rigettate o nessuna riga;
 * - `undefined` quando il backend non restituisce il riepilogo.
 */
export function resolveProductsValidated(raw: any): boolean | undefined {
    const summary =
        raw?.statusSummary?.validationSummary ??
        raw?.validationSummary ??
        null;

    /**
     * Il payload non contiene il riepilogo delle validazioni.
     *
     * Restituiamo `undefined`, anziché `false`, perché non sappiamo realmente
     * se i prodotti siano pronti oppure no. `resolveTenderStatus` potrà così
     * provare a utilizzare le altre informazioni disponibili.
     */
    if (!summary) return undefined;

    const total = Number(summary.total ?? 0);
    const validated = Number(summary.validated ?? 0);
    const corrected = Number(summary.corrected ?? 0);
    const rejected = Number(summary.rejected ?? 0);
    const needsReview = Number(summary.needsReview ?? 0);

    /**
     * Una gara senza righe prodotto non viene considerata automaticamente
     * pronta per la creazione della quotazione.
     */
    if (!Number.isFinite(total) || total <= 0) {
        return false;
    }

    /**
     * VALIDATED e CORRECTED sono trasferibili; REJECTED è comunque terminale e verrà
     * rappresentato dal bridge come esclusione esplicita. Solo le righe ancora in review bloccano.
     */
    const terminalItems = validated + corrected + rejected;
    return terminalItems === total && needsReview === 0;
}

/**
 * Controlla la completezza delle righe esclusivamente per la label della gara.
 *
 * `validationSummary.total` non è sufficiente per questa decisione perché può
 * indicare soltanto quante validazioni sono state registrate: dopo la prima
 * conferma può quindi risultare 1/1 anche se la lista mostra 31 prodotti.
 *
 * Il conteggio `extractedItemsCount`, invece, descrive l'insieme completo delle
 * righe mostrato anche nella colonna "Prodotti" del riepilogo gare.
 */
function resolveProductsValidatedForLabel(raw: any): boolean {
    // Il portfolio read-model v2 espone la decisione calcolata sul corpus completo corrente.
    if (typeof raw?.productReview?.complete === "boolean") {
        return raw.productReview.complete;
    }

    // Compatibilità con il flag esplicito introdotto durante il precedente cutover.
    if (typeof raw?.productsReviewCompleteForLabel === "boolean") {
        // Il valore esplicito distingue correttamente sia 1 riga completa sia 1 riga su 31.
        return raw.productsReviewCompleteForLabel;
    }

    // Recuperiamo il riepilogo senza modificare il resolver storico usato dalla creazione quotazione.
    const summary =
        raw?.statusSummary?.validationSummary ??
        raw?.validationSummary ??
        null;

    // Senza un riepilogo delle validazioni non possiamo mostrare prudentemente READY FOR QUOTATION.
    if (!summary) return false;

    // Il workspace espone il conteggio completo dentro statusSummary.
    const workspaceItemsCount = Number(raw?.statusSummary?.extractedItemsCount);
    // La pagina riepilogativa espone lo stesso conteggio direttamente sulla gara.
    const tenderItemsCount = Number(raw?.extractedItemsCount);
    // Diamo priorità al conteggio del workspace quando è un numero positivo e affidabile.
    const completeItemsCount =
        Number.isFinite(workspaceItemsCount) && workspaceItemsCount > 0
            ? workspaceItemsCount
            : tenderItemsCount;

    // Una gara senza il conteggio completo non deve essere promossa usando il totale ambiguo delle validazioni.
    if (!Number.isFinite(completeItemsCount) || completeItemsCount <= 0) return false;

    // VALIDATED/CORRECTED sono trasferibili; REJECTED è terminale ma escluso dall'handoff.
    const reviewedItems =
        Number(summary.validated ?? 0) +
        Number(summary.corrected ?? 0) +
        Number(summary.rejected ?? 0);
    // Le righe da revisionare impediscono esplicitamente il passaggio alla label READY.
    const needsReviewItems = Number(summary.needsReview ?? 0);

    // La label diventa READY soltanto quando tutte le righe sono in stato terminale.
    return (
        reviewedItems === completeItemsCount &&
        needsReviewItems === 0
    );
}

/**
 * Stati che appartengono alla fase di revisione prodotti e creazione quotazione.
 *
 * Gli stati precedenti, come DRAFT o ANALYSIS_RUNNING, non devono essere
 * modificati da questa funzione perché descrivono altre fasi del processo.
 */
const QUOTATION_FLOW_STATUSES = new Set([
    "READY_FOR_REVIEW",
    "READY_FOR_QUOTATION",
    "QUOTATION_CREATED",
]);

/**
 * Calcola lo stato operativo della gara da mostrare nel frontend.
 *
 * La funzione distingue due concetti differenti:
 *
 * - revisione completata:
 *   tutte le righe sono in uno stato terminale (validate, corrette o escluse);
 *
 * - quotazione realmente creabile:
 *   oltre alla revisione completata, non devono esistere blocchi operativi
 *   come prodotti disabilitati, collegamenti mancanti o altre anomalie
 *   rilevate dal quotation bridge.
 *
 * Il quotation bridge rappresenta quindi la fonte più affidabile quando
 * restituisce una decisione esplicita. Il riepilogo delle validazioni viene
 * utilizzato solamente come fallback quando il bridge non contiene ancora
 * informazioni sufficienti.
 */
function resolveTenderStatus(
    raw: any,
    quotationId?: string,
): MepaTenderListItem["status"] {
    const rawStatus = String(
        raw?.status ?? "ANALYSIS_RUNNING",
    ).trim().toUpperCase();

    /**
     * Una quotazione realmente collegata ha sempre la priorità.
     *
     * Anche se il record della gara contiene ancora uno stato precedente,
     * la presenza del collegamento reale significa che la quotazione è stata
     * creata con successo.
     */
    if (quotationId) {
        return "QUOTATION_CREATED";
    }

    /**
     * Non modifichiamo gli stati che appartengono alle fasi precedenti
     * del processo, come caricamento documenti o analisi ancora in corso.
     */
    if (!QUOTATION_FLOW_STATUSES.has(rawStatus)) {
        return (
            rawStatus || "ANALYSIS_RUNNING"
        ) as MepaTenderListItem["status"];
    }

    /**
     * Da questo punto la label segue una macchina a tre stati molto semplice:
     *
     * - righe ancora da lavorare -> READY_FOR_REVIEW;
     * - tutte le righe in stato terminale -> READY_FOR_QUOTATION;
     * - quotazione collegata -> QUOTATION_CREATED, già gestito sopra.
     *
     * I blocchi tecnici del bridge continuano a governare il pulsante di
     * creazione, ma non devono nascondere il fatto che la revisione è conclusa.
     */
    // Per la label confrontiamo le validazioni con tutte le righe mostrate nel riepilogo gara.
    const productsValidated = resolveProductsValidatedForLabel(raw);
    return productsValidated === true
        ? "READY_FOR_QUOTATION"
        : "READY_FOR_REVIEW";
}

/**
 * Returns true only for finalized/operational MEPA workspaces.
 *
 * The creation wizard uses backend draft records as temporary ingestion state
 * before human confirmation. Those records must not be shown in the portfolio
 * or opened as real workspaces.
 */
export function isOperationalTenderWorkspace(tender: Pick<MepaTenderListItem, "status" | "_id"> | null | undefined): boolean {
    if (!tender?._id) return false;
    return !PRE_WORKSPACE_TENDER_STATUSES.has(String(tender.status ?? ""));
}

/**
 * Normalizes mixed tender API payloads into the list/workspace contract consumed by the UI.
 * The function keeps fallback paths for draft, finalized and legacy shapes to make FE/BE
 * migrations non-breaking while the AI service evolves.
 */
export function normalizeTender(raw: any): MepaTenderListItem {
    const rawGoNoGo = raw?.goNoGo?.suggestion ?? raw?.goNoGo?.decision ?? raw?.goNoGo;
    const normalizedGoNoGo = rawGoNoGo === "GO_WITH_WARNINGS" ? "GO" : rawGoNoGo;
    const quotationId = resolveTenderQuotationId(raw);

    const rawProgressive = Number(raw?.prog_num);
    const progressive =
        Number.isSafeInteger(rawProgressive) && rawProgressive > 0
            ? rawProgressive
            : undefined;

    return {
        _id: String(raw?._id ?? raw?.id ?? ""),
        prog_num: progressive,
        metadataRevision: Number(raw?.metadataRevision ?? 0),
        title: raw?.title ?? raw?.finalizedInput?.title ?? raw?.draftPrefill?.title ?? "Nuova gara MEPA",
        cig: raw?.cig ?? raw?.finalizedInput?.cig ?? raw?.draftPrefill?.cig ?? undefined,
        rdo: raw?.rdo ?? raw?.finalizedInput?.rdo ?? raw?.draftPrefill?.rdo ?? undefined,
        ente: raw?.ente ?? raw?.finalizedInput?.ente ?? raw?.draftPrefill?.ente ?? undefined,
        deadlineAt: raw?.deadlineAt ?? raw?.finalizedInput?.deadlineAt ?? raw?.draftPrefill?.deadlineAt ?? undefined,
        operationalDeadline: normalizeOperationalDeadline(raw?.operationalDeadline),
        economicSummary: normalizeTenderEconomicSummary(raw?.economicSummary),
        // Lo stato visibile a FE deve essere coerente con il link reale alla
        // quotazione, non soltanto con una vecchia label rimasta nel record.
        // status: raw?.status ?? "ANALYSIS_RUNNING",
        status: resolveTenderStatus(raw, quotationId),
        goNoGo: normalizedGoNoGo === "GO" || normalizedGoNoGo === "NO_GO" ? normalizedGoNoGo : "PENDING",
        extractedItemsCount: raw?.extractedItemsCount ?? 0,
        productReview: raw?.productReview ?? undefined,
        ownerName: raw?.ownerName ?? "Ufficio Gare",
        quotationId,
    };
}

/**
 * Returns true only when the canonical workspace execution is terminal and its
 * artifacts are consumer-safe. This is the UI boundary between operational
 * processing telemetry and the normal tender-consultation experience.
 *
 * Modern workspaces are governed exclusively by `mepa-workspace-execution-v1`.
 * A conservative legacy fallback is retained for older snapshots that predate
 * the execution read model: the tender must be terminal and the dossier must
 * already be available before the UI treats it as consumer-ready.
 */
export function isWorkspaceConsumerReady(snapshot: WorkspaceSnapshot | null | undefined): boolean {
    if (!snapshot) return false;

    const execution = snapshot.execution;
    if (execution) {
        return Boolean(
            execution.terminal
            && execution.consumerReady
            && ["READY", "READY_WITH_WARNINGS"].includes(String(execution.status ?? "").toUpperCase()),
        );
    }

    const legacyStatus = String(
        snapshot.statusSummary?.analysisJobStatus
        ?? snapshot.statusSummary?.analysisStatus
        ?? snapshot.latestAnalysisJob?.status
        ?? snapshot.tender?.status
        ?? "",
    ).toUpperCase();

    return ["READY_FOR_REVIEW", "READY", "READY_WITH_WARNINGS"].includes(legacyStatus)
        && snapshot.statusSummary?.dossierReady === true;
}

/**
 * Header telemetry tracks execution, not artifact/decision readiness.
 * A terminal successful DAG stays compact even when a manual review changes
 * semantic lineage and downstream artifacts require an explicit refresh.
 * Failed and non-terminal executions keep their diagnostic summary visible.
 */
export function shouldShowWorkspaceLifecycleStats(snapshot: WorkspaceSnapshot | null | undefined): boolean {
    const execution = snapshot?.execution;
    if (execution) {
        const status = String(execution.status ?? "").toUpperCase();
        return !(execution.terminal && (status === "READY" || status === "READY_WITH_WARNINGS"));
    }
    // Preserve the conservative legacy presentation when no canonical DAG exists.
    return !isWorkspaceConsumerReady(snapshot);
}

/**
 * Determines whether workspace polling should continue.
 *
 * It checks all known status locations because the service may report progress
 * at tender, job or agent-run level during different migration phases.
 */
export function isAnalysisStillRunning(snapshot: WorkspaceSnapshot | null) {
    const execution = snapshot?.execution;
    if (execution) {
        return Boolean(execution.pollingRequired || !execution.terminal);
    }

    const status = String(
        snapshot?.statusSummary?.analysisJobStatus
        ?? snapshot?.statusSummary?.analysisStatus
        ?? snapshot?.latestAnalysisJob?.status
        ?? snapshot?.latestAgentRun?.status
        ?? snapshot?.tender?.status
        ?? "",
    ).toUpperCase();
    return [
        "DRAFT",
        "WORKSPACE_CREATED",
        "ANALYSIS_RUNNING",
        "RUNNING",
        "QUEUED",
        "PENDING",
        "WAITING_DOCUMENTS",
        "WAITING_DEPENDENCIES",
        "DOCUMENTS_INDEXING",
        "TENDER_EXTRACTION",
        "PRODUCT_EXTRACTION",
        "PRODUCT_MATCHING",
        "RISK_ANALYSIS",
        "DOSSIER_GENERATION",
        "QUALITY_REVIEW",
        "RETRY_WAIT",
        "RETRYING",
        "PREPARING",
        "PROCESSING",
    ].includes(status);
}

/**
 * Resolves the next workspace refresh delay from the backend contract.
 * Bounds protect the browser and service-ai from accidental tight loops or
 * excessively stale refresh windows.
 */
export function resolveWorkspacePollIntervalMs(
    snapshot: WorkspaceSnapshot | null,
    fallbackMs = 30_000,
) {
    const configured = Number(snapshot?.execution?.retryAfterMs ?? fallbackMs);
    const safe = Number.isFinite(configured) ? configured : fallbackMs;
    return Math.max(3_000, Math.min(60_000, Math.trunc(safe)));
}


/**
 * Returns the canonical workspace progress used by every lifecycle surface.
 *
 * Modern workspaces always prefer the durable component-DAG counters. The
 * legacy summary is retained only as a compatibility fallback so header and
 * observability cannot diverge while older persisted workspaces are opened.
 */
export function resolveWorkspaceExecutionProgress(snapshot: WorkspaceSnapshot | null | undefined) {
    const executionProgress = snapshot?.execution?.progress;
    const legacy = snapshot?.statusSummary;

    const completed = Number(executionProgress?.completed ?? legacy?.completedSteps ?? 0);
    const total = Number(executionProgress?.total ?? legacy?.totalSteps ?? 0);
    const rawPercent = executionProgress?.percent
        ?? (total > 0 ? Math.round((completed / total) * 100) : 0);
    const percent = Number.isFinite(Number(rawPercent))
        ? Math.max(0, Math.min(100, Math.round(Number(rawPercent))))
        : 0;

    return {
        completed: Number.isFinite(completed) ? Math.max(0, completed) : 0,
        total: Number.isFinite(total) ? Math.max(0, total) : 0,
        percent,
    };
}

export function workspaceExecutionStatusLabel(status?: string | null) {
    switch (String(status ?? "").toUpperCase()) {
        case "PREPARING": return "Preparazione";
        case "PROCESSING": return "Elaborazione";
        case "WAITING_DEPENDENCIES": return "Attesa dipendenze";
        case "RETRYING": return "Nuovo tentativo";
        case "READY": return "Pronto";
        case "READY_WITH_WARNINGS": return "Pronto con avvisi";
        case "FAILED": return "Fallito";
        default: return status ? String(status) : "—";
    }
}

export function workspaceExecutionComponentLabel(component?: string | null) {
    switch (String(component ?? "").toUpperCase()) {
        case "FORM_PREFILL": return "Pre-fill gara";
        case "CANONICAL_FACTS": return "Fatti canonici";
        case "OBLIGATIONS": return "Requisiti e obblighi";
        case "TIMELINE": return "Timeline";
        case "PRODUCT_EXTRACTION": return "Estrazione prodotti";
        case "PRODUCT_MATCHING": return "Matching prodotti";
        case "AGENT_OUTPUTS": return "Analisi agentica";
        case "ADMIN_DOSSIER": return "Dossier amministrativo";
        case "PARTICIPATION_SCREENING": return "Vale la pena?";
        case "DOSSIER": return "Dossier AI";
        case "GO_NO_GO": return "GO/NO-GO";
        default: {
            const normalized = String(component ?? "").trim();
            if (!normalized) return "—";
            return normalized
                .toLowerCase()
                .split(/[_\s-]+/)
                .filter(Boolean)
                .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
                .join(" ");
        }
    }
}

export function workspaceExecutionComponentStatusLabel(status?: string | null) {
    switch (String(status ?? "").toUpperCase()) {
        case "COMPLETED": return "Completato";
        case "COMPLETED_WITH_WARNINGS": return "Completato con avvisi";
        case "RUNNING": return "In esecuzione";
        case "QUEUED": return "In coda";
        case "PENDING": return "In attesa";
        case "WAITING_DEPENDENCIES": return "Attesa dipendenze";
        case "RETRY_WAIT": return "Attesa retry";
        case "RETRYING": return "Nuovo tentativo";
        case "FAILED": return "Fallito";
        case "CANCELLED": return "Annullato";
        case "INVALIDATED": return "Da ricalcolare";
        case "STALE": return "Non aggiornato";
        default: return status ? String(status) : "—";
    }
}

export function workspaceExecutionPhaseLabel(phase?: string | null) {
    switch (String(phase ?? "").toUpperCase()) {
        case "PREPARING_CURRENT_STATE": return "Preparazione dati gara";
        case "CURRENT_STATE": return "Costruzione current-state";
        case "REQUIREMENTS_AND_TIMELINE": return "Requisiti e Timeline";
        case "PRODUCT_PIPELINE": return "Estrazione e matching prodotti";
        case "AGENTIC_ANALYSIS": return "Elaborazione agentica";
        case "ADMIN_DOSSIER": return "Fascicolo amministrativo";
        case "DOSSIER": return "Costruzione dossier";
        case "FINAL_DECISION": return "Decisione finale";
        default: return phase ? String(phase) : "—";
    }
}

/**
 * Inserts or replaces a tender in the in-memory list while keeping newest first.
 */
export function upsertTender(list: MepaTenderListItem[], tender: MepaTenderListItem) {
    const next = list.filter((item) => item._id !== tender._id);
    return [tender, ...next];
}
