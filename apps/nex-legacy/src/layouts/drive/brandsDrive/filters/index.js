import React from 'react';
import {
    Button,
    Divider, Skeleton
} from '@mui/material';

import { icon_upload } from 'config/icons';
import { MainTheme } from 'assets/settingsTheme';
import { useMaterialUIController } from 'context/index';
import SearchHere from 'components/FDSearch/searchHere';
import HintBox from '../search/hintBox';
import { enqueueSnackbar } from 'components/MessageBox';
import { TransitionGroup } from 'react-transition-group';
import MDTypography from 'components/MDTypography';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { format } from 'date-fns';
import { GetDate } from 'utils/index';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { it } from 'date-fns/locale';
import { PopupInfo } from 'components/PopupInfo';
import { useTour } from "tour/TourProvider";
import { FDSelect } from '@nex/fd-ui';
import { FDBox, clsx } from "@nex/fd-ui";
import { FDButton } from '@nex/fd-ui';

import { MdSearch, MdFilterList } from "react-icons/md";
import { ContextMenu } from '@nex/fd-ui';
import { FDDate } from '@nex/fd-ui';
import { FDSwitch } from '@nex/fd-ui';


const FilterIcon = MdFilterList;
const SearchIcon = MdSearch;


export function FiltersDocumentsPDF({ folderList, typesList,
    loadStatus, CheckAdminDev,
    setFolderSelected, FindFolderFiles, ChangeUploadPanelStatus,
    setFilesTypesSelected, setFileView, folderSelected, tour, extraFilters,
    setExtraFilters, filtersToggleLocked,
}) {
    const [controller] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;

    const isTourOpen = !!tour?.isOpen;

    const handleUploadClick = () => {
        if (!isTourOpen) {
            ChangeUploadPanelStatus();
        }
    };

    //variabile per il pannello dei filtri extra
    //const [extraFilters, setExtraFilters] = React.useState(false);
    const filterBtnRef = React.useRef(null);

    const filtersLocked = !!tour?.isOpen;
    //variabile per il pannello dei suggerimenti nel campo di ricerca
    const [hintsBoxActive, setHintBoxActive] = React.useState(false);
    const [isRangedDate, setIsRangedDate] = React.useState(false);
    //dedicato all'animazione di loading del'infinite scroll
    const [infinteScrollAnim, setInfiniteScrollAnim] = React.useState(false);

    const [filterTypes, setFilterTypes] = React.useState(''); //index della tipologia selezionata nel filtro
    const handleChangeTypes = (index) => {
        setFilterTypes(index);
    };

    const [filterFolder, setFilterFolder] = React.useState(''); //index della cartella selezionata nel filtro
    const handleChangeFolder = (index) => {
        setFilterFolder(index);
    };

    //variabile per la gestione del filtro data
    const [dateState, setDateState] = React.useState({
        da: '',//format(new Date(GetDate().today), 'yyyy-MM-dd'),
        a: '',//format(new Date(GetDate().today), 'yyyy-MM-dd'),
    });

    const handleFilterChange = React.useCallback((from, date) => {
        if (date && date !== "") {
            console.log(`Selected date for ${from}:`, date);
            setDateState(prev => ({ ...prev, [from]: date }));
        } else {
            // Se l'utente cancella la data, impostiamo un valore di default o la rimuoviamo
            setDateState(prev => ({ ...prev, [from]: "" }));
        }
    }, []);


    const FindFiles = () => {
        if (folderSelected || (folderList[filterFolder] && folderList[filterFolder]._id !== undefined)
            || (typesList[filterTypes] && typesList[filterTypes]._id !== undefined)) {
            setFileView(true);

            setFilesTypesSelected(typesList[filterFolder]);
            return FindFolderFiles({
                folderID: (folderList[filterFolder]?._id || folderSelected?._id || null),
                typesID: (typesList[filterTypes]?._id || null),
                dateState: (dateState.da || dateState.a) ?
                    {
                        da: dateState.da ? new Date(dateState.da) : null,
                        a: dateState.a ? new Date(dateState.a).setHours(23, 59, 59, 999) : null
                    }
                    : null
            });
        } else {
            return enqueueSnackbar("Seleziona una cartella o un tipo di file per eseguire la ricerca.", {
                title: "Seleziona un filtro",
                type: "warning",
            });
        };
    };

    const clickOnHintItem = ({ data, setSearchText }) => {
        setFileView(true);
        setHintBoxActive(false);

        const folderIndex = folderList.findIndex(e => e._id === data.idCartella);
        if (folderIndex === -1) {
            return console.error('Non sono state trovate informazioni sul fornitore nei dati ricevuti dal server.');
        };
        const folderData = folderList[folderIndex];
        //const typesData = typesList[folderIndex];

        setFilterFolder(folderIndex);
        setFolderSelected(folderData);
        FindFolderFiles({ folderID: folderData._id, dataToAdd: data });
    };

    const onReset = () => {
        setFilterFolder('');
        setFilterTypes('');
        setDateState({
            da: null,
            a: null,
        });
    };

    const onSearch = () => {
        FindFiles();
        setExtraFilters(false);
    };

    const onClose = () => {
        setExtraFilters(false);
    };

    const tags = React.useMemo(() => [
        ...(folderSelected ? [{ label: `Cartella: ${folderSelected.nome}`, value: 'folder' }] : []),
        ...(typesList[filterTypes] ? [{ label: `Tipo: ${typesList[filterTypes].descrizione}`, value: 'type' }] : []),
        ...((dateState.da || dateState.a) ? [{ label: `Data: ${dateState.da ? `da ${format(new Date(dateState.da), 'dd/MM/yyyy')}` : ''} ${dateState.a ? `a ${format(new Date(dateState.a), 'dd/MM/yyyy')}` : ''}`, value: 'date' }] : []),
    ], [folderSelected, filterTypes, dateState]);

    const { isOpen, index: tourIndex } = useTour();
    const lockInteractions = isOpen && (tourIndex === 1 || tourIndex === 3);

    return <>
            <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" className="w-full flex items-center gap-3 justify-between flex-wrap">
                <div className='flex items-center gap-3 w-fit' data-tour="drive-filters">
                    {lockInteractions && (
                        <div
                            aria-hidden="true"
                            style={{
                                position: 'absolute',
                                inset: 0,
                                zIndex: 10,
                                pointerEvents: 'auto',
                            }}
                            onClickCapture={(e) => e.stopPropagation()}
                        />
                    )}

                    {(folderList && folderList.length > 0) ? <>
                        <SearchHere hintsBoxActive={hintsBoxActive} setHintBoxActive={setHintBoxActive}
                            setInfiniteScrollAnim={setInfiniteScrollAnim} infinteScrollAnim={infinteScrollAnim}
                            HintBoxElement={HintBox}
                            placeholder='Cerca File..'
                            clickOnHintItem={clickOnHintItem}
                            fetchSettings={{
                                url: `${import.meta.env.VITE_API_PDF_READER}brd/src-bd-fls`
                            }} />                    
                            <Divider
                            orientation="vertical"
                            sx={{ height: 28, backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} /> 
                        </> :
                        <Skeleton sx={{ width: 300, height: 45, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} />
                    }

                    <FDSelect
                        options={folderList.map((e, index) => ({ label: e.nome, value: index }))}
                        value={filterFolder ?? null}
                        /** Fallback difensivo su preset default in caso di valore non-stringa. */
                        onChange={handleChangeFolder}
                        size="sm"
                        radius="md"
                        label="Cartella"
                        placeholder=''
                        searchable
                        className='!w-50'
                        
                    />

                    <FDSelect
                        options={typesList.map((e, index) => ({ label: e.descrizione, value: index }))}
                        value={filterTypes ?? null}
                        /** Fallback difensivo su preset default in caso di valore non-stringa. */
                        onChange={handleChangeTypes}
                        size="sm"
                        radius="md"
                        label="Tipologia Files"
                        placeholder=''
                        className='!w-50'
                    />
                </div>

                <div className='flex gap-2'>
                    <div ref={filterBtnRef} data-tour="drive-filters-extra"
                    >
                        <FDButton
                            variant="outline"
                            color="neutral"
                            size="small"
                            radius="md"
                            onClick={() => {
                                setExtraFilters(true);
                            }}
                            disabled={filtersLocked}
                            icon={<FilterIcon className="mr-1.5" />}
                        >
                            Filtri
                            {tags.length > 0 ? <span className="ml-1 text-xs text-sky-500" data-tooltip-id='actionBar-tooltip' data-tooltip-content={`Filtri Attivi: (${tags.map(tag => tag.label).join(', ')})`}>
                                ({tags.length ?? NaN})</span> : null}
                        </FDButton>
                    </div>

                    <div data-tour="drive-search" className='ml-2'
                        data-tooltip-id='actionBar-tooltip' data-tooltip-content='Cerca i file in base ai filtri selezionati'>
                        <FDButton
                            variant="solid"
                            color="primary"
                            size="small"
                            radius="md"
                            onClick={FindFiles}
                            disabled={filtersLocked}
                            icon={<SearchIcon />}
                        >
                            Cerca
                        </FDButton>
                    </div>

                    <Divider
                        orientation="vertical"
                        sx={{ height: 28, backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />

                    {CheckAdminDev && <Button data-tour="drive-upload"
                        disabled={loadStatus.upload}
                        color='secondary'
                        onClick={handleUploadClick}
                        sx={{ p: 0, pl: 1.5, pr: 1.5, ml: 1 }}
                        variant='outlined'
                        endIcon={icon_upload({ width: 20, height: 20 })}>
                        Carica File
                    </Button>}
                </div>
            </FDBox>

            <ContextMenu
                openFor={extraFilters}
                pos={filterBtnRef}
                onClose={onClose}
                placement="bottom-end"
                panel={
                    <div className="w-[360px] max-w-full space-y-4 overflow-visible p-2">
                        <div className="text-sm font-medium">Filtri</div>
                        <div className="flex flex-col gap-4">
                            {/* Disclaimer: se l'utente seleziona un filtro, i prodotti ricercati saranno tra quelli che attualmente Focelda possiede nel proprio Database, e non farà riferimento ai prodotti registrati nel database degli altri fornitori */}
                            <div className="text-xs text-yellow-500 border border-dashed border-yellow-700 p-2 rounded">
                                Seleziona un intervallo di date per filtrare i file in base alla loro data di validità.
                                Selezionando solo la data di inizio, verranno mostrati i file validi a partire da quella data.
                                Selezionando solo la data di fine, verranno mostrati i file validi fino a quella data.
                            </div>

                            {/* Picker per definire i range di date o singole date */}
                            <div
                                className="inline-flex items-center gap-2 rounded-full border 
                                border-neutral-700/70 bg-neutral-700/40 px-2 py-1 w-fit"
                                onClick={(event) => event.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    className={clsx(
                                        "px-2 py-[3px] rounded-full text-[11px] font-medium transition",
                                        !isRangedDate
                                            ? "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200"
                                            : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                                    )}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setIsRangedDate(false);
                                    }}
                                >
                                    Data singola
                                </button>

                                <FDSwitch
                                    size="sm"
                                    color="primary"
                                    checked={isRangedDate}
                                    ariaLabel="Mostra range di date"
                                    onClick={(event) => event.stopPropagation()}
                                    onChange={(checked) => setIsRangedDate(checked)}
                                />

                                <button
                                    type="button"
                                    className={clsx(
                                        "px-2 py-[3px] rounded-full text-[11px] font-medium transition",
                                        isRangedDate
                                            ? "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200"
                                            : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                                    )}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setIsRangedDate(true);
                                    }}
                                >
                                    Range di date
                                </button>
                            </div>

                            {/* Range di date effettivo */}
                            {isRangedDate ? <FDDate
                                range
                                value={{
                                    from: dateState.da || null,
                                    to: dateState.a || null,
                                }}
                                onChange={(range) => {
                                    handleFilterChange('da', range.from ?? "");
                                    handleFilterChange('a', range.to ?? "");
                                }}
                                size="sm"
                                radius="md"
                                variant="outline"
                                color="dark"
                                fullWidth
                            /> : <FDDate
                                value={dateState.da || null}
                                onChange={(range) => {
                                    handleFilterChange('da', range ?? "");
                                }}
                                size="sm"
                                radius="md"
                                variant="outline"
                                color="dark"
                                fullWidth
                            />}
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <FDButton
                                variant="outline"
                                color="dark"
                                size="small"
                                onClick={() => {
                                    // Il reset agisce su tutta la query e chiude il menu per mostrare subito il risultato.
                                    onReset();
                                    onClose();
                                }}
                            >
                                Reset
                            </FDButton>
                            <FDButton variant="solid" color="primary" size="small" onClick={onSearch}
                                disabled={(!folderSelected || !filterFolder) && !filterTypes}>
                                Applica filtri
                            </FDButton>
                        </div>
                    </div>
                }
            />
    </>
}
