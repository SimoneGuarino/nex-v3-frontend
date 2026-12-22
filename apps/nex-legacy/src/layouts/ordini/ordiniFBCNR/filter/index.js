import { memo, Fragment } from 'react';


import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';

import Divider from "@mui/material/Divider";

import LoadingButton from '@mui/lab/LoadingButton';

import { icon_update } from 'config/icons';
import { icon_send } from 'config/icons';
import { useFbFilterOptions } from '../../useFbFilterOptions';
import { Autocomplete, TextField } from '@mui/material';




function Filters(props) {
    const { canManage: checkAdmin, agents, channels } = useFbFilterOptions('cnr');

    const { UpdateTablePrice } = props;
    const { channelsCode, setChannelsCode, codiceCommerciale, setCodiceCommerciale, loadingSendFilter } = props;


    return (
        <Fragment>
            <Stack direction='row' gap={1}>
                {checkAdmin ? <Fragment>
                    <Autocomplete
                    id="tags"
                    options={agents.options}
                    loading={agents.loading}
                    noOptionsText={agents.error ? 'Errore nel caricamento dei commerciali' : 'Nessun commerciale'}
                    isOptionEqualToValue={(option, value) => option.codici.agente === value.codici.agente}
                    value={codiceCommerciale}
                    onChange={(_, value) => setCodiceCommerciale(value)}
                    getOptionLabel={(option) => option?.codici?.agente + " - " + option?.nome + " " + option?.cognome}
                    renderInput={(params) => (
                        <TextField {...params} sx={{
                            '&.MuiFormControl-root div .MuiButtonBase-root ': {
                                fontSize: '1.1rem',
                            },
                            '&.MuiFormControl-root div .MuiInputBase-input': { fontSize: '0.8rem' },
                        }}
                            placeholder="Commerciali" />
                    )}
                    sx={{ width: 300 }}
                    />
                </Fragment> : null}

                <Divider orientation="vertical" flexItem sx={{ height: "auto" }} />
                <Autocomplete
                    id="fb-cnr-channel"
                    options={channels.options}
                    loading={channels.loading}
                    noOptionsText={channels.error ? 'Errore nel caricamento dei canali' : 'Nessun canale'}
                    value={channels.options.find(option => String(option.CodiceCanale) === String(channelsCode)) ?? null}
                    isOptionEqualToValue={(option, value) => String(option.CodiceCanale) === String(value.CodiceCanale)}
                    getOptionLabel={option => String(option.Canale ?? "")}
                    onChange={(_, option) => setChannelsCode(option?.CodiceCanale ?? null)}
                    renderInput={params => <TextField {...params} size="small" placeholder="Canale" />}
                    sx={{ minWidth: '12rem', maxWidth: '12rem' }}
                />
                <LoadingButton
                    onClick={UpdateTablePrice}
                    loading={loadingSendFilter}
                    variant="contained"
                    color="primary"
                    style={{ alignSelf: 'center' }}
                >
                    {icon_send({ width: '1.5em', height: '1.5em' })}
                </LoadingButton>
                <IconButton data-tooltip-id='general-fb-cnr-tooltip'
                    data-tooltip-content='Aggiorna la tabella'
                    aria-label="update" disabled={loadingSendFilter} onClick={UpdateTablePrice}>
                    {icon_update()}</IconButton>
            </Stack>
        </Fragment>
    )
}

export default memo(Filters);