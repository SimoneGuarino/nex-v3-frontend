//src\layouts\ordini\ordiniFB\filter\index.tsx
import { memo, Fragment } from 'react';



import FBFiltersVI from './FBFiltersVI';


import { icon_send } from 'config/icons';
import { useFbFilterOptions } from '../../useFbFilterOptions';
import { Autocomplete, TextField } from '@mui/material';
import { FDIconButton } from '@nex/fd-ui';


interface Agent {
    codici: { agente: string | null };
    nome: string;
    cognome: string;
}
interface FiltersProps {
    codiceCommerciale: Agent | null;
    setCodiceCommerciale: (agent: Agent | null) => void;
    UpdateTablePrice: () => void;
    daySelected: string;
    setDaysSelected: (days: string) => void;
    loadingSendFilter: boolean;
}


function Filters({ codiceCommerciale, setCodiceCommerciale, UpdateTablePrice, daySelected, setDaysSelected, loadingSendFilter }: FiltersProps) {
    const { canManage: checkAdmin, agents } = useFbFilterOptions('expiring');


    // Array numeri 1-31 per filtro giorni
    const dataTime = Array.from({ length: 31 }, (_, i) => (i + 1).toString());

    // Filtro solo agenti con codice valido
    const agentsOptions: Agent[] = agents.options.filter(
        (agent): agent is Agent => !!agent.codici?.agente
    );


    return (
        <Fragment>
            <div className="flex flex-row items-center gap-2">
                {checkAdmin && <Fragment>
                    <Autocomplete
                        id="tags"
                        options={agentsOptions}
                        loading={agents.loading}
                        noOptionsText={agents.error ? 'Errore nel caricamento dei commerciali' : 'Nessun commerciale'}
                        isOptionEqualToValue={(option, value) => option.codici.agente === value.codici.agente}
                        value={codiceCommerciale}
                        onChange={(_, value: any) => setCodiceCommerciale(value)}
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
                    <div className="border-l nex-op-field-border h-auto" />
                </Fragment>}
                <FBFiltersVI data={dataTime} setUTMTarget={setDaysSelected} minWidth='12rem' value={daySelected} maxWidth='12rem' placeholder='Quanti GG a scad. Promo' type='Number' />

                <FDIconButton
                    onClick={UpdateTablePrice}
                    className="self-center"
                    icon={icon_send()}
                    disabled={loadingSendFilter}
                />
            </div>
        </Fragment>
    )
}

export default memo(Filters);