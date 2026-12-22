import { Tooltip } from "@mui/material";

import { Tag } from "components/Tag/Tag";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";

import { useMaterialUIController } from "context/index";
import { icon_chrono, icon_forum } from "config/icons";
import { ConvertToItalianDate } from "utils/italianDate";
import { FidoRequestDTO, AllowedFidoRequestStatus } from "../types/fidoRequestTypes";
import { generateFidoRequestStatusColor } from "layouts/fido/shared/generateFidoRequestStatusColor";

import ConvertClass from "classes/convert.ts";
const Convert = new ConvertClass();

/**
 * Riga della richiesta fido. La struttura visiva replica quella usata nella
 * gestione dello sblocco ordini, mantenendo inalterate tutte le azioni.
 */

interface FidoRequestRowProps {
    index: number;
    elm: FidoRequestDTO;
    rowSelected: number | null;
    listOfRequestStatus: Record<AllowedFidoRequestStatus, string>;
    ChangeItemChrono: (item: FidoRequestDTO) => void;
    canManage: boolean;
    CreateChat: ({ item }: { item: FidoRequestDTO }) => Promise<void>;
    openOverview: (idx?: number | undefined) => void;
    lockCrono: boolean;
    lockChatCard: boolean;
    lockOverviewOpen: boolean;
}

export function FidoRequestRow({
    index,
    elm,
    rowSelected,
    listOfRequestStatus,
    ChangeItemChrono,
    canManage,
    CreateChat,
    openOverview,
    lockCrono,
    lockChatCard,
    lockOverviewOpen,
}: FidoRequestRowProps) {
    const [controller] = useMaterialUIController();
    const { darkMode } = controller;

    if (elm.Dettagli === undefined) {
        console.error("Sembra che elm.Dettagli in rowStyled sia undefined.");
        return null;
    }

    const isSelected = rowSelected === index;
    const status = elm.Stato;
    const statusStyle = generateFidoRequestStatusColor(status, darkMode);
    const borderLeft = "border-l nex-op-border pl-4";
    const customerCode = elm.Dettagli.Azienda?.codiceCliente;
    const iotCode = elm.Dettagli.Azienda?.coidceClienteIOT;

    return (
        <FDBox
            variant="gradient"
            asMotion={false}
            radius="2xl"
            onClick={() => {
                if (!lockOverviewOpen) openOverview(index);
            }}
            data-tour="gest-card"
            data-selected={isSelected}
            className="flex w-full flex-row items-center gap-2 overflow-x-auto overflow-y-hidden p-2 nex-op-text transition-colors !justify-start cursor-pointer nex-op-finance-row dark:border"
        >
            <div className="flex h-full min-w-[125px] flex-col items-center justify-center gap-2">
                <Tag
                    text={listOfRequestStatus[status]}
                    fontSize="0.7rem"
                    color={statusStyle.backgroundColor}
                    textColor={statusStyle.color}
                />

                <FDIconButton
                    icon={icon_chrono({
                        color: 'var(--nex-color-text-secondary)',
                        width: 25,
                        height: 25,
                    })}
                    variant="general"
                    size="small"
                    disabled={lockCrono}
                    onClick={(event) => {
                        event.stopPropagation();
                        ChangeItemChrono(elm);
                    }}
                    ariaLabel="Apri la cronologia dei cambi di stato"
                    dataTour="crono-change-status"
                    dataTooltipId="general-fido-tooltip"
                    dataTooltipContent="Cronologia cambiamento di stati"
                />
            </div>

            <div className={`flex h-full w-[300px] flex-col items-center justify-center ${borderLeft}`}>
                <p className="text-[0.7rem] font-light">Richiesta Effettuata:</p>
                <p className="text-[0.7rem] font-light text-center">
                    {ConvertToItalianDate(elm.Dettagli.DataRichiesta, { time: true })}
                </p>
                <p className="text-base font-semibold nex-op-text">
                    {elm.DettagliCommerciale?.NomeCompleto}
                </p>
            </div>

            <div
                className={`flex h-full min-w-[500px] flex-[26.6] flex-row items-center justify-center gap-2 ${borderLeft}`}
            >
                <div className="flex min-w-[250px] flex-col items-start justify-center">
                    <p className="text-[0.7rem] font-light">Ragione Sociale</p>
                    <p className="text-left text-base font-semibold nex-op-text">
                        {elm.Dettagli.Azienda?.Nome}
                    </p>
                </div>

                <div className="text-[0.7rem] font-light">
                    {customerCode && (
                        <div className="flex flex-row items-center gap-1">
                            <p>Codice Focelda</p>
                            <p>{customerCode}</p>
                        </div>
                    )}
                    {iotCode && (
                        <div className="flex flex-row items-center gap-1">
                            <p>Codice IOT</p>
                            <p>{iotCode}</p>
                        </div>
                    )}
                </div>
            </div>

            <div
                className={`flex h-full min-w-[210px] flex-[26.6] flex-col items-start justify-center ${borderLeft}`}
            >
                <p className="text-[0.7rem] font-light">Fido Richiesto</p>
                <p className="text-xl font-semibold nex-op-text">
                    {Convert.euro(elm.Dettagli.FidoRichiesto).Data}
                </p>
            </div>

            <div
                className={`mr-2 flex h-full min-w-[100px] items-center justify-center gap-2 ${borderLeft}`}
            >
                <Tooltip title="Valutazione Rating">
                    <span className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full nex-op-panel-subtle px-3 font-semibold nex-op-text">
                        {elm.VotoRaiting}
                    </span>
                </Tooltip>

                {canManage && [2, 3].includes(elm.Stato) && elm.messageExist && (
                    <FDIconButton
                        icon={icon_forum({
                            color: 'var(--nex-color-text-secondary)',
                            width: 25,
                            height: 25,
                        })}
                        variant="general"
                        size="medium"
                        disabled={lockChatCard}
                        onClick={(event) => {
                            event.stopPropagation();
                            CreateChat({ item: elm });
                        }}
                        ariaLabel="Apri la chat della richiesta"
                        dataTooltipId="general-fido-tooltip"
                        dataTooltipContent="Vedi la chat avvenuta per la richiesta"
                    />
                )}
            </div>
        </FDBox>
    );
}
