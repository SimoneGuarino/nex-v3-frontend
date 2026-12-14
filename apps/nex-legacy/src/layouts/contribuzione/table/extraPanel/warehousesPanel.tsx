import React from 'react';
import {
    Backdrop, IconButton, Checkbox, Stack,
    FormControl, MenuItem, InputLabel, OutlinedInput, Divider,
    FormControlLabel, Radio, RadioGroup,
    Card
} from '@mui/material';

import Select from '@mui/material/Select';
import { icon_close, icon_info } from '../../../../config/icons';
import { PopupInfo } from '../../../../components/PopupInfo';
import MDTypography from 'components/MDTypography';



interface warehouseObject {
    Codice: string;
    Nome: string;
    Quantita: number;
}

interface TagPProps {
    status: boolean;
    ChangeStatusTagP: () => void;
    warehouses_selected: string[];
    setWarehouses_selected: (prev: any) => void;
    warehouses_list: Array<warehouseObject>;
    noDataWEBP: any;
    warehousesFilterType: number;
    HandleFlipWarehouseType: () => void;
}

interface TagBoxProps {
    children: React.ReactNode;
}


const TagBox: React.FC<TagBoxProps> = ({ children }) => {
    return <MDTypography sx={{ borderRadius: 4, backgroundColor: 'var(--nex-color-surface-subtle)', p: '0 10px', fontSize: '0.75rem' }}>
        {children}</MDTypography>
}

export const WarehousesPanel: React.FC<TagPProps> = ({ status, ChangeStatusTagP, warehouses_selected,
    setWarehouses_selected, warehouses_list, noDataWEBP, warehousesFilterType, HandleFlipWarehouseType }) => {

    const AddElementToList = (name: string) => {
        setWarehouses_selected((prev: string[]) => {
            const copy = [...prev];
            if (prev) {
                if (!prev.includes(name)) {
                    return [...copy, name]
                } else {
                    const index = copy.indexOf(name);
                    copy.splice(index, 1)
                    return copy;
                }
            }
            return copy;
        })
    }

    return <Backdrop open={status} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Card sx={{ width: '40%', maxHeight: '60%', borderRadius: 5, transition: 'all 200ms ease-in', p: 2 }}>
        <Stack width='100%' height='100%'>
            <Stack direction='row' alignItems='center' mb={2}>
                <MDTypography sx={{ fontSize: '1rem', fontWeight: 'bold' }}>Filtro Magazzini</MDTypography>
                <RadioGroup
                    sx={{ marginLeft: '1rem' }}
                    row
                    value={warehousesFilterType}
                    onChange={HandleFlipWarehouseType}
                >
                    <FormControlLabel
                        sx={{ margin: 0 }}
                        value={0}
                        control={<Radio />}
                        label="Filtra"
                    />
                    <Divider orientation='vertical' sx={{ height: 40, backgroundColor: 'var(--nex-color-border)' }} />
                    <FormControlLabel
                        sx={{ margin: 0 }}
                        value={1}
                        control={<Radio />}
                        label="Aggiungi"
                        labelPlacement="start"
                    /></RadioGroup>
                <IconButton sx={{ ml: 'auto' }} onClick={() => ChangeStatusTagP()}>
                    {icon_close()}
                </IconButton>
            </Stack>

            <FormControl fullWidth sx={{ marginBottom: 1 }}>
                <InputLabel id="demo-multiple-checkbox-label">Lista</InputLabel>
                <Select
                    disabled
                    labelId="demo-multiple-checkbox-label"
                    id="demo-multiple-checkbox"
                    value={warehouses_selected}
                    input={<OutlinedInput sx={{ height: 40, backgroundColor: 'var(--nex-color-surface)' }} label="Lista" />}
                    renderValue={(selected) => {
                        return <Stack direction='row' gap={0.3}>{selected.map((name, index) => (
                            <TagBox key={index}>{name}</TagBox>
                        ))}</Stack>
                    }}
                />
            </FormControl>

            <PopupInfo title='Tags' body='seleziona uno o piu elementi per filtrare i prodotti con disponibilità provenienti dai magazzini selezionati'
                icon={icon_info({ color: 'var(--nex-color-info)' })} close={false} />

            <Divider sx={{ width: '100%', backgroundColor: 'var(--nex-color-border)' }} />
            <Stack sx={{ overflow: 'auto' }}>
                {warehouses_list.length > 0 ? warehouses_list.map((e: warehouseObject) => (
                    <MenuItem key={e.Nome} value={e.Codice} onClick={() => AddElementToList(e.Nome)}>
                        <Checkbox checked={warehouses_selected.includes(e.Nome)} />
                        <MDTypography sx={{ fontSize: '1rem' }}>{e.Codice + " - " + e.Nome}</MDTypography>
                    </MenuItem>
                )) : <React.Fragment>
                    <img src={noDataWEBP} className='avoid-drag' loading='lazy' style={{
                        width: 300,
                        alignSelf: 'center', filter: "grayscale(1)", opacity: "0.4"
                    }} />
                    <MDTypography sx={{ fontSize: '0.94rem', color: 'var(--nex-color-text-muted)', alignSelf: 'center', fontWeight: 'bold' }}>Nessun Magazzino trovato.</MDTypography>
                </React.Fragment>}
            </Stack>

        </Stack>
        </Card>
    </Backdrop>
}