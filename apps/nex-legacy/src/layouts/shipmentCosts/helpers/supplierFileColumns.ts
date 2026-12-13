// SupplierFileData mantiene allineato il contratto della tabella con la risposta API.
import type { OrphanUnmatchedShippingCostItem, SupplierColumnCatalogItem, SupplierFileData } from "../fetchdata/orphanUnmatchedData";
// normalizeShipmentTableRow prepara i campi operativi già condivisi dalle tabelle Costi.
import { normalizeShipmentTableRow } from "./tableRows";

// ShipmentSupplierFileColumn descrive le opzioni lette dalla tabella virtualizzata per ogni colonna sorgente.
export interface ShipmentSupplierFileColumn {
    // key seleziona l'oggetto annidato preparato per la tabella.
    key: "supplierFileTable";
    // secKey coincide con l'etichetta sorgente o con l'etichetta comune preparata dal backend.
    secKey: string;
    // label mostra l'intestazione del documento oppure il nome comune delle varianti equivalenti.
    label: string;
    // Il sort resta disabilitato perché il backend non ordina questi campi sull'intero dataset.
    sort: false;
    // width offre spazio sufficiente alle intestazioni dei diversi tracciati.
    width: number;
    // onHover permette di leggere per intero i valori lunghi senza allargare ulteriormente la griglia.
    onHover: true;
}

// createSupplierFileColumn centralizza la configurazione grafica delle colonne ricavate dalle righe paginate.
function createSupplierFileColumn(key: string, label: string): ShipmentSupplierFileColumn {
    // La factory mantiene uniforme la presentazione di tutte le intestazioni naturali.
    return {
        // supplierFileTable contiene soltanto i valori originali pronti per la griglia.
        key: "supplierFileTable",
        // secKey usa la chiave testuale ricevuta dal backend, inclusi spazi e sigle del corriere.
        secKey: key,
        // La label rende visibile la stessa chiave usata per recuperare il valore della cella.
        label,
        // Le colonne dinamiche non promettono un ordinamento globale non supportato dall'API.
        sort: false,
        // Una larghezza uniforme mantiene gestibile lo scorrimento orizzontale.
        width: 190,
        // Il tooltip rende accessibili testi più lunghi della cella.
        onHover: true,
    };
}

// buildSupplierColumnCatalogFromRows crea un fallback dai dati già caricati se la rotta catalogo non risponde.
export function buildSupplierColumnCatalogFromRows(rows: Array<{ supplier?: unknown; supplierFile?: SupplierFileData | null }>): SupplierColumnCatalogItem[] {
    // catalog conserva separatamente la stessa intestazione quando appartiene a corrieri diversi.
    const catalog = new Map<string, SupplierColumnCatalogItem>();
    // Ogni riga contribuisce soltanto con supplier e nomi delle colonne originali.
    rows.forEach((row) => {
        // supplier viene uniformato per produrre opzioni coerenti nel menu.
        const supplier = String(row.supplier ?? "").trim().toUpperCase();
        // Un record senza corriere non può diventare una scelta comprensibile.
        if (!supplier) return;
        // Le intestazioni mancanti indicano dati legacy non ancora reimportati.
        const headers = Object.keys(row.supplierFile?.originalFields ?? {});
        // Ogni intestazione mantiene la posizione incontrata nella riga.
        headers.forEach((header, order) => {
            // identity evita collisioni tra corrieri che usano lo stesso nome.
            const identity = `${supplier}\u0000${header}`;
            // La prima occorrenza stabilisce ordine e testo della colonna.
            if (!catalog.has(identity)) catalog.set(identity, { supplier, key: header, label: header, order });
        });
    });
    // Il risultato segue ordine del corriere e posizione naturale del file.
    return [...catalog.values()].sort((left, right) => left.supplier.localeCompare(right.supplier, "it-IT") || left.order - right.order || left.label.localeCompare(right.label, "it-IT"));
}

// mergeSupplierColumnCatalog unisce risposta backend e fallback paginato senza duplicare opzioni.
export function mergeSupplierColumnCatalog(current: SupplierColumnCatalogItem[], incoming: SupplierColumnCatalogItem[]): SupplierColumnCatalogItem[] {
    // merged parte dal catalogo già disponibile per non cambiare l'ordine del menu durante lo scroll.
    const merged = new Map(current.map((item) => [`${item.supplier}\u0000${item.key}`, item]));
    // changed distingue una vera nuova intestazione da una pagina che ripete lo schema già noto.
    let changed = false;
    // Le nuove intestazioni vengono aggiunte soltanto quando non erano già note.
    incoming.forEach((item) => {
        // identity distingue lo stesso campo presente in due file differenti.
        const identity = `${item.supplier}\u0000${item.key}`;
        // Il catalogo backend o la prima pagina mantengono la precedenza.
        if (!merged.has(identity)) {
            // La nuova voce estende realmente il catalogo disponibile nel menu.
            merged.set(identity, item);
            // Il flag autorizza un nuovo riferimento soltanto quando React deve aggiornare la UI.
            changed = true;
        }
    });
    // Lo stesso riferimento evita render ed effetti sulle colonne quando una pagina non aggiunge intestazioni.
    return changed ? [...merged.values()] : current;
}

// buildSelectedSupplierFileColumns espone soltanto i campi dei corrieri attivati nell'intestazione.
export function buildSelectedSupplierFileColumns(catalog: SupplierColumnCatalogItem[], selectedSuppliers: string[]): ShipmentSupplierFileColumn[] {
    // selected rende costante il controllo anche con molti campi futuri.
    const selected = new Set(selectedSuppliers.map((supplier) => supplier.trim().toUpperCase()));
    // seen riunisce le colonne equivalenti condivise da più corrieri selezionati.
    const seen = new Set<string>();
    // columns mantiene l'ordine con cui i corrieri e i relativi campi compaiono nel catalogo.
    const columns: ShipmentSupplierFileColumn[] = [];
    // Ogni voce viene valutata senza condizioni specifiche per BRT, GLS o TNT.
    catalog.forEach((item) => {
        // I corrieri non selezionati non devono allargare la tabella.
        if (!selected.has(item.supplier.trim().toUpperCase())) return;
        // Una colonna comune già aggiunta resta unica nella griglia.
        if (seen.has(item.key)) return;
        // La chiave viene registrata prima di creare la configurazione visiva.
        seen.add(item.key);
        // La factory condivisa mantiene uniforme larghezza, tooltip e ordinamento disabilitato.
        columns.push(createSupplierFileColumn(item.key, item.label));
    });
    // L'array vuoto rappresenta lo stato iniziale con le sole colonne operative.
    return columns;
}

// withSupplierFileTableView copia i soli valori originali nell'oggetto annidato letto dalla griglia.
export function withSupplierFileTableView<T extends { supplierFile?: SupplierFileData | null }>(row: T): T & { supplierFileTable: Record<string, string> } {
    // originalFields può mancare sui documenti creati prima del nuovo formato di importazione.
    const originalFields = row.supplierFile?.originalFields ?? {};
    // La nuova riga conserva i campi operativi preparati dagli altri normalizzatori UI.
    return {
        // Le proprietà ricevute restano immutate.
        ...row,
        // Una copia evita che la tabella possa mutare accidentalmente il DTO della risposta.
        supplierFileTable: { ...originalFields },
    };
}

// normalizeOrphanSupplierTableRow compone i due normalizzatori tramite un riferimento stabile di modulo.
export function normalizeOrphanSupplierTableRow(row: OrphanUnmatchedShippingCostItem) {
    // La funzione non viene ricreata durante i render, quindi il hook paginato non riavvia la fetch all'infinito.
    return withSupplierFileTableView(normalizeShipmentTableRow(row));
}
