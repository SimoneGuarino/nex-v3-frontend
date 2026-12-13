import React from 'react';

import { Button, Card, Divider, Fade, Grid, Stack } from '@mui/material';
import { icon_cart, icon_saveMoney } from 'config/icons';
import { NumberToEuro } from 'utils/numberToEuro';
import { Tag } from 'components/Tag/Tag';
import { statusList } from 'layouts/ordini/sbloccoOrdini/statusToColor';
import { MainTheme } from 'assets/settingsTheme';
import { useMaterialUIController } from 'context/index';
import MDTypography from 'components/MDTypography';
import { VscRequestChanges } from "react-icons/vsc";
import { useTour } from "tour/TourProvider";
import type { OrderTotals } from "../../utils/orderTotals";
import { FDButton } from '@nex/fd-ui';


const RequestChangesIcon = VscRequestChanges as React.FC<{ size?: number; className?: string }>;


interface CartBarProps {
    stato: 0 | 1 | 2;
    residuo: any;
    totali: OrderTotals;
    companyActived: any;
    companyList: string[];
    checkAdminDev: boolean;
    FBAlreadyInRequest: boolean;
    elementSelected: number;
    ifFromGroup: boolean;

    ChangeSendPanelStatus: () => void;
};
export const CartBar: React.FC<CartBarProps> = ({ stato, residuo, totali, companyList, companyActived, checkAdminDev,
    ifFromGroup, elementSelected, FBAlreadyInRequest, ChangeSendPanelStatus }) => {
    const [controller, dispatch] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;
    const { isOpen, index: tourIndex } = useTour();
    const lockInteractions =
        (isOpen && checkAdminDev && tourIndex === 17) ||
        (isOpen && !checkAdminDev && tourIndex === 13);



    return <Fade in={true} timeout={1500}><Grid item xs={12} md={12} lg={12} mb={1}>
        <Card sx={{ pl: 2, pr: 2, pt: 1, pb: 1 }} data-tour="sblocco-total">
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
            <Stack direction='row' gap={1} alignItems='center' justifyContent='space-between'
                sx={{ width: '100%', minHeight: 50, height: '100%', }}>
                <Stack direction='row' alignItems='center' gap={1}>
                    {!checkAdminDev && <React.Fragment><MDTypography variant='body2'>
                        FB Selezionati: {elementSelected}
                    </MDTypography>
                        <Divider orientation='vertical' sx={{ backgroundColor: '#000', height: 45 }} /></React.Fragment>}

                    <Stack direction='row' alignItems='center'>
                        {icon_saveMoney({ width: 35, height: 35 })}
                        <Stack alignItems='center'>
                            <MDTypography variant='body2' sx={{ fontSize: '0.7rem' }}>Fido Residuo {companyList[companyActived]}</MDTypography>
                            <MDTypography variant='h5'>{NumberToEuro({ convert: (Number(residuo) - totali.totaleNetto) })}</MDTypography>
                        </Stack>
                    </Stack>

                </Stack>


                <Stack direction='row' alignItems='center' gap={1}>
                    {icon_cart({ width: 35, height: 35 })}
                    <div className="flex flex-col">
                        <p className="text-sm font-thin">Ordine Totale</p>
                        <div className="flex gap-2 items-center">
                            {totali.totaleScontoIncondizionato !== 0 && (
                                <MDTypography variant='caption' sx={{ textDecoration: 'line-through', opacity: 0.65 }}>
                                    {NumberToEuro({ convert: totali.totaleLordo })}
                                </MDTypography>
                            )}
                            <p className="text-lg font-semibold" title="Totale Netto con eventuali sconti">{NumberToEuro({ convert: totali.totaleNetto })}</p>
                        </div>
                    </div>

                    {!ifFromGroup && <React.Fragment>
                        <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 45, }} />
                        {(stato === 0 || !stato) ?
                            !FBAlreadyInRequest ?
                                <FDButton color='primary' className="!py-3 !min-h-[36px]" icon={<RequestChangesIcon size={16} />} onClick={() => ChangeSendPanelStatus()} disabled={lockInteractions}>
                                    {checkAdminDev ? "Gestisci" : "Richiedi"} Sblocco
                                </FDButton>
                                : <Stack alignItems='center'>
                                    <MDTypography variant='body2' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>STATO</MDTypography>
                                    <Tag text="Richiesta già in Elaborazione." fontSize='0.8rem' />
                                </Stack>
                            : <Stack alignItems='center'>
                                <MDTypography variant='body2' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>STATO</MDTypography>
                                <Tag text={statusList[stato]} fontSize='0.8rem' />
                            </Stack>}
                    </React.Fragment>
                    }
                </Stack>

            </Stack>
        </Card>
    </Grid>
    </Fade>
};