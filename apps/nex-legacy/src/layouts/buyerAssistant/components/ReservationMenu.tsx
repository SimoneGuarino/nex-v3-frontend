import * as React from "react";
// UI
import { FDButton } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption, type FDSelectValue } from "@nex/fd-ui";
import { AnimatePresence, motion } from "framer-motion";
// icons
import { IoCalendarOutline, IoChevronDownOutline } from "react-icons/io5";
import { RiResetLeftFill } from "react-icons/ri";
import { MdClose } from "react-icons/md";
// fetch
import { MakeReservationAPI, ReservationMode, ReservationPayload } from "../fetchData/makeReservation";
// types
import { BrandDoc, PROFONDITA_OPTIONS } from "../types/types";
// utils
import { safeArray } from "../utils/utils";
//context
import { useUserContext } from "context/UserContext";

// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const ChevronIcon = IoChevronDownOutline as React.FC<{ size?: number; className?: string }>;
const CloseIcon = MdClose as React.FC<{ size?: number }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface ReservationMenuProps {
  mode: ReservationMode; // Decide quale modalità del menu mostrare: brand / linea / raggruppamento

  brands: BrandDoc[]; // Dati Mongo usati dalle modalità brand e linea.
  brandsLoading: boolean; 

  groupingCodes: string[]; // Codici raggruppamento provenienti da mysqlFilters.rag_prod.
  groupingCodesLoading: boolean;

  buyerCodes: string[]; // Codici buyer provenienti da mysqlFilters.buyer per select buyer come dev/admin
  buyerCodesLoading: boolean; 

  onClose?: () => void;
  onSuccess?: () => void;
}

// Rappresenta i filtri configurati per un singolo brand.
type BrandFilters = {
  id: number; // Identificativo frontend stabile dell'accordion.
  brand: string; // Codice del brand selezionato.
  prefissi: string[]; // Elenco dei prefissi selezionati per il brand.
  linea: string | null; // Linea opzionale, comune a tutti i prefissi.
  gruppo: string | null; // Gruppo opzionale, comune a tutti i prefissi.
  famiglia: string | null; // Famiglia opzionale, comune a tutti i prefissi.
};

// ——————————————————————————————————————————————————————————
// SMALL UTILS (pure)
// ——————————————————————————————————————————————————————————
// Valore utilizzato solamente dal frontend per rappresentare la scelta esplicita "Tutti i buyer". Non viene mai inviato al backend.
const ALL_BUYERS_VALUE = "__ALL_BUYERS__";

function sortOpts(opts: FDSelectOption<string>[]): FDSelectOption<string>[] {
  return [...opts].sort((a, b) =>
    String(a.label).localeCompare(String(b.label), "it", { sensitivity: "base" })
  );
}

function uniqueSortedOptions(options: FDSelectOption<string>[]): FDSelectOption<string>[] {
  const optionsByValue = new Map<string, FDSelectOption<string>>();

  options.forEach((option) => {
    if (!optionsByValue.has(option.value)) {
      optionsByValue.set(option.value, option);
    }
  });

  return sortOpts(Array.from(optionsByValue.values()));
}

function asString(v: FDSelectValue<string>): string | null {
  return typeof v === "string" ? v : null;
}

// Converte il valore restituito da FDSelect multipla in un array di stringhe valido e senza duplicati.
function asStringArray(value: FDSelectValue<string>): string[] {
  // In modalità multipla FDSelect deve restituire un array.
  if (!Array.isArray(value)) return [];

  const validValues = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item !== "");

  // Set elimina eventuali valori duplicati.
  return Array.from(new Set(validValues));
}

function asNumber(v: FDSelectValue<number>): number | null {
  return typeof v === "number" ? v : null;
}

// Crea lo stato iniziale dell'accordion di un brand appena aggiunto.
function createBrandFilters(id: number, brand: string): BrandFilters {
  return {
    id, // Identificativo frontend univoco.
    brand, // Brand scelto nella select "Aggiungi brand".
    prefissi: [], // Inizialmente nessun prefisso è selezionato.
    linea: null, // Linea opzionale non ancora selezionata.
    gruppo: null, // Gruppo opzionale non ancora selezionato.
    famiglia: null, // Famiglia opzionale non ancora selezionata.
  };
}

// ——————————————————————————————————————————————————————————
// PRESENTATIONAL (memoized) BUILDING BLOCKS
// ——————————————————————————————————————————————————————————
type FieldShellProps = {
  label: React.ReactNode;
  required?: boolean;
  rightLabel?: React.ReactNode;
  children: React.ReactNode;
  errorText?: string | null;
};

const FieldShell = React.memo(function FieldShell({
  label,
  required,
  rightLabel,
  children,
  errorText,
}: FieldShellProps) {
  return (
    <div className="flex flex-col w-full gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs pl-1.5">
          {label} {required ? <span className="text-red-500">*</span> : null}
        </span>
        {rightLabel ? <span className="text-xs pr-1.5">{rightLabel}</span> : null}
      </div>

      {children}

      {errorText ? <div className="text-xs text-red-500 pl-1.5">{errorText}</div> : null}
    </div>
  );
});

type SelectFieldProps<T> = {
  label: React.ReactNode;
  required?: boolean;
  loading?: boolean;
  placeholder?: string;

  options: FDSelectOption<T>[];
  value?: FDSelectValue<T>;
  onChange: (v: FDSelectValue<T>) => void;

  multiple?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  menuMaxHeight?: number;
};

const SelectField = React.memo(function SelectField<T>({
  label,
  required,
  loading,
  placeholder,
  options,
  value,
  onChange,
  multiple,
  disabled,
  searchable,
  clearable,
  menuMaxHeight
}: SelectFieldProps<T>) {
  return (
    <FieldShell label={label} required={required}>
      {loading ? (
        <div className="h-8 w-full bg-neutral-700 rounded animate-pulse" />
      ) : (
        <FDSelect
          options={options}
          value={value}
          onChange={onChange as any}
          placeholder={placeholder}
          multiple={multiple}
          size="sm"
          radius="md"
          color="dark"
          searchable={searchable}
          clearable={clearable}
          fullWidth
          disabled={disabled}
          menuMaxHeight={menuMaxHeight}
        />
      )}
    </FieldShell>
  );
}) as <T>(p: SelectFieldProps<T>) => JSX.Element;

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Menu di configurazione della prenotazione.
 *
 * Modalità "brand":
 * - permette di selezionare più brand;
 * - ogni brand richiede almeno un prefisso;
 * - linea, gruppo e famiglia sono opzionali.
 *
 * Modalità "linea":
 * - permette di selezionare una o più linee;
 * - almeno una linea è obbligatoria.
 * 
 * Modalità "raggruppamento":
 * - permette di selezionare uno o più raggruppamenti;
 * - almeno un raggruppamento è obbligatorio.
 *
 * Profondità e, per admin/dev, scelta del buyer sono comuni a entrambe le modalità.
 */
export function ReservationMenu({
  mode,
  brands,
  brandsLoading,
  groupingCodes,
  groupingCodesLoading,
  buyerCodes,
  buyerCodesLoading,
  onClose,
  onSuccess,
}: ReservationMenuProps) {
  // Recupera l'utente autenticato.
  const [userState] = useUserContext();

  // Normalizza il ruolo perché nel frontend può essere rappresentato come stringa.
  const normalizedUserRole = String(userState?.details?.ruolo ?? "").toLowerCase();

  // Supporta sia nomi testuali sia eventuali codici numerici.
  const isAdminOrDev = ["admin", "dev", "0", "1"].includes(normalizedUserRole);

  // Brand selezionati nella modalità "Prenota per brand". Almeno un brand è obbligatorio.
  const [selectedBrands, setSelectedBrands] = React.useState<BrandFilters[]>([]);

  // Valore corrente della select "Aggiungi brand". Viene riportato a null subito dopo l'aggiunta.
  const [brandToAdd, setBrandToAdd] = React.useState<string | null>(null);

  // Id dell'accordion attualmente aperto.  null significa che tutti gli accordion sono chiusi.
  const [brandExpandedAccordionId, setBrandExpandedAccordionId] = React.useState<number | null>(null);

  // Linee selezionate nella modalità "Prenota per Linea". Almeno una linea è obbligatoria.
  const [selectedLines, setSelectedLines] = React.useState<string[]>([]);

  // Raggruppamenti selezionati nella modalità "Prenota per Raggruppamento". Almeno un raggruppamento è obbligatorio.
  const [selectedGroupings, setSelectedGroupings] = React.useState<string[]>([]);

  // Selezione del codice buyer effettuata dall'admin/dev.
  // - null: non ha ancora scelto;
  // - ALL_BUYERS_VALUE: tutti i buyer;
  // - qualsiasi altro valore: codice buyer specifico.
  const [buyerSelection, setBuyerSelection] = React.useState<string | null>(null);

  // Profondità comune a tutta la prenotazione:
  const [profondita, setProfondita] = React.useState<number | null>(null);

  // Caricamento chiamata prenotazione
  const [loading, setLoading] = React.useState(false);

  // Controller per annullare la richiesta HTTP.
  const abortRef = React.useRef(new AbortController());

  // Contatore usato per assegnare un id univoco ai blocchi brand.
  const nextBrandId = React.useRef(1);

  // Indica se il menu sta effettuando una prenotazione per brand.
  const isBrandMode = mode === "brand";

  // Indica se il menu sta effettuando una prenotazione per linea.
  const isLineMode = mode === "linea";

  // Indica se il menu sta effettuando una prenotazione per raggruppamento.
  const isGroupingMode = mode === "raggruppamento";

  // Annulla la richiesta se il componente viene smontato
  React.useEffect(() => {
    return () => {
      abortRef.current.abort();
    };
  }, []);

  // Trasforma i codici buyer nel formato richiesto da FDSelect.
  const buyerOptions = React.useMemo<FDSelectOption<string>[]>(() => {
    const specificBuyerOptions = safeArray(buyerCodes)
      .filter(
        (buyerCode): buyerCode is string => typeof buyerCode === "string" && buyerCode.trim() !== ""
      )
      .map((buyerCode) => {
        const normalizedBuyerCode = buyerCode.trim();

        return {
          value: normalizedBuyerCode,
          label: normalizedBuyerCode,
        };
      });

    return [
      {
        value: ALL_BUYERS_VALUE,
        label: "Tutti i buyer",
      },

      ...uniqueSortedOptions(specificBuyerOptions),
    ];
  }, [buyerCodes]);

  // Elenco generale dei brand selezionabili nella prenotazione per brand
  const brandOptions = React.useMemo<FDSelectOption<string>[]>(() => {
    const options = safeArray(brands)
      .map((brandDocument) => {
        const brandCode = brandDocument.Marca?.trim();

        if (!brandCode) return null;

        return {
          value: brandCode,
          label: brandCode,
        };
      })
      .filter((option): option is FDSelectOption<string> => option !== null);
    return uniqueSortedOptions(options);
  }, [brands]);

  // Elenco generale delle linee selezionabili nella prenotazione per linea
  const lineOptions = React.useMemo<FDSelectOption<string>[]>(() => {
    const options = safeArray(brands)
      .flatMap((brandDocument) => safeArray(brandDocument.Categories))
      .filter((category) => typeof category.Linea === "string" && category.Linea.trim() !== "")
      .map((category) => {
        const lineCode = category.Linea.trim();
        const lineDescription = category.DescrizioneLinea?.trim();

        return {
          value: lineCode,

          // Mostra codice e descrizione, ma invia solamente il codice.
          label: lineDescription ? `${lineCode} - ${lineDescription}` : lineCode,
        };
      });

    return uniqueSortedOptions(options);
  }, [brands]);

  // Elenco generale dei raggruppamenti selezionabili nella prenotazione per raggruppamento
  const groupingOptions = React.useMemo<FDSelectOption<string>[]>(() => {
    const options = safeArray(groupingCodes)
      .filter(
        (groupingCode): groupingCode is string =>
          typeof groupingCode === "string" && groupingCode.trim() !== ""
      )
  
      .map((groupingCode) => {
        const normalizedGroupingCode = groupingCode.trim();
      
        return {
          value: normalizedGroupingCode,
          label: normalizedGroupingCode,
        };
      });
  
    return uniqueSortedOptions(options);
  }, [groupingCodes]);

  // Brand che non sono ancora stati aggiunti. Ogni brand già presente in selectedBrands viene escluso dalle opzioni della select.
  const availableBrandOptions = React.useMemo(() => {
    const addedBrands = new Set(selectedBrands.map((brand) => brand.brand));

    return brandOptions.filter((option) => !addedBrands.has(option.value));
  }, [brandOptions, selectedBrands]);

  // Aggiorna i filtri di uno specifico brand.
  const updateBrandFilters = React.useCallback(
    (brandId: number, changes: Partial<BrandFilters>) => {
      setSelectedBrands((previousSelectedBrands) =>
        previousSelectedBrands.map((brand) =>
          brand.id === brandId
            ? {
                ...brand,
                ...changes,
              }
            : brand
        )
      );
    },
    []
  );

  // Modifica il prefisso di uno specifico blocco brand.
  const handlePrefixesChange = React.useCallback(
    (brandId: number, value: FDSelectValue<string>) => {
      updateBrandFilters(brandId, {
        prefissi: asStringArray(value),
      });
    },
    [updateBrandFilters]
  );

  // Modifica la linea e cancella gruppo e famiglia di uno specifico blocco brand.
  const handleLineChange = React.useCallback(
    (brandId: number, value: FDSelectValue<string>) => {
      updateBrandFilters(brandId, {
        linea: asString(value),
        gruppo: null,
        famiglia: null,
      });
    },
    [updateBrandFilters]
  );

  // Modifica il gruppo e cancella la famiglia di uno specifico blocco brand.
  const handleGroupChange = React.useCallback(
    (brandId: number, value: FDSelectValue<string>) => {
      updateBrandFilters(brandId, {
        gruppo: asString(value),
        famiglia: null,
      });
    },
    [updateBrandFilters]
  );

  // Modifica la famiglia di uno specifico blocco brand.
  const handleFamilyChange = React.useCallback(
    (brandId: number, value: FDSelectValue<string>) => {
      updateBrandFilters(brandId, {
        famiglia: asString(value),
      });
    },
    [updateBrandFilters]
  );

  // Converte il valore della select multipla in un array di codici linea senza duplicati.
  const handleSelectedLinesChange = React.useCallback((value: FDSelectValue<string>) => {
    setSelectedLines(asStringArray(value));
  }, []);

  // Converte il valore della select multipla in un array normalizzato di codici raggruppamento.
  const handleSelectedGroupingsChange = React.useCallback((value: FDSelectValue<string>) => {
    setSelectedGroupings(asStringArray(value));
  }, []);

  // Salva la scelta fatta dal dev/admin effettuata nella select del buyer.
  const handleBuyerChange = React.useCallback((value: FDSelectValue<string>) => {
    setBuyerSelection(asString(value));
  }, []);

  // Gestisce il cambio della profondità.
  const handleProfonditaChange = React.useCallback((value: FDSelectValue<number>) => {
    setProfondita(asNumber(value));
  }, []);

  // Aggiunge il brand scelto nella select. La funzione viene eseguita direttamente quando cambia il valore del select, senza bisogno di un secondo pulsante.
  const handleAddBrand = React.useCallback((value: FDSelectValue<string>) => {
    const selectedBrand = asString(value);

    if (!selectedBrand) {
      setBrandToAdd(null);
      return;
    }

    const newBrandId = nextBrandId.current;

    nextBrandId.current += 1;

    setSelectedBrands((previousSelectedBrands) => {
      //  Controllo difensivo: impedisce duplicati anche se l'handler venisse richiamato con un valore già utilizzato.
      const alreadyAdded = previousSelectedBrands.some((brand) => brand.brand === selectedBrand);

      if (alreadyAdded) {
        return previousSelectedBrands;
      }

      return [...previousSelectedBrands, createBrandFilters(newBrandId, selectedBrand)];
    });

    // Apre automaticamente il brand appena aggiunto.
    setBrandExpandedAccordionId(newBrandId);

    // Pulisce la select per consentire una nuova aggiunta.
    setBrandToAdd(null);
  }, []);

  // Rimuove un brand dalla prenotazione. Se era l'accordion aperto, tutti gli accordion vengono chiusi. Il brand rimosso tornerà disponibile nella select superiore.
  const handleRemoveBrand = React.useCallback((brandId: number) => {
    setSelectedBrands((previousSelectedBrands) =>
      previousSelectedBrands.filter((brand) => brand.id !== brandId)
    );

    setBrandExpandedAccordionId((currentBrandExpandedAccordionId) =>
      currentBrandExpandedAccordionId === brandId ? null : currentBrandExpandedAccordionId
    );
  }, []);

  // Apre o chiude l'accordion di un brand. Può essere aperto un solo brand alla volta.
  const handleToggleBrandAccordion = React.useCallback((brandId: number) => {
    setBrandExpandedAccordionId((currentBrandExpandedAccordionId) =>
      currentBrandExpandedAccordionId === brandId ? null : brandId
    );
  }, []);

  /*
   * Il form è valido quando:
   * - i filtri richiesti dalla modalità sono completi;
   * - la profondità è 30 o 60 giorni;
   * - admin/dev hanno scelto "Tutti i buyer" o un buyer specifico.
   */
  const isValid = React.useMemo(() => {
    /*
     * Validazione della modalità brand:
     * - almeno un brand;
     * - almeno un prefisso valido per ogni brand.
     */
    const hasValidBrandConfiguration =
      selectedBrands.length > 0 &&
      selectedBrands.every(
        (brand) =>
          brand.brand.trim() !== "" &&
          brand.prefissi.length > 0 &&
          brand.prefissi.every((prefix) => prefix.trim() !== "")
      );

    /*
     * Validazione della modalità linea:
     * deve essere stata selezionata almeno una linea valida.
     */
    const hasValidLineConfiguration =
      selectedLines.length > 0 && selectedLines.every((lineCode) => lineCode.trim() !== "");

    /*
     * Validazione della modalità raggruppamento:
     * deve essere selezionato almeno un codice valido.
     */
    const hasValidGroupingConfiguration =
      selectedGroupings.length > 0 &&
      selectedGroupings.every((groupingCode) => groupingCode.trim() !== "");

    // Applica la validazione corrispondente alla modalità selezionata.
    const hasValidReservationFilters =
      mode === "brand"
        ? hasValidBrandConfiguration
        : mode === "linea"
          ? hasValidLineConfiguration
          : hasValidGroupingConfiguration;

    const hasValidDepth = profondita === 1 || profondita === 2;

    const hasValidBuyerSelection = !isAdminOrDev || buyerSelection !== null;

    return hasValidReservationFilters && hasValidDepth && hasValidBuyerSelection;
  }, [mode, selectedBrands, selectedLines, selectedGroupings, profondita, isAdminOrDev, buyerSelection]);

  // Riporta il menu allo stato iniziale.
  const handleReset = React.useCallback(() => {
    nextBrandId.current = 1;
    setSelectedBrands([]); // Rimuove tutti i brand nella modalità "Prenota per brand".
    setBrandToAdd(null); // Pulisce la select di aggiunta brand nella modalità "Prenota per brand".
    setBrandExpandedAccordionId(null); // Chiude gli accordion nella modalità "Prenota per brand".

    setSelectedLines([]); // Pulisce le linee della modalità "Prenota per Linea".

    setSelectedGroupings([]); // Pulisce i raggruppamenti della modalità "Prenota per Raggruppamento".

    setProfondita(null); // Pulisce la profondità di tutte le modalità.
    setBuyerSelection(null); // Pulisce il codice buyer di tutte le modalità.
  }, []);

  // Costruisce il payload e avvia la prenotazione.
  const handleConfirm = React.useCallback(() => {
    if (!isValid || loading) return;

    // Campi condivisi da tutte le modalità.
    const commonPayload = {
      orizz_temporale: profondita!,

      // Se admin/dev seleziona "Tutti i buyer", il campo buyer non viene inviato.
      ...(isAdminOrDev && buyerSelection && buyerSelection !== ALL_BUYERS_VALUE
        ? {
            buyer: buyerSelection,
          }
        : {}),
    };

    // Conterrà una delle tre forme definite da ReservationPayload.
    let payload: ReservationPayload;

    if (isBrandMode) {
      // Payload della prenotazione per brand.
      payload = {
        reservationType: "brand",

        brands: selectedBrands.map((brand) => ({
          brand: brand.brand,
          prefissi: [...brand.prefissi],

          ...(brand.linea
            ? {
                linea: brand.linea,
              }
            : {}),

          ...(brand.gruppo
            ? {
                gruppo: brand.gruppo,
              }
            : {}),

          ...(brand.famiglia
            ? {
                famiglia: brand.famiglia,
              }
            : {}),
        })),

        ...commonPayload,
      };
    } else if (isLineMode) {
      // Payload della prenotazione per linea.
      payload = {
        reservationType: "linea",
        linee: [...selectedLines],
        ...commonPayload,
      };
    } else {
      // Payload della prenotazione per raggruppamento.
      payload = {
        reservationType: "raggruppamento",
        raggruppamenti: [...selectedGroupings],
        ...commonPayload,
      };
    }

     // Invia al backend il payload della modalità selezionata.
    MakeReservationAPI({
      abortController: abortRef.current,
      payload,
      setLoading,
      onSuccess: () => {
        handleReset();
        onSuccess?.();
      },
    });
  }, [
    isValid,
    loading,
    isBrandMode,
    isLineMode,
    selectedBrands,
    selectedLines,
    selectedGroupings,
    profondita,
    isAdminOrDev,
    buyerSelection,
    handleReset,
    onSuccess,
  ]);

  return (
    <div className="flex w-full max-w-[460px] flex-col gap-3 overflow-y-auto overscroll-contain max-h-[70dvh] p-3 sm:w-[420px]">
      {/* Descrizione del funzionamento */}
      <div className=" p-4 mb-2 text-xs rounded-md bg-blue-800/10 text-blue-400 border border-blue-500 border-dashed">
        {isBrandMode ? (
          <>
            Seleziona uno o più brand. Per ogni brand scegli almeno un prefisso e, facoltativamente,
            linea, gruppo e famiglia.
          </>
        ) : isLineMode ? (
          <>
            Seleziona una o più linee da includere nella prenotazione.
          </>
        ) : (
          <>
            Seleziona uno o più raggruppamenti da includere nella prenotazione. 
          </>
        )}{" "}
        Seleziona poi la profondità dell'elaborazione.
        {isAdminOrDev
          ? " Scegli inoltre se effettuare la prenotazione a nome di un buyer specifico o meno"
          : ""}
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          {isBrandMode ? (
            <>
              {/* Select usata per aggiungere un nuovo brand nella modalità "Prenota per Brand"*/}
              <SelectField<string>
                label="Brand"
                placeholder="Aggiungi un brand..."
                required
                loading={brandsLoading}
                options={availableBrandOptions}
                value={brandToAdd}
                onChange={handleAddBrand}
                searchable
                clearable
                disabled={availableBrandOptions.length === 0 || loading}
              />
              {/* Pannello con accordion dei brand selezionati */}
              {selectedBrands.length === 0 ? (
                <div className="px-3 py-2 rounded-md text-xs text-yellow-600 bg-yellow-500/10 border border-yellow-500/30">
                  Per effettuare una prenotazione devi aggiungere almeno un brand.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {selectedBrands.map((brand) => {
                    // Documento categorie del brand corrente.
                    const brandDocument = safeArray(brands).find(
                      (brandFromDoc) => brandFromDoc.Marca === brand.brand
                    );

                    // Prefissi disponibili solo per il brand corrente
                    const prefixOptions = uniqueSortedOptions(
                      safeArray<string>((brandDocument as any)?.PrefissiFornitore)
                        .map((prefix) => prefix.trim())
                        .filter(Boolean)
                        .map((prefix) => ({
                          value: prefix,
                          label: prefix,
                        }))
                    );

                    // Linee disponibili solo per il brand corrente.
                    const lineOptions = uniqueSortedOptions(
                      safeArray(brandDocument?.Categories)
                        .filter((category) => Boolean(category.Linea))
                        .map((category) => ({
                          value: category.Linea,
                          label: category.DescrizioneLinea || category.Linea,
                        }))
                    );

                    // Gruppi compatibili con la linea selezionata.
                    const groupOptions = uniqueSortedOptions(
                      safeArray(brandDocument?.Categories)
                        .filter((category) => !brand.linea || category.Linea === brand.linea)
                        .flatMap((category) => safeArray(category.SubCategory))
                        .filter((subcategory) => Boolean(subcategory.Gruppo))
                        .map((subcategory) => ({
                          value: subcategory.Gruppo,
                          label: subcategory.DescrizioneGruppo || subcategory.Gruppo,
                        }))
                    );

                    // Famiglie compatibili con linea e gruppo.
                    const familyOptions = uniqueSortedOptions(
                      safeArray(brandDocument?.Categories)
                        .filter((category) => !brand.linea || category.Linea === brand.linea)
                        .flatMap((category) => safeArray(category.SubCategory))
                        .filter(
                          (subcategory) => !brand.gruppo || subcategory.Gruppo === brand.gruppo
                        )
                        .flatMap((subcategory) => safeArray(subcategory.famiglie))
                        .filter((family) => Boolean(family.famiglia))
                        .map((family) => ({
                          value: family.famiglia,
                          label: family.descrizioneFamiglia || family.famiglia,
                        }))
                    );

                    // Indica se questo accordion è aperto.
                    const isExpanded = brandExpandedAccordionId === brand.id;

                    // Un brand è completo quando possiede almeno un prefisso valido.
                    const isComplete =
                      brand.prefissi.length > 0 &&
                      brand.prefissi.every((prefix) => prefix.trim() !== "");

                    // Testo sintetico mostrato nella chip dell'accordion.
                    const prefixChipLabel =
                      brand.prefissi.length === 0
                        ? "Prefisso mancante"
                        : brand.prefissi.length === 1
                          ? `1 prefisso`
                          : `${brand.prefissi.length} prefissi`;

                    // Testo completo mostrato passando il mouse sulla chip.
                    const prefixChipTitle =
                      brand.prefissi.length > 0
                        ? `Prefissi: ${brand.prefissi.join(", ")}`
                        : "Nessun prefisso selezionato";

                    return (
                      <div
                        key={brand.id}
                        className=" overflow-hidden rounded-lg border border-[#353535] bg-[#1d1d1d] text-white"
                      >
                        {/* Intestazione dell'accordion */}
                        <div className=" flex items-center gap-1 bg-[#1d1d1d] transition-colors hover:bg-[#252525] px-3">
                          {/* Pulsante che apre o chiude l'accordion */}
                          <button
                            type="button"
                            className=" flex flex-1 min-w-0 items-center gap-2 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/50"
                            onClick={() => handleToggleBrandAccordion(brand.id)}
                            aria-expanded={isExpanded}
                            aria-controls={`brand-${brand.id}-content`}
                          >
                            {/* Freccia a sinistra: chiusa punta a destra, aperta punta in basso */}
                            <ChevronIcon
                              size={18}
                              className={` flex-shrink-0 text-neutral-400 transition-transform duration-200 ${isExpanded ? "rotate-0" : "-rotate-90"}`}
                            />

                            {/* Nome del brand */}
                            <span className="flex-1 min-w-0 truncate text-sm font-semibold">
                              {brand.brand}
                            </span>

                            {/* Chip che mostra il prefisso scelto o segnala che manca */}
                            <span
                              className={[
                                "flex-shrink-0",
                                "max-w-[180px] truncate",
                                "rounded-full",
                                "border",
                                "px-2 py-0.5",
                                "text-[0.68rem] font-medium",
                                isComplete
                                  ? "border-green-500/30 bg-green-500/10 text-green-400"
                                  : "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
                              ].join(" ")}
                              title={prefixChipTitle}
                            >
                              {prefixChipLabel}
                            </span>
                          </button>

                          {/* Pulsante separato per non aprire/chiudere accidentalmente l'accordion */}
                          <button
                            type="button"
                            className="flex-shrink-0 rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50 disabled:opacity-50"
                            onClick={() => handleRemoveBrand(brand.id)}
                            disabled={loading}
                            aria-label={`Rimuovi il brand ${brand.brand}`}
                            title={`Rimuovi ${brand.brand}`}
                          >
                            <CloseIcon size={18} />
                          </button>
                        </div>

                        {/* Contenuto collassabile */}
                        <AnimatePresence initial={false}>
                          {isExpanded ? (
                            <motion.div
                              id={`brand-${brand.id}-content`}
                              role="region"
                              key="content"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: "easeInOut" }}
                              className="overflow-hidden"
                            >
                              <div className=" flex flex-col gap-2 p-3 border-t border-[#353535] bg-[#191919]">
                                <SelectField<string>
                                  label="Prefissi"
                                  placeholder="Seleziona uno o più prefissi..."
                                  required
                                  loading={brandsLoading}
                                  options={prefixOptions}
                                  value={brand.prefissi}
                                  onChange={(value) => handlePrefixesChange(brand.id, value)}
                                  multiple
                                  searchable
                                  clearable
                                />

                                <SelectField<string>
                                  label="Linea"
                                  loading={brandsLoading}
                                  options={lineOptions}
                                  value={brand.linea}
                                  onChange={(value) => handleLineChange(brand.id, value)}
                                  searchable
                                  clearable
                                />

                                <SelectField<string>
                                  label="Gruppo"
                                  loading={brandsLoading}
                                  options={groupOptions}
                                  value={brand.gruppo}
                                  onChange={(value) => handleGroupChange(brand.id, value)}
                                  searchable
                                  clearable
                                />

                                <SelectField<string>
                                  label="Famiglia"
                                  loading={brandsLoading}
                                  options={familyOptions}
                                  value={brand.famiglia}
                                  onChange={(value) => handleFamilyChange(brand.id, value)}
                                  searchable
                                  clearable
                                />
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : isLineMode ? (
            <>
              {/* Select usata per selezionare le linee nella modalità "Prenota per Linea"*/}
              <SelectField<string>
                label="Linee"
                placeholder="Seleziona una o più linee..."
                required
                loading={brandsLoading}
                options={lineOptions}
                value={selectedLines}
                onChange={handleSelectedLinesChange}
                multiple
                searchable
                clearable
                menuMaxHeight={220}
              />
            </>
          ) : (
            <>
              {/* Select usata per selezionare i raggruppamenti della modalità "Prenota per Raggruppamento". */}
              <SelectField<string>
                label="Raggruppamenti"
                placeholder="Seleziona uno o più raggruppamenti..."
                required
                loading={groupingCodesLoading}
                options={groupingOptions}
                value={selectedGroupings}
                onChange={handleSelectedGroupingsChange}
                multiple
                searchable
                clearable
                menuMaxHeight={220}
              />
            </>
          )}
        </div>
        {/* Profondità comune a tutte le modalità */}
        <SelectField<number>
          label="Profondità"
          placeholder="Seleziona la profondità..."
          required
          options={PROFONDITA_OPTIONS}
          value={profondita}
          onChange={handleProfonditaChange}
          clearable
        />

        {/* Codice buyer solo per admin/dev comune a tutte le modalità*/}
        {isAdminOrDev ? (
          <div className="flex flex-col gap-1">
            <SelectField<string>
              label="Buyer"
              placeholder="Seleziona un buyer..."
              required
              loading={buyerCodesLoading}
              options={buyerOptions}
              value={buyerSelection}
              onChange={handleBuyerChange}
              searchable
              clearable
              menuMaxHeight={100}
            />

            <span className="px-1.5 text-[0.68rem] text-neutral-400">
              Seleziona “Tutti i buyer” oppure un codice buyer specifico.
            </span>
          </div>
        ) : null}
      </div>

      {/* Pulsanti */}
      <div className="flex w-full items-center justify-between gap-2">
        <FDButton
          size="small"
          radius="md"
          variant="outline"
          color="dark"
          icon={RiResetLeftFill({})}
          onClick={handleReset}
          disabled={loading}
        >
          Reset
        </FDButton>

        <div className="flex items-center gap-2">
          {onClose ? (
            <FDButton
              size="small"
              radius="md"
              variant="outline"
              color="dark"
              onClick={onClose}
              disabled={loading}
            >
              Chiudi
            </FDButton>
          ) : null}

          <FDButton
            variant="solid"
            color="primary"
            size="small"
            radius="md"
            icon={IoCalendarOutline({})}
            onClick={handleConfirm}
            disabled={!isValid || loading}
            loading={loading}
          >
            Prenota
          </FDButton>
        </div>
      </div>
    </div>
  );
}

export default ReservationMenu;
