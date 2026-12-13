import { useRef, useState, useEffect, useCallback, useMemo, FC } from "react";

// @external components
import { Divider } from "@mui/material";
import { icon_download, icon_request, icon_search } from "config/icons";

import { format } from "date-fns";

import { getFidoRequestFilterOptions } from "../fetchData/getFidoRequestFilterOptions";
import {
    getFilteredFidoRequestList,
    type SearchParams,
} from "../fetchData/getFilteredFidoRequestList";
import { GetDate, NumberToEuro } from "utils/index";
import { MainTheme } from "assets/settingsTheme";
import { useMaterialUIController } from "context/index";
import { exportExcelIndicators } from "../fetchData/exportExcelIndicators";
import {
    exportFidoRequestList,
    type FidoRequestListExportFormat,
} from "../fetchData/exportFidoRequestList";
import { useTour } from "tour/TourProvider";

import { FDBox } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDDate, type FDDateRangeValue } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { FidoRequestDTO, FidoRequestFilterOptions } from "../types/fidoRequestTypes";
import { useFidoRequestStatusList } from "layouts/fido/shared/hooks/useFidoRequestStatusList";
import { UserState } from "types/UserContext";

interface FiltersBarProps {
    userContext: UserState | null;
    totalNumber: number;
    euroTotal: number;
    setData: React.Dispatch<React.SetStateAction<FidoRequestDTO[]>>;
    setLoadState: React.Dispatch<React.SetStateAction<boolean>>;
}

// Uniforma le label flottanti alla superficie scura della top-bar senza cambiare i componenti NEX condivisi.
const FILTER_LABEL_SURFACE_CLASS = "dark:[&_label]:!bg-neutral-900";

export const FiltersBar: FC<FiltersBarProps> = ({
    userContext,
    totalNumber = 0,
    euroTotal = 0,
    setData,
    setLoadState,
}) => {
    const fidoRequestStatusList = useFidoRequestStatusList();
    const [controller] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;

    // Abort il panding del fetch all server
    const abortController = useRef<AbortController | null>(null);
    const cancelRequest = () => {
        if (abortController.current) {
            abortController.current.abort();
            abortController.current = null; // Reset after abort
        }
    };

    const [arrayData, setSelectsData] = useState<FidoRequestFilterOptions>({
        amministrativi: [],
        commerciali: [],
    });
    const [stateSelected, setStateSelected] = useState<string | number>("");
    const [userSelected_Amministrativi, setUserSelected_Amministrativi] = useState<string | number>(
        ""
    );
    const [userSelected_Commerciali, setUserSelected_Commerciali] = useState<string | number>("");

    const [dateRangeStatus, setDateRangeStatus] = useState<boolean>(false);
    const ChangeDateRangeStatus = () => setDateRangeStatus(!dateRangeStatus);

    const [dateState, setDateState] = useState({
        da: format(new Date("2025-01-01"), "yyyy-MM-dd"),
        a: format(new Date(GetDate().today), "yyyy-MM-dd"),
    });

    useEffect(() => {
        FetchParams();
        return () => cancelRequest();
    }, []);

    // nuovo handler per FDDate in modalità range
    const handleDateRangeFD = useCallback((range: FDDateRangeValue) => {
        setDateState((prev) => ({
            da: range.from ?? "",
            a: range.to ?? "",
        }));
    }, []);

    const FetchParams = () => {
        setLoadState(true);
        getFidoRequestFilterOptions({
            userContext,
            abortController,
            setFilterOptions: setSelectsData,
            setLoadState,
        });
    };

    const buildSearchParam = useCallback(
        (): SearchParams => ({
            state: stateSelected,
            amm: arrayData.amministrativi[userSelected_Amministrativi as number]?._id || null,
            com: arrayData.commerciali[userSelected_Commerciali as number]?._id || null,
            dateRange: dateRangeStatus
                ? {
                    da: new Date(dateState.da),
                    a: (() => {
                        const endOfDay = new Date(dateState.a);
                        endOfDay.setHours(23, 59, 59, 999);
                        return endOfDay;
                    })(),
                }
                : null,
        }),
        [
            arrayData.amministrativi,
            arrayData.commerciali,
            dateRangeStatus,
            dateState.a,
            dateState.da,
            stateSelected,
            userSelected_Amministrativi,
            userSelected_Commerciali,
        ]
    );

    // Mantiene il perimetro dell'ultima ricerca completata: l'export deve
    // corrispondere agli elementi effettivamente mostrati, non a filtri editati
    // ma non ancora applicati con il pulsante di ricerca.
    const [appliedSearchParam, setAppliedSearchParam] = useState<SearchParams>({
        state: "",
        amm: null,
        com: null,
        dateRange: null,
    });

    const Search = () => {
        setLoadState(true);
        const searchParam = buildSearchParam();
        getFilteredFidoRequestList({
            userContext,
            abortController,
            setFidoRequestList: setData,
            searchParams: searchParam,
            setLoadState,
            onSuccess: () => setAppliedSearchParam(searchParam),
        });
    };

    const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
    const [downloadLoading, setDownloadLoading] = useState(false);
    const downloadButtonRef = useRef<HTMLDivElement | null>(null);

    const downloadIndicators = useCallback(async () => {
        if (downloadLoading) return;
        setDownloadLoading(true);
        try {
            await exportExcelIndicators({ userContext, abortController });
        } finally {
            setDownloadLoading(false);
        }
    }, [abortController, downloadLoading, userContext]);

    const downloadList = useCallback(
        async (format: FidoRequestListExportFormat) => {
            if (downloadLoading || totalNumber === 0) return;
            setDownloadLoading(true);
            setDownloadMenuOpen(false);
            try {
                await exportFidoRequestList({
                    filters: appliedSearchParam,
                    format,
                    abortController,
                });
            } finally {
                setDownloadLoading(false);
            }
        },
        [abortController, appliedSearchParam, downloadLoading, totalNumber]
    );

    // helpers per costruire le options (mantengo value = indice; '' = Nessuno)
    const toOptions = useCallback(
        <T,>(items: T[], labelKeys?: (keyof T)[]): FDSelectOption<string | number>[] => {
            const labelFromItem = (item: T) => {
                if (labelKeys?.length) {
                    return labelKeys
                        .map((k) => String(item?.[k] ?? ""))
                        .filter(Boolean)
                        .join(" ");
                }
                return String(item);
            };
            const base: FDSelectOption<string | number>[] = [];
            const mapped = items.map((it, idx) => ({ value: idx, label: labelFromItem(it) }));
            return [...base, ...mapped];
        },
        []
    );

    const statiOptions = useMemo(
        () => toOptions([...Object.values(fidoRequestStatusList), "tutti"]),
        [toOptions, fidoRequestStatusList]
    );
    const ammOptions = useMemo(
        () => toOptions(arrayData.amministrativi, ["nome", "cognome"]),
        [toOptions, arrayData.amministrativi]
    );
    const comOptions = useMemo(
        () => toOptions(arrayData.commerciali, ["nome", "cognome"]),
        [toOptions, arrayData.commerciali]
    );

    const { isOpen, index: tourIndex } = useTour();
    const lockInteractions = isOpen && tourIndex === 1;

    const downloadMenuButtons = useMemo(
        () => [
            {
                title: "Excel indicatori",
                disabled: downloadLoading,
                onClick: () => {
                    void downloadIndicators();
                },
                action: true,
            },
            {
                title: "Elementi in elenco",
                disabled: downloadLoading || totalNumber === 0,
                action: true,
                childrenMenu: [
                    {
                        component: (
                            <FDButton
                                fullWidth
                                size="small"
                                variant="outline"
                                color="dark"
                                disabled={downloadLoading}
                                onClick={() => {
                                    void downloadList("XLSX");
                                }}
                            >
                                Excel
                            </FDButton>
                        ),
                    },
                    {
                        component: (
                            <FDButton
                                fullWidth
                                size="small"
                                variant="outline"
                                color="dark"
                                disabled={downloadLoading}
                                onClick={() => {
                                    void downloadList("CSV");
                                }}
                            >
                                CSV
                            </FDButton>
                        ),
                    },
                ],
            },
        ],
        [downloadIndicators, downloadList, downloadLoading, totalNumber]
    );

    return (
        <FDBox
            variant="gradient-simple"
            border={true}
            className="flex items-center flex-col gap-3"
            pad="md"
            radius="xl"
        >
            <div className="flex gap-3 w-full items-center" data-tour="barra-filtri-sac">
                <FDSelect
                    label="Stati"
                    options={statiOptions}
                    value={stateSelected}
                    onChange={(v) => setStateSelected(v as string | number)}
                    placeholder=""
                    fullWidth
                    size="md"
                    variant="outline"
                    radius="xl"
                    containerClassName={`w-[10rem] ${FILTER_LABEL_SURFACE_CLASS}`}
                    clearable
                />
                {lockInteractions && (
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            inset: 0,
                            zIndex: 10,
                            pointerEvents: "auto",
                        }}
                        onClickCapture={(e) => e.stopPropagation()}
                    />
                )}
                <FDSelect
                    label="Amministrativi"
                    options={ammOptions}
                    value={userSelected_Amministrativi}
                    onChange={(v) => setUserSelected_Amministrativi(v as string | number)}
                    placeholder=""
                    fullWidth
                    size="md"
                    variant="outline"
                    radius="xl"
                    containerClassName={`w-[10rem] ${FILTER_LABEL_SURFACE_CLASS}`}
                    loading={!arrayData.amministrativi.length}
                    clearable
                    searchable
                />
                <FDSelect
                    label="Commerciali"
                    options={comOptions}
                    value={userSelected_Commerciali}
                    onChange={(v) => setUserSelected_Commerciali(v as string | number)}
                    placeholder=""
                    fullWidth
                    size="md"
                    variant="outline"
                    radius="xl"
                    containerClassName={`w-[10rem] ${FILTER_LABEL_SURFACE_CLASS}`}
                    loading={!arrayData.commerciali.length}
                    clearable
                    searchable
                />
            </div>

            <div className="flex w-full justify-between flex-col md:flex-row gap-3">
                <div className="flex gap-3 w-full items-center" data-tour="barra-filtri-data">
                    <input
                        type="checkbox"
                        checked={dateRangeStatus}
                        onChange={ChangeDateRangeStatus}
                        className="
                          h-4 w-4
                          rounded-md
                          border border-neutral-300 dark:border-neutral-600
                          accent-blue-600 dark:accent-yellow-500
                          bg-white dark:bg-neutral-800
                          transition
                          hover:border-neutral-400 dark:hover:border-neutral-500
                          focus:outline-none focus:ring-2 focus:ring-yellow-500/40
                          disabled:opacity-60 disabled:cursor-not-allowed
                        "
                        data-tooltip-id="general-fido-tooltip"
                        data-tooltip-content="Attiva il filtro per data"
                    />

                    <FDDate
                        range
                        fromLabel="Da"
                        toLabel="A"
                        value={{ from: dateState.da || undefined, to: dateState.a || undefined }}
                        onChange={handleDateRangeFD}
                        disabled={!dateRangeStatus}
                        fullWidth
                        size="md"
                        variant="outline"
                        color="neutral"
                        radius="xl"
                        containerClassName={FILTER_LABEL_SURFACE_CLASS}
                        clearable
                    />
                </div>

                <div
                    className="flex gap-3 items-center w-full flex-end justify-between md:justify-end"
                    data-tour="barra-filtri-view"
                >
                    <div className="flex items-center">
                        <div className="flex gap-1 items-center">
                            {icon_request({ width: 20, height: 20 })}
                            <span className="text-[0.9rem]">{NumberToEuro({ convert: euroTotal })}</span>
                        </div>
                        <Divider
                            orientation="vertical"
                            sx={{
                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,
                                height: 40,
                            }}
                        />
                        <span className="text-[0.9rem]">{totalNumber} risultati</span>

                        <Divider
                            orientation="vertical"
                            sx={{
                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,
                                height: 40,
                            }}
                            className="hidden md:block"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <div ref={downloadButtonRef} className="flex items-center">
                            <FDButton
                                icon={icon_download({ width: 20, height: 20 })}
                                size="small"
                                radius="md"
                                variant="outline"
                                dataTooltipId="general-fido-tooltip"
                                dataTooltipContent="Apri le opzioni di download"
                                loading={downloadLoading}
                                onClick={() => setDownloadMenuOpen((current) => !current)}
                            >
                                Scarica
                            </FDButton>
                        </div>

                        <ContextMenu
                            openFor={downloadMenuOpen}
                            pos={downloadButtonRef}
                            placement="bottom-end"
                            menuButtons={downloadMenuButtons}
                            onClose={() => setDownloadMenuOpen(false)}
                        />

                        <FDIconButton
                            icon={icon_search({ width: 20, height: 20 })}
                            dataTooltipId="general-fido-tooltip"
                            dataTooltipContent="Esegui la ricerca"
                            onClick={() => Search()}
                        />
                    </div>
                </div>
            </div>
        </FDBox>
    );
};
