import { useCallback, useRef, useState } from "react";

/**
 * Tab gestibili dal pannello modifiche.
 *
 * Le tipizziamo qui perché ora non servono solo al dialog:
 * anche il tour deve poter dire esplicitamente quale tab mostrare
 * quando entra in uno step o quando l'utente torna indietro.
 */
export type SinistriCofaceModPanelTab = "practice" | "economic" | "notes";
export type SinistriCofacePracticeInfoTab = "summary" | "economics" | "details";

type UseSinistriCofaceTourUiParams = {
    /**
     * Fallback opzionale usato dal tour quando deve riaprire la scheda cliente
     * ma non ha ancora memorizzato un cliente aperto in precedenza.
     *
     * La pagina che usa l'hook decide qual è il cliente più adatto da riaprire
     * (per esempio il primo claim con `customer.code` valido).
     */
    getFallbackCustomerCode?: () => string;
};

/**
 * Controller UI locale per la sezione Sinistri COFACE.
 *
 * Obiettivi:
 * - centralizzare lo stato dei pannelli guidabili dal tour;
 * - esporre API semantiche (`open...` / `close...`) invece di setter grezzi;
 * - mantenere `index.tsx` leggera anche quando aumentano pannelli e modali.
 *
 * In questo modo il tour orchestra la UI chiamando funzioni intenzionali,
 * mentre i componenti figli restano controllati dal parent.
 */
export function useSinistriCofaceTourUi({
    getFallbackCustomerCode,
}: UseSinistriCofaceTourUiParams = {}) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [metricsMenuOpen, setMetricsMenuOpen] = useState(false);
    const [modPanelOpen, setModPanelOpen] = useState(false);
    /**
     * `practiceInfoTab` rappresenta la tab attiva della card pratica.
     *
     * Lo teniamo qui, nello stesso controller usato dal tour, perché
     * vogliamo pilotare avanti/indietro dei tab della card con la stessa
     * logica già usata per la modale di modifica, ma senza usare effetti.
     */
    const [practiceInfoTab, setPracticeInfoTab] =
        useState<SinistriCofacePracticeInfoTab>("summary");
    /**
     * `modPanelTab` tiene memoria della tab che il pannello modifiche
     * deve mostrare quando si apre o quando il tour rientra su uno step.
     *
     * Prima il dialog decideva tutto da solo e ripartiva sempre da
     * "Dati pratica"; ora invece il parent e il tour possono guidarlo.
     */
    const [modPanelTab, setModPanelTab] =
        useState<SinistriCofaceModPanelTab>("practice");
    /**
     * `customersPanelCode` controlla apertura e contenuto della CustomersPanel:
     * - stringa vuota => pannello chiuso;
     * - codice cliente valorizzato => pannello aperto su quel cliente.
     */
    const [customersPanelCode, setCustomersPanelCode] = useState("");
    /**
     * Memoria tecnica del tour.
     *
     * Salviamo qui l'ultimo cliente aperto così, quando il tour va avanti
     * o indietro tra gli step 11/12/13, possiamo riaprire la stessa scheda
     * senza chiedere di nuovo un click all'utente.
     */
    const lastTourCustomerCodeRef = useRef("");

    // Apertura/chiusura pannello filtri condivisa tra UI reale e tour.
    const openFilters = useCallback(() => setFiltersOpen(true), []);
    const closeFilters = useCallback(() => setFiltersOpen(false), []);

    // Apertura/chiusura pannello export condivisa tra UI reale e tour.
    const openExport = useCallback(() => setExportOpen(true), []);
    const closeExport = useCallback(() => setExportOpen(false), []);

    // Apertura/chiusura menu metriche trend condivisa tra UI reale e tour.
    const openMetricsMenu = useCallback(() => setMetricsMenuOpen(true), []);
    const closeMetricsMenu = useCallback(() => setMetricsMenuOpen(false), []);

    // Apertura/chiusura pannello modifiche condivisa tra UI reale e tour.
    /**
     * `openModPanel` resta compatibile con l'uso esistente:
     * se viene chiamata senza argomenti, apre semplicemente la modale.
     *
     * In piu, da ora può ricevere una tab iniziale.
     * Questo serve al tour per riaprire la modale già posizionata
     * sul contesto corretto quando si va avanti o indietro tra gli step.
     */
    const openModPanel = useCallback(
        (tab: SinistriCofaceModPanelTab = "practice") => {
            setModPanelTab(tab);
            setModPanelOpen(true);
        },
        []
    );
    const closeModPanel = useCallback(() => setModPanelOpen(false), []);
    /**
     * Apre la scheda cliente su un codice specifico.
     *
     * Oltre ad aprire il pannello, salva il codice anche nella ref del tour
     * per poterlo riusare negli step successivi.
     */
    const openCustomerPanel = useCallback((code: string) => {
        const nextCode = String(code ?? "").trim();
        if (!nextCode) return;

        lastTourCustomerCodeRef.current = nextCode;
        setCustomersPanelCode(nextCode);
    }, []);

    /**
     * Chiude la scheda cliente senza cancellare la memoria del tour.
     *
     * Questo è importante: se il tour chiude il pannello nello step 11
     * deve poterlo riaprire nello step 12 usando lo stesso cliente.
     */
    const closeCustomerPanel = useCallback(() => {
        setCustomersPanelCode("");
    }, []);

    /**
     * Riapre la scheda cliente nel contesto del tour.
     *
     * Ordine di priorità:
     * 1) ultimo cliente aperto durante il tour;
     * 2) fallback derivato dalla pagina.
     */
    const reopenCustomerPanelForTour = useCallback(() => {
        const nextCode =
            lastTourCustomerCodeRef.current || String(getFallbackCustomerCode?.() ?? "").trim();

        if (!nextCode) return;

        lastTourCustomerCodeRef.current = nextCode;
        setCustomersPanelCode(nextCode);
    }, [getFallbackCustomerCode]);

    /**
     * Reset minimo della scena tour.
     *
     * Serve quando il tour parte o quando vogliamo riportare la pagina
     * a uno stato pulito, chiudendo tutti i pannelli guidati dal tour.
     *
     * Qui riportiamo anche la card pratica alla tab iniziale "Sintesi",
     * così ogni nuovo giro del tour riparte dallo stesso contesto.
     */
    const resetTourScene = useCallback(() => {
        setFiltersOpen(false);
        setExportOpen(false);
        setMetricsMenuOpen(false);
        setModPanelOpen(false);
        setModPanelTab("practice");
        setPracticeInfoTab("summary");
        setCustomersPanelCode("");
    }, []);

    return {
        filtersOpen,
        exportOpen,
        metricsMenuOpen,
        customersPanelCode,
        modPanelOpen,
        practiceInfoTab,
        // Tab attuale del pannello modifiche, condivisa tra parent, dialog e tour.
        modPanelTab,
        openModPanel,
        openFilters,
        closeFilters,
        openExport,
        closeExport,
        openMetricsMenu,
        closeMetricsMenu,
        openCustomerPanel,
        closeCustomerPanel,
        reopenCustomerPanelForTour,
        resetTourScene,
        setModPanelOpen,
        // Setter esposto per pilotare i tab della card pratica dagli step del tour
        // e dai click reali dell'utente sugli stessi tab.
        setPracticeInfoTab,
        // Setter esposto al parent/dialog per sincronizzare i click reali sui tab.
        setModPanelTab,
        closeModPanel,
    };
}
