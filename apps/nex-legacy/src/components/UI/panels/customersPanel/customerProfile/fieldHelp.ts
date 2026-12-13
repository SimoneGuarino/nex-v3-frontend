/**
 * Testi guida della Profilazione NEX.
 *
 * La micro-copy INTERNAL e' allineata al Manuale d'uso commerciale.
 * Per la scheda EXTERNAL i testi descrivono i campi gia' presenti nel contratto applicativo;
 * restano centralizzati qui per evitare duplicazioni e consentire un successivo allineamento
 * con la matrice funzionale definitiva della profilazione esterna.
 */
/**
 * Etichetta business univoca della specializzazione del cliente.
 * Il contratto dati resta `identity.specializations`, mentre il campo
 * intervista mantiene il fieldKey legacy `MICROSETTORI`.
 */
export const CUSTOMER_PROFILE_SPECIALIZATION_LABEL = "Specializzazione";

export const CUSTOMER_PROFILE_FIELD_HELP = {
    macroSector: "Macrosettore NEX basato sul dizionario AS400 (MAS). La domanda sulla modalità di servizio dell'intervista imposta WZ (Cash and Carry) oppure SC (Spedizione), senza modificare l'anagrafica AS400.",
    microSector: "Che tipo di azienda è. È l'identità principale del cliente e dipende dal canale.",
    specializations: "Aree di specializzazione del cliente. Puoi selezionare fino a sei voci: fino a tre aree principali, una per MEPA / Gare e fino a due per assistenza, assemblaggio e noleggio. La prima è quella prevalente.",

    targetCustomer: "Seleziona uno o più tipi di clienti: privati, PMI, enterprise, pubblica amministrazione e altri.",
    servedMarket: "Seleziona uno o più settori economici in cui operano i clienti, ad esempio sanità, industria o education.",

    productLines: "Le famiglie di prodotto che tratta abitualmente. Sono ammesse più voci.",
    foceldaFocusBrands: "Selezione multipla. Le marche focus Focelda che il cliente tratta e su cui vogliamo sviluppare il rapporto.",
    otherFoceldaBrands: "Selezione multipla ordinata per priorità: la prima marca selezionata ha priorità 1. Include le marche Focelda fuori focus che il cliente tratta.",
    nonFoceldaBrands: "Cerca i brand Focelda presenti in AS400 o le voci condivise: i brand Focelda vengono assegnati automaticamente ai selettori Focus o Altri brand, mentre qui restano le marche esterne. Puoi registrare una nuova marca.",
    certifications: "Cerca tra i brand Focelda presenti in AS400 e le certificazioni/qualifiche condivise, oppure registra una nuova voce.",
    companyCertifications: "Certificazioni e standard aziendali del cliente. Seleziona una o più voci dal catalogo condiviso.",
    partnerships: "Selezione multipla. Solo le marche per cui il cliente è certificato e Focelda è distributore diretto.",

    buServer: "Indica se il cliente lavora su server e infrastruttura.",
    buAudioVideo: "Indica se il cliente lavora su audio video e sale conferenze.",
    buCybersecurity: "Indica se il cliente lavora su cybersecurity.",

    employeeCount: "Numero di dipendenti del cliente. Il dato può provenire da CreditSafe ma va confermato.",
    technicianCount: "Numero di tecnici interni: indica la capacità del cliente di installare e fornire assistenza.",
    registrationPotential: "NEX propone una fascia usando fatturato e gli altri parametri CreditSafe disponibili. La proposta non sostituisce la decisione dell'utente: confermala esplicitamente prima del salvataggio.",
    commercialPotential: "Valutazione del potenziale commerciale espressa dall'Area Manager dopo la presa in carico.",
    assessmentNote: "Motivazione della valutazione del potenziale commerciale.",
    source: "Da dove provengono le informazioni inserite nella profilazione.",

    linkType: "Collegamenti associa uno o più clienti correlati a questo cliente; Gruppo identifica società appartenenti allo stesso gruppo societario.",
    linkedCustomer: "Seleziona prima il tipo di collegamento. Il selettore dei clienti resta disabilitato finché il tipo non è definito.",
    linkedCustomerSubentro: "Seleziona uno o più clienti collegati a questo cliente.",
    linkedCustomerGroup: "Seleziona uno o più clienti appartenenti allo stesso gruppo societario.",

    externalGeneralNote: "Contesto generale utile alla profilazione esterna e alla preparazione della visita commerciale.",
    externalVisitedAt: "Data e ora in cui è avvenuta la visita o l'incontro con il cliente.",
    externalClassification: "Classificazione sintetica della visita secondo le voci governate dal Registry.",
    externalOutcome: "Esito operativo della visita secondo le voci governate dal Registry.",
    externalNextAction: "Azione successiva da svolgere in seguito alla visita o al contatto con il cliente.",
    externalContactName: "Nome del referente incontrato o contattato durante l'attività esterna.",
    externalContactRole: "Ruolo o funzione aziendale del referente incontrato o contattato.",
    externalNextActionAt: "Data prevista o scadenza entro cui eseguire la prossima azione selezionata.",
    externalVisitNote: "Sintesi della visita: informazioni emerse, esigenze, criticità e indicazioni utili al follow-up.",
} as const;
