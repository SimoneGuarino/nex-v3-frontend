/**
 * Questo file raccoglie le regole di presentazione e validazione frontend della Fase 2.
 * Non contiene logica economica autorevole: DIFF FT viene sempre ricalcolato dal backend.
 * Le funzioni pure sono condivise da form, tabella Matched e test di regressione.
 */

// Le tre origini permettono alla tabella Matched di usare testo e colore senza euristiche sui prefissi.
export type MatchedOrigin = "AUTOMATIC" | "ROW_ASSOCIATION" | "MONETARY_COMPLETION";

// Il tipo mantiene insieme etichetta, tooltip e classi accessibili della singola origine.
export type MatchedOriginPresentation = {
    // origin è il valore semantico utile anche ai test.
    origin: MatchedOrigin;
    // label è sempre mostrata perché il colore da solo non è sufficiente.
    label: string;
    // tooltip spiega l'origine con una frase comprensibile.
    tooltip: string;
    // className applica colori coerenti con il design system e con il dark mode.
    className: string;
};

// ModeAvailability descrive quali azioni possono essere realmente selezionate nel pannello.
export type ModeAvailability = {
    // rowAssociation abilita la ricerca di una riga fornitore reale.
    rowAssociation: boolean;
    // monetaryCompletion abilita il form TTRAS, REAL e motivazione.
    monetaryCompletion: boolean;
    // panel indica se almeno una modalità rende utile aprire il pannello.
    panel: boolean;
};

/** Risolve esclusivamente l'ObjectId MongoDB ammesso dal path dell'endpoint Fase 2. */
export function resolveManualCompletionMongoId(row: {
    // _id è l'identificativo MongoDB autorevole restituito dalla lista.
    _id?: unknown;
    // reconciliationId è un identificativo business e viene usato solo se ha davvero formato ObjectId.
    reconciliationId?: unknown;
}): string | undefined {
    // Il pattern replica il formato ObjectId atteso dal backend senza accettare chiavi business con separatori.
    const objectIdPattern = /^[a-f\d]{24}$/i;
    // Mongo _id ha precedenza perché identifica direttamente il documento da aggiornare.
    const mongoId = String(row?._id ?? "").trim();
    // Un _id valido viene inviato nel segmento URL.
    if (objectIdPattern.test(mongoId)) return mongoId;
    // Il fallback mantiene compatibilità con read model che espongono l'ObjectId sotto reconciliationId.
    const fallbackId = String(row?.reconciliationId ?? "").trim();
    // Un identificativo business come BRT:2026-02:... viene esplicitamente scartato.
    return objectIdPattern.test(fallbackId) ? fallbackId : undefined;
}

/** Conserva un importo AS400 valido senza trasformare l'assenza del dato in uno zero economico. */
export function normalizeReadOnlyAs400Money(value: unknown): number | null {
    // Null e undefined indicano che AS400 non ha fornito un valore rappresentabile.
    if (value == null) return null;
    // Le stringhe vuote non devono diventare zero attraverso la conversione Number.
    if (typeof value === "string" && value.trim() === "") return null;
    // La conversione accetta i numeri e le stringhe numeriche realmente restituite dal read model.
    const parsed = Number(value);
    // Soltanto un numero finito può essere mostrato come importo; lo zero autentico resta zero.
    return Number.isFinite(parsed) ? parsed : null;
}

/** Combina tipo riga, capability e disponibilità dati senza legare la regola al JSX. */
export function getManualCompletionModeAvailability({
    // matched abilita la sola correzione monetaria sulle origini supportate della tabella Matched.
    matched = false,
    // unmatchedType distingue una riga fornitore da un ordine interno.
    unmatchedType,
    // supplierAssociationBlocked rappresenta il vettore non configurato.
    supplierAssociationBlocked,
    // canAssociateRows rappresenta la capability storica.
    canAssociateRows,
    // canCompleteMonetary rappresenta la capability dedicata già risolta dal contenitore.
    canCompleteMonetary,
    // monetaryCompletionBlocked applica le policy business che devono lasciare REAL vuoto.
    monetaryCompletionBlocked = false,
    // hasReconciliationId impedisce una chiamata senza identificativo backend.
    hasReconciliationId,
}: {
    matched?: boolean;
    unmatchedType?: "fornitore" | "interno";
    supplierAssociationBlocked: boolean;
    canAssociateRows: boolean;
    canCompleteMonetary: boolean;
    monetaryCompletionBlocked?: boolean;
    hasReconciliationId: boolean;
}): ModeAvailability {
    // Una riga fornitore usa esclusivamente l'associazione storica.
    const rowAssociation = !matched
        && canAssociateRows
        && (unmatchedType === "fornitore" || !supplierAssociationBlocked);
    // La compilazione è ammessa per un ordine interno aperto oppure per una correzione Matched identificabile.
    const monetaryCompletion = (matched || unmatchedType === "interno")
        && canCompleteMonetary
        && !monetaryCompletionBlocked
        && hasReconciliationId;
    // Il pannello si apre se almeno una scelta può produrre un'azione valida.
    return {
        rowAssociation,
        monetaryCompletion,
        panel: rowAssociation || monetaryCompletion,
    };
}

/** Restituisce la presentazione esplicita dell'origine di un record Matched. */
export function getMatchedOriginPresentation(
    // warnings è la classificazione server-side della riconciliazione.
    warnings: unknown,
    // manualMatch consente di distinguere il manual match storico quando il warning legacy è presente.
    manualMatch: unknown
): MatchedOriginPresentation {
    // I warning vengono normalizzati senza ricostruire informazioni dal numero ordine.
    const normalizedWarnings = Array.isArray(warnings)
        // Ogni valore viene convertito nella forma uppercase del dominio.
        ? warnings.map((warning) => String(warning ?? "").trim().toUpperCase())
        // Un valore non-array viene trattato come assenza di classificazione.
        : [];
    // Il warning dedicato ha precedenza su tutte le altre classificazioni manuali.
    if (normalizedWarnings.includes("MANUAL_MONETARY_COMPLETION")) {
        // Il verde comunica lo stato Matched; testo e matita distinguono la compilazione manuale.
        return {
            origin: "MONETARY_COMPLETION",
            label: "Compilazione manuale",
            tooltip: "Valori TTRAS e REAL verificati manualmente senza associare una riga del corriere.",
            className: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200",
        };
    }
    // Il warning storico o manualMatch=true identificano l'associazione tra due righe reali.
    if (normalizedWarnings.includes("MANUAL_MATCH") || manualMatch === true) {
        // Il verde comunica lo stato Matched; testo e icona link distinguono l'associazione manuale.
        return {
            origin: "ROW_ASSOCIATION",
            label: "Associazione manuale",
            tooltip: "Ordine chiuso associando manualmente una riga reale del corriere.",
            className: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200",
        };
    }
    // Tutti gli altri risultati sono prodotti dal processo automatico.
    return {
        origin: "AUTOMATIC",
        label: "Automatico",
        tooltip: "Ordine riconciliato automaticamente dalla pipeline del corriere.",
        className: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200",
    };
}

/** Converte un testo monetario manuale in un numero valido oppure restituisce un messaggio chiaro. */
function validateManualMoneyInput(raw: string, fieldLabel: "REAL" | "TTRAS"): { value: number | null; error: string | null } {
    // La virgola viene accettata perché è il separatore decimale abituale dell'utente italiano.
    const normalized = String(raw ?? "").trim().replace(",", ".");
    // Un campo vuoto non soddisfa l'obbligatorietà del requisito.
    if (!normalized) return { value: null, error: `Inserisci il valore ${fieldLabel}.` };
    // Il pattern accetta numeri positivi con un massimo di due cifre decimali.
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
        // Il messaggio indica sia formato sia precisione.
        return { value: null, error: `${fieldLabel} deve essere un numero positivo con massimo due decimali.` };
    }
    // Number converte il formato già validato.
    const value = Number(normalized);
    // Il controllo difensivo evita NaN o Infinity.
    if (!Number.isFinite(value) || value < 0) {
        // Il requisito ammette anche zero ma non valori negativi.
        return { value: null, error: `${fieldLabel} deve essere maggiore o uguale a zero.` };
    }
    // Il risultato valido può essere inviato al backend.
    return { value, error: null };
}

/** Valida il costo REAL inserito manualmente usando le regole monetarie condivise. */
export function validateManualRealInput(raw: string): { value: number | null; error: string | null } {
    // La label REAL rende specifici e comprensibili tutti i messaggi restituiti al form.
    return validateManualMoneyInput(raw, "REAL");
}

/** Valida il trasporto TTRAS modificato manualmente usando le stesse regole di REAL. */
export function validateManualTtrasInput(raw: string): { value: number | null; error: string | null } {
    // La label TTRAS permette di mostrare l'errore accanto al nuovo campo editabile.
    return validateManualMoneyInput(raw, "TTRAS");
}

/** Normalizza la motivazione facoltativa prima di costruire il payload HTTP. */
export function normalizeOptionalManualReason(raw: string): string | undefined {
    // Gli spazi esterni non aggiungono informazione utile all'audit e vengono rimossi.
    const normalized = String(raw ?? "").trim();
    // undefined permette al client HTTP di omettere completamente il campo quando non è valorizzato.
    return normalized.length > 0 ? normalized : undefined;
}
