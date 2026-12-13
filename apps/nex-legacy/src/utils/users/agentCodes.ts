/**
 * Questo file raccoglie le regole condivise per leggere i codici assegnati a un agente.
 * Le funzioni non dipendono da React o da una pagina specifica e possono quindi essere riusate in ogni filtro.
 */

// AgentCodeOwner descrive soltanto i dati necessari e resta compatibile con gli utenti ricevuti da GeneralDataContext.
export interface AgentCodeOwner {
    // codici contiene il codice principale e gli eventuali codici aggiuntivi assegnati allo stesso agente.
    codici?: {
        // agente rappresenta il codice principale; unknown permette all'utility di gestire dati legacy senza cast rischiosi.
        agente?: unknown;
        // ulterioriAgente contiene i codici secondari; unknown consente una normalizzazione difensiva della risposta remota.
        ulterioriAgente?: unknown;
    } | null;
    // nome viene usato soltanto per costruire un'etichetta leggibile.
    nome?: unknown;
    // cognome completa l'etichetta senza influenzare il valore tecnico del filtro.
    cognome?: unknown;
}

// AgentCodeOption è il formato neutro accettato dai componenti select del frontend.
export interface AgentCodeOption {
    // value contiene sempre il codice normalizzato inviato alle API.
    value: string;
    // label mostra codice e nominativo per distinguere facilmente le opzioni.
    label: string;
}

/** Normalizza un codice agente eliminando spazi e differenze tra maiuscole e minuscole. */
export function normalizeAgentCode(value: unknown): string | null {
    // Soltanto le stringhe rappresentano codici validi; oggetti e numeri non vengono convertiti implicitamente.
    if (typeof value !== "string") return null;
    // Il trim elimina spazi accidentali e uppercase uniforma confronti, deduplica e query backend.
    const normalized = value.trim().toUpperCase();
    // Una stringa vuota non deve produrre un'opzione selezionabile.
    return normalized.length > 0 ? normalized : null;
}

/** Restituisce tutti i codici validi assegnati a un agente, senza duplicati e con il principale per primo. */
export function getAssignedAgentCodes(agent: AgentCodeOwner | null | undefined): string[] {
    // Set conserva l'ordine di inserimento e impedisce che lo stesso codice compaia più volte.
    const uniqueCodes = new Set<string>();
    // Il codice principale viene normalizzato prima di essere aggiunto alla raccolta.
    const primaryCode = normalizeAgentCode(agent?.codici?.agente);
    // Un codice principale valido resta la prima scelta restituita dall'utility.
    if (primaryCode) uniqueCodes.add(primaryCode);
    // I codici aggiuntivi vengono letti soltanto quando la proprietà è realmente un array.
    const additionalCodes = Array.isArray(agent?.codici?.ulterioriAgente)
        // Ogni elemento segue la stessa normalizzazione applicata al codice principale.
        ? agent.codici.ulterioriAgente.map(normalizeAgentCode)
        // Un dato legacy non conforme equivale a nessun codice aggiuntivo.
        : [];
    // Il ciclo scarta i valori non validi e lascia al Set la deduplica dei codici ripetuti.
    for (const code of additionalCodes) {
        // null identifica un valore vuoto o di tipo errato e non deve entrare nel risultato.
        if (code) uniqueCodes.add(code);
    }
    // L'array finale è semplice da usare in select, filtri e richieste HTTP.
    return Array.from(uniqueCodes);
}

/** Costruisce una scelta distinta per ogni codice assegnato agli agenti ricevuti. */
export function buildAgentCodeOptions(agents: readonly AgentCodeOwner[] | null | undefined): AgentCodeOption[] {
    // La mappa usa il codice come chiave per evitare opzioni duplicate anche tra record utente differenti.
    const indexedOptions = new Map<string, AgentCodeOption>();
    // Un elenco assente viene trattato come vuoto per rendere sicuro il caricamento asincrono dei dati generali.
    for (const agent of agents ?? []) {
        // Il nominativo viene composto soltanto con stringhe e senza spazi superflui.
        const fullName = [agent?.nome, agent?.cognome]
            // I valori non testuali non devono comparire accidentalmente nell'interfaccia.
            .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
            // Ogni parte viene ripulita prima della composizione del nome completo.
            .map((part) => part.trim())
            // Lo spazio rende leggibile la combinazione nome-cognome.
            .join(" ");
        // Tutti i codici, principale e aggiuntivi, diventano opzioni autonome dello stesso agente.
        for (const code of getAssignedAgentCodes(agent)) {
            // La prima occorrenza conserva un'associazione deterministica in caso di dati duplicati.
            if (indexedOptions.has(code)) continue;
            // value resta il codice puro, mentre label aggiunge il nominativo quando disponibile.
            indexedOptions.set(code, { value: code, label: fullName ? `${code} - ${fullName}` : code });
        }
    }
    // L'ordinamento italiano rende stabile e prevedibile la ricerca nella tendina.
    return Array.from(indexedOptions.values()).sort((left, right) =>
        // sensitivity base evita ordinamenti differenti dovuti soltanto a maiuscole o accenti.
        left.label.localeCompare(right.label, "it", { sensitivity: "base" })
    );
}
