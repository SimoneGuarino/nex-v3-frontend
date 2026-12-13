/**
 * Prepara i dati della richiesta Fido per le due card del pannello laterale.
 * Il modello separa soltanto `Dettagli.Indicatori` dalle altre informazioni e non definisce
 * una lista chiusa di campi: in questo modo il backend resta la fonte della struttura e ogni
 * nuova proprietà inserita in `Dettagli` appare automaticamente nella card corretta.
 */

/** Rappresenta una proprietà restituita dal backend senza imporle uno schema frontend chiuso. */
export type FidoDetailEntry = {
    key: string;
    value: unknown;
};

/** Descrive le due sole raccolte visuali richieste dal pannello di gestione Fido. */
export type FidoDetailsCardModel = {
    indicators: FidoDetailEntry[];
    information: FidoDetailEntry[];
};

/** Riconosce soltanto gli oggetti attraversabili, escludendo array e valori nulli. */
export function isDetailRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Converte un oggetto backend in una lista ordinata senza rinominare o scartare proprietà. */
export function toDetailEntries(value: unknown): FidoDetailEntry[] {
    if (!isDetailRecord(value)) return [];
    return Object.entries(value).map(([key, entryValue]) => ({ key, value: entryValue }));
}

/**
 * Separa esclusivamente Indicatori dal resto dei dettagli.
 * Ogni nuova proprietà aggiunta dal backend confluisce automaticamente nella card Informazioni.
 */
export function buildFidoOverviewDetailsCardModel(details: unknown): FidoDetailsCardModel {
    const entries = toDetailEntries(details);
    const indicatorsEntry = entries.find(({ key }) => key === "Indicatori");

    return {
        indicators: toDetailEntries(indicatorsEntry?.value),
        information: entries.filter(({ key }) => key !== "Indicatori"),
    };
}
