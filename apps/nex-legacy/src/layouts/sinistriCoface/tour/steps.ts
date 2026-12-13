import {
    CUSTOMER_PANEL_GLOBAL_CLOSE_STEP,
    CUSTOMER_PANEL_GLOBAL_OPEN_STEP,
} from "components/UI/panels/customersPanel/tour-system-utils/tours";
import type { Step } from "tour/types";
import {
    DEFAULT_SINISTRI_COFACE_TOUR_PERMISSIONS,
    type SinistriCofaceTourPermissions,
} from "./types";

/**
 * Registry locale dei selector tour della sezione Sinistri COFACE.
 *
 * Tenerli qui evita stringhe duplicate tra:
 * - step del tour;
 * - lock delle interazioni nei componenti;
 * - actions o helper aggiunti in futuro.
 *
 * Regola pratica:
 * ogni nuovo elemento guidato dal tour dovrebbe registrare prima il selector qui.
 */
export const SINISTRI_COFACE_TOUR_SELECTORS = {
    welcome: '[data-tour="welcome-sinistri"]',
    filtersButton: '[data-tour="topbar-filters"]',
    filtersPanel: '[data-tour="filters-panel"]',
    exportButton: '[data-tour="topbar-export"]',
    exportPanel: '[data-tour="export-panel"]',
    createButton: '[data-tour="topbar-create"]',
    createPanel: '[data-tour="create-panel"]',
    createPanelClose: '[data-tour="create-panel-close"]',
    boxes: '[data-tour="box-sinistri"]',
    trend: '[data-tour="trend-charts"]',
    trendButton: '[data-tour="trend-button"]',
    trendPanel: '[data-tour="trend-panel"]',
    praticheBarChart: '[data-tour="pratiche-bar-chart"]',
    claimDialogBox: '[data-tour="claim-dialog-box"]',
    clientiButton: '[data-tour="clienti-button"]',
    panel: '[data-tour="scheda-cliente"]',
    modificheButton: '[data-tour="modifiche-button"]',
    modifichePanel: '[data-tour="modifiche-panel"]',
    modDatiPratica: '[data-tour="mod-dati-pratica"]',
    modClienteAgente: '[data-tour="mod-cliente-agente"]',
    modDettPratica: '[data-tour="mod-dett-pratica"]',
    tabValoriEconomici: '[data-tour="tab-valori-economici"]',
    modValoriEconomici: '[data-tour="mod-valori-economici"]',
    tabNoteEAllegati: '[data-tour="tab-note-e-allegati"]',
    modNoteEAllegati: '[data-tour="mod-note-e-allegati"]',
    modAllegati: '[data-tour="mod-allegati"]',
    modPanelClose: '[data-tour="mod-panel-close"]',
    deleteButtonPractice: '[data-tour="delete-button-practice"]',
    infoPractice: '[data-tour="info-practice"]',
    tabPracticeEconomics: '[data-tour="tab-practice-economics"]',
    infoPracticeEconomics: '[data-tour="info-practice-economics"]',
    tabPracticeDetails: '[data-tour="tab-practice-details"]',
    infoPracticeDetails: '[data-tour="info-practice-details"]',
    globalTourEntry: '[data-tour="global-tour-entry"]',
    tourMenuStart: ".tour-menu-start",
    tourModalStart: '[data-tour="tour-modal-start"]',
} as const;

/**
 * Step di benvenuto condiviso da tutti i percorsi.
 *
 * Lo isoliamo perché il blocco create deve partire subito dopo questo step,
 * senza aspettare gli altri elementi introduttivi della pagina.
 */
const SINISTRI_COFACE_WELCOME_STEP: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.welcome,
        title: "Sinistri COFACE",
        description:
            "La sezione “Sinistri COFACE” consente di consultare e monitorare le pratiche assicurative e legali collegate ai clienti, visualizzando informazioni riepilogative, stato di avanzamento, importi, recuperi, indennizzi, aggiornamenti e documenti allegati. Sono disponibili strumenti di ricerca, filtri ed esportazione per facilitare il controllo e la gestione delle informazioni.",
        side: "bottom",
    },
];

/**
 * Flusso guidato di creazione pratica.
 *
 * Questo blocco viene incluso solo per gli utenti che hanno `canCreate`.
 * Usiamo un ingresso dedicato dalla top bar e una chiusura dedicata della
 * modale, così il percorso resta chiaro anche se la UI reale è condivisa con
 * il flusso di modifica.
 */
const SINISTRI_COFACE_CREATE_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.createButton,
        title: "Nuova pratica",
        description: "Cliccando su “Nuova pratica” è possibile aprire la modale di creazione e iniziare una nuova pratica COFACE.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.createButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.createPanel,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.createPanel,
        title: "Pannello di creazione pratica COFACE",
        description: "Nella modale di creazione è possibile compilare i dati essenziali della nuova pratica: cliente, agente, dettagli operativi, valori economici, note e allegati da associare al salvataggio.",
        hint: "Durante la creazione alcuni campi sono obbligatori e gli allegati verranno collegati alla pratica al termine del salvataggio.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modClienteAgente,
        title: "Cliente e agente",
        description: "Il box permette di compilare i campi relativi al cliente e all'agente della pratica, serve dunque a collegare subito la nuova pratica al cliente corretto e al relativo agente.",
        side: "right",
        hint: "Il cliente e codice agente sono campi obbligatori durante la creazione.",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modDettPratica,
        title: "Dettagli pratica",
        description: "Il box permette di compilare i dati operativi principali della nuova pratica, come anno di competenza, data segnalazione, canale e tipo fido.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabValoriEconomici,
        title: "Apri la scheda valori economici",
        description: "Il tab “Valori Economici” porta nell'area dedicata agli importi della nuova pratica.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabValoriEconomici,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.modValoriEconomici,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modValoriEconomici,
        title: "Valori economici",
        description: "In questa sezione è possibile valorizzare gli importi della pratica. Per poter salvare, deve essere presente almeno un valore economico.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabNoteEAllegati,
        title: "Apri la scheda note e allegati",
        description: "Il tab “Note e Allegati” permette di entrare nell'area dedicata alle note operative e agli allegati della nuova pratica.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabNoteEAllegati,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.modNoteEAllegati,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modNoteEAllegati,
        title: "Note operative",
        description: "All'interno del box è possibile inserire appunti utili alla lavorazione della nuova pratica.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modAllegati,
        title: "Allegati",
        description: "Attraverso il pulsante di upload è possibile caricare gli allegati già in fase di creazione: verranno associati automaticamente alla pratica dopo il salvataggio.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.createPanelClose,
        title: "Chiudi la scheda di creazione",
        description: "Clicca sulla X per chiudere la modale di creazione e continuare il tour.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.createPanelClose,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.filtersButton,
        blockNextUntilAdvance: true,
    },
];

/**
 * Step introduttivi della pagina dopo il welcome e, se presente, dopo il create.
 *
 * Li teniamo separati dal benvenuto per poter inserire il blocco create
 * immediatamente dopo il primo `data-tour="welcome-sinistri"`.
 */
const SINISTRI_COFACE_BASE_INTRO_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.filtersButton,
        title: "Filtri",
        description: "Da questo comando è possibile aprire i filtri della pagina, utili per cambiare il perimetro dei dati mostrati in box, grafici e card pratica.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.filtersButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.filtersPanel,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.filtersPanel,
        title: "Pannello dei Filtri",
        description:
            "Attraverso i filtri è possibile restringere l'analisi per anno di competenza, cliente e agente, così da verificare rapidamente come cambia il comportamento delle pratiche COFACE nei diversi casi d'uso.",
        side: "left",
        enterWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.filtersPanel,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.exportButton,
        title: "Esporta",
        description: "Da questo comando è possibile aprire gli strumenti di export, pensati per estrarre il risultato corrente dei filtri precedentemente impostati.",
        side: "left",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.exportButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.exportPanel,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.exportPanel,
        title: "Pannello di Esportazione",
        description: "Nel pannello di esportazione è possibile generare un output dei dati visibili, utile per controlli, condivisione o analisi.",
        hint: "È possibile scaricare i dati in formato Excel o CSV.",
        side: "left",
        enterWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.exportPanel,
    },
];

/**
 * Seconda parte del percorso, sempre uguale per tutti.
 *
 * Qui prosegue il tour dopo i blocchi introduttivi, mostrando panoramiche,
 * card pratica e scheda cliente.
 */
const SINISTRI_COFACE_BASE_FEATURE_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.boxes,
        title: "Panoramica indicatori",
        description: "Questi box sintetizzano i KPI principali delle pratiche COFACE e servono a visualizzare nell'immediato il totale delle pratiche e degli allegati, indennizzi, insoluti, perdite e recuperi.",
        side: "bottom",
        hint: "Tutti i dati sono relativi agli anni selezionati nei filtri.",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.trend,
        title: "Trend",
        description: "Il grafico mostra l'evoluzione temporale delle metriche COFACE e aiuta a leggere come cambiano insoluti, indennizzi, perdite o recuperi nel periodo selezionato.",
        important: "Di default il grafico mostra gli insoluti mese per mese dell'anno preimpostato, ma è possibile confrontare i dati anno per anno impostando le annualità nei filtri.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.trendButton,
        title: "Metriche Trend",
        description: "Cliccando sul pulsante, è possibile aprire il menù che controlla quale metrica usare nel grafico trend.",
        side: "left",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.trendButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.trendPanel,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.trendPanel,
        title: "Metriche Trend",
        description: "Il pannello permette di scegliere una metrica alla volta per il trend, in modo da isolare il comportamento di insoluti e insoluti assicurati, indennizzi lordi e netti, perdite o recuperi.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.praticheBarChart,
        title: "Pratiche",
        description: "Il grafico a barre mette in evidenza, per ogni claim, stato sintetico e metriche economiche.",
        hint: "Posizionando il mouse sopra un bar, è possibile visualizzare i dati nel dettaglio. Vengono infatti mostrati i dati del cliente e della pratica, l'anno di competenza, il credito insoluto e assicurato, la copertura e l'indennizzo netto.",
        side: "left",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.claimDialogBox,
        title: "Panoramica COFACE",
        description: "Ogni card rappresenta una pratica COFACE e concentra le azioni principali: consultazione rapida, accesso alla scheda cliente, modifica e, se consentito, eliminazione.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.infoPractice,
        title: "Sintesi pratica",
        description: "La tab Sintesi offre una lettura veloce della pratica, mostrando i valori di Credito insoluto e assicurato, Indennizzo netto e Perdita.",
        hint: "Al di sotto dei valori di sintesi viene mostrata la data di segnalazione della pratica e il numero di allegati contenuti in essa se presenti.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeEconomics,
        title: "Apri la scheda Economici",
        description: "Cliccando sul tab “Economici” è possibile visualizzare il dettagli economici della paratica.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeEconomics,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeEconomics,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeEconomics,
        title: "Scheda Economici",
        description: "All'interno della card sono contenuti i principali importi della pratica in forma compatta, utile per controllare rapidamente esposizione, copertura e indennizzi sottoforma di dati sintetici.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeDetails,
        title: "Apri la scheda Dettagli",
        description: "Cliccando sul tab “Dettagli” si avrà accesso a ulteriori dati informativi e di dettaglio relativi alla pratica.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeDetails,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeDetails,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeDetails,
        title: "Scheda Dettagli",
        description: "La card Dettagli mostra le informazioni operative della pratica e le note interne, in modo da poter leggere con maggiore rapidità il contesto e le note della pratica.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.clientiButton,
        title: "Apri la scheda cliente",
        description: "Cliccando sul pulsante, è possibile aprire la scheda del cliente collegato alla pratica, utile per passare dal claim al contesto anagrafico senza lasciare la pagina.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.clientiButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.panel,
        blockNextUntilAdvance: true,
    },
    {
        ...CUSTOMER_PANEL_GLOBAL_OPEN_STEP,
    },
    {
        ...CUSTOMER_PANEL_GLOBAL_CLOSE_STEP,
    },
];

/**
 * Step dedicati al flusso di modifica pratica.
 *
 * Tenerli in un blocco separato ci permette di rimuoverli in massa quando
 * l'utente non puo modificare, senza toccare il resto del tour.
 */
const SINISTRI_COFACE_UPDATE_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modificheButton,
        title: "Apri la scheda modifiche",
        description: "Cliccando sul pulsante verrà aperta la modale di gestione della pratica, da cui è possibile aggiornare dati, importi, note e allegati della pratica selezionata.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.modificheButton,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.modifichePanel,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modifichePanel,
        title: "Pannello di modifica pratica COFACE",
        description: "La modale di modifica è il punto di lavoro completo sulla pratica: al suo interno è possibile intervenire sui dati operativi, sui valori economici, sulle note e sulla documentazione allegata.",
        hint: "All'apertura del pannello, i campi modificabili sono precompilati con i valori della pratica. Dopo aver modificato i dati, cliccando su “Salva modifiche” le variazioni vengono salvate, mentre per annullare basta cliccare su “Annulla”.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modDatiPratica,
        title: "Dati pratica",
        description: "Il primo blocco della modale raccoglie gli identificativi principali della pratica e serve a controllare il record su cui si sta lavorando.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modClienteAgente,
        title: "Cliente e agente",
        description: "Il box è utile per la gestione delle associazioni tra pratica, cliente e agente, mantenendo coerenti i riferimenti commerciali e anagrafici della pratica.",
        side: "right",
        hint: "Selezionando il codice agente dalla select, viene sempre visualizzato il nome dell'agente corrispondente associato alla pratica.",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modDettPratica,
        title: "Dettagli pratica",
        description: "In questa sezione è possibile aggiornare i campi operativi obbligatori e facoltativi, come anno di competenza, data segnalazione, canale e tipo fido.",
        side: "right",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabValoriEconomici,
        title: "Apri la scheda valori economici",
        description: "Il tab apre l'area dedicata agli importi della pratica, separando la manutenzione economica dai dati anagrafici e operativi.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabValoriEconomici,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.modValoriEconomici,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modValoriEconomici,
        title: "Valori economici",
        description: "All'interno del box, è possibile inserire o correggere gli importi della pratica; la validazione richiede almeno un valore economico compilato per consentire il salvataggio.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tabNoteEAllegati,
        title: "Apri la scheda note e allegati",
        description: "Da questo tab è possibile entrare nell'area dedicata al contesto operativo della pratica, con note interne e gestione documentale.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tabNoteEAllegati,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.modNoteEAllegati,
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modNoteEAllegati,
        title: "Note e allegati",
        description: "Questa sezione ospita le note operative della pratica e permette di documentare informazioni utili alla lavorazione.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modAllegati,
        title: "Allegati",
        description: "Attraverso il bottone di upload è possibile caricare nuovi file e, in modifica, gestire quelli già presenti sulla pratica per mantenere il fascicolo documentale aggiornato.",
        side: "bottom",
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.modPanelClose,
        title: "Chiudi la scheda di modifica",
        description: "Clicca sulla X per chiudere la modale di modifica e continuare il tour.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.modPanelClose,
            event: "click",
        },
        afterAdvanceWaitFor: SINISTRI_COFACE_TOUR_SELECTORS.deleteButtonPractice,
        blockNextUntilAdvance: true,
    },
];

/**
 * Step dedicato all'eliminazione pratica.
 *
 * Lo manteniamo isolato perché può comparire oppure sparire da solo in base
 * al permesso `canDelete`.
 */
const SINISTRI_COFACE_DELETE_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.deleteButtonPractice,
        title: "Elimina pratica",
        description: "Se il profilo utente lo consente, cliccando sull'icona del cestino è possibile rimuovere la pratica selezionata.",
        side: "bottom",
    },
];

/**
 * Step globali di riavvio tour riusati in molte sezioni.
 *
 * Li lasciamo separati per mantenere chiara la distinzione tra:
 * - step dominio Sinistri COFACE
 * - step di accesso/riavvio del sistema tour
 * In futuro potremmo anche spostarli in un modulo condiviso.
 */
export const SINISTRI_COFACE_RESTART_STEPS: Step[] = [
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.globalTourEntry,
        title: "Apri il menu utente",
        description:
            "Da qui apri il menu utente globale, che include anche l'accesso rapido per lanciare nuovamente il tour di questa pagina.",
        side: "bottom",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.globalTourEntry,
            event: "click",
        },
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tourMenuStart,
        title: "Avvia o ricomincia il tour",
        description:
            "Questa voce riavvia il tour guidato della sezione, utile per ripercorrere i flussi della pagina quando cambi qualcosa o devi fare onboarding.",
        side: "left",
        advanceOn: {
            selector: SINISTRI_COFACE_TOUR_SELECTORS.tourMenuStart,
            event: "click",
        },
        blockNextUntilAdvance: true,
    },
    {
        selector: SINISTRI_COFACE_TOUR_SELECTORS.tourModalStart,
        title: "Conferma e ricomincia il tour",
        description:
            "Questa conferma fa ripartire il tour dal primo step e riposiziona la UI nello stato iniziale previsto dal percorso guidato.",
        side: "bottom",
    },
];

/**
 * Export storico del percorso completo.
 *
 * Lo manteniamo per compatibilità con eventuali import esistenti, ma la pagina
 * Sinistri COFACE deve usare il builder runtime per rispettare i permessi reali.
 */
export const SINISTRI_COFACE_MAIN_STEPS: Step[] = [
    ...SINISTRI_COFACE_WELCOME_STEP,
    ...SINISTRI_COFACE_CREATE_STEPS,
    ...SINISTRI_COFACE_BASE_INTRO_STEPS,
    ...SINISTRI_COFACE_BASE_FEATURE_STEPS,
    ...SINISTRI_COFACE_UPDATE_STEPS,
    ...SINISTRI_COFACE_DELETE_STEPS,
];

/**
 * Builder permessi-aware degli step della sezione.
 *
 * Ordine applicato:
 * 1) welcome comune;
 * 2) blocco creazione, solo se `canCreate`;
 * 3) introduzione restante della pagina;
 * 4) funzionalità base della pagina;
 * 5) blocco modifica, solo se `canUpdate`;
 * 6) step eliminazione, solo se `canDelete`;
 * 7) step globali di riavvio tour.
 *
 * Nota importante:
 * se non mostriamo lo step delete, il bottone di chiusura della modale di
 * modifica non deve più attendere quel selector prima di far avanzare il tour.
 */
export function buildSinistriCofaceTourSteps(
    permissions: SinistriCofaceTourPermissions = DEFAULT_SINISTRI_COFACE_TOUR_PERMISSIONS
): Step[] {
    const updateSteps = permissions.canUpdate
        ? SINISTRI_COFACE_UPDATE_STEPS.map((step) => {
            if (
                step.selector === SINISTRI_COFACE_TOUR_SELECTORS.modPanelClose
                && !permissions.canDelete
            ) {
                return {
                    ...step,
                    afterAdvanceWaitFor: undefined,
                };
            }

            return step;
        })
        : [];

    return [
        ...SINISTRI_COFACE_WELCOME_STEP,
        ...(permissions.canCreate ? SINISTRI_COFACE_CREATE_STEPS : []),
        ...SINISTRI_COFACE_BASE_INTRO_STEPS,
        ...SINISTRI_COFACE_BASE_FEATURE_STEPS,
        ...updateSteps,
        ...(permissions.canDelete ? SINISTRI_COFACE_DELETE_STEPS : []),
        ...SINISTRI_COFACE_RESTART_STEPS,
    ];
}
