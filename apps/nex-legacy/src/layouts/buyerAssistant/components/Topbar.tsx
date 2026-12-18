import { useBuyerAssistantRequest } from "../requestContext";
import { useEffect, useRef, useState } from "react";
//UI
import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
//fetchdatas
import { GetCategoriesAPI, GetNoPromoMysqlFiltersAPI, NoPromoMysqlFilters } from "../fetchData/filters";
import { ExportGlossarioAPI } from "../fetchData/exportGlossario";
import { GetLastUpdateAPI, lastUpdateResponse } from "../fetchData/lastUpdate"
//componenti
import FiltersMenu from "./FiltersMenu";
import ReservationMenu from "./ReservationMenu";
import BsgContent from "./BsgContent";
//types
import { BuyerAssistantFiltersProps } from "../types/types";
import { BrandDoc } from "../types/types";
//icons
import { IoFilterSharp, IoCloseOutline, IoCalendarOutline } from "react-icons/io5";
import { MdFilterAlt } from "react-icons/md";
import { BsFiletypeCsv, BsFiletypeXlsx } from "react-icons/bs";
import { LuSettings, LuDownload, LuInfo, LuBadgeInfo, LuCalendarClock } from "react-icons/lu";
import { RiAlertLine } from "react-icons/ri";
//utils
import { daysBetween, FormatDateString, formatISODateWithoutTimezone, GetDate } from "utils/date/getDate";
import { FDIconButton } from "@nex/fd-ui";
import QueueListDialog from "./QueueListDialog";


const AlertIcon = RiAlertLine as React.FC<{ size?: number, className?: string }>;
const FilterIcon = MdFilterAlt as React.FC<{ size?: number }>;
const DownloadIcon = LuDownload as React.FC<{ size?: number }>;
const InfoIcon = LuInfo as React.FC<{ size?: number }>;
const InfoCloudIcon = LuBadgeInfo as React.FC<{ size?: number }>;
const SettingsIcon = LuSettings as React.FC<{ size?: number }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TopbarProps {
    handleChangeFilters: ({ key, value, deleteProps }: { key: keyof BuyerAssistantFiltersProps; value: any; deleteProps?: (keyof BuyerAssistantFiltersProps)[] }) => void;
    filters: BuyerAssistantFiltersProps;
    setFilters: React.Dispatch<React.SetStateAction<BuyerAssistantFiltersProps>>;
    onDownloadTableCsv?: () => void;
    canDownloadTableCsv?: boolean;
    onDownloadTableXlsx?: () => void;
    canDownloadTableXlsx?: boolean;
    runSearch: () => void;
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Calcola il numero totale di filtri attivi
 */
function countActiveFilters(filters: BuyerAssistantFiltersProps | undefined): number {
    if (!filters) return 0;
    let count = 0;
    if (filters.brand?.length) count += filters.brand.length;
    if (filters.prefisso?.length) count += filters.prefisso.length;
    if (filters.linea?.length) count += filters.linea.length;
    if (filters.gruppo?.length) count += filters.gruppo.length;
    if (filters.famiglia?.length) count += filters.famiglia.length;
    if (filters.flagGest?.length) count += filters.flagGest.length;
    if (filters.ragProd?.length) count += filters.ragProd.length;
    if (filters.buyer?.length) count += filters.buyer.length;
    if (filters.denomBreve?.trim()) count += 1;
    return count;
}

/**
 * Costruisce il messaggio tooltip con i filtri attivi
 */
function buildFiltersTooltip(filters: BuyerAssistantFiltersProps | undefined): string {
    if (!filters) return "Filtri";

    const parts: string[] = [];
    if (filters.brand?.length) parts.push(`Brand: ${filters.brand.join(", ")}`);
    if (filters.prefisso?.length) parts.push(`Prefisso: ${filters.prefisso.join(", ")}`);
    if (filters.linea?.length) parts.push(`Linea: ${filters.linea.join(", ")}`);
    if (filters.gruppo?.length) parts.push(`Gruppo: ${filters.gruppo.join(", ")}`);
    if (filters.famiglia?.length) parts.push(`Famiglia: ${filters.famiglia.join(", ")}`);
    if (filters.flagGest?.length) parts.push(`Flag Gestionale: ${filters.flagGest.join(", ")}`);
    if (filters.ragProd?.length) parts.push(`Raggruppamento: ${filters.ragProd.join(", ")}`);
    if (filters.buyer?.length) parts.push(`Buyer: ${filters.buyer.join(", ")}`);
    if (filters.denomBreve?.trim()) parts.push(`Denominazione Breve: ${filters.denomBreve.trim()}`);

    return parts.length > 0 ? parts.join("\n") : "Filtri";
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function Topbar({
    handleChangeFilters,
    filters = {}, setFilters,
    onDownloadTableCsv,
    canDownloadTableCsv = true,
    onDownloadTableXlsx,
    canDownloadTableXlsx = true,
    runSearch,
}: TopbarProps) {
    const requestContext = useBuyerAssistantRequest();
    const [openFilters, setOpenFilters] = useState(false)//stato apertura menù filtri
    const filterBtnRef = useRef<HTMLButtonElement | null>(null);//ref pulsante filtri 

    const [openReserve, setOpenReserve] = useState(false) //stato apertura menu prenotazioni
    const reserveBtnRef = useRef<HTMLButtonElement | null>(null); //ref pulsante prenotazioni

    const [openDownload, setOpenDownload] = useState(false); //stato per aprire il menu download
    const downloadBtnRef = useRef<HTMLButtonElement | null>(null) //ref pulsante download

    const [openBsg, setOpenBsg] = useState(false) //stato apertura bsg
    const [downloadingGlossario, setDownloadingGlossario] = useState(false); // stato export glossario

    const [brands, setBrands] = useState<BrandDoc[]>([]); // Cache dei brand per evitare re-fetch quando si apre/chiude il menu
    const [brandsLoading, setBrandsLoading] = useState<boolean>(true);//stato di loading di categories
    const [mysqlFilters, setMysqlFilters] = useState<NoPromoMysqlFilters>({ flag_gest: [], buyer: [], rag_prod: [] }); //state per popolare i filtri recuperati da mysql (flag, buyer, raggruppamento)
    const [mysqlFiltersLoading, setMysqlFiltersLoading] = useState<boolean>(true); //stato di loading dei filtri recuperati da mysql (flag, buyer, raggruppamento)
    const glossaryAbort = useRef<AbortController | null>(null);

    const [lastUpdate, setLastUpdate] = useState<lastUpdateResponse>({ success: false, dataAggiornamentoGestioneScorte: "N.D.", dataAggiornamentoAS: "N.D." });
    const [lastUpadteWarning, setLastUpdateWarning] = useState(false)

    const [openQueueDialog, setOpenQueueDialog] = useState(false);

    // Fetch metadata per workspace scope
    useEffect(() => {
        let cancelled = false;
        const ac = new AbortController();

        setBrandsLoading(true);
        setMysqlFiltersLoading(true);

        const setData = (res: any) => {
            const arr = Array.isArray(res) ? (res as BrandDoc[]) : [];
            if (!cancelled) {
                setBrands(arr);
            }
        };

        const ChangeLoadStatus = ({ bool }: { from: string; bool: boolean }) => {
            if (!cancelled) {
                setBrandsLoading(bool);
            }
        };

        GetCategoriesAPI(requestContext, {
            abortController: ac,
            setData,
            ChangeLoadStatus,
        });

        GetNoPromoMysqlFiltersAPI(requestContext, {
            abortController: ac,
            setData: setMysqlFilters,
            ChangeLoadStatus: ({ bool }) => {
                if (!cancelled) {
                    setMysqlFiltersLoading(bool);
                }
            },
        });

        GetLastUpdateAPI(requestContext, {
            abortController: ac,
            setData: setLastUpdate,
            ChangeLoadStatus: () => undefined,
        })

        return () => {
            cancelled = true;
            ac.abort();
            glossaryAbort.current?.abort();
        };

    }, []);

    useEffect(() => {
        const lastUpdateYYYYMMDD = FormatDateString({
            date: lastUpdate.dataAggiornamentoGestioneScorte,
            actualFromat: "iso",
            desiredFormat: "yyyy-mm-dd"
        })

        const today = GetDate().today

        if (daysBetween(lastUpdateYYYYMMDD, today) as number > 2) {
            setLastUpdateWarning(true)
        }

        if (daysBetween(lastUpdate.dataAggiornamentoAS, today) as number > 2) {
            setLastUpdateWarning(true)
        }

    }, [lastUpdate.dataAggiornamentoGestioneScorte, lastUpdate.dataAggiornamentoAS]);

    const handleDownloadGlossario = async (format: "csv" | "xlsx") => {
        if (downloadingGlossario) return;
        setDownloadingGlossario(true);
        await ExportGlossarioAPI(requestContext, { format, abortRef: glossaryAbort });
        setDownloadingGlossario(false);
        setOpenDownload(false);
    };


    const lastUpdateTooltip = `
        <div className='flex flex-col gap-1'>
            <div className='flex items-center gap-1'>
                <span className='opacity-50'>Ultimo aggiornamento tabella:</span>
                <span>${formatISODateWithoutTimezone(lastUpdate.dataAggiornamentoGestioneScorte)}</span>
            </div>
            <div className='flex items-center gap-1'>
                <span className='opacity-50'>Ultima sincronizzazione AS400:</span>
                <span>${formatISODateWithoutTimezone(lastUpdate.dataAggiornamentoAS, { includeTime: false })}</span>
            </div>
        </div>
    `


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
      <>
        <FDBox pad="sm" radius="lg" fullWidth className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {/* <div className="w-full flex flex-col gap-2 sm:gap-0 sm:flex-row sm:items-center sm:justify-between"> */}
          {/* lato sinistro: prenotazione + bsg */}
          <div className="w-full lg:w-fit mr-auto grid grid-cols-1 md:grid-cols-3 gap-2">
            <FDButton
              variant="solid"
              radius="md"
              size="small"
              color="success"
              rightIcon={IoCalendarOutline({})}
              ref={reserveBtnRef}
              onClick={() => setOpenReserve(true)}
            >
              Prenota Elaborazione
            </FDButton>

            <FDButton
              variant="solid"
              radius="md"
              size="small"
              color="warning"
              onClick={() => setOpenQueueDialog(true)}
              rightIcon={LuCalendarClock({})}
            >
              Lista Prenotazioni
            </FDButton>

            <FDButton
              variant="outline"
              radius="md"
              size="small"
              rightIcon={<SettingsIcon size={16} />}
              dataTooltipId="buyer-assistant-tooltip"
              dataTooltipContent="Visualizza le Buyer Strategy Guidelines"
              onClick={() => setOpenBsg(true)}
            >
              BSG
            </FDButton>
          </div>

          {/* lato destro: download + filtri + cerca */}
          <div className="grid grid-cols-10 lg:flex lg:items-center lg:justify-end w-full gap-2">
            <FDButton
              ref={filterBtnRef}
              radius="md"
              size="small"
              variant="outline"
              rightIcon={IoFilterSharp({})}
              onClick={() => setOpenFilters(true)}
              dataTooltipId="buyer-assistant-tooltip"
              dataTooltipContent={buildFiltersTooltip(filters)}
              className="col-span-4"
            >
              Filtri
              {countActiveFilters(filters) > 0 && (
                <span className="text-xs nex-op-accent ml-1 font-bold">
                  ({countActiveFilters(filters)})
                </span>
              )}
            </FDButton>

            <FDButton
              ref={downloadBtnRef}
              radius="md"
              size="small"
              variant="outline"
              rightIcon={<DownloadIcon size={16} />}
              onClick={() => setOpenDownload(true)}
              className="col-span-4"
            >
              Scarica
            </FDButton>

            <FDBox
              className="col-span-2 flex gap-1 items-center justify-center px-2 py-1"
              variant="soft"
              radius="2xl"
              color={lastUpadteWarning ? "warning" : "success"}
            >
              <InfoCloudIcon
                data-tooltip-id="buyer-assistant-tooltip"
                data-tooltip-html={lastUpdateTooltip}
              />
              {lastUpadteWarning && (
                <AlertIcon
                  data-tooltip-id="buyer-assistant-tooltip"
                  data-tooltip-content="Più di 48H fa"
                  className="nex-op-warning text-md"
                />
              )}
            </FDBox>
          </div>
          {/* </div> */}
        </FDBox>

        {/* prenotazione */}
        <ContextMenu submenuPresentation="adaptive"
          openFor={openReserve}
          pos={reserveBtnRef}
          onClose={() => setOpenReserve(false)}
          placement="bottom"
          menuButtons={[
            {
              title: "Prenota per Brand",
              icon: <FilterIcon size={16} />,
              childrenMenu: [
                {
                  component: (
                    <ReservationMenu
                      mode="brand"
                      brands={brands}
                      brandsLoading={brandsLoading}
                      groupingCodes={mysqlFilters.rag_prod}
                      groupingCodesLoading={mysqlFiltersLoading}
                      buyerCodes={mysqlFilters.buyer}
                      buyerCodesLoading={mysqlFiltersLoading}
                      onClose={() => setOpenReserve(false)}
                      onSuccess={() => setOpenReserve(false)}
                    />
                  ),
                },
              ],
            },
            {
              title: "Prenota per Linea",
              icon: <FilterIcon size={16} />,
              childrenMenu: [
                {
                  component: (
                    <ReservationMenu
                      mode="linea"
                      brands={brands}
                      brandsLoading={brandsLoading}
                      groupingCodes={mysqlFilters.rag_prod}
                      groupingCodesLoading={mysqlFiltersLoading}
                      buyerCodes={mysqlFilters.buyer}
                      buyerCodesLoading={mysqlFiltersLoading}
                      onClose={() => setOpenReserve(false)}
                      onSuccess={() => setOpenReserve(false)}
                    />
                  ),
                },
              ],
            },
            {
              title: "Prenota per Raggruppamento",
              icon: <FilterIcon size={16} />,
              childrenMenu: [
                {
                  component: (
                    <ReservationMenu
                      mode="raggruppamento"
                      brands={brands}
                      brandsLoading={brandsLoading}
                      groupingCodes={mysqlFilters.rag_prod}
                      groupingCodesLoading={mysqlFiltersLoading}
                      buyerCodes={mysqlFilters.buyer}
                      buyerCodesLoading={mysqlFiltersLoading}
                      onClose={() => setOpenReserve(false)}
                      onSuccess={() => setOpenReserve(false)}
                    />
                  ),
                },
              ],
            },
          ]}
        />

        {/* lista attesa */}
        <FDDialog
          open={openQueueDialog}
          onClose={() => setOpenQueueDialog(false)}
          title={
            <div className="w-full flex items-center justify-between">
              <span>Lista delle prossime elaborazioni</span>
              <FDIconButton
                icon={IoCloseOutline({})}
                variant="danger"
                onClick={() => setOpenQueueDialog(false)}
              />
            </div>
          }
          size="xl"
          disableBackdropClose
          hideActions
        >
          <QueueListDialog />
        </FDDialog>

        {/* bsg */}
        <FDDialog
          open={openBsg}
          onClose={() => setOpenBsg(false)}
          title={
            <div className="w-full flex items-center justify-between">
              <span>Buyer Strategy Guidelines</span>
              <FDIconButton
                icon={IoCloseOutline({})}
                variant="danger"
                onClick={() => setOpenBsg(false)}
              />
            </div>
          }
          size="full"
          className="!max-w-[70vw]"
          hideActions
          disableBackdropClose
        >
          <BsgContent open={openBsg} brands={brands} brandsLoading={brandsLoading} />
        </FDDialog>

        {/* download */}
        <ContextMenu submenuPresentation="adaptive"
          openFor={openDownload}
          pos={downloadBtnRef}
          onClose={() => setOpenDownload(false)}
          placement="bottom"
          menuButtons={[
            {
              title: "Scarica Tabella",
              icon: <DownloadIcon size={16} />,
              childrenMenu: [
                {
                  component: (
                    <div className="flex items-center gap-1">
                      <FDButton
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="small"
                        radius="md"
                        rightIcon={BsFiletypeCsv({})}
                        disabled={!canDownloadTableCsv}
                        onClick={() => {
                          onDownloadTableCsv?.();
                          setOpenDownload(false);
                        }}
                      >
                        CSV
                      </FDButton>

                      <FDButton
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="small"
                        radius="md"
                        rightIcon={BsFiletypeXlsx({})}
                        disabled={!canDownloadTableXlsx}
                        onClick={() => {
                          onDownloadTableXlsx?.();
                          setOpenDownload(false);
                        }}
                      >
                        XLSX
                      </FDButton>
                    </div>
                  ),
                },
              ],
            },
            {
              title: "Scarica Glossario",
              icon: <InfoIcon size={16} />,
              childrenMenu: [
                {
                  component: (
                    <div className="flex items-center gap-1">
                      <FDButton
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="small"
                        radius="md"
                        rightIcon={BsFiletypeCsv({})}
                        disabled={downloadingGlossario}
                        onClick={() => handleDownloadGlossario("csv")}
                      >
                        CSV
                      </FDButton>

                      <FDButton
                        fullWidth
                        variant="outline"
                        color="dark"
                        size="small"
                        radius="md"
                        rightIcon={BsFiletypeXlsx({})}
                        disabled={downloadingGlossario}
                        onClick={() => handleDownloadGlossario("xlsx")}
                      >
                        XLSX
                      </FDButton>
                    </div>
                  ),
                },
              ],
            },
          ]}
        />

        {/* filtri */}
        <ContextMenu panelPresentation="adaptive"
          openFor={openFilters}
          pos={filterBtnRef}
          onClose={() => setOpenFilters(false)}
          placement="left-start"
          panel={
            <FiltersMenu
              handleChangeFilters={handleChangeFilters}
              onClose={() => setOpenFilters(false)}
              brands={brands}
              brandsLoading={brandsLoading}
              mysqlFilters={mysqlFilters}
              mysqlFiltersLoading={mysqlFiltersLoading}
              filters={filters}
              setFilters={setFilters}
              runSearch={runSearch}
            />
          }
        />
      </>
    );
}

export default Topbar
