import type { Step } from "tour/types";
import type { RubricaTabKey } from "./components/TopBar";

export function buildRubricaTourSteps(canEdit: boolean): Step[] {
    return [
        {
            selector: '[data-tour="rubrica-welcome"]',
            title: "Lsd",
            description: `In questa pagina puoi consultare la rubrica interna dell'azienda, suddivisa per sedi e reparti. Puoi cercare i dipendenti in modo mirato e visualizzare le loro info di contatto. In Lsd puoi anche consultare metodi di pagamento, condizioni di garanzia e microsettori.`,
            side: "bottom",
        },
        {
            selector: '[data-tour="rubrica-tabella"]',
            title: "Rubrica",
            description: `Qui puoi vedere nella tabella i vari dipendenti con le relative informazioni di contatto come Interno, Sede, Numero di telefono della sede etc.`,
            side: "right",
        },
        ...(canEdit ? [{
            selector: '[data-tour="rubrica-tabella"]',
            title: "Modifica contatto",
            description: "Usa il pulsante di modifica nella riga del contatto per gestire gli override della Rubrica. I codici operativi e l'identità di accesso non cambiano.",
            side: "right" as const,
        }] : []),
        {
            selector: '[data-tour="rubrica-metodi-pagamento"]',
            title: "Metodi di pagamento",
            description: `Cliccando su "Metodi di pagamento", la tabella si aggiornerà mostrando i codici, le descrizioni e gli stati utilizzati in azienda.`,
            side: "right",
        },
        {
            selector: '[data-tour="rubrica-condizioni-garanzia"]',
            title: "Condizioni di garanzia",
            description: `Cliccando su "Condizioni di garanzia", la tabella mostrerà i dati relativi a brand, tipo di garanzia e altre informazioni correlate.`,
            side: "right",
        },
        {
            selector: '[data-tour="rubrica-microsettori"]',
            title: "Microsettori",
            description: `Cliccando su "Microsettori", la tabella mostrerà i codici e le descrizioni dei microsettori disponibili.`,
            side: "right",
        },
        {
            selector: '[data-tour="rubrica-topbar-search"]',
            title: "Ricerca Mirata",
            description: `Cliccando sull'icona della lente si aprirà un pannello che permetterà di eseguire una ricerca mirata all'interno della tabella selezionata tra le quattro disponibili.`,
            side: "left",
        },
        {
            selector: '[data-tour="search-panel"]',
            enterWaitFor: '[data-tour="search-panel"]',
            title: "Cerca",
            description: `Digitando nel campo di ricerca, ti verrà mostrato il risultato corrispondente. Cliccando sul risultato della ricerca, questo verrà mostrato in tabella.`,
            side: "bottom",
        },
        {
            selector: '[data-tour="search-panel-close"]',
            enterWaitFor: '[data-tour="search-panel-close"]',
            title: "Ricerca Mirata",
            description: `Premi la X per chiudere il pannello.`,
            side: "bottom",
        },
        {
            selector: '[data-tour="rubrica-topbar-reset"]',
            title: "Reset",
            description: `Cliccando sul tasto "Reset" potrai ripristinare la tabella allo stato originario.`,
            side: "bottom",
        },
        {
            selector: '[data-tour="global-tour-entry"]',
            title: "Apri il menu utente",
            description: "Clicca qui sul tuo avatar per aprire il menu. Nel menu troverai anche il comando per avviare il tour.",
            side: "bottom",
            advanceOn: { selector: '[data-tour="global-tour-entry"]', event: 'click', },
            blockNextUntilAdvance: true,
        },
        {
            selector: '.tour-menu-start',
            title: "Avvia o ricomincia il tour",
            description: "Da questa voce puoi far partire (o rifare) il tour guidato di questa pagina in qualsiasi momento.",
            side: "left",
            advanceOn: { selector: '.tour-menu-start', event: 'click', },
            blockNextUntilAdvance: true,
        },
        {
            selector: '[data-tour="tour-modal-start"]',
            title: "Conferma e ricomincia il tour",
            description: "Se vuoi davvero ripartire dalla prima schermata del tour, clicca qui su “Avvia”.",
            side: "bottom",
        },
    ];
}

export function buildRubricaTourActions(steps: Step[], commands: {
    changeTab: (tab: RubricaTabKey) => void;
    setSearchOpen: (open: boolean) => void;
}): Record<number, () => void> {
    const tabs: Record<string, RubricaTabKey> = {
        '[data-tour="rubrica-welcome"]': "rubrica",
        '[data-tour="rubrica-tabella"]': "rubrica",
        '[data-tour="rubrica-metodi-pagamento"]': "paymentMethods",
        '[data-tour="rubrica-condizioni-garanzia"]': "garanzia",
        '[data-tour="rubrica-microsettori"]': "microsettori",
    };
    const actions: Record<number, () => void> = {};
    steps.forEach((step, index) => {
        actions[index] = () => {
            const selector = step.selector || "";
            const tab = tabs[selector];
            if (tab) commands.changeTab(tab);
            commands.setSearchOpen(selector === '[data-tour="search-panel"]' ||
                selector === '[data-tour="search-panel-close"]');
        };
    });
    return actions;
}
