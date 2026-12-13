/**
 * Questo file prepara i gruppi mostrati nel riquadro “Costi per corriere”.
 * Copre REQ-R-0100 includendo nei costi anche i supplier non configurati che possiedono un REAL valido.
 * Mantiene separati i corrieri configurati e aggrega gli altri nella voce leggibile “Altri fornitori”.
 * Non esegue chiamate HTTP e non decide la validità economica dei record, già garantita dall'aggregazione backend.
 * Dipende soltanto dal contratto dati di costiPerCorriere per restare testabile senza renderizzare React.
 */

// Il tipo importato descrive una singola aggregazione per supplier restituita dal servizio Logistics.
import type { CostiPerCorriereItem } from "../fetchdata/costiPerCorriere";

// Questi sono i supplier raggiunti dalle pipeline corriere attualmente configurate nel backend.
export const CONFIGURED_CARRIER_CODES = ["GLS", "BRT", "TNT"] as const;
// Il codice tecnico OTHER identifica il solo gruppo visuale che raccoglie i supplier non configurati.
export const OTHER_CARRIERS_GROUP_CODE = "OTHER" as const;
// Il tipo impedisce alla UI di selezionare codici che non appartengono ai quattro gruppi disponibili.
export type CarrierCostGroupCode = (typeof CONFIGURED_CARRIER_CODES)[number] | typeof OTHER_CARRIERS_GROUP_CODE;

// Il dettaglio conserva i totali del singolo supplier mostrato nella mini-suddivisione di OTHER.
export interface CarrierCostBreakdownItem extends CostiPerCorriereItem {
    // supplier è il codice reale restituito dal backend, ad esempio ALBI, TGSZ oppure UPS.
    supplier: string;
}

// Il gruppo estende i totali backend con l'etichetta e con l'elenco dei supplier realmente aggregati.
export interface CarrierCostGroup extends CostiPerCorriereItem {
    // supplier contiene il codice stabile usato da pulsanti, grafico e selezione.
    supplier: CarrierCostGroupCode;
    // label contiene il testo comprensibile mostrato all'utente.
    label: string;
    // includedSuppliers rende trasparente quali vettori compongono il gruppo aggregato.
    includedSuppliers: string[];
    // breakdown conserva importi e ordini dei singoli supplier per la mini-suddivisione richiesta al click.
    breakdown: CarrierCostBreakdownItem[];
}

// La normalizzazione evita che spazi, minuscole o valori numerici non finiti falsino somme e confronti.
function normalizeCarrierItem(item: CostiPerCorriereItem): CostiPerCorriereItem {
    // Il supplier viene confrontato nella stessa forma uppercase adottata dal backend.
    const supplier = String(item?.supplier ?? "").trim().toUpperCase();
    // I valori non finiti diventano zero per impedire la propagazione di NaN nella presentazione.
    const totalCost = Number.isFinite(Number(item?.costo_totale)) ? Number(item.costo_totale) : 0;
    // Il numero ordini viene protetto con la stessa regola usata per il costo.
    const totalOrders = Number.isFinite(Number(item?.numero_ordini_totali)) ? Number(item.numero_ordini_totali) : 0;
    // La media backend viene mantenuta per i supplier configurati e normalizzata per sicurezza.
    const averageCost = Number.isFinite(Number(item?.costo_medio_per_ordine)) ? Number(item.costo_medio_per_ordine) : 0;
    // L'oggetto restituito conserva esclusivamente valori pronti per aggregazioni e formattazione.
    return {
        // supplier è il codice normalizzato del gruppo originario.
        supplier,
        // costo_totale partecipa alla quota sul totale complessivo.
        costo_totale: totalCost,
        // numero_ordini_totali partecipa al totale e alla media del gruppo OTHER.
        numero_ordini_totali: totalOrders,
        // costo_medio_per_ordine resta il valore calcolato server-side per il singolo supplier.
        costo_medio_per_ordine: averageCost,
    };
}

// La funzione produce sempre i tre corrieri configurati e la quarta voce aggregata richiesta dal referente.
export function buildCarrierCostGroups(items: CostiPerCorriereItem[]): CarrierCostGroup[] {
    // La sorgente viene normalizzata una volta sola prima di qualsiasi filtro o somma.
    const normalizedItems = (Array.isArray(items) ? items : []).map(normalizeCarrierItem);
    // Il set rende esplicita e veloce la distinzione tra pipeline configurate e altri supplier.
    const configuredCodes = new Set<string>(CONFIGURED_CARRIER_CODES);
    // Le righe senza supplier non possono essere attribuite e non vengono mostrate come un falso fornitore.
    const attributableItems = normalizedItems.filter((item) => item.supplier.length > 0);
    // Ogni corriere configurato mantiene una voce indipendente anche quando non possiede dati nel periodo.
    const configuredGroups = CONFIGURED_CARRIER_CODES.map<CarrierCostGroup>((carrierCode) => {
        // Il backend restituisce al massimo una riga aggregata per supplier; in assenza si usa una riga a zero.
        const item = attributableItems.find((candidate) => candidate.supplier === carrierCode);
        // Il gruppo configurato conserva il proprio codice e non ingloba altri supplier.
        return {
            // supplier collega il gruppo ai metadati cromatici esistenti.
            supplier: carrierCode,
            // label mantiene il nome storico visibile nella dashboard.
            label: carrierCode,
            // costo_totale usa il dato backend oppure zero se il periodo non contiene ordini.
            costo_totale: item?.costo_totale ?? 0,
            // numero_ordini_totali usa il dato backend oppure zero se il periodo non contiene ordini.
            numero_ordini_totali: item?.numero_ordini_totali ?? 0,
            // costo_medio_per_ordine usa il calcolo backend senza ricalcolarlo nel browser.
            costo_medio_per_ordine: item?.costo_medio_per_ordine ?? 0,
            // includedSuppliers esplicita che la voce contiene soltanto il relativo corriere.
            includedSuppliers: [carrierCode],
            // I corrieri configurati hanno già una card autonoma e non richiedono una seconda suddivisione.
            breakdown: [],
        };
    });
    // Tutti i supplier estranei alla configurazione corrente confluiscono nella voce “Altri fornitori”.
    const otherItems = attributableItems.filter((item) => !configuredCodes.has(item.supplier));
    // Il totale economico aggrega i costi restituiti dal backend senza inventare valori per gli Unmatched.
    const otherTotalCost = otherItems.reduce((sum, item) => sum + item.costo_totale, 0);
    // Il totale ordini aggrega soltanto i record Matched già conteggiati dal servizio.
    const otherTotalOrders = otherItems.reduce((sum, item) => sum + item.numero_ordini_totali, 0);
    // La media del gruppo deve essere ponderata sugli ordini e non essere la media semplice dei supplier.
    const otherAverageCost = otherTotalOrders > 0 ? otherTotalCost / otherTotalOrders : 0;
    // I codici inclusi sono ordinati per offrire un riepilogo stabile e leggibile nella UI.
    // La mini-suddivisione ordina i supplier per costo decrescente e usa il codice come spareggio stabile.
    const breakdown = [...otherItems].sort((left, right) => {
        // Il costo maggiore appare per primo perché rappresenta il contributo più rilevante al gruppo.
        const costDifference = right.costo_totale - left.costo_totale;
        // A parità di costo l'ordine alfabetico rende il risultato deterministico.
        return costDifference !== 0 ? costDifference : left.supplier.localeCompare(right.supplier);
    });
    // L'elenco testuale deriva dallo stesso dettaglio per impedire divergenze tra nomi e valori mostrati.
    const includedSuppliers = breakdown.map((item) => item.supplier);
    // Il quarto gruppo espone i totali richiesti al click senza perdere l'identità dei supplier sottostanti.
    const otherGroup: CarrierCostGroup = {
        // OTHER è una chiave visuale e non viene mai inviata al backend come supplier reale.
        supplier: OTHER_CARRIERS_GROUP_CODE,
        // L'etichetta chiarisce che la card contiene più fornitori.
        label: "Altri fornitori",
        // costo_totale è la somma di tutti i supplier non configurati.
        costo_totale: otherTotalCost,
        // numero_ordini_totali è la somma degli ordini Matched degli stessi supplier.
        numero_ordini_totali: otherTotalOrders,
        // costo_medio_per_ordine è calcolato sull'intero gruppo aggregato.
        costo_medio_per_ordine: otherAverageCost,
        // includedSuppliers consente alla UI di dichiarare la composizione del gruppo.
        includedSuppliers,
        // breakdown permette di mostrare il contributo economico di ogni supplier senza nuove chiamate API.
        breakdown,
    };
    // L'ordine stabile preserva GLS/BRT/TNT e aggiunge “Altri fornitori” come quarta scelta.
    return [...configuredGroups, otherGroup];
}

// La funzione calcola la quota usando tutti i gruppi mostrati, così le percentuali sommano sempre al 100%.
export function calculateCarrierCostShare(value: number, total: number): number {
    // Un totale o un valore non positivo non può produrre una percentuale significativa.
    if (total <= 0 || value <= 0) return 0;
    // La quota percentuale resta non arrotondata fino alla formattazione visuale.
    return (value / total) * 100;
}
