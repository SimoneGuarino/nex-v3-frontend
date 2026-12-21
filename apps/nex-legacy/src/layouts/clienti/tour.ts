import type { Step } from "tour/types";

const target = (id: string) => `[data-tour="${id}"]`;
export const CUSTOMER_FILTER_TOUR_TARGETS = [
    target("clienti-topbar-filter-business"),
    target("clienti-topbar-filter-brand"),
    target("clienti-topbar-filter-admin"),
    target("clienti-topbar-filters-reset"),
];
export const CUSTOMER_FILTER_TOUR_ENTRY = target("clienti-topbar-filtri");
export const CUSTOMER_TOUR_ANAGRAFICA = target("clienti-topbar-anagrafica");
export const CUSTOMER_MENU_TOUR_TARGET = target("clienti-topbar-backorders-short-cut");

export function isCustomerFilterTourStep(selector?: string): boolean {
    return Boolean(selector && CUSTOMER_FILTER_TOUR_TARGETS.includes(selector));
}

export function buildCustomerTourSteps(canSelectAgents: boolean): Step[] {
    const steps: Step[] = [
        { selector: target("clienti-welcome"), title: "Clienti", description: "Consulta le viste clienti nello scope del gruppo operativo, applica filtri e usa le azioni rapide disponibili.", side: "bottom" },
        { selector: CUSTOMER_TOUR_ANAGRAFICA, title: "Anagrafica", description: "Consulta i dati identificativi e commerciali dei clienti, incluse le assegnazioni di profilazione esterna quando previste.", side: "bottom" },
        { selector: target("clienti-topbar-fido"), title: "Fido", description: "Consulta i fidi, le scadenze e i saldi dei clienti autorizzati.", side: "bottom" },
        { selector: target("clienti-topbar-backorders"), title: "Back orders", description: "Consulta residuo, consegne e totale per cliente. Le righe disponibili hanno un menu di azioni rapide.", side: "bottom" },
        { selector: CUSTOMER_MENU_TOUR_TARGET, title: "Azioni rapide cliente", description: "Dal menu della riga puoi aprire la scheda cliente e, se autorizzato, note, backorders, indirizzi e collegamenti agli altri moduli. Un incarico solo di profilazione esterna non concede le azioni degli altri domini. Se non ci sono righe puoi avanzare comunque.", side: "right" },
        { selector: target("clienti-topbar-reportNoteClienti"), title: "Note clienti", description: "Consulta le note e lo storico; le azioni di scrittura dipendono dalle capability del gruppo.", side: "bottom" },
        { selector: target("clienti-topbar-company"), title: "Azienda", description: "Seleziona Focelda o IoT.", side: "bottom" },
        { selector: CUSTOMER_FILTER_TOUR_ENTRY, title: "Filtri", description: canSelectAgents ? "Filtri business, brand e commerciali." : "Filtri business e brand.", side: "bottom", hint: "Usa Cerca per applicare i filtri." },
        { selector: CUSTOMER_FILTER_TOUR_TARGETS[0], title: "Filtri business", description: "Restringi la ricerca per cliente, identificativi, stato, settore, canale e area geografica.", side: "left" },
        { selector: CUSTOMER_FILTER_TOUR_TARGETS[1], title: "Filtri brand", description: "Filtra per brand, partnership, linee, gruppi e classificazioni.", side: "left" },
    ];
    if (canSelectAgents) steps.push({ selector: CUSTOMER_FILTER_TOUR_TARGETS[2], title: "Filtri commerciali", description: "Limita i risultati ai commerciali selezionati nella vista Anagrafica.", side: "left" });
    steps.push(
        { selector: CUSTOMER_FILTER_TOUR_TARGETS[3], title: "Reset", description: "Rimuovi i filtri impostati.", side: "left" },
        { selector: target("clienti-topbar-cerca"), title: "Cerca", description: "Applica i filtri selezionati alla vista.", side: "bottom" },
        { selector: target("clienti-topbar-scaricaCSV"), title: "Esporta", description: "Esporta i dati autorizzati; in Anagrafica puoi scegliere tabella o profilazioni clienti.", side: "bottom" },
        { selector: target("global-tour-entry"), title: "Riapri il tour", description: "Dal menu utente puoi riavviare il tour di questa pagina.", side: "bottom" },
    );
    return steps;
}

/** Resolve action indexes from the filtered step list, never fixed indexes. */
export function buildCustomerTourActions(steps: readonly Step[], actions: {
    showAnagrafica: () => void;
    showBackorders: () => void;
    setFiltersOpen: (open: boolean) => void;
    closeCustomerMenu: () => void;
}): Record<number, () => void> {
    const result: Record<number, () => void> = {};
    steps.forEach((step, index) => {
        result[index] = () => {
            actions.closeCustomerMenu();
            if (step.selector === CUSTOMER_TOUR_ANAGRAFICA || step.selector === CUSTOMER_FILTER_TOUR_ENTRY || isCustomerFilterTourStep(step.selector)) actions.showAnagrafica();
            if (step.selector === target("clienti-topbar-backorders") || step.selector === CUSTOMER_MENU_TOUR_TARGET) actions.showBackorders();
            actions.setFiltersOpen(isCustomerFilterTourStep(step.selector));
        };
    });
    return result;
}
