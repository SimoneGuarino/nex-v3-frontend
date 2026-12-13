import { Tooltip } from "@mui/material";

import { Tag } from "components/Tag/Tag";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { MainTheme } from "assets/settingsTheme";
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
    CreateChat,
    openOverview,
    lockCrono,
    lockChatCard,
    lockOverviewOpen,
}: FidoRequestRowProps) {
    const [controller] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;

    if (elm.Dettagli === undefined) {
        console.error("Sembra che elm.Dettagli in rowStyled sia undefined.");
        return null;
    }

    const isSelected = rowSelected === index;
    const status = elm.Stato;
    const statusStyle = generateFidoRequestStatusColor(status, darkMode);
    const borderLeft = "border-l border-neutral-300/70 dark:border-white/10 pl-4";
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
            className="flex w-full flex-row items-center gap-2 overflow-x-auto overflow-y-hidden p-2 text-slate-700 transition-colors !justify-start cursor-pointer active:bg-neutral-200 bg-white hover:bg-neutral-200 dark:bg-transparent dark:border dark:border-white/10 dark:text-neutral-100 dark:hover:bg-white/5 data-[selected=true]:bg-neutral-100 data-[selected=true]:hover:bg-neutral-100 dark:data-[selected=true]:ring-blue-400/20"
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
                        color: darkMode ? palette.grey[400] : palette.grey[700],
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
                <p className="text-base font-semibold text-slate-700 dark:text-neutral-100">
                    {elm.DettagliCommerciale?.NomeCompleto}
                </p>
            </div>

            <div
                className={`flex h-full min-w-[500px] flex-[26.6] flex-row items-center justify-center gap-2 ${borderLeft}`}
            >
                <div className="flex min-w-[250px] flex-col items-start justify-center">
                    <p className="text-[0.7rem] font-light">Ragione Sociale</p>
                    <p className="text-left text-base font-semibold text-slate-700 dark:text-neutral-100">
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
                <p className="text-xl font-semibold text-slate-700 dark:text-neutral-100">
                    {Convert.euro(elm.Dettagli.FidoRichiesto).Data}
                </p>
            </div>

            <div
                className={`mr-2 flex h-full min-w-[100px] items-center justify-center gap-2 ${borderLeft}`}
            >
                <Tooltip title="Valutazione Rating">
                    <span className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-neutral-200 px-3 font-semibold text-slate-700 dark:bg-neutral-800 dark:text-neutral-300">
                        {elm.VotoRaiting}
                    </span>
                </Tooltip>

                {[2, 3].includes(elm.Stato) && elm.messageExist && (
                    <FDIconButton
                        icon={icon_forum({
                            color: darkMode ? palette.grey[400] : palette.grey[700],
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
