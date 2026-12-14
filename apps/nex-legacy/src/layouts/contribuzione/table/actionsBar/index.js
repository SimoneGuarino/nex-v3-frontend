import React from 'react';

// @external components
import { Checkbox, Divider, Fade, FormControl, InputAdornment, InputLabel, MenuItem, Select, Stack, TextField } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

// @internal components
import MDTypography from 'components/MDTypography';
import { icon_close, icon_delete, icon_eurSymbol, icon_percent, icon_saveMoney } from 'config/icons';
import { icon_save } from 'config/icons';
import { FDIconButton } from "@nex/fd-ui";
import { icon_multiFunction } from 'config/icons';
import { CheckAdminPermissions } from 'utils/checkAdminPermissions';

import { useMaterialUIController } from 'context/index';



export function ActionsBar({ selectedFile, MakeEmptySelection, numFileSelected,
Temp_HandleChange, temp_param, SetParamOnBlock, DelContributionOnBlock,
ribassoVisibility, ChangeRIBVisibility, marginVisibility, ChangeMARGVisibility, ChangeRibassoType__temp,
contributionsList, setTemp_param, userContext, buyerTarget}) {
    const [controller, dispatch] = useMaterialUIController();
    const { darkMode } = controller;
    const trasparent = "transparent";



    
    const genIconButton = React.useCallback((tooltip_content, type, icon, func, status, rounded) => {
        let elmToReturn;
        switch (type) {
            case 'IconButton':
                elmToReturn = <FDIconButton
                    dataTooltipId="general-compare-tooltip"
                    dataTooltipContent={tooltip_content}
                    ariaLabel={tooltip_content} onClick={func} rounded={rounded}
                    style={rounded ? { height: "fit-content" } : undefined} icon={icon} />
                break;
            case 'LoadingButton':
                elmToReturn = <LoadingButton sx={{ padding: 0, width: 25, height: 25, minWidth: 25, color: 'var(--nex-color-text-secondary)' }}
                    loading={status}
                    data-tooltip-id="general-compare-tooltip"
                    data-tooltip-content={tooltip_content}
                    onClick={func}>
                    <span style={{ width: 'inherit', height: 'inherit' }}>{icon}</span>
                </LoadingButton>
                break;
        }
        return elmToReturn;
    }, [marginVisibility, selectedFile, temp_param]);
    
    const CheckAdmin = CheckAdminPermissions({userRole: userContext.details.ruolo, 
        permissions: userContext.details.permissions, panelToCheck: 'contribuzione', where: 0});




    return <Fade in={selectedFile.length > 0}>
        <Stack direction='row' sx={selectedFile.length > 0 ? { display: 'flex' } : { display: 'none' }}
            style={{ backgroundColor: 'var(--nex-color-accent-soft)', padding: '2px 20px', borderRadius: 15, flexWrap: "wrap" }}
            alignItems='center'>
            <Stack direction='row'>
                {genIconButton('annulla selezione', 'IconButton', icon_close({ color: `var(--nex-color-text-primary)`}), () => MakeEmptySelection())}
                {genIconButton('salva i cambiamenti', 'IconButton', icon_save({ color: `var(--nex-color-text-primary)`}), () => SetParamOnBlock(temp_param))}
            </Stack>

            <Divider orientation='vertical' sx={{ height: 60, width: "1px" }} />

            {(!CheckAdmin || (CheckAdmin && buyerTarget)) && <React.Fragment><Stack direction='row' alignItems='center' gap={1}>
                {genIconButton('Cancella Contribuzione dai blocchi selezionati', 'IconButton',
                    <React.Fragment>{icon_saveMoney()}{icon_delete()}</React.Fragment>, () => DelContributionOnBlock(), null,
                    "md")}

                <FormControl sx={{ minWidth: 130, minHeight: 50 }}>
                    <InputLabel id="contribution-select-label">Contribuzione Focelda</InputLabel>
                    <Select
                        labelId="contribution-select-label"
                        label="Contribution"
                        value={temp_param.contribution}
                        onChange={e => setTemp_param(prev => {return {...prev, contribution: e.target.value}})}
                        sx={{ height: 45 }}
                    >
                        <MenuItem value="">
                            <em>None</em>
                        </MenuItem>
                        {contributionsList.map((data, index) => (
                            <MenuItem value={index}>{data.codRaggruppamento}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Stack>
            <Divider orientation='vertical' sx={{ height: 60, width: "1px" }} /></React.Fragment>}

            <Stack direction='row'>
                <Checkbox checked={marginVisibility} onChange={() => ChangeMARGVisibility()} color="secondary" sx={{ padding: 0 }} />
                <TextField
                    disabled={!marginVisibility}
                    label={<MDTypography variant='p'>Margine</MDTypography>}                    
                    value={temp_param.margin}
                    onChange={(e) => Temp_HandleChange(e, 'margin')}
                    id="outlined-start-adornment"
                    style={!marginVisibility ? {backgroundColor: `var(--nex-color-disabled-bg)`,
                    borderRadius: 9, opacity: 0.8} : {}}
                    sx={{ m: 1, width: '10ch', color: "var(--nex-color-text-primary)" }}
                    InputProps={{
                        startAdornment: <InputAdornment position="start">{icon_percent({ width: 20, height: 20})}</InputAdornment>,
                    }}
                />
            </Stack>

            <Divider orientation='vertical' sx={{ height: 60, width: "1px" }} />

            <Stack direction='row'>
                <Checkbox checked={ribassoVisibility} onChange={() => ChangeRIBVisibility()} color="secondary" sx={{ padding: 0 }} />
                <TextField
                    disabled={!ribassoVisibility}
                    label={<MDTypography variant='p'><span data-tooltip-id="general-compare-tooltip"
                        data-tooltip-content='Questo elemento ha funzionalità multiple'>{icon_multiFunction({ color: "var(--nex-color-text-primary)"})}</span>
                        Ribasso</MDTypography>}
                    id="outlined-start-adornment"
                    value={temp_param.ribasso}
                    onChange={(e) => Temp_HandleChange(e, 'ribasso')}
                    sx={{ m: 1, width: '15ch' }}
                    style={!ribassoVisibility ? {backgroundColor: `var(--nex-color-disabled-bg)`,
                    borderRadius: 9, opacity: 0.8} : {}}
                    InputProps={{
                        startAdornment: <Stack direction='row' sx={{ borderRight: '1px solid var(--nex-color-border)' }}>
                            <InputAdornment onClick={() => ChangeRibassoType__temp()} className='transition-all-css'
                            sx={{ cursor: 'pointer', width: '100%', height: '100%',
                                backgroundColor: `${!temp_param.ribasso_type ? 'var(--nex-color-accent)' : trasparent}`, p: 0.5, borderRadius: 1 }}
                            position="start">
                                {icon_percent({ width: 15, height: 15, color: `${!temp_param.ribasso_type ? 'var(--nex-color-accent-contrast)' : 'var(--nex-color-accent-ink)'}`})}</InputAdornment>
                            <InputAdornment onClick={() => ChangeRibassoType__temp()} className='transition-all-css'
                            sx={{ cursor: 'pointer', width: '100%', height: '100%',
                                backgroundColor: `${temp_param.ribasso_type ? 'var(--nex-color-accent)' : trasparent}`, p: 0.5, borderRadius: 1 }}
                            position="start">{icon_eurSymbol({ width: 15, height: 15, color: `${temp_param.ribasso_type ? 'var(--nex-color-accent-contrast)' : 'var(--nex-color-accent-ink)'}` })}</InputAdornment>
                        </Stack>,
                    }}
                />
            </Stack>

            <MDTypography component="p" style={{
                fontWeight: "normal", marginLeft: 'auto',
                fontSize: "0.7em", fontWeight: 400
            }}>
                elementi selezionati: {numFileSelected}</MDTypography>
        </Stack>
    </Fade>
}