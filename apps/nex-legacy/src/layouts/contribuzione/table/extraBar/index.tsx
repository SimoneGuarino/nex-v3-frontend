import { Card, Divider, Fade, FormControlLabel, FormGroup, 
    IconButton, Stack, Switch, Typography } from '@mui/material';
import { icon_Shuffle, icon_TrendingDown, icon_TrendingUp, icon_megaphone, 
    icon_quantity, icon_reportProblem } from '../../../../config/icons';
import React from 'react';
import { TagWarehouses } from './tag';
import { ContributionOnBar } from './components/contribution_comp';
import { Tag } from 'components/Tag/Tag';
import { FDButton } from '@nex/fd-ui';




interface ExtraBarProps {
    totalOfData: number;
    ChangeAllCheckedState: (e: Boolean) => void;
    selecteAllFilter: boolean;
    ChangeStatusTagP: () => void;
    warehouses_selected: string[];
    sortFiltersIndex: number;
    sortFilterList: Array<string>;
    SwapSortData: () => void;
    promoIndexToText: Array<string>;
    promoFilterIndex: number;
    PromoFilter: () => void;

    contribution_selected: object;
    ChangeStatusContributionP: () => void;
    contribution_company_selected: string[];
    contributionsList: any;
    generalBudgetScope: boolean;
    canSelectBudgetBuyer: boolean;
    buyerSelected: boolean;
    budgetCount: number;
    budgetProductsLoading: boolean;
    budgetStatus: string;
}


function ChooseSortIcon(index: number) {
    let ret;
    switch (index) {
        case 1:
            ret = icon_TrendingUp();
            break;
        case 2:
            ret = icon_TrendingDown();
            break;
        case 0:
            ret = icon_Shuffle();
            break;
    };
    return ret;
}

const promoIndexToText = ['Misti (in Promo e Non)', 'in Promo', 'non in Promo']

export const ExtraBar: React.FC<ExtraBarProps> = ({ totalOfData, ChangeAllCheckedState, selecteAllFilter,
ChangeStatusTagP, warehouses_selected, sortFiltersIndex, sortFilterList, SwapSortData, promoFilterIndex, 
PromoFilter, ChangeStatusContributionP, contribution_selected, contribution_company_selected, contributionsList,
generalBudgetScope, canSelectBudgetBuyer, buyerSelected, budgetCount, budgetProductsLoading, budgetStatus}) => {



    return <Fade in={true}><Card>
        <Stack direction='row'
            style={{ padding: '2px 15px', borderRadius: 15 }}
            justifyContent='flex-start' alignItems='center'>
            <FormGroup>
                <FormControlLabel control={<Switch checked={selecteAllFilter} onChange={(e) => ChangeAllCheckedState(e.target.checked)}/>} label="Seleziona Tutti" />
            </FormGroup>
            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />

            <Stack direction='row' gap={0.5}>
                    <IconButton sx={{ backgroundColor: `${sortFiltersIndex == 1 ? "var(--nex-color-success-soft)"
                        : sortFiltersIndex == 2 && "var(--nex-color-danger-soft)"
                    }`, width: 43}} onClick={() => SwapSortData()}
                        data-tooltip-id="general-compare-tooltip"
                        data-tooltip-content={`Solo elementi Margine ${sortFilterList[sortFiltersIndex]}`}>
                        {ChooseSortIcon(sortFiltersIndex)}
                    </IconButton>

                    <IconButton sx={{ backgroundColor: `${promoFilterIndex == 1 ? "var(--nex-color-success-soft)"
                        : promoFilterIndex == 2 && "var(--nex-color-danger-soft)"
                    }`, borderRadius: 4}} onClick={() => PromoFilter()}
                        data-tooltip-id="general-compare-tooltip"
                        data-tooltip-content={`Solo prodotti ${promoIndexToText[promoFilterIndex]}`}>
                        {icon_megaphone()} <span style={{fontSize: '1rem', fontWeight: 'bold',
                        height: '100%', alignContent: 'center'}}>{promoFilterIndex == 1 ? "+" : promoFilterIndex == 2 && "-"}</span>
                    </IconButton>
            </Stack>

            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />
            <TagWarehouses ChangeStatusTagP={ChangeStatusTagP} warehouses_selected={warehouses_selected}/>

            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />
            {canSelectBudgetBuyer && !buyerSelected ?
                <FDButton asMotion={false} type="button" size="xs" variant="soft" onClick={ChangeStatusContributionP}>
                    Seleziona buyer{budgetStatus === "error" ? ' (budget non disponibili)' : budgetCount > 0 ? ` (${budgetCount} budget)` : ''}
                </FDButton> :
                generalBudgetScope && !canSelectBudgetBuyer ?
                    <Tag text={`Consultazione generale${budgetStatus === "error" ? ' · budget non disponibili' : budgetCount > 0 ? ` · ${budgetCount} budget` : ''}`} /> :
                    budgetProductsLoading || budgetStatus === "loading" ? <Tag text="Caricamento prodotti e budget" /> :
                    budgetStatus === "error" ? <Tag text="Budget non disponibili: riprova" /> :
                        (contributionsList && contributionsList.length > 0) ?
                            <ContributionOnBar ChangeStatusPanel={ChangeStatusContributionP}
                                contribution_selected={contribution_selected} contribution_company_selected={contribution_company_selected} /> :
                            <Tag text={buyerSelected ? "Il buyer selezionato non ha contribuzioni" : "L'utente non ha contribuzioni"}
                                icon={icon_reportProblem({ width: 20, height: 20, color: "var(--nex-color-info)"})}/>}

            <Stack direction='row' sx={{ backgroundColor: "var(--nex-color-info-soft)", color: "var(--nex-color-info)", p: 1, borderRadius: 2 }} alignItems='center' gap={0.5} ml='auto'>
                {icon_quantity({ color: "var(--nex-color-info)" })}
                <Typography sx={{ fontSize: '0.76rem', fontWeight: 'bold'}}
                    data-tooltip-id='general-compare-tooltip' data-tooltip-content='Totale degli elementi'>
                    {totalOfData}</Typography>
            </Stack>
        </Stack></Card>
    </Fade>
}