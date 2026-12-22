import { useState, memo } from "react";
import { useFbAccess, useFbSessionKey } from "../useFbFilterOptions";
import { useFbTable } from "../useFbTable";

// @mui material components
import { Grid, Card } from "@mui/material";

//  components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import Loader from "../../../Loader";
import MinLoader from "../../../minLoader";
import Filters from './filter';

//  Layouts components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";

// Componente utilizzato per la gestione dei filtri
import EmojiError from "emojiError";

//Sistema logico per il fetch dei relativi dati
import { Tooltip } from "react-tooltip";
import { TableVirtualized } from "components/Virtualized/table";



function OrdiniFBCNR() {
    const [codiceCommerciale, setCodiceCommerciale] = useState(null);
    const [channelsCode, setChannelsCode] = useState(null);
    const { dataContext, setDataContext, mainLoad, err, load } = useFbTable("cnr");
    const loadingSendFilter = mainLoad;
    const [columns, setColumns] = useState([
        { key: 'Num Ord', label: 'Num Ord', sort: true, sortType:'Number', type: 'default'},

		{ key: 'Tipo Ord', sort:true, sortType: 'String', label: 'Tipo Ord', type: 'default', info: {text: "Tipo dell'ordine"}, sx: {fontWeigth: '600'}},
        { key: 'Cod art', sort:true, sortType: 'String', label: 'Cod.Art', type:'default', width: 150, sx:{ textAlign:'left' }},
		{ key: 'Descrizione', sort:true, sortType: 'String', label: 'Descrizione', width: 300, type:'default', sx:{textAlign:'left'}},

        { key: ['Cod Cli', 'Ragione Sociale', 'Mail Cliente'], label: 'Dettagli Cliente', fieldToTake: [
            { key: 'Cod Cli', label: 'Cod.Cli', type: 'default', sort: true, sortType:'String', info: {text: "Codice cliente"}, sx: {fontWeight: '300'}},
            { key: 'Ragione Sociale', label: 'Ragione Sociale', sort: true, sortType:'String', type: 'default', 
                info: {text: "Ragione Sociale:", var: 'Ragione Sociale'}, 
                sx: {fontWeigth: '600', textOverflow: 'ellipsis', overflow: 'hidden', width: '100%', whiteSpace: 'nowrap', textAlign: 'left'}},
            { key: 'Mail Cliente', label: 'Tipo Ord', type: 'default', sort: true, sortType:'String', info: {text: 'E-mail del cliente:', var: 'Mail Cliente'}, 
                sx: {fontWeigth: '600', textOverflow: 'ellipsis', overflow: 'hidden', width: '100%', whiteSpace: 'nowrap', textAlign: 'left'}},
        ], type: 'multiple', width: 200, sort: false, sortType: "String", multiSort: true, sx: { alignItems: 'flex-start'}},

        { key: 'Data Ord', label: 'Data Ord', type:'default', width: 150, sx: { alignItems: 'center' } },
        { key: 'Data Con', label: 'Data Con.', type:'default', width: 150, sx: { alignItems: 'center' } },
		{ key: 'Giorni Ord', label: 'Giorni Ord', type:'default', sort: true, sortType: 'Number'},

        { key: ['Prezzo', 'Quantita'], label: 'Prezzo', fieldToTake: [
            { key: 'Prezzo', label: 'Prezzo', sort:true, sortType: 'Number', type: 'eur' },
            { key: 'Quantita', label: 'Quantita', sort:true, sortType: 'Number', type: 'pz' },
            { key: {multiplay: [{ key: 'Prezzo' }, { key: 'Quantita' }]}, label: 'PrezzoTot', hideInRow:true, sort:true, sortType:'Multiplay', type: 'eur'},
        ], type: 'multiple', sort: true, sortType:'Number', multiSort: 'true'},
        { key: 'CodCommerciale', label: 'Commerciale', sort: true, sortType:'String', type: 'default', info: {text: "Codice commerciale"}, sx: { alignItems: 'center' }},
        { key: 'Canale', label: 'Canale',sort: true, sortType:'String',type: 'default', info: {text: "Canale"}, sx: { textAlign: 'center', alignItems: 'center' }},

        //{ key: 'Canale', label: 'Canale', type:'default', sx: {textAlign: 'left',width:'100%'}},
        { key: 'Magazzino', sort: true, sortType:'String', label: 'Magazzino', width: 200, type:'default', sx: {textAlign: 'left', width:'100%'}},
    ]);



    const UpdateTablePrice = () => { void load(codiceCommerciale?.codici?.agente ?? null, channelsCode); };

    return (
        <DashboardLayout>
            <MDBox className='height100' pt={6} pb={3} translate="no">
                <Grid className='height100' container spacing={6}>
                    <Grid className='height100' item xs={12}>
                        <MDBox mt={-3} py={3} px={2} display="flex" alignItems="center" flexWrap="wrap">
                            <MDBox display="flex" paddingBottom="10px" borderBottom="1px solid var(--nex-color-border)" width="100%">
                                <MDTypography variant="h3" className="flexBasis">
                                    FB con consegna non rispettata
                                </MDTypography>
                                <Filters
                                    codiceCommerciale={codiceCommerciale} 
                                    setCodiceCommerciale={setCodiceCommerciale} 
                                    UpdateTablePrice={UpdateTablePrice}
                                    channelsCode={channelsCode}
                                    setChannelsCode={setChannelsCode}
                                    loadingSendFilter={loadingSendFilter}
                                />
                            </MDBox>
                            {!err ?
                                mainLoad ? <MinLoader /> : null
                            :
                                <EmojiError />}
                        </MDBox>
                        {!err &&
                            <Card className='height100' sx={{ marginTop: 1 }}>
                                <TableVirtualized
                                    data={(dataContext.dati || [])}
                                    whereToFindData="dati"
                                    setData={updater => setDataContext(prev => {
                                        const next = typeof updater === "function" ? updater(prev) : updater;
                                        return Array.isArray(next) ? { ...prev, dati: next } : { ...prev, ...next };
                                    })}
                                    loadStatus={mainLoad}
                                    results={(dataContext.dataLength || 0)}
                                    footerSettings={{ totWarehouse: dataContext.warehouseToT }}
                                    columns={columns}
                                    setColumns={setColumns}
                                    cookie={'stored_settings_fbCNR'}
                                />
                            </Card>
                        }
                    </Grid>
                </Grid>
            </MDBox>
            <Tooltip id="general-fb-cnr-tooltip" place="bottom" style={{
                maxWidth: "15vw", minWidth: 150, fontSize: '0.87rem', zIndex: 9999,
                textAlign: 'center'
            }} />
        </DashboardLayout>
    );
}

function ScopedOrdiniFBCNR() {
    const key = useFbSessionKey();
    const { ready, canView } = useFbAccess("cnr");
    if (!ready) return <Loader />;
    if (!canView) return <div role="alert">Accesso non consentito</div>;
    return <OrdiniFBCNR key={key} />;
}

export default memo(ScopedOrdiniFBCNR);