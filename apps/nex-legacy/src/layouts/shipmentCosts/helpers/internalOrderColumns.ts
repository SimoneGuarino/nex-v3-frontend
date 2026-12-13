// Il tipo descrive esclusivamente le proprietà lette da TableVirtualized per le colonne AS400 condivise.
export interface ShipmentInternalOrderColumn {
    // key seleziona il valore diretto o l'oggetto internalOrder della riga normalizzata.
    key: string;
    // secKey seleziona il campo annidato quando la sorgente è internalOrder.
    secKey?: string;
    // label espone all'utente un nome funzionale e non la sigla tecnica AS400.
    label: string;
    // sort resta disabilitato finché il backend non ordina questi campi sull'intero dataset.
    sort: false;
    // sortType documenta il significato numerico delle misure che non usano il formatter euro.
    sortType?: "number";
    // type abilita il formatter monetario condiviso della tabella virtualizzata.
    type?: "eur";
    // width mantiene leggibili le intestazioni durante lo scroll orizzontale.
    width: number;
    // onHover abilita il tooltip soltanto per i testi che possono essere particolarmente lunghi.
    onHover?: boolean;
}

// L'array è l'unica definizione dei 27 campi AS400 condivisi dalle tabelle Matched e Unmatched interna.
export const SHIPMENT_INTERNAL_ORDER_COLUMNS: ShipmentInternalOrderColumn[] = [
    // Il codice cliente conserva gli zeri iniziali perché viene letto come testo.
    { key: "internalOrder", secKey: "codiceCliente", label: "Codice cliente", sort: false, width: 150 },
    // Il tipo documento sostituisce la sigla tecnica TTPDO usata nel file sorgente.
    { key: "internalOrder", secKey: "tipoDocumento", label: "Tipo documento", sort: false, width: 150 },
    // Il canale di vendita conserva gli zeri iniziali perché viene mostrato come testo.
    { key: "internalOrder", secKey: "canaleVenditaScorte", label: "Canale di vendita", sort: false, width: 170 },
    // La ragione sociale usa una colonna più ampia e il tooltip per i nomi lunghi.
    { key: "internalOrder", secKey: "ragioneSocialeCliente", label: "Ragione sociale cliente", sort: false, width: 240, onHover: true },
    // Data ordine usa la label italiana preparata dal normalizzatore condiviso.
    { key: "dataOrdineLabel", label: "Data ordine", sort: false, width: 140 },
    // Il magazzino resta testuale per non perdere gli zeri iniziali.
    { key: "internalOrder", secKey: "codiceMagazzino", label: "Magazzino", sort: false, width: 130 },
    // La modalità di pagamento espone il codice AS400 con una label funzionale.
    { key: "internalOrder", secKey: "codiceModalitaPagamento", label: "Modalità di pagamento", sort: false, width: 190 },
    // Numero bolla resta vuoto quando il documento non è disponibile.
    { key: "internalOrder", secKey: "numeroBolla", label: "Numero bolla", sort: false, width: 150 },
    // Data bolla usa la label italiana preparata dal normalizzatore condiviso.
    { key: "dataBollaLabel", label: "Data bolla", sort: false, width: 140 },
    // Numero fattura conserva il riferimento amministrativo come testo.
    { key: "internalOrder", secKey: "numeroFattura", label: "Numero fattura", sort: false, width: 160 },
    // Data fattura usa la label italiana preparata dal normalizzatore condiviso.
    { key: "dataFatturaLabel", label: "Data fattura", sort: false, width: 140 },
    // Il valore contrassegno usa il formatter euro già adottato dalle colonne economiche.
    { key: "internalOrder", secKey: "valoreContrassegno", label: "Valore contrassegno", sort: false, type: "eur", width: 180 },
    // Totale ordine rimane numerico e utilizzabile nel confronto visivo.
    { key: "internalOrder", secKey: "valtotTotale", label: "Totale ordine", sort: false, type: "eur", width: 150 },
    // La modalità di spedizione sostituisce il codice tecnico TCDSP.
    { key: "internalOrder", secKey: "codiceModalitaSpedizione", label: "Modalità di spedizione", sort: false, width: 190 },
    // La modalità di consegna sostituisce il codice tecnico TCDCO.
    { key: "internalOrder", secKey: "codiceModalitaConsegna", label: "Modalità di consegna", sort: false, width: 190 },
    // Il codice vettore AS400 resta distinto dal fornitore normalizzato mostrato all'inizio.
    { key: "internalOrder", secKey: "carrierCode", label: "Codice vettore AS400", sort: false, width: 190 },
    // Il peso dichiara esplicitamente l'unità di misura.
    { key: "internalOrder", secKey: "pesoKg", label: "Peso (kg)", sort: false, sortType: "number", width: 130 },
    // Il volume dichiara esplicitamente i metri cubi.
    { key: "internalOrder", secKey: "volumeM3", label: "Volume (m³)", sort: false, sortType: "number", width: 140 },
    // Il numero colli resta numerico senza aggiungere suffissi visivi.
    { key: "internalOrder", secKey: "colli", label: "Numero colli", sort: false, sortType: "number", width: 140 },
    // Contrassegno espone il valore funzionale ricevuto da AS400.
    { key: "internalOrder", secKey: "contrassegno", label: "Contrassegno", sort: false, width: 150 },
    // L'utente ultima modifica identifica l'operatore AS400 sorgente.
    { key: "internalOrder", secKey: "utenteUltimaManutenzione", label: "Utente ultima modifica", sort: false, width: 200, onHover: true },
    // Area geografica conserva il codice territoriale AS400.
    { key: "internalOrder", secKey: "areaGeografica", label: "Area geografica", sort: false, width: 160 },
    // Località cliente usa il tooltip per evitare di allargare eccessivamente la tabella.
    { key: "internalOrder", secKey: "localitaCliente", label: "Località cliente", sort: false, width: 180, onHover: true },
    // Provincia cliente mostra la sigla territoriale di destinazione.
    { key: "internalOrder", secKey: "provinciaCliente", label: "Provincia cliente", sort: false, width: 170 },
    // Lo sconto trasporto dichiara l'unità percentuale nella label.
    { key: "internalOrder", secKey: "percentualeScontoTrasporto", label: "Sconto trasporto (%)", sort: false, sortType: "number", width: 190 },
    // Trasporto a valore espone il componente AS400 senza duplicare la colonna Trasporto principale.
    { key: "internalOrder", secKey: "valoreTrasportoIntero", label: "Trasporto a valore", sort: false, type: "eur", width: 180 },
    // Trasporto percentuale completa l'ultimo componente economico del file sorgente.
    { key: "internalOrder", secKey: "valoreTrasportoPercentuale", label: "Trasporto percentuale", sort: false, type: "eur", width: 200 },
];
