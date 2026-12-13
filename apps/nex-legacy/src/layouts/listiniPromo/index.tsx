// src/layouts/listiniPromo/index.tsx
import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
    useCallback,
} from "react";
import { Tooltip } from "react-tooltip";

import DashboardLayout from "examples/LayoutContainers/DashboardLayout";

import type { FDSelectOption } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

import FiltersMenu from "./components/FiltersMenu";
import AdvancedSearch from "./components/AdvancedSearch";
import ViewMenu from "./components/ViewMenu";
import DownloadMenu from "./components/DownloadMenu";
import CsvMenu from "./components/CsvMenu";
import WarehouseAvailabilityDialog from "./components/WarehouseAvailabilityDialog";
import StepListContent from "./components/StepListContent";
import StepPeriodContent from "./components/StepPeriodContent";

import {
    fetchPromosList,
    type PromoListItem,
    type PromoListPeriod,
} from "./fetchdatas/promos/listData";
import {
    fetchPromoDetails,
    type PromoDetailsResponse,
    type PromoPeriod,
    type PromoProductSortField,
    type WarehouseAvailability,
} from "./fetchdatas/promos/detailsData";
import { fetchPromoExportCsv } from "./fetchdatas/promos/exportCSV";
import {
    normalizeWarehouseFilterCodes,
    fetchWarehouseExportCsv,
    fetchWarehouseExportPdf,
    fetchWarehouseSearch,
    type WarehouseProductListino,
    type WarehouseFiltersResponse,
    type WarehouseSearchFilters,
    type WarehouseSearchResponse,
    type WarehouseProductSortField,
} from "./fetchdatas/promos/warehouseData";
import { useUserContext } from "context/UserContext";
import { Role } from "tour/types";
import { FDSwitch } from "@nex/fd-ui";
import { useListiniPromoTourSetup } from "./tour/useListiniPromoTourSetup";
import { useGridInfiniteScroll } from "./hooks/useGridInfiniteScroll";
import { useWarehouseCascadeFilters } from "./hooks/useWarehouseCascadeFilters";
import { usePromoListinoUxSync } from "./hooks/usePromoListinoUxSync";
import { fetchPromoExportPdf } from "./fetchdatas/promos/exportPDF";



const PAGE_SIZE = 20; //numero prodotti per pagina (paginazione BE)

const DEFAULT_PRODUCTS_SORT_STATE: HeaderSortPayload = { // Nessun sort esplicito: il backend applica il proprio ordinamento predefinito.
    columnKey: "",
    sortDirection: 0,
};

const DEFAULT_WAREHOUSE_LISTINO = "03"; //listino predefinito richiesto all'ingresso del flusso magazzino

// Campi accettati dal sort Promo/Listini
const PROMO_PRODUCT_SORT_FIELDS = new Set<PromoProductSortField>([
    "productCode",
    "denominazioneUscita",
    "descrizioneArticolo",
    "codiceListino",
    "firstTierPrice",
]);

// Campi accettati dal sort Interroga magazzino. Solo questa modalità permette di ordinare per prezzo cliente.
const WAREHOUSE_PRODUCT_SORT_FIELDS = new Set<WarehouseProductSortField>([
    ...PROMO_PRODUCT_SORT_FIELDS,
    "customerPrice",
]);

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number; //0 = reset, 1 = asc, 2 = desc
};

type ProductSort<TField extends WarehouseProductSortField> = {
    sortField?: TField;
    sortDirection?: "asc" | "desc";
};

type SearchMode = "PROMO" | "WAREHOUSE";
type WarehouseDialogMode = "availability" | "price";

type WarehouseDialogState = {
    mode: WarehouseDialogMode;
    productCode?: string;
    productDescription?: string;
    magazzini?: WarehouseAvailability[] | null;
    listini?: WarehouseProductListino[] | null;
    showListiniSection: boolean;
    showAvailabilitySection: boolean;
};

/**
 * Prodotto promo normalizzato per la UI:
 * - una sola card/riga per productCode;
 * - listini disponibili raccolti in `listini[]`;
 * - prezzo/listino mostrato risolto dal listino selezionato, quando presente.
 */
type NormalizedPromoProduct = PromoDetailsResponse["products"][number];

// easing cubic-bezier (simile a ease-out)
const easeOutCurve = [0.25, 0.1, 0.25, 1] as const; //curva animazioni framer

// animazione griglia
const gridVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.35,
            ease: easeOutCurve,
            when: "beforeChildren",
            staggerChildren: 0.05,
            delayChildren: 0.02,
        },
    },
} as const; //varianti per animare l’entrata della griglia

const cardVariants = {
    hidden: { opacity: 0, y: 25 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.25, ease: easeOutCurve },
    },
} as const; //varianti per animare l’entrata delle card


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Pagina Listini e Promo.
 *
 * Gestisce due flussi:
 * - Promo/Listini: selezione periodo/promo, prodotti unici e dettaglio listini;
 * - Interroga magazzino: ricerca diretta per parametri prodotto.
 *
 * Entrambi i flussi condividono vista risultati, filtri, dettaglio disponibilità/listini
 * ed export CSV.
 * @returns
 */
export function ListiniPromo() {
    /**
     * Stato base del flusso magazzino.
     *
     * Scelta architetturale:
     * centralizziamo qui il default del cliente selezionato, del listino ("03"), la disponibilità dei prodotti (onlyAvailable : false), e il filtro "solo in promo" (onlyOnPromo: false) cosi' tutte le entry-point
     * del layout (switch, reset, ritorno alla lista) restano coerenti tra loro senza duplicare logica in punti diversi.
     *
     * I filtri vengono ripristinati allo stato di default quando:
     * - si preme Reset;
     * - si cambia modalità;
     * - si torna a Interroga magazzino.
     */
    const buildDefaultWarehouseFilters = (): WarehouseSearchFilters => ({
        brands: [],
        lines: [],
        groups: [],
        families: [],
        customer: null,
        listino: DEFAULT_WAREHOUSE_LISTINO,
        onlyAvailable: false, // Per impostazione iniziale vengono mostrati tutti i prodotti, indipendentemente dalla loro disponibilità.
        onlyOnPromo: false, // Per impostazione iniziale vengono mostrati tutti i prodotti, indipendentemente dal fatto che siano in promozione o meno.
    });

    const listAbortController = useRef<AbortController | null>(null); //abort per fetch lista promo
    const detailsAbortController = useRef<AbortController | null>(null); //abort per fetch dettagli promo
    const exportAbortController = useRef<AbortController | null>(null); //AbortController condiviso dalle esportazioni CSV e PDF.
    const warehouseAbortController = useRef<AbortController | null>(null); //abort ricerca magazzino
    const warehouseFiltersAbortController = useRef<AbortController | null>(null); //abort filtri magazzino
    const warehouseExportAbortRef = useRef<AbortController | null>(null); //abort export csv magazzino
    const downloadBtnRef = useRef<HTMLDivElement | null>(null); //ancora del menu download CSV

    // periodo “effettivo” usato per caricare i dettagli della promo corrente
    // (serve per evitare mismatch quando listPeriod=CUSTOM ma la promo è FUTURA)
    const effectiveDetailsPeriodRef = useRef<PromoPeriod>("ATTUALI"); //periodo dettagli realmente usato

    // scrollable grid container (solo per vista griglia)
    const scrollContainerRef = useRef<HTMLDivElement | null>(null); //ref container scroll per infinite grid
    const endRef = useRef<HTMLDivElement | null>(null); //sentinel per IntersectionObserver
    const loadMoreLockRef = useRef(false); //lock per evitare loadMore multipli ravvicinati

    // navigation step
    const [step, setStep] = useState<"PERIOD" | "LIST">("PERIOD"); //step wizard: scelta periodo -> lista
    const [searchMode, setSearchMode] = useState<SearchMode>("WAREHOUSE"); //modalita' principale di interrogazione

    // lista promo
    const [promos, setPromos] = useState<PromoListItem[]>([]); //lista promo caricate
    const [loading, setLoading] = useState(false); //loading lista promo
    const [error, setError] = useState<string | null>(null); //errore lista promo

    // periodo per i dettagli (solo ATTUALI/FUTURE)
    const [period, setPeriod] = useState<PromoPeriod | null>(null); //periodo usato per dettagli promo (UI/state)

    // periodo per lista promo
    const [listPeriod, setListPeriod] = useState<PromoListPeriod | null>(null); //periodo usato per listare promo
    const [listCustomFrom, setListCustomFrom] = useState<string>(""); //from custom (lista promo)
    const [listCustomTo, setListCustomTo] = useState<string>(""); //to custom (lista promo)

    // pending selection iniziale (schermata PERIOD)
    const [pendingListPeriod, setPendingListPeriod] = useState<PromoListPeriod | null>(null); //selezione non ancora confermata
    const [pendingCustomFrom, setPendingCustomFrom] = useState<string>(""); //from custom pending
    const [pendingCustomTo, setPendingCustomTo] = useState<string>(""); //to custom pending

    // promo selezionata
    const [selectedPromoCode, setSelectedPromoCode] = useState<string | null>(null); //promo code selezionato

    // listino filter (UI)
    const [selectedListino, setSelectedListino] = useState<string[]>([]); //listini selezionati nel pannello filtri
    // listino applicato al BE
    const [appliedListino, setAppliedListino] = useState<string[] | null>(null); //listini applicati alla fetch dettagli (undefined = nessun filtro)

    // Valore selezionato del filtro disponibilità
    const [promoOnlyAvailableDraft, setPromoOnlyAvailableDraft] = useState(false);

    // Valore del filtro disponibilità applicato alla fetch
    const [promoOnlyAvailableApplied, setPromoOnlyAvailableApplied] = useState(false);

    // cache globale dei listini disponibili per la promo/period corrente
    const [listinoOptionsCache, setListinoOptionsCache] = useState<FDSelectOption<string>[]>([]); //opzioni listino ricavate dai prodotti (cache)

    // dettagli promo
    const [promoDetails, setPromoDetails] = useState<PromoDetailsResponse | null>(null); //dettagli promo (prodotti + meta)
    const [detailsLoading, setDetailsLoading] = useState(false); //loading dettagli
    const [promoInfiniteScrollLoading, setPromoInfiniteScrollLoading] = useState(false); //loading paginazione dettagli
    const [detailsError, setDetailsError] = useState<string | null>(null); //errore dettagli

    // UI espansa (dopo submit)
    const [expanded, setExpanded] = useState(false); //true quando mostro pannello dettagli + risultati

    // animation state
    const [hasAnimatedResults, setHasAnimatedResults] = useState(false); //evita replay animazione su re-render

    // filters panel
    const [filtersOpen, setFiltersOpen] = useState(false); //menu filtri aperto/chiuso
    const filterBtnRef = useRef<HTMLDivElement | null>(null); //anchor ref menu filtri

    // view menu (grid/list)
    const [sortOpen, setSortOpen] = useState(false); //menu view aperto/chiuso
    const sortBtnRef = useRef<HTMLDivElement | null>(null); //anchor ref menu view

    // stato del layout: grid | list
    const [view, setView] = useState<"grid" | "list">("grid"); //tipo vista risultati

    // sort prodotti tabella (server-side)
    const [productsSortState, setProductsSortState] = useState<HeaderSortPayload>(
        DEFAULT_PRODUCTS_SORT_STATE
    );

    // prodotto da ricerca mirata
    const [targetProductCode, setTargetProductCode] = useState<string | null>(null); //codice prodotto target (ricerca avanzata)
    const [selectedProductFilter, setSelectedProductFilter] = useState<{
        code: string;
        label: string;
        codiceListino?: string;
    } | null>(null); //metadati filtro prodotto selezionato

    const [advancedOpen, setAdvancedOpen] = useState(false); //modale ricerca avanzata aperta/chiusa
    const [exportingCsv, setExportingCsv] = useState(false); //loading export CSV
    const [exportingPdf, setExportingPdf] = useState(false); //loading export PDF
    const [downloadMenuOpen, setDownloadMenuOpen] = useState(false); // menu scelta tipo di download: CSV o PDF
    const [csvMenuOpen, setCsvMenuOpen] = useState(false); // menu scelta magazzini per export CSV
    const [warehouseDialogOpen, setWarehouseDialogOpen] = useState(false); //dialog disponibilita/listini prodotto
    const [warehouseDialogState, setWarehouseDialogState] = useState<WarehouseDialogState | null>(
        null
    ); //contenuto dialog prodotto
    const [downloadWarehouseCodes, setDownloadWarehouseCodes] = useState<string[]>([]); //magazzini selezionati solo per CSV
    const [warehouseFiltersOptions, setWarehouseFiltersOptions] = useState<
        WarehouseFiltersResponse["filters"] | null
    >(null); //opzioni menu filtri magazzino
    const [warehouseFiltersLoading, setWarehouseFiltersLoading] = useState(false); //loading opzioni filtri
    const [warehouseSearchLoading, setWarehouseSearchLoading] = useState(false); //loading ricerca magazzino
    const [warehouseInfiniteScrollLoading, setWarehouseInfiniteScrollLoading] = useState(false); //stato scroll infinito magazzino
    const [warehouseError, setWarehouseError] = useState<string | null>(null); //errore ricerca magazzino
    const [warehouseDraftFilters, setWarehouseDraftFilters] = useState<WarehouseSearchFilters>(() =>
        buildDefaultWarehouseFilters()
    ); //filtri impostati nello step iniziale
    const [warehouseAppliedFilters, setWarehouseAppliedFilters] = useState<WarehouseSearchFilters>(
        () => buildDefaultWarehouseFilters()
    ); //filtri applicati ai risultati
    const [warehouseDetailFilters, setWarehouseDetailFilters] = useState<WarehouseSearchFilters>(() =>
        buildDefaultWarehouseFilters()
    ); //bozza filtri nel menu "Filtri" del dettaglio
    const [warehouseListinoOptions, setWarehouseListinoOptions] = useState<FDSelectOption<string>[]>(
        []
    ); //listini disponibili ricavati dai risultati magazzino
    /**
     * Stato usato solo per il badge numerico "1" nel filtro listino.
     * true = valore preimpostato automaticamente dal sistema.
     */
    const [promoListinoPresetAuto, setPromoListinoPresetAuto] = useState(false);
    const [warehouseListinoPresetAuto, setWarehouseListinoPresetAuto] = useState(true);

    // filtri periodo validità  (non usati ora)
    const [validityFrom, setValidityFrom] = useState<string>(""); //placeholder: filtro validità
    const [validityTo, setValidityTo] = useState<string>(""); //placeholder: filtro validità

    const [userContext] = useUserContext(); //contesto utente loggato

    const handleOpenWarehouseDialog = useCallback((payload: WarehouseDialogState) => {
        setWarehouseDialogState(payload);
        setWarehouseDialogOpen(true);
    }, []);

    const handleCloseWarehouseDialog = useCallback(() => {
        setWarehouseDialogOpen(false);
    }, []);

    // ---------------------------
    // UTILS (locali al componente)
    // ---------------------------
    const todayIsoLocal = () => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }; //ritorna oggi in YYYY-MM-DD (locale)

    const inferDetailsPeriodFromPromo = (p?: PromoListItem | null): PromoPeriod | null => {
        if (!p) return null;
        if (!p.startDate || !p.endDate) return null;

        const today = todayIsoLocal();
        const start = p.startDate;
        const end = p.endDate;

        // ISO yyyy-mm-dd è confrontabile lessicograficamente
        if (start <= today && today <= end) return "ATTUALI";
        // if (end < today) return "SCADUTE";
        if (start > today) return "FUTURE";
        return null;
    }; //deduce ATTUALI/FUTURE dalla promo selezionata

    const getSelectedPromoItem = (code: string | null): PromoListItem | null => {
        if (!code) return null;
        return promos.find((p) => p.promoCode === code) ?? null;
    }; //recupera oggetto promo dalla lista in memoria

    /**
     * Converte lo stato visuale della tabella nei parametri inviati al backend.
     *
     * La whitelist viene ricevuta come argomento, così ogni modalità
     * può accettare solamente i propri campi di ordinamento.
     */
    const normalizeProductsSort = <TField extends WarehouseProductSortField>(
        sortState: HeaderSortPayload,
        allowedFields: ReadonlySet<TField>
    ): ProductSort<TField> => {
        if (sortState.sortDirection !== 1 && sortState.sortDirection !== 2) return {};

        const field = sortState.columnKey as TField;

        if (!allowedFields.has(field)) return {};

        return {
            sortField: field,
            sortDirection: sortState.sortDirection === 2 ? "desc" : "asc",
        };
    };

    const toWarehouseListinoOptions = (
        items: WarehouseSearchResponse["items"] | undefined
    ): FDSelectOption<string>[] =>
        Array.from(
            new Map(
                (items ?? [])
                    .flatMap((item) => item.listini ?? [])
                    .map((listino) => {
                        const value = String(listino.codiceListino ?? "").trim();
                        const description = String(listino.descrizioneListino ?? "").trim();

                        if (!value) return null;

                        return [
                            value,
                            {
                                value,
                                label: description ? `${value} - ${description}` : value,
                            },
                        ] as const;
                    })
                    .filter((item): item is readonly [string, FDSelectOption<string>] => item !== null)
            ).values()
        );

    /**
     * Converte una riga prodotto legacy in una riga listino.
     *
     * Serve come fallback quando il backend non restituisce già `listini[]`.
     */
    const toPromoListinoRow = (
        product: PromoDetailsResponse["products"][number]
    ): WarehouseProductListino => ({
        promoCode: selectedPromoCode ?? "",
        promoDescription: promoDetails?.description ?? "",
        startDate: promoDetails?.startDate ?? null,
        endDate: promoDetails?.endDate ?? null,
        codiceListino: product.codiceListino,
        descrizioneListino: product.descrizioneListino,
        firstTierPrice: product.firstTierPrice ?? null,
        firstTierQtyFrom: null,
        firstTierQtyTo: null,
        firstTierDiscount: null,
        secondTierPrice: null,
        secondTierQtyFrom: null,
        secondTierQtyTo: null,
        secondTierDiscount: null,
    });

    /**
     * Risolve quale prezzo/listino mostrare per un prodotto.
     *
     * Regole:
     * - se è stato scelto un listino e il prodotto lo contiene, usa quello;
     * - se è stato scelto un listino ma il prodotto non lo contiene, lascia il prodotto invariato;
     * - se non è stato scelto nessun listino, usa il primo listino disponibile.
     */
    const resolveDisplayedProductByListino = (
        product: NormalizedPromoProduct,
        selectedListinoCode?: string
    ): NormalizedPromoProduct => {
        const listini = product.listini ?? [];
        const selected = selectedListinoCode
            ? listini.find((item) => item.codiceListino === selectedListinoCode)
            : undefined;
        const fallback = listini[0];
        const effective = selectedListinoCode ? selected : fallback;

        if (!effective) return product;

        return {
            ...product,
            codiceListino: effective.codiceListino ?? product.codiceListino,
            descrizioneListino: effective.descrizioneListino ?? product.descrizioneListino,
            firstTierPrice: effective.firstTierPrice ?? product.firstTierPrice,
            selectedListinoCode:
                effective.codiceListino ?? selectedListinoCode ?? product.selectedListinoCode,
        };
    };

    /**
     * Normalizza i prodotti promo per la UI.
     *
     * Supporta sia il modello nuovo del backend, con `listini[]` già valorizzato,
     * sia il modello legacy a righe prodotto/listino.
     *
     * In entrambi i casi mantiene una sola voce per `productCode` e aggrega i listini
     * nel dettaglio prodotto.
     */
    const normalizePromoProducts = (
        products: PromoDetailsResponse["products"],
        selectedListinoCode?: string
    ): NormalizedPromoProduct[] => {
        const byProduct = new Map<string, NormalizedPromoProduct>();

        for (const row of products ?? []) {
            const key = row.productCode;

            const incomingListini =
                (row.listini ?? []).length > 0 ? row.listini! : [toPromoListinoRow(row)];

            if (!byProduct.has(key)) {
                byProduct.set(key, {
                    ...row,
                    listini: incomingListini,
                });
                continue;
            }

            const existing = byProduct.get(key)!;
            const mergedListini = [...(existing.listini ?? [])];

            for (const item of incomingListini) {
                const alreadyPresent = mergedListini.some(
                    (current) =>
                        current.codiceListino === item.codiceListino && current.promoCode === item.promoCode
                );

                if (!alreadyPresent) {
                    mergedListini.push(item);
                }
            }

            byProduct.set(key, {
                ...existing,
                disponibilitaMagazzini:
                    (existing.disponibilitaMagazzini ?? []).length > 0
                        ? existing.disponibilitaMagazzini
                        : row.disponibilitaMagazzini,
                disponibilitaTotale: existing.disponibilitaTotale ?? row.disponibilitaTotale,
                quantitaInArrivoTotale: existing.quantitaInArrivoTotale ?? row.quantitaInArrivoTotale, // Stesso criterio del totale disponibilità applicato sulla quantità in arrivo totale
                listini: mergedListini,
            });
        }

        return Array.from(byProduct.values()).map((product) =>
            resolveDisplayedProductByListino(product, selectedListinoCode)
        );
    };

    /**
     * Ripristina l'ordinamento predefinito della lista prodotti.
     * Restituisce anche il nuovo stato perché setState è asincrono: la fetch immediatamente successiva non deve utilizzare il vecchio sort.
     */
    const resetProductsSort = (): HeaderSortPayload => {
        const defaultSort = { ...DEFAULT_PRODUCTS_SORT_STATE };
        setProductsSortState(defaultSort);
        return defaultSort;
    };

    /**
     * Verifica se l'ultima ricerca Interroga magazzino contiene almeno un filtro prodotto.
     *
     * Utilizziamo warehouseAppliedFilters e non warehouseDraftFilters perché il PDF deve rappresentare la ricerca realmente eseguita e mostrata a video.
     *
     * Sono considerati filtri prodotto:
     * - brand;
     * - linea;
     * - gruppo;
     * - famiglia;
     * - codice prodotto;
     * - descrizione.
     *
     * Cliente, listino, periodo, onlyAvailable e onlyOnPromo non sono sufficienti da soli.
     */
    const hasAppliedWarehouseProductFilter = Boolean(
        (warehouseAppliedFilters.brands?.length ?? 0) > 0 ||
        (warehouseAppliedFilters.lines?.length ?? 0) > 0 ||
        (warehouseAppliedFilters.groups?.length ?? 0) > 0 ||
        (warehouseAppliedFilters.families?.length ?? 0) > 0 ||
        String(warehouseAppliedFilters.productCode ?? "").trim() ||
        String(warehouseAppliedFilters.description ?? "").trim()
    );

    // ---------------------------
    // LOAD PROMO LIST
    // ---------------------------
    useEffect(() => {
        if (!listPeriod) return;

        setPromos([]); //reset lista promo prima del reload
        setSelectedPromoCode(null); //reset promo selezionata
        setError(null); //reset errore

        // guard: se CUSTOM ma range non completo → non fetcho (evito lista “sballata”)
        if (listPeriod === "CUSTOM") {
            const f = listCustomFrom.trim();
            const t = listCustomTo.trim();
            if (!f || !t) {
                setLoading(false);
                return;
            }
        }

        // aborto sempre la richiesta precedente per evitare race condition
        listAbortController.current?.abort();
        listAbortController.current = new AbortController();

        setLoading(true); //start loading

        const params: {
            abortController: React.MutableRefObject<AbortController | null>;
            period: PromoListPeriod;
            from?: string;
            to?: string;
        } = {
            abortController: listAbortController,
            period: listPeriod,
        }; //parametri fetch lista promo

        if (listPeriod === "CUSTOM") {
            params.from = listCustomFrom.trim();
            params.to = listCustomTo.trim();
        } //se CUSTOM aggiungo from/to

        fetchPromosList(params)
            .then((res) => {
                setPromos(res.items ?? []);
            })
            .catch((err: any) => {
                if (err?.name === "AbortError") return;
                console.error(err);
                setPromos([]);
                setError("Errore nel caricamento della lista promozioni.");
            })
            .finally(() => setLoading(false));

        return () => {
            listAbortController.current?.abort();
            detailsAbortController.current?.abort();
        };
    }, [listPeriod, listCustomFrom, listCustomTo]);

    const promoOptions: FDSelectOption<string>[] = useMemo(
        () =>
            promos.map((p) => ({
                value: p.promoCode,
                label: `${p.promoCode} – ${p.description}`,
            })),
        [promos]
    ); //trasformo promos in opzioni FDSelect

    useEffect(() => {
        setListinoOptionsCache([]);
    }, [selectedPromoCode, period]); //reset cache listini su cambio promo/periodo

    // ---------------------------
    // LOAD DETAILS PAGE
    // ---------------------------
    /**
     * Fetch paginata dei prodotti promo.
     *
     * Usa il periodo effettivo della promo selezionata e mantiene coerenti dettagli,
     * infinite scroll, ordinamento ed export.
     */
    const fetchPage = ({
        promoCode,
        offset,
        append,
        listino,
        productCode,
        onlyAvailable,
        effectivePeriod,
        sortStateOverride,
        isInfiniteScroll = false,
    }: {
        promoCode: string;
        offset: number;
        append: boolean;
        listino: string[] | undefined;
        productCode?: string;
        onlyAvailable?: boolean;
        effectivePeriod?: PromoPeriod;
        sortStateOverride?: HeaderSortPayload;
        isInfiniteScroll?: boolean;
    }) => {
        const p = effectivePeriod ?? period ?? "ATTUALI";
        if (p === "CUSTOM" && (!listCustomFrom || !listCustomTo)) {
            setDetailsError("Intervallo personalizzato mancante.");
            return Promise.resolve();
        }
        const normalizedSort = normalizeProductsSort(
            sortStateOverride ?? productsSortState,
            PROMO_PRODUCT_SORT_FIELDS
        );
        effectiveDetailsPeriodRef.current = p;

        if (isInfiniteScroll) {
            setPromoInfiniteScrollLoading(true);
        } else {
            setDetailsLoading(true);
            setDetailsError(null);
        }

        if (!append && detailsAbortController.current) {
            detailsAbortController.current.abort();
        }
        if (!detailsAbortController.current || detailsAbortController.current.signal.aborted) {
            detailsAbortController.current = new AbortController();
        }

        return fetchPromoDetails({
            abortController: detailsAbortController,
            promoCode,
            period: p,
            from: p === "CUSTOM" ? listCustomFrom : undefined,
            to: p === "CUSTOM" ? listCustomTo : undefined,
            offset,
            limit: PAGE_SIZE,
            /**
             * Il listino viene inviato al backend per determinare il prezzo/listino
             * principale mostrato.
             *
             * Non restringe il dataset dei prodotti e non modifica totale o paginazione.
             */
            listino,
            productCode,
            onlyAvailable,
            sortField: normalizedSort.sortField,
            sortDirection: normalizedSort.sortDirection,
        })
            .then((details) => {
                setPromoDetails((prev) => {
                    if (!append || !prev || prev.promoCode !== details.promoCode) {
                        return details;
                    }
                    return {
                        ...details,
                        promoCode: prev.promoCode,
                        description: prev.description,
                        startDate: prev.startDate,
                        endDate: prev.endDate,
                        classification: prev.classification,
                        visibility: prev.visibility,
                        productsCount: details.pagination.total,
                        products: [...prev.products, ...details.products],
                        pagination: { ...details.pagination, offset },
                        metadata: details.metadata,
                    };
                });

                /**
                 * Aggiorniamo la cache solamente dalla ricerca generale, senza filtri
                 * per listino o prodotto, così le opzioni derivano dal dataset completo.
                 */
                if (!listino && !productCode) {
                    setListinoOptionsCache((prev) => {
                        const seen = new Map<string, string>(prev.map((o) => [o.value, o.label]));

                        for (const pr of details.products) {
                            const rows =
                                (pr.listini ?? []).length > 0
                                    ? pr.listini!
                                    : [
                                        {
                                            codiceListino: pr.codiceListino,
                                            descrizioneListino: pr.descrizioneListino,
                                        },
                                    ];

                            for (const item of rows) {
                                const value = String(item.codiceListino ?? "").trim();
                                const description = String(item.descrizioneListino ?? "").trim();

                                if (!value || seen.has(value)) continue;

                                seen.set(value, description ? `${value} – ${description}` : value);
                            }
                        }

                        return Array.from(seen.entries())
                            .sort(([a], [b]) => a.localeCompare(b))
                            .map(([value, label]) => ({
                                value,
                                label,
                            }));
                    });
                }
            })
            .catch((err: any) => {
                if (err?.name !== "AbortError") {
                    console.error(err);
                    setDetailsError("Errore nel caricamento dei dettagli della promozione.");
                }
            })
            .finally(() => {
                if (isInfiniteScroll) {
                    setPromoInfiniteScrollLoading(false);
                } else {
                    setDetailsLoading(false);
                }
            });
    };

    // ---------------------------
    // SUBMIT FILTRI / CARICAMENTO DETTAGLI
    // ---------------------------
    const handleSubmit = () => {
        if (searchMode === "WAREHOUSE") return;
        if (detailsLoading) return;
        if (!listPeriod) return;
        if (listPeriod === "CUSTOM" && (!listCustomFrom || !listCustomTo)) {
            return;
        }
        if (!selectedPromoCode) return;

        // calcolo periodo dettagli coerente con la promo selezionata
        const promoItem = getSelectedPromoItem(selectedPromoCode);
        const inferred = inferDetailsPeriodFromPromo(promoItem);
        const effective: PromoPeriod =
            listPeriod === "CUSTOM" ? "CUSTOM" : (inferred ?? period ?? "ATTUALI");

        setPeriod(effective); //sincronizzo state (utile anche per UI/future logiche)
        effectiveDetailsPeriodRef.current = effective; //sincronizzo ref (usato da loadMore/export)

        setExpanded(true);
        setPromoDetails(null);

        const newAppliedListino = selectedListino.length > 0 ? selectedListino : null;
        setAppliedListino(newAppliedListino);

        const newTargetProductCode = selectedProductFilter?.code ?? null;
        setTargetProductCode(newTargetProductCode);

        const nextOnlyAvailable = promoOnlyAvailableDraft; // Valore disponibilità da usare per la nuova ricerca.

        setPromoOnlyAvailableApplied(nextOnlyAvailable); // Salva il valore come filtro realmente applicato.

        const defaultSort = resetProductsSort(); // Ogni nuova ricerca Promo/Listini riparte dal sort predefinito.

        fetchPage({
            promoCode: selectedPromoCode,
            offset: 0,
            append: false,
            listino: newAppliedListino ?? undefined,
            productCode: newTargetProductCode ?? undefined,
            onlyAvailable: nextOnlyAvailable,
            effectivePeriod: effective,
            sortStateOverride: defaultSort,
        });

        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    };

    // ---------------------------
    // RESET FILTRI PANNELLO
    // ---------------------------

    /**
     * Crea un dettaglio vuoto per la modalità "Interroga magazzino".
     *
     * Serve quando l'utente entra nel dettaglio magazzino senza risultati
     * oppure quando resetta i filtri dal menu "Filtri".
     *
     * In questo modo la pagina non resta vuota:
     * - lo switch resta visibile;
     * - il pannello dettagli resta montato;
     * - il pulsante Filtri resta disponibile;
     * - la griglia semplicemente non mostra prodotti.
     */
    const buildEmptyWarehouseDetails = (): PromoDetailsResponse => ({
        promoCode: "MAGAZZINO",
        description: "Interrogazione magazzino",
        startDate: null,
        endDate: null,
        classification: null,
        visibility: null,
        productsCount: 0,
        products: [],
        pagination: {
            offset: 0,
            limit: PAGE_SIZE,
            total: 0,
        },
        metadata: {
            generatedAt: new Date().toISOString(),
            partial: false,
        },
    });

    /**
     * Pulisce gli stati usati dal flusso Promo/Listini.
     *
     * Serve quando si passa da Promo/Listini a Interroga magazzino:
     * i due flussi devono restare separati, quindi non vogliamo che una promo
     * scelta in precedenza rimanga precompilata quando si torna indietro.
     */
    const resetPromoFlowState = () => {
        setPendingListPeriod(null);
        setPendingCustomFrom("");
        setPendingCustomTo("");
        setListPeriod(null);
        setListCustomFrom("");
        setListCustomTo("");
        setPeriod(null);
        setSelectedPromoCode(null);

        setSelectedListino([]);
        setAppliedListino(null);
        setPromoListinoPresetAuto(false);
        setTargetProductCode(null);
        setSelectedProductFilter(null);

        setPromoOnlyAvailableDraft(false); // Ripristina la bozza del filtro disponbilità
        setPromoOnlyAvailableApplied(false); // Ripristina il filtro disponibilità applicato
    };

    /**
     * Pulisce gli stati usati dal flusso Interroga magazzino.
     *
     * Serve quando si passa da Interroga magazzino a Promo/Listini:
     * i filtri magazzino non devono contaminare il flusso promo.
     */
    const resetWarehouseFlowState = () => {
        const defaults = buildDefaultWarehouseFilters();
        setWarehouseAppliedFilters(defaults);
        setWarehouseDraftFilters(defaults);
        setWarehouseDetailFilters(defaults);
        setWarehouseListinoOptions([]);
        setWarehouseListinoPresetAuto(true);
        setWarehouseError(null);
    };

    // ---------------------------
    // RESET FILTRI PANNELLO
    // ---------------------------
    const handleResetFilters = () => {
        if (searchMode === "WAREHOUSE") {
            resetWarehouseFlowState();

            resetProductsSort(); // Il reset dei filtri ripristina anche l'ordinamento predefinito.

            /**
             * Non mandiamo la pagina in stato "vuoto totale".
             *
             * Prima qui venivano fatti:
             * - setPromoDetails(null)
             * - setExpanded(false)
             *
             * Con step === "LIST" e searchMode === "WAREHOUSE" questo lasciava
             * visibile solo lo switch, senza risultati e senza pannello filtri.
             *
             * Ora restiamo nel dettaglio magazzino, ma con risultati vuoti.
             */

            setExpanded(true);
            setPromoDetails(buildEmptyWarehouseDetails());
            setHasAnimatedResults(false);
            return;
        }

        setSelectedListino([]);
        setAppliedListino(null);
        setPromoListinoPresetAuto(false);
        setTargetProductCode(null);
        setSelectedProductFilter(null);

        if (!selectedPromoCode) return;

        const promoItem = getSelectedPromoItem(selectedPromoCode);
        const inferred = inferDetailsPeriodFromPromo(promoItem);
        const effective: PromoPeriod =
            listPeriod === "CUSTOM"
                ? "CUSTOM"
                : (inferred ?? period ?? effectiveDetailsPeriodRef.current ?? "ATTUALI");

        setPromoDetails(null);
        setDetailsError(null);

        //  Disattiva il filtro disponibilità nel menu e nei risultati.
        setPromoOnlyAvailableDraft(false);
        setPromoOnlyAvailableApplied(false);

        const defaultSort = resetProductsSort(); // Anche il reset dei filtri produce una nuova ricerca ordinata di default.

        fetchPage({
            promoCode: selectedPromoCode,
            offset: 0,
            append: false,
            listino: undefined,
            productCode: undefined,
            onlyAvailable: false, // Il reset include nuovamente anche i prodotti non disponibili.
            effectivePeriod: effective,
            sortStateOverride: defaultSort,
        });

        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    };

    /**
     * Applica i filtri del dettaglio nel flusso Promo/Listini.
     *
     * UX:
     * - il pannello "Filtri" del dettaglio applica listino/prodotto e disponibilità con un
     *   pulsante esplicito "Applica";
     * - i filtri di ingresso (periodo promo + promo effettiva) restano invece
     *   governati dalla TopBar principale.
     *
     * In questo modo separiamo i due livelli di filtro ed evitiamo ambiguità.
     */
    const handleApplyPromoDetailFilters = () => {
        if (searchMode !== "PROMO") return;
        if (!selectedPromoCode) return;

        const promoItem = getSelectedPromoItem(selectedPromoCode);
        const inferred = inferDetailsPeriodFromPromo(promoItem);
        const effective: PromoPeriod =
            listPeriod === "CUSTOM"
                ? "CUSTOM"
                : (inferred ?? period ?? effectiveDetailsPeriodRef.current ?? "ATTUALI");

        const nextAppliedListino = selectedListino.length > 0 ? selectedListino : null;

        setAppliedListino(nextAppliedListino);
        setPromoListinoPresetAuto(false);
        const nextOnlyAvailable = promoOnlyAvailableDraft; // Disponibilità scelta nel pannello Filtri.
        setPromoOnlyAvailableApplied(nextOnlyAvailable); // La salva come filtro realmente applicato (chip, load more, export).
        setPromoDetails(null);
        setDetailsError(null);

        const defaultSort = resetProductsSort(); // L'applicazione dei filtri avvia una nuova ricerca e quindi viene azzerato il sort

        fetchPage({
            promoCode: selectedPromoCode,
            offset: 0,
            append: false,
            listino: nextAppliedListino ?? undefined,
            productCode: targetProductCode ?? undefined,
            onlyAvailable: nextOnlyAvailable,
            effectivePeriod: effective,
            sortStateOverride: defaultSort,
        });

        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    };

    const handleProductsSortChange = async ({ columnKey, sortDirection }: HeaderSortPayload) => {
        if (
            productsSortState.columnKey === columnKey &&
            productsSortState.sortDirection === sortDirection
        ) {
            return;
        }

        const nextSortState = { columnKey, sortDirection };

        setProductsSortState(nextSortState);

        /**
         * Nel flusso warehouse ricarichiamo la prima pagina applicando l'ordinamento selezionato ai filtri già attivi.
         */
        if (searchMode === "WAREHOUSE") {
            const normalizedSort = normalizeProductsSort(nextSortState, WAREHOUSE_PRODUCT_SORT_FIELDS);

            try {
                setWarehouseSearchLoading(true);
                setWarehouseError(null);

                /**
                 * Rimuove temporaneamente i risultati precedenti.
                 * In questo modo la tabella mostra lo stesso stato di caricamento utilizzato da Promo/Listini durante un cambio ordinamento.
                 */
                setPromoDetails(null);

                warehouseAbortController.current?.abort();
                warehouseAbortController.current = new AbortController();

                const response = await fetchWarehouseSearch({
                    abortController: warehouseAbortController,
                    filters: warehouseAppliedFilters,
                    offset: 0,
                    limit: PAGE_SIZE,
                    sortField: normalizedSort.sortField,
                    sortDirection: normalizedSort.sortDirection,
                });

                // La nuova risposta sostituisce i risultati precedenti perché l'ordinamento deve ripartire dalla prima pagina.
                setPromoDetails(mapWarehouseResponseToPromoDetails(response));

                if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollTop = 0;
                }
            } catch (err: any) {
                if (err?.name !== "AbortError") {
                    console.error(err);
                    setWarehouseError("Errore durante l'ordinamento dei prodotti di magazzino.");
                }
            } finally {
                setWarehouseSearchLoading(false);
            }

            return;
        }

        if (!selectedPromoCode) return;

        const promoItem = getSelectedPromoItem(selectedPromoCode);
        const inferred = inferDetailsPeriodFromPromo(promoItem);
        const effective: PromoPeriod =
            listPeriod === "CUSTOM"
                ? "CUSTOM"
                : (inferred ?? period ?? effectiveDetailsPeriodRef.current ?? "ATTUALI");

        setPromoDetails(null);
        setDetailsError(null);

        fetchPage({
            promoCode: selectedPromoCode,
            offset: 0,
            append: false,
            listino: appliedListino ?? undefined,
            productCode: targetProductCode ?? undefined,
            onlyAvailable: promoOnlyAvailableApplied,
            effectivePeriod: effective,
            sortStateOverride: nextSortState,
        });

        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    };

    // ---------------------------
    // INFINITE SCROLL (logica dati)
    // ---------------------------
    const loadMore = useCallback(async (): Promise<boolean> => {
        if (searchMode === "WAREHOUSE") {
            if (!promoDetails || warehouseInfiniteScrollLoading || warehouseSearchLoading) return false;

            const loaded = promoDetails.products.length;
            const total = promoDetails.pagination?.total ?? promoDetails.productsCount;
            if (loaded >= total) return false;

            try {
                setWarehouseInfiniteScrollLoading(true);
                warehouseAbortController.current?.abort();
                warehouseAbortController.current = new AbortController();

                // Le pagine successive mantengono l'ordinamento scelto per la ricerca warehouse corrente.
                const normalizedSort = normalizeProductsSort(
                    productsSortState,
                    WAREHOUSE_PRODUCT_SORT_FIELDS
                );

                const response = await fetchWarehouseSearch({
                    abortController: warehouseAbortController,
                    filters: warehouseAppliedFilters,
                    offset: loaded,
                    limit: PAGE_SIZE,
                    sortField: normalizedSort.sortField,
                    sortDirection: normalizedSort.sortDirection,
                });

                const nextDetails = mapWarehouseResponseToPromoDetails(response);

                setPromoDetails((prev) => {
                    if (!prev) return nextDetails;
                    return {
                        ...nextDetails,
                        products: [...prev.products, ...nextDetails.products],
                        productsCount: nextDetails.pagination.total,
                        pagination: { ...nextDetails.pagination, offset: loaded },
                    };
                });

                setWarehouseListinoOptions((prev) => {
                    const seen = new Map(prev.map((option) => [option.value, option]));
                    for (const product of nextDetails.products) {
                        for (const listino of product.listini ?? []) {
                            const value = String(listino.codiceListino ?? "").trim();
                            if (!value || seen.has(value)) continue;
                            const description = String(listino.descrizioneListino ?? "").trim();
                            seen.set(value, {
                                value,
                                label: description ? `${value} – ${description}` : value,
                            });
                        }
                    }
                    return Array.from(seen.values());
                });

                return true;
            } catch (err: any) {
                if (err?.name !== "AbortError") {
                    console.error(err);
                    setWarehouseError("Errore durante il caricamento di altri prodotti magazzino.");
                }
                return false;
            } finally {
                setWarehouseInfiniteScrollLoading(false);
            }
        }

        if (!promoDetails || !selectedPromoCode) return false;
        if (detailsLoading) return false;

        const loaded = promoDetails.products.length;
        const total = promoDetails.pagination?.total ?? promoDetails.productsCount;

        if (loaded >= total) return false;

        // await: loadMore deve risolversi solo quando la pagina è arrivata (o è fallita).
        // I lock di griglia (loadMoreLockRef) e tabella (loadOneTime in TableVirtualized) si liberano solo
        // quando questa promise si risolve: senza await restavano liberi subito e due scroll ravvicinati
        // richiedevano la stessa pagina due volte, falsando products.length e quindi l'offset successivo.
        await fetchPage({
            promoCode: selectedPromoCode,
            offset: loaded,
            append: true,
            listino: appliedListino ?? undefined,
            productCode: targetProductCode ?? undefined,
            onlyAvailable: promoOnlyAvailableApplied,
            effectivePeriod: effectiveDetailsPeriodRef.current,
            isInfiniteScroll: true,
        });

        return true;
    }, [
        promoDetails,
        searchMode,
        selectedPromoCode,
        detailsLoading,
        warehouseSearchLoading,
        warehouseAppliedFilters,
        appliedListino,
        targetProductCode,
        productsSortState,
        promoOnlyAvailableApplied,
        warehouseInfiniteScrollLoading,
    ]);

    const hasMore =
        !!promoDetails &&
        promoDetails.products.length < (promoDetails.pagination?.total ?? promoDetails.productsCount);

    // ---------------------------
    // INFINITE SCROLL GRID (IntersectionObserver)
    // ---------------------------
    useGridInfiniteScroll({
        expanded,
        hasMore,
        promoDetails,
        view,
        scrollContainerRef,
        endRef,
        loadMoreLockRef,
        loadMore,
    });

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const loadedCount = promoDetails?.products.length ?? 0;
    const totalCount = promoDetails?.pagination?.total ?? promoDetails?.productsCount ?? 0;

    const isFirstResultsRender = expanded && !!promoDetails && !hasAnimatedResults;

    useEffect(() => {
        if (expanded && promoDetails && !hasAnimatedResults) {
            setHasAnimatedResults(true);
        }
    }, [expanded, promoDetails, hasAnimatedResults]);

    const listinoOptions: FDSelectOption<string>[] = useMemo(() => {
        if (listinoOptionsCache.length > 0) return listinoOptionsCache;

        if (!promoDetails) return [];
        const seen = new Map<string, string>();

        for (const p of promoDetails.products) {
            /**
             * RF-03:
             * quando il prodotto è normalizzato usiamo `listini[]`; se non c'è ancora
             * normalizzazione usiamo i campi legacy della riga.
             */
            const listiniRows =
                (p.listini ?? []).length > 0
                    ? p.listini!
                    : [{ codiceListino: p.codiceListino, descrizioneListino: p.descrizioneListino }];

            for (const item of listiniRows) {
                const code = String(item.codiceListino ?? "").trim();
                if (!code || seen.has(code)) continue;
                seen.set(code, String(item.descrizioneListino ?? "").trim());
            }
        }

        return Array.from(seen.entries()).map(([value, label]) => ({
            value,
            label: `${value} – ${label}`,
        }));
    }, [promoDetails, listinoOptionsCache]);

    const filteredProducts = useMemo(() => {
        if (!promoDetails) return [];
        let base = promoDetails.products;

        /**
         * RF-03 + RF-04:
         * in modalità promo la lista viene resa univoca per prodotto, e il
         * filtro listino viene usato solo per il prezzo mostrato.
         */
        if (searchMode === "PROMO") {
            const selectedListinoCode =
                appliedListino && appliedListino.length > 0 ? appliedListino[0] : undefined;
            base = normalizePromoProducts(base, selectedListinoCode);
        }

        if (targetProductCode) {
            base = base.filter((p) => p.productCode === targetProductCode);
        }
        return base;
    }, [promoDetails, targetProductCode, searchMode, appliedListino]);

    const activeFiltersLabels = useMemo(() => {
        if (searchMode === "WAREHOUSE") {
            const labels: string[] = [];
            if (warehouseAppliedFilters.brands?.length)
                labels.push(`Brand: ${warehouseAppliedFilters.brands.join(", ")}`);
            if (warehouseAppliedFilters.lines?.length)
                labels.push(`Linee: ${warehouseAppliedFilters.lines.join(", ")}`);
            if (warehouseAppliedFilters.groups?.length)
                labels.push(`Gruppi: ${warehouseAppliedFilters.groups.join(", ")}`);
            if (warehouseAppliedFilters.families?.length)
                labels.push(`Famiglie: ${warehouseAppliedFilters.families.join(", ")}`);
            if (warehouseAppliedFilters.productCode)
                labels.push(`Codice: ${warehouseAppliedFilters.productCode}`);
            if (warehouseAppliedFilters.description)
                labels.push(`Descrizione: ${warehouseAppliedFilters.description}`);
            if (warehouseAppliedFilters.customer) {
                const { code, name } = warehouseAppliedFilters.customer;
                labels.push(name ? `Cliente: ${code} - ${name}` : `Cliente: ${code}`);
            }
            if (warehouseAppliedFilters.listino) {
                const listinoCode = Array.isArray(warehouseAppliedFilters.listino)
                    ? warehouseAppliedFilters.listino[0]
                    : warehouseAppliedFilters.listino;

                const listinoLabel =
                    warehouseListinoOptions.find((option) => option.value === listinoCode)?.label ??
                    listinoCode;

                labels.push(`Listino: ${listinoLabel}`);
            }
            if (warehouseAppliedFilters.onlyAvailable === true) labels.push("Solo disponibili");
            if (warehouseAppliedFilters.onlyOnPromo === true) labels.push("Solo in promo");
            return labels;
        }

        const labels: string[] = [];

        if (appliedListino && appliedListino.length > 0) {
            const labelsListini = appliedListino.map((code) => {
                return listinoOptions.find((o) => o.value === code)?.label ?? code;
            });
            labels.push(`Listini: ${labelsListini.join(", ")}`);
        }

        if (selectedProductFilter) {
            labels.push(`Prodotto: ${selectedProductFilter.label}`);
        }

        if (validityFrom || validityTo) {
            labels.push(`Periodo: ${validityFrom || "..."} → ${validityTo || "..."}`);
        }

        // Mostra il filtro solo quando è stato realmente applicato, non quando è ancora una bozza non confermata.
        if (promoOnlyAvailableApplied) {
            labels.push("Disponibilità: solo disponibili");
        }

        return labels;
    }, [
        searchMode,
        warehouseAppliedFilters,
        warehouseListinoOptions,
        appliedListino,
        listinoOptions,
        selectedProductFilter,
        validityFrom,
        validityTo,
        promoOnlyAvailableApplied,
    ]);

    // Manteniamo allineata la bozza del menu filtri con l'ultima ricerca realmente applicata.
    useEffect(() => {
        setWarehouseDetailFilters(warehouseAppliedFilters);
    }, [warehouseAppliedFilters]);

    usePromoListinoUxSync({
        searchMode,
        expanded,
        promoDetails,
        selectedListino,
        appliedListino,
        promoListinoPresetAuto,
        setSelectedListino,
        setAppliedListino,
        setPromoListinoPresetAuto,
    });

    /**
     * Comportamento intenzionale nel flusso Promo/Listini:
     * - `selectedListino` = bozza scelta nel menu filtri (draft);
     * - `appliedListino` = filtro realmente applicato ai risultati.
     *
     * Per evitare messaggi fuorvianti all'utente, NON sincronizziamo in tempo
     * reale i due stati. L'applicazione vera avviene solo quando l'utente
     * conferma tramite azione esplicita (submit/applica del flusso promo).
     */

    const handlePeriodChangeFromTopBar = (value: PromoPeriod) => {
        setPeriod(value);
        effectiveDetailsPeriodRef.current = value;
    };

    const handleListPeriodChangeFromTopBar = (value: PromoListPeriod) => {
        setListPeriod(value);
        if (value !== "CUSTOM") {
            setListCustomFrom("");
            setListCustomTo("");
        }
    };

    const handleListCustomRangeChangeFromTopBar = (range: { from?: string; to?: string }) => {
        setListCustomFrom(range.from ?? "");
        setListCustomTo(range.to ?? "");
    };

    /**
     * Permette di cambiare modalità anche dalla schermata risultati.
     *
     * Questo punto è delicato perché Promo/Listini e Interroga magazzino
     * condividono la stessa pagina, ma sono due flussi separati.
     *
     * Regole:
     * - passando a Interroga magazzino, svuotiamo gli stati promo;
     * - passando a Promo/Listini, svuotiamo gli stati magazzino;
     * - restiamo sempre nello step LIST, così lo switch mantiene la stessa
     *   schermata di dettaglio e non torna alla maschera iniziale.
     */
    const handleSwitchModeFromResults = (nextMode: SearchMode) => {
        if (nextMode === searchMode) return;

        setSearchMode(nextMode);
        resetProductsSort(); // Le due modalità rappresentano contesti di ricerca differenti quindi ripristiniamo l'ordinamento predefinito.
        setDetailsError(null);
        setWarehouseError(null);
        setFiltersOpen(false);
        setSortOpen(false);
        setAdvancedOpen(false);
        setHasAnimatedResults(false);

        if (nextMode === "WAREHOUSE") {
            /**
             * Entrando in Interroga magazzino dal dettaglio Promo/Listini:
             * - puliamo la promo selezionata;
             * - restiamo nello step LIST;
             * - mostriamo un dettaglio magazzino vuoto, così il pulsante Filtri
             *   resta disponibile per impostare una nuova interrogazione.
             */
            resetPromoFlowState();

            /**
             * In ingresso al dettaglio magazzino preimpostiamo "03" come listino:
             * e' la stessa regola usata nel dettaglio, senza fetch aggiuntive.
             */
            const defaults = buildDefaultWarehouseFilters();
            setWarehouseAppliedFilters(defaults);
            setWarehouseDraftFilters(defaults);
            setWarehouseDetailFilters(defaults);
            setWarehouseListinoPresetAuto(true);

            setExpanded(true);
            setPromoDetails(buildEmptyWarehouseDetails());
            setStep("LIST");
            setFiltersOpen(true);

            return;
        }

        /**
         * Entrando in Promo/Listini dal dettaglio Interroga magazzino:
         * - NON torniamo alla maschera iniziale;
         * - restiamo nella schermata di dettaglio;
         * - mostriamo la TopBar Promo/Listini vuota;
         * - non mostriamo nessun dettaglio prodotto finché l'utente non cerca.
         */
        resetWarehouseFlowState();
        resetPromoFlowState();

        /**
         * FIX BUG:
         * quando torniamo a "Promo/Listini" dal dettaglio magazzino,
         * dobbiamo impostare subito un periodo lista valido.
         *
         * Motivo:
         * la fetch delle promo parte solo se `listPeriod` ha un valore.
         * Se resta `null`, la select "promo effettive" non riceve opzioni
         * e quindi sembra "vuota" anche se il backend avrebbe dati.
         *
         * Scelta:
         * usiamo "ATTUALI" come default coerente con il flusso standard.
         */
        setListPeriod("ATTUALI");
        setPeriod("ATTUALI");
        effectiveDetailsPeriodRef.current = "ATTUALI";

        setExpanded(true);
        setPromoDetails(null);
        setStep("LIST");
    };

    const periodSelectOptions: FDSelectOption<PromoListPeriod>[] = [
        { value: "ATTUALI", label: "Attuali" },
        // { value: "SCADUTE", label: "Scadute" },
        { value: "FUTURE", label: "Future" },
        { value: "CUSTOM", label: "Intervallo personalizzato" },
    ];

    const handlePeriodConfirm = () => {
        if (searchMode === "WAREHOUSE") {
            /**
             * Se per qualche motivo si entra in LIST dalla modalità magazzino
             * senza aver ancora eseguito una ricerca, prepariamo comunque
             * un dettaglio vuoto. Così la pagina non resta mai bianca.
             */
            setExpanded(true);
            setPromoDetails(buildEmptyWarehouseDetails());
            setStep("LIST");
            return;
        }

        // Nel flusso promo richiediamo sia periodo che promo selezionata.
        if (!pendingListPeriod || !selectedPromoCode) return;

        if (pendingListPeriod === "CUSTOM" && (!pendingCustomFrom || !pendingCustomTo)) {
            return;
        }

        const detailsPeriod: PromoPeriod = pendingListPeriod;
        setPeriod(detailsPeriod);
        effectiveDetailsPeriodRef.current = detailsPeriod;

        // Entriamo nei risultati e lanciamo subito la ricerca dettagli.
        setStep("LIST");
        handleSubmit();
    };

    useWarehouseCascadeFilters({
        searchMode,
        expanded,
        warehouseDraftFilters,
        warehouseDetailFilters,
        warehouseFiltersAbortController,
        setWarehouseFiltersLoading,
        setWarehouseFiltersOptions,
    });

    /**
     * Converte la risposta della ricerca magazzino nel modello già usato da
     * card e tabella promo.
     *
     * Manteniamo anche immagine, `listini`, `disponibilitaTotale`, `quantitaInArrivoTotale` e `selectedListinoCode`
     * dentro ogni prodotto: sono dati specifici del requisito magazzino e
     * servono per dettaglio, filtri successivi ed export coerente.
     */
    const mapWarehouseResponseToPromoDetails = (
        response: WarehouseSearchResponse
    ): PromoDetailsResponse => ({
        promoCode: "MAGAZZINO",
        description: "Interrogazione magazzino",
        startDate: null,
        endDate: null,
        classification: null,
        visibility: null,
        productsCount: response.pagination?.totalItems ?? response.items?.length ?? 0,
        products: (response.items ?? []).map((item) => {
            const selectedListino = item.listini.find(
                (l) => l.codiceListino === item.selectedListinoCode
            );
            // Se il listino selezionato non esiste per quel prodotto,
            // mostriamo il primo disponibile, come fa il backend per il prezzo.
            const effectiveListino = selectedListino ?? item.listini[0];

            return {
                productCode: item.productCode,
                denominazioneUscita: item.denominazioneUscita,
                descrizioneArticolo: item.descrizioneArticolo,
                image: item.image ?? null, // Trasferisce l’immagine dal modello warehouse al modello PromotionProduct utilizzato dalla card condivisa

                codiceListino: effectiveListino?.codiceListino ?? item.selectedListinoCode ?? "",
                descrizioneListino: effectiveListino?.descrizioneListino ?? "",

                // Prezzo listino
                firstTierPrice:
                    item.selectedListinoPrice ??
                    selectedListino?.firstTierPrice ??
                    effectiveListino?.firstTierPrice ??
                    null,

                // Informazioni necessarie per distinguere: nessun cliente richiesto / cliente richiesto con prezzo disponibile / cliente richiesto senza prezzo disponibile.
                customerPriceRequested: item.customerPriceRequested,
                selectedCustomerPrice: item.selectedCustomerPrice,

                disponibilitaMagazzini: item.disponibilitaMagazzini,
                disponibilitaTotale: item.disponibilitaTotale,
                quantitaInArrivoTotale: item.quantitaInArrivoTotale, // Passa alla card il totale in arrivo calcolato dal backend
                listini: item.listini,
                selectedListinoCode: item.selectedListinoCode,

                // Campi promo attiva utili solo alla UI Interroga magazzino.
                // Nel flusso Promo/Listini non cambiano la logica esistente.
                selectedPromoPrice: item.selectedPromoPrice ?? null,
                hasActivePromo: item.hasActivePromo ?? false,

                // Contesto promo attiva per UI card/tabella Interroga magazzino.
                activePromoCode: item.activePromoCode ?? null,
                activePromoDescription: item.activePromoDescription ?? null,
                activePromoStartDate: item.activePromoStartDate ?? null,
                activePromoEndDate: item.activePromoEndDate ?? null,
            };
        }),
        pagination: {
            offset: response.pagination?.offset ?? 0,
            limit: response.pagination?.limit ?? PAGE_SIZE,
            total: response.pagination?.totalItems ?? response.items?.length ?? 0,
        },
        metadata: {
            generatedAt: response.metadata?.generatedAt ?? new Date().toISOString(),
            partial: response.metadata?.partial ?? false,
        },
    });

    /**
     * Esegue la ricerca magazzino e mappa i risultati nel modello UI esistente.
     *
     * In questo modo possiamo riutilizzare card/tabella già  presenti nel layout
     * senza introdurre una seconda griglia dedicata.
     */
    const handleWarehouseSearch = async (filters: WarehouseSearchFilters) => {
        // handleWarehouseSearch rappresenta una nuova ricerca utente: ricerca iniziale, applicazione filtri o ricerca mirata.
        resetProductsSort();

        try {
            setWarehouseSearchLoading(true);
            setWarehouseError(null);
            /**
             * Branch tour-only:
             * se siamo nel segmento "Interroga magazzino" e l'utente seleziona
             * il brand demo, usiamo una risposta mock locale invece della fetch reale.
             *
             * Questo mantiene il tour stabile senza impattare i flussi reali.
             */
            if (applyTourWarehouseMockSearchIfNeeded(filters)) return;

            const requestedListino = Array.isArray(filters.listino)
                ? filters.listino[0]
                : filters.listino;

            const normalizedRequestedListino = String(requestedListino ?? "").trim();

            /**
             * Rappresenta esattamente la richiesta effettuata:
             * - "03" se è stato usato il default iniziale;
             * - il listino scelto dall'utente;
             * - undefined se l'utente ha cancellato il listino.
             */
            const requestFilters: WarehouseSearchFilters = {
                ...filters,
                brands: normalizeWarehouseFilterCodes(filters.brands),
                lines: normalizeWarehouseFilterCodes(filters.lines),
                groups: normalizeWarehouseFilterCodes(filters.groups),
                families: normalizeWarehouseFilterCodes(filters.families),
                listino: normalizedRequestedListino || undefined,
            };

            warehouseAbortController.current?.abort();
            warehouseAbortController.current = new AbortController();
            const response = await fetchWarehouseSearch({
                abortController: warehouseAbortController,
                filters: requestFilters,
                offset: 0,
                limit: PAGE_SIZE,
            });

            /* In modalità magazzino partiamo dal listino predefinito "03".
             * Il backend restituisce comunque tutti i listini disponibili per il prodotto, utilizzati per costruire il menu dei filtri nel dettaglio.
             */
            const nextWarehouseListinoOptions = toWarehouseListinoOptions(response.items);
            setWarehouseListinoOptions(nextWarehouseListinoOptions);

            // I filtri applicati devono coincidere con quelli effettivamente inviati al backend. La risposta non modifica il listino.
            setWarehouseAppliedFilters(requestFilters);
            setWarehouseDraftFilters(requestFilters);
            setWarehouseDetailFilters(requestFilters);

            /**
             * Mantiene il badge automatico solamente se:
             * - il valore era ancora una preselezione automatica;
             * - la richiesta ha effettivamente usato il default "03".
             *
             * Se l'utente aveva modificato il listino, `current` è già false.
             */
            setWarehouseListinoPresetAuto(
                (current) => current && normalizedRequestedListino === DEFAULT_WAREHOUSE_LISTINO
            );

            // In modalità  warehouse le select promo restano vuote nei risultati.
            setSelectedPromoCode(null);
            setListPeriod(null);
            setPeriod(null);

            // Mappiamo i risultati warehouse nella struttura già usata dalla UI.
            setPromoDetails(mapWarehouseResponseToPromoDetails(response));
            setExpanded(true);
            setStep("LIST");
            setHasAnimatedResults(false);
        } catch (err: any) {
            if (err?.name === "AbortError") return;
            console.error(err);
            setWarehouseError("Errore durante l'interrogazione magazzino.");
        } finally {
            setWarehouseSearchLoading(false);
        }
    };

    /**
     * Applica i filtri modificati nel menu "Filtri" del dettaglio magazzino.
     *
     * Teniamo separati:
     * - `warehouseDetailFilters`: bozza che l'utente modifica nel menu;
     * - `warehouseAppliedFilters`: filtri realmente usati dall'ultima ricerca.
     *
     * In questo modo il comportamento è coerente con il flusso promo:
     * l'utente modifica nel pannello e conferma con azione esplicita.
     */
    const handleApplyWarehouseDetailFilters = () => {
        /**
         * Il listino selezionato determina il prezzo principale mostrato per ogni prodotto.
         * Se il prodotto non possiede quel listino, viene utilizzato il primo listino disponibile.
         * La selezione non elimina prodotti dal risultato.
         */
        /**
         * Bug fix UX (ricerca mirata + reset codice prodotto):
         *
         * - La ricerca mirata salva `targetProductCode` per filtrare localmente
         *   i risultati a schermo (oltre alla fetch backend).
         * - Se l'utente poi svuota il campo "Codice prodotto" nel menu filtri
         *   magazzino e preme "Applica", la fetch torna corretta ma il filtro
         *   locale restava attivo, quindi la UI continuava a mostrare solo quel prodotto.
         *
         * Soluzione:
         * - quando il codice prodotto nei filtri detail è vuoto, disattiviamo
         *   esplicitamente i riferimenti della ricerca mirata locale.
         * - in questo modo la vista torna coerente con i filtri realmente applicati.
         */
        const normalizedProductCode = String(warehouseDetailFilters.productCode ?? "").trim();
        if (!normalizedProductCode) {
            setTargetProductCode(null);
            setSelectedProductFilter(null);
        }

        handleWarehouseSearch(warehouseDetailFilters);
    };

    // ——————————————————————————————————————————————————————————
    // EXPORT CSV
    // ——————————————————————————————————————————————————————————
    const handleExportCsv = async () => {
        if (searchMode === "WAREHOUSE") {
            try {
                setExportingCsv(true);
                const res = await fetchWarehouseExportCsv({
                    abortRef: warehouseExportAbortRef,
                    filters: {
                        ...warehouseAppliedFilters,
                        warehouseCode: downloadWarehouseCodes,
                    },
                });

                if (res.kind === "blob") {
                    const blobUrl = URL.createObjectURL(res.blob);
                    const a = document.createElement("a");
                    a.href = blobUrl;
                    a.download = res.filename || "warehouse-products.csv";
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    URL.revokeObjectURL(blobUrl);
                    setCsvMenuOpen(false);
                } else {
                    console.error("Export CSV magazzino ha restituito JSON:", res.json);
                }
            } catch (err) {
                console.error("Errore durante l'export CSV magazzino:", err);
            } finally {
                setExportingCsv(false);
            }
            return;
        }

        if (!selectedPromoCode) return;

        try {
            setExportingCsv(true);

            const res = await fetchPromoExportCsv({
                abortRef: exportAbortController,
                promoCode: selectedPromoCode,
                period: effectiveDetailsPeriodRef.current, // coerente con la promo caricata
                from: effectiveDetailsPeriodRef.current === "CUSTOM" ? listCustomFrom : undefined,
                to: effectiveDetailsPeriodRef.current === "CUSTOM" ? listCustomTo : undefined,
                listino: appliedListino ?? undefined,
                productCode: targetProductCode ?? undefined,
                warehouseCode: downloadWarehouseCodes,
                onlyAvailable: promoOnlyAvailableApplied, // Il CSV deve rispettare il filtro applicato ai risultati.
            });

            if (res.kind === "blob") {
                const blobUrl = URL.createObjectURL(res.blob);
                const a = document.createElement("a");
                a.href = blobUrl;
                a.download = res.filename || `promo_${selectedPromoCode}_details.csv`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(blobUrl);
                setCsvMenuOpen(false);
            } else {
                console.error("Export CSV ha restituito JSON:", res.json);
            }
        } catch (err) {
            console.error("Errore durante l'export CSV promo:", err);
        } finally {
            setExportingCsv(false);
        }
    };

    // ——————————————————————————————————————————————————————————
    // EXPORT PDF
    // ——————————————————————————————————————————————————————————

    /** Avvia il download di un Blob tramite un link temporaneo. */
    const downloadBlob = (blob: Blob, filename: string): void => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    };



    /** Esegue la richiesta di export, gestisce lo stato di caricamento e fa scaricare il PDF. Una risposta JSON indica un errore del backend.*/
    const runPdfExport = async (
        label: string,
        fallbackName: string,
        request: () => ReturnType<typeof fetchPromoExportPdf>
    ) => {
        try {
            setExportingPdf(true);

            const result = await request();

            if (result.kind !== "blob") {
                console.error(`L'export PDF ${label} ha restituito JSON:`, result.json);
                throw new Error("Risposta PDF non valida");
            }

            if (!result.contentType.toLowerCase().includes("application/pdf")) {
                console.error(`L'export PDF ${label} ha restituito il Content-Type:`, result.contentType);
                throw new Error("Il file restituito non è un PDF");
            }

            downloadBlob(result.blob, result.filename || fallbackName);
        } catch (error) {
            const isAbortError = error instanceof Error && error.name === "AbortError";

            if (isAbortError) return; // Non mostrare errori quando la richiesta viene annullata intenzionalmente.

            console.error(`Errore durante l'export PDF ${label}:`, error);

            enqueueSnackbar("Non è stato possibile scaricare il PDF. Riprova.", {
                title: "Download PDF non riuscito",
                type: "error",
            });
        } finally {
            setExportingPdf(false);
        }
    };

    /**
     * Scarica il PDF relativo alla modalità corrente:
     * - WAREHOUSE: genera il listino dei prodotti ottenuti dalla ricerca Interroga magazzino.
     * - PROMO: genera il listino della promozione selezionata nella modalità Promo/Listini.
     */
    const handleExportPdf = async () => {
        if (searchMode === "WAREHOUSE") {
            if (!hasAppliedWarehouseProductFilter) return; // Controllo difensivo: la voce dovrebbe essere già disabilitata da pdfDisabled

            const { sortField, sortDirection } = normalizeProductsSort(
                productsSortState,
                WAREHOUSE_PRODUCT_SORT_FIELDS
            );

            return runPdfExport("Interroga magazzino", "listino-prodotti.pdf", () =>
                fetchWarehouseExportPdf({
                    abortRef: exportAbortController,
                    filters: warehouseAppliedFilters,
                    sortField,
                    sortDirection,
                })
            );
        }

        if (searchMode === "PROMO") {
            if (!selectedPromoCode) return; // Modalità Promo/Listini: serve una promozione selezionata

            const effectivePeriod = effectiveDetailsPeriodRef.current; // Periodo realmente usato dall'ultima ricerca dei dettagli
            const isCustom = effectivePeriod === "CUSTOM";

            if (isCustom && (!listCustomFrom || !listCustomTo)) return;

            const { sortField, sortDirection } = normalizeProductsSort(
                productsSortState,
                PROMO_PRODUCT_SORT_FIELDS
            );

            return runPdfExport("Promo/Listini", `promo-${selectedPromoCode}.pdf`, () =>
                fetchPromoExportPdf({
                    abortRef: exportAbortController,
                    promoCode: selectedPromoCode,
                    period: effectivePeriod,
                    from: isCustom ? listCustomFrom : undefined,
                    to: isCustom ? listCustomTo : undefined,
                    listino: appliedListino ?? undefined,
                    productCode: targetProductCode ?? undefined,
                    onlyAvailable: promoOnlyAvailableApplied,
                    sortField,
                    sortDirection,
                })
            );
        }
    };

    // ——————————————————————————————————————————————————————————
    // TOUR SYSTEM
    // ——————————————————————————————————————————————————————————
    /**
     * Setup tour centralizzato in hook dedicato.
     *
     * Questo blocco sostituisce tutta la regia tour locale della pagina:
     * - stato lock interazioni nei primi step;
     * - runtime tour-only (brand fake, restore scene, cleanup);
     * - registrazione `useSectionTour` e actions.
     */
    const {
        lockInteractions,
        warehouseFiltersOptionsForPanel,
        applyTourWarehouseMockSearchIfNeeded,
    } = useListiniPromoTourSetup({
        userId: userContext?.details?._id ?? "",
        userRole: (userContext?.details?.ruolo as Role) ?? "Tester",
        searchMode,
        promoDetails,
        warehouseFiltersOptions,
        pageSize: PAGE_SIZE,
        buildDefaultWarehouseFilters,
        toWarehouseListinoOptions,
        mapWarehouseResponseToPromoDetails,
        setStep,
        setSearchMode,
        setExpanded,
        setPromoDetails,
        setFiltersOpen,
        setSortOpen,
        setAdvancedOpen,
        setDownloadMenuOpen,
        setCsvMenuOpen,
        setWarehouseDialogOpen,
        setWarehouseError,
        setDetailsError,
        setHasAnimatedResults,
        setSelectedPromoCode,
        setListPeriod,
        setPeriod,
        setWarehouseListinoOptions,
        setWarehouseAppliedFilters,
        setWarehouseDraftFilters,
        setWarehouseDetailFilters,
        setWarehouseListinoPresetAuto,
    });

    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <DashboardLayout overflowY={step !== "LIST"}>
            <div
                className="flex flex-col h-full min-h-0 w-full overflow-hidden"
                onKeyDown={handleKeyDown}
            >
                {step === "PERIOD" && (
                    <div className="flex flex-1 justify-center items-center">
                        <div
                            className="w-full sm:w-min min-w-[60%] flex flex-col gap-3"
                            data-tour="interroga-magazzino"
                        >
                            <FDBox
                                className="w-full"
                                variant="gradient-simple"
                                border={true}
                                radius="md"
                                pad="md"
                                data-tour="listiniPromo-wel"
                            >
                                <div className="flex flex-col gap-3">
                                    <div className="text-xl font-semibold">Listini e Promo</div>

                                    <div className="text-sm text-neutral-500">
                                        Scegli se interrogare direttamente il magazzino oppure lavorare con periodo
                                        promo e promo specifica.
                                    </div>

                                    <FDBox
                                        variant="gradient-simple"
                                        border={true}
                                        radius="md"
                                        pad="md"
                                        className="flex items-center gap-4 w-max"
                                    >
                                        <span
                                            className={`text-sm font-medium ${searchMode === "WAREHOUSE"
                                                    ? "text-neutral-800 dark:text-neutral-200"
                                                    : "text-neutral-500"
                                                }`}
                                        >
                                            Interroga magazzino
                                        </span>

                                        <FDSwitch
                                            disabled={lockInteractions}
                                            checked={searchMode === "PROMO"}
                                            onChange={(checked) => {
                                                if (checked) {
                                                    /**
                                                     * Le due modalità hanno contratti di ordinamento differenti.
                                                     * In particolare `customerPrice` esiste solamente nel Warehouse.
                                                     */
                                                    resetProductsSort();

                                                    /**
                                                     * Anche nello step iniziale teniamo separati i due flussi:
                                                     * se torno a Promo/Listini, pulisco i filtri magazzino.
                                                     */
                                                    resetWarehouseFlowState();
                                                    setSearchMode("PROMO");
                                                    return;
                                                }

                                                /**
                                                 * Anche nello step iniziale teniamo separati i due flussi:
                                                 * se torno a Interroga magazzino, pulisco la selezione promo.
                                                 */
                                                resetPromoFlowState();
                                                setSearchMode("WAREHOUSE");
                                            }}
                                            size="md"
                                            color="primary"
                                            ariaLabel="Cambia modalità di ricerca"
                                        />

                                        <span
                                            className={`text-sm font-medium ${searchMode === "PROMO"
                                                    ? "text-neutral-900 dark:text-neutral-200"
                                                    : "text-neutral-500"
                                                }`}
                                        >
                                            Promo/Listini
                                        </span>
                                    </FDBox>
                                </div>
                            </FDBox>

                            <StepPeriodContent
                                searchMode={searchMode}
                                periodSelectOptions={periodSelectOptions}
                                pendingListPeriod={pendingListPeriod}
                                pendingCustomFrom={pendingCustomFrom}
                                pendingCustomTo={pendingCustomTo}
                                promoOptions={promoOptions}
                                selectedPromoCode={selectedPromoCode}
                                loadingPromos={loading}
                                error={error}
                                warehouseError={warehouseError}
                                warehouseSearchLoading={warehouseSearchLoading}
                                warehouseFiltersLoading={warehouseFiltersLoading}
                                warehouseFiltersOptionsForPanel={warehouseFiltersOptionsForPanel}
                                warehouseDraftFilters={warehouseDraftFilters}
                                lockInteractions={lockInteractions}
                                onSetPendingListPeriod={setPendingListPeriod}
                                onSetSelectedPromoCode={setSelectedPromoCode}
                                onSetError={setError}
                                onSetListPeriod={setListPeriod}
                                onSetListCustomFrom={setListCustomFrom}
                                onSetListCustomTo={setListCustomTo}
                                onSetPendingCustomFrom={setPendingCustomFrom}
                                onSetPendingCustomTo={setPendingCustomTo}
                                onResetPromoDetailFilters={() => {
                                    setSelectedListino([]);
                                    setAppliedListino(null);
                                    setPromoListinoPresetAuto(false);
                                    setTargetProductCode(null);
                                    setSelectedProductFilter(null);
                                }}
                                onPeriodConfirm={handlePeriodConfirm}
                                onWarehouseDraftChange={setWarehouseDraftFilters}
                                onWarehouseSearch={handleWarehouseSearch}
                                onWarehouseReset={() => {
                                    const defaults = buildDefaultWarehouseFilters();
                                    resetProductsSort(); // Ripristina anche lo stato visuale dell'ordinamento.
                                    setWarehouseDraftFilters(defaults);
                                    setWarehouseAppliedFilters(defaults);
                                    setWarehouseDetailFilters(defaults);
                                    setWarehouseListinoOptions([]);
                                    setWarehouseListinoPresetAuto(true);
                                    setPromoDetails(null);
                                    setExpanded(false);
                                }}
                                promoOnlyAvailable={promoOnlyAvailableDraft} // Stato dello switch nella schermata iniziale Promo/Listini.
                                onPromoOnlyAvailableChange={setPromoOnlyAvailableDraft} // Aggiorna la bozza del filtro disponibilità.
                            />
                        </div>
                    </div>
                )}

                {step === "LIST" && (
                    <StepListContent
                        searchMode={searchMode}
                        expanded={expanded}
                        period={period}
                        listPeriod={listPeriod}
                        listCustomFrom={listCustomFrom}
                        listCustomTo={listCustomTo}
                        promoOptions={promoOptions}
                        loadingPromos={loading}
                        selectedPromoCode={selectedPromoCode}
                        activeFiltersLabels={activeFiltersLabels}
                        promoDetails={promoDetails}
                        detailsLoading={detailsLoading}
                        promoInfiniteScrollLoading={promoInfiniteScrollLoading}
                        warehouseSearchLoading={warehouseSearchLoading}
                        warehouseInfiniteScrollLoading={warehouseInfiniteScrollLoading}
                        detailsError={detailsError}
                        loadedCount={loadedCount}
                        view={view}
                        filteredProducts={filteredProducts}
                        totalCount={totalCount}
                        productsSortState={productsSortState}
                        isFirstResultsRender={isFirstResultsRender}
                        gridVariants={gridVariants}
                        cardVariants={cardVariants}
                        scrollContainerRef={scrollContainerRef}
                        endRef={endRef}
                        downloadBtnRef={downloadBtnRef}
                        filterBtnRef={filterBtnRef}
                        sortBtnRef={sortBtnRef}
                        onSwitchModeFromResults={handleSwitchModeFromResults}
                        onPromoChange={(value) => {
                            setSelectedPromoCode(value ?? null);

                            const promoItem = getSelectedPromoItem(value ?? null);
                            const inferred = inferDetailsPeriodFromPromo(promoItem ?? null);
                            const selectedPeriod = listPeriod === "CUSTOM" ? "CUSTOM" : inferred;
                            if (selectedPeriod) {
                                setPeriod(selectedPeriod);
                                effectiveDetailsPeriodRef.current = selectedPeriod;
                            }

                            setSelectedListino([]);
                            setAppliedListino(null);
                            setPromoListinoPresetAuto(false);
                            setTargetProductCode(null);
                            setSelectedProductFilter(null);
                        }}
                        onPeriodChange={handlePeriodChangeFromTopBar}
                        onListPeriodChange={handleListPeriodChangeFromTopBar}
                        onListCustomRangeChange={handleListCustomRangeChangeFromTopBar}
                        onSubmit={handleSubmit}
                        onOpenFilters={() => setFiltersOpen(true)}
                        onOpenAdvancedSearch={() => setAdvancedOpen(true)}
                        onOpenSort={() => setSortOpen(true)}
                        onOpenDownloadMenu={() => {
                            setCsvMenuOpen(false);
                            setDownloadMenuOpen(true);
                        }}
                        onProductsSortChange={handleProductsSortChange}
                        onOpenWarehouseDialog={handleOpenWarehouseDialog}
                        loadMore={loadMore}
                        exportLoading={exportingCsv || exportingPdf}
                        selectedCustomer={
                            searchMode === "WAREHOUSE" ? (warehouseAppliedFilters.customer ?? null) : null
                        } // Mostra il cliente realmente applicato all'ultima ricerca, non quello ancora modificato nella bozza del menu filtri.
                    />
                )}
            </div>

            <ViewMenu
                open={sortOpen}
                anchorRef={sortBtnRef}
                view={view}
                onClose={() => setSortOpen(false)}
                onChangeView={(v) => setView(v)}
            />

            <FiltersMenu
                open={filtersOpen}
                anchorRef={filterBtnRef}
                onClose={() => setFiltersOpen(false)}
                mode={searchMode === "WAREHOUSE" ? "warehouse" : "promo"}
                listinoOptions={searchMode === "WAREHOUSE" ? warehouseListinoOptions : listinoOptions}
                selectedListino={selectedListino}
                onListinoChange={(v) => {
                    // Se l'utente modifica il listino, non e' piu' una preimpostazione automatica.
                    setPromoListinoPresetAuto(false);
                    setSelectedListino(v ?? []);
                }}
                showPresetListinoBadge={
                    searchMode === "WAREHOUSE" ? warehouseListinoPresetAuto : promoListinoPresetAuto
                }
                selectedProductFilter={selectedProductFilter}
                onClearProductFilter={() => {
                    setTargetProductCode(null);
                    setSelectedProductFilter(null);
                }}
                onApplyPromoFilters={handleApplyPromoDetailFilters}
                /**
                 * Tour UX:
                 * nel segmento "Interroga magazzino" usiamo le stesse opzioni
                 * tour-aware già mostrate nella ricerca iniziale, così il brand
                 * resta valorizzato/coerente anche nel pannello Filtri del dettaglio.
                 */
                warehouseFilterOptions={warehouseFiltersOptionsForPanel}
                warehouseFiltersValue={warehouseDetailFilters}
                onWarehouseFiltersChange={(next) => {
                    // Se cambia il listino nel pannello, il badge "preimpostato" va spento.
                    const prevListino = Array.isArray(warehouseDetailFilters.listino)
                        ? warehouseDetailFilters.listino[0]
                        : warehouseDetailFilters.listino;
                    const nextListino = Array.isArray(next.listino) ? next.listino[0] : next.listino;
                    if ((prevListino ?? "") !== (nextListino ?? "")) {
                        setWarehouseListinoPresetAuto(false);
                    }
                    setWarehouseDetailFilters(next);
                }}
                onApplyWarehouseFilters={handleApplyWarehouseDetailFilters}
                warehouseFiltersLoading={warehouseFiltersLoading}
                onResetFilters={handleResetFilters}
                onlyAvailable={
                    // Seleziona la bozza corretta in base alla modalità.
                    searchMode === "WAREHOUSE"
                        ? (warehouseDetailFilters.onlyAvailable ?? false)
                        : promoOnlyAvailableDraft
                }
                onOnlyAvailableChange={(value) => {
                    // Aggiorna la bozza della modalità corrente.
                    if (searchMode === "WAREHOUSE") {
                        setWarehouseDetailFilters((current) => ({
                            ...current,
                            onlyAvailable: value,
                        }));

                        return;
                    }

                    setPromoOnlyAvailableDraft(value);
                }}
                applyLoading={searchMode === "WAREHOUSE" ? warehouseSearchLoading : detailsLoading}
            />

            {/* Primo livello download: scelta del formato CSV o PDF. */}
            <DownloadMenu
                open={downloadMenuOpen}
                anchorRef={downloadBtnRef}
                loading={exportingCsv || exportingPdf}
                /**
                 * La voce PDF viene disabilitata quando:
                 * - siamo in Promo/Listini e non è stata selezionata una promozione;
                 * - siamo in Interroga magazzino e l'ultima ricerca non contiene nessun filtro prodotto.
                 */
                pdfDisabled={
                    (searchMode === "PROMO" && !selectedPromoCode) ||
                    (searchMode === "WAREHOUSE" && !hasAppliedWarehouseProductFilter)
                }
                onSelectCsv={() => {
                    // Chiude il menu dei formati e apre le opzioni CSV.  Questo avviene sia in Promo/Listini sia in Interroga magazzino.
                    setDownloadMenuOpen(false);
                    setCsvMenuOpen(true);
                }}
                onSelectPdf={() => {
                    // Per ora il PDF non ha opzioni aggiuntive: chiude il menu e avvia direttamente il download.
                    setDownloadMenuOpen(false);
                    void handleExportPdf();
                }}
                onClose={() => setDownloadMenuOpen(false)}
            />

            {/* Secondo livello: opzioni specifiche del CSV. */}
            <CsvMenu
                open={csvMenuOpen}
                anchorRef={downloadBtnRef}
                loading={exportingCsv}
                warehouses={warehouseFiltersOptions?.warehouses}
                selectedWarehouses={downloadWarehouseCodes}
                onChangeWarehouses={setDownloadWarehouseCodes}
                onDownload={handleExportCsv}
                onClose={() => setCsvMenuOpen(false)}
            />

            <WarehouseAvailabilityDialog
                open={warehouseDialogOpen}
                onClose={handleCloseWarehouseDialog}
                productCode={warehouseDialogState?.productCode}
                productDescription={warehouseDialogState?.productDescription}
                magazzini={warehouseDialogState?.magazzini}
                listini={warehouseDialogState?.listini}
                showListiniSection={warehouseDialogState?.showListiniSection}
                showAvailabilitySection={warehouseDialogState?.showAvailabilitySection}
            />

            <AdvancedSearch
                open={advancedOpen}
                /**
                 * MODIFICA:
                 * passiamo la modalità attuale (PROMO o WAREHOUSE).
                 * In questo modo AdvancedSearch sa quale endpoint usare.
                 */
                mode={searchMode}
                promoCode={selectedPromoCode}
                period={period}
                from={period === "CUSTOM" ? listCustomFrom : undefined}
                to={period === "CUSTOM" ? listCustomTo : undefined}
                /**
                 * MODIFICA:
                 * in modalità warehouse manteniamo il contesto dei filtri già applicati
                 * (brand/linea/gruppo/famiglia/listino ecc.) durante la ricerca mirata.
                 */
                warehouseBaseFilters={warehouseAppliedFilters}
                // In Promo usa il filtro applicato; in magazzino è già presente dentro warehouseBaseFilters.
                onlyAvailable={
                    searchMode === "PROMO"
                        ? promoOnlyAvailableApplied
                        : warehouseAppliedFilters.onlyAvailable === true
                }
                onClose={() => setAdvancedOpen(false)}
                onProductPicked={({ productCode, label, codiceListino }) => {
                    /**
                     * MODIFICA:
                     * salviamo sempre il prodotto selezionato come "target" UI,
                     * così il filtro locale resta coerente tra griglia, tabella e chip.
                     */
                    setTargetProductCode(productCode);

                    setSelectedProductFilter({
                        code: productCode,
                        label,
                        codiceListino,
                    });

                    /**
                     * MODIFICA:
                     * quando siamo in "Interroga magazzino", dopo la scelta del prodotto
                     * rilanciamo la ricerca backend includendo productCode.
                     * Questo rende la ricerca mirata operativa anche nel dettaglio warehouse.
                     */
                    if (searchMode === "WAREHOUSE") {
                        handleWarehouseSearch({
                            ...warehouseAppliedFilters,
                            productCode,
                        });
                    }

                    setAdvancedOpen(false);
                }}
            />

            <Tooltip
                id="ListiniPromo-tooltip"
                place="bottom"
                style={{
                    maxWidth: "15vw",
                    minWidth: 150,
                    fontSize: "0.87rem",
                    textAlign: "center",
                    zIndex: 999999,
                }}
            />
        </DashboardLayout>
    );
}

export default ListiniPromo;