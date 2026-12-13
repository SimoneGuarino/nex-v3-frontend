import React from 'react';

// @external components
import {
    Card,
    Checkbox,
    Divider, Fade, FormControl,
    InputLabel, MenuItem, Select, Skeleton, Stack,
    Typography
} from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { it } from 'date-fns/locale';
import { format } from 'date-fns';

import theme from 'assets/theme';
import { icon_download, icon_request, icon_search } from 'config/icons';
import { statusList } from '../../../statusToColor';
import { GetDate, NumberToEuro } from 'utils/index';
import { TableDataAPI, type SearchParam } from '../../fetchData/tableData';
import { ExportOrdersUnlockListAPI, type OrdersUnlockExportFormat } from '../../fetchData/exportList';
import { CustomersAPI } from 'layouts/ordini/sbloccoOrdini/requests/fetchData/customers';
import { Tag } from 'components/Tag/Tag';
import { useMaterialUIController } from 'context/index';
import { MainTheme } from 'assets/settingsTheme';
import { useGeneralDataContext } from 'context/GeneralDataContext';
import MDTypography from 'components/MDTypography';
import { FDButton } from '@nex/fd-ui';
import { ContextMenu } from '@nex/fd-ui';
import { FDBox } from '@nex/fd-ui';


interface GenSelectProps {
    label: string;
    value: string | number;
    onLoadFilters: boolean;
    onChange: (value: string | number) => void;
    items: Array<string>;
    width?: string;
    propToTakeFromData?: any;
};
const GenSelect: React.FC<GenSelectProps> = ({ label, propToTakeFromData, value, onChange, items, width, onLoadFilters }) => {
    return !onLoadFilters ?
        items.length > 0 ? <FormControl>
            <InputLabel>{label}</InputLabel>
            <Select
                id="data-select-typology"
                sx={{ height: 40, width: `${width ? width : '10rem'}` }}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                autoWidth
                label="Tipologia"
            >
                <MenuItem value={""}>
                    <Typography variant='body2' sx={{ display: 'flex', gap: 0.5 }}>
                        Nessuno</Typography>
                </MenuItem>
                {items.map((data: string, index: number) => (
                    <MenuItem value={index} key={index}>
                        <Typography variant='body2' sx={{ display: 'flex', gap: 0.5 }}>
                            {propToTakeFromData ?
                                propToTakeFromData.map((prop: any, y: number) => (
                                    <p key={y}>{data[prop]}</p>
                                ))
                                : data}</Typography>
                    </MenuItem>
                ))}
            </Select></FormControl> : <Stack alignItems='center' justifyContent='center'>
            <Tag text={`Non ci sono ${label}`} fontSize='0.8rem' />
        </Stack>
        :
        <Skeleton sx={{ width: `${width ? width : '10rem'}`, padding: 0 }} />
}


interface ArrayDataProps {
    amministrativi: Array<any>;
    commerciali: Array<any>;
    customersFromRequest: Array<any>;
}
interface FiltersBarProps {
    tableTotalData: number;
    loadedNumberData: number;
    ofs: any;
    stateSelected: any;
    userSelected_Amministrativi: any;
    userSelected_Commerciali: any;
    userSelected_Clienti: any;
    dateRangeStatus: any;
    dateState: any;
    setUserSelected_Commerciali: (prev: any) => void;
    setUserSelected_Clienti: (prev: any) => void;
    setDateState: (prev: any) => void;
    ChangeDateRangeStatus: () => void;
    setStateSelected: (prev: any) => void;
    setArrayData: (prev: any) => void;
    setTableTotalData: (prev: number) => void;

    arrayData: ArrayDataProps;
    userContext: any;
    onLoadFilters: boolean;
    onLoad: boolean;
    tableEuroTotal: number;

    setData: (prev: any) => void;
    seOnLoadFilters: (prev: boolean) => void;
    setErr: (prev: boolean) => void;
    setOnLoad: (prev: boolean) => void;
    setTableEuroTotal: (prev: number) => void;
    appliedSearchParam: SearchParam;
    onSearchApplied: (filters: SearchParam) => void;
};
export const FiltersBar: React.FC<FiltersBarProps> = ({ userContext, onLoadFilters, setData,
    seOnLoadFilters, setErr, setOnLoad, onLoad, ofs, tableTotalData, loadedNumberData, tableEuroTotal,
    setArrayData,
    arrayData,
    stateSelected,
    userSelected_Amministrativi,
    userSelected_Commerciali,
    userSelected_Clienti,
    dateRangeStatus,
    dateState,
    setDateState,
    setUserSelected_Commerciali,
    setUserSelected_Clienti,
    ChangeDateRangeStatus,
    setStateSelected,
    setTableTotalData,
    setTableEuroTotal,
    appliedSearchParam,
    onSearchApplied,
}) => {
    const { globalData, setGlobalData } = useGeneralDataContext();

    const [controller, dispatch] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;


    // Abort il panding del fetch all server
    const abortController = React.useRef<AbortController | null>(null);
    const exportAbortController = React.useRef<AbortController | null>(null);
    const cancelRequest = () => {
        abortController.current?.abort();
        exportAbortController.current?.abort();
    };

    React.useEffect(() => {
        FetchParams();
        return () => cancelRequest();
    }, []);

    //Storicizza il dato all'interno dello useState in modo ta poi utilizzarlo per
    //le scelte filtro utente.
    const handleFilterChange = React.useCallback((from: string, date: any) => {
        if (date instanceof Date && !isNaN(date.getTime())) {
            const formattedDate = format(date, 'yyyy-MM-dd');
            setDateState((prev: any) => ({ ...prev, [from]: formattedDate }));
        } else {
            // Se l'utente cancella la data, impostiamo un valore di default o la rimuoviamo
            setDateState((prev: any) => ({ ...prev, [from]: "" }));
        }
    }, []);

    const FetchParams = () => {
        seOnLoadFilters(true);
        //attualmente vengono richiamati solo i clienti come parametro dal DB
        CustomersAPI({
            userContext, abortController, setData: setArrayData,
            setErr, setOnLoad: seOnLoadFilters
        });

    };

    const Search = () => {
        setOnLoad(true);
        ofs.current = 0;

        const searchParam: SearchParam = {
            stato: ((stateSelected as number) !== undefined && stateSelected !== "") ? stateSelected : null,
            amm: (arrayData.amministrativi[(userSelected_Amministrativi as number)]?._id || null),
            com: ((globalData?.agents || arrayData.commerciali)[(userSelected_Commerciali as number)]?.username || null),
            cli: arrayData.customersFromRequest[(userSelected_Clienti as number)]?.codiceCliente?.Focelda ?? null,
            dateRange: dateRangeStatus ?
                { da: new Date(dateState.da), a: new Date(dateState.a).setHours(23, 59, 59, 999) }
                : null,
        };
        //invia la ricerca per filtrare i parametri
        TableDataAPI({
            userContext, abortController, setTableData: setData, setErr, setOnLoad,
            setTableTotalData, setTableEuroTotal, searchParam, ofs,
            onSuccess: () => onSearchApplied(searchParam),
        });
    };

    const [downloadMenuOpen, setDownloadMenuOpen] = React.useState(false);
    const [downloadLoading, setDownloadLoading] = React.useState(false);
    const downloadButtonRef = React.useRef<HTMLDivElement | null>(null);

    const downloadList = React.useCallback(async (format: OrdersUnlockExportFormat) => {
        if (downloadLoading || tableTotalData === 0) return;

        setDownloadLoading(true);
        setDownloadMenuOpen(false);
        try {
            await ExportOrdersUnlockListAPI({
                filters: appliedSearchParam,
                format,
                abortController: exportAbortController,
            });
        } finally {
            setDownloadLoading(false);
        }
    }, [appliedSearchParam, downloadLoading, tableTotalData]);

    const downloadMenuButtons = React.useMemo(() => [
        {
            title: "Excel",
            disabled: downloadLoading || tableTotalData === 0,
            onClick: () => { void downloadList("XLSX"); },
            action: true,
        },
        {
            title: "CSV",
            disabled: downloadLoading || tableTotalData === 0,
            onClick: () => { void downloadList("CSV"); },
            action: true,
        },
    ], [downloadList, downloadLoading, tableTotalData]);

    const styleDataPicker = {
        width: 170,
        "& .MuiOutlinedInput-root div button": { color: `${darkMode ? palette.grey[600] : ''}` }
    }



    return <Fade in={true} timeout={1000}>
        <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" fullWidth className="flex items-center gap-4 text-[0.8em]">
            <Stack direction='row' gap={1} flexWrap='wrap' data-tour="sblocco-amm-filters-scc">
                <GenSelect label='Stati' value={stateSelected} onChange={setStateSelected} items={[...statusList, 'tutti']} onLoadFilters={onLoadFilters} />
                <GenSelect label='Commerciali' value={userSelected_Commerciali} propToTakeFromData={['nome', 'cognome']}
                    onChange={setUserSelected_Commerciali} items={(globalData as any).agents || []} onLoadFilters={onLoadFilters} />
                <GenSelect label='Clienti' value={userSelected_Clienti} propToTakeFromData={['ragioneSociale']}
                    onChange={setUserSelected_Clienti} items={arrayData.customersFromRequest} onLoadFilters={onLoadFilters} />
                <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40, }} />
            </Stack>

            <Stack direction='row' gap={1} alignItems='center' data-tour="sblocco-amm-filters-date">
                <Checkbox className='checkbox-suppliers' checked={dateRangeStatus} onChange={() => ChangeDateRangeStatus()} color="secondary" />
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={it}>
                    <DatePicker
                        disabled={!dateRangeStatus}
                        sx={!dateRangeStatus ? {
                            backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,
                            width: 170, borderRadius: 2, opacity: 0.8
                        } : styleDataPicker}
                        defaultValue={new Date(dateState.da)}
                        onChange={e => handleFilterChange('da', e)}
                        maxDate={new Date(GetDate().today)} />
                    <MDTypography variant='body1'>-</MDTypography>
                    <DatePicker
                        sx={!dateRangeStatus ? {
                            backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,
                            width: 170, borderRadius: 2, opacity: 0.8
                        } : styleDataPicker}
                        disabled={!dateRangeStatus}
                        defaultValue={new Date(dateState.a)}
                        onChange={e => handleFilterChange('a', e)}
                        maxDate={new Date(GetDate().today)} />
                </LocalizationProvider>
            </Stack>

            <div className="ml-auto gap-4 flex items-center" data-tour="sblocco-amm-filters-search">
                <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40, }} />

                <Stack direction='row' gap={0.5} alignItems='center'
                    data-tooltip-id='general-confg-suppliers-tooltip' data-tooltip-content='Somma Totale degli ordini'>
                    {icon_request({ width: 20, height: 20 })}
                    <MDTypography variant='body2' fontSize='0.9rem'>
                        {NumberToEuro({ convert: tableEuroTotal })}
                    </MDTypography>
                </Stack>

                <p data-tooltip-id='general-confg-suppliers-tooltip' data-tooltip-content='Numero di ordini caricati'>{loadedNumberData} di {tableTotalData}</p>
                
                <div className="flex items-center gap-1">
                    <div ref={downloadButtonRef} className="flex items-center">
                        <FDButton
                            icon={icon_download({ width: 20, height: 20 })}
                            size="small"
                            radius="md"
                            variant="outline"
                            dataTooltipId='general-confg-suppliers-tooltip'
                            dataTooltipContent='Scarica le richieste filtrate in Excel o CSV'
                            loading={downloadLoading}
                            disabled={tableTotalData === 0}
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

                    <LoadingButton loading={onLoad}
                        sx={{
                            backgroundColor: `${darkMode ? theme.palette.grey[800] : theme.palette.grey[200]}`,
                            borderRadius: 10, minWidth: 40, padding: 0
                        }} onClick={() => Search()}>
                        {icon_search({ width: 25, height: 25 })}
                    </LoadingButton>
                </div>

            </div>
        </FDBox>
    </Fade>
}