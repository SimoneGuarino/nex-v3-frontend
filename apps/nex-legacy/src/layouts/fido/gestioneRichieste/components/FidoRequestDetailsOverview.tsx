import { isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import { Fragment, useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    FiActivity,
    FiChevronDown,
    FiClock,
    FiDollarSign,
    FiEdit2,
    FiFileText,
    FiMessageSquare,
    FiRefreshCw,
    FiSave,
    FiUser,
    FiUsers,
    FiVolume2,
    FiX,
} from "react-icons/fi";

import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { SidePanelShell } from "@nex/fd-ui";
import {
    SectionBlock,
    SectionContainer,
    SectionHeader,
    SectionKeyValue,
    SectionPill,
} from "components/UI/panels/customersPanel/components/sectionUi";
import { enqueueSnackbar } from "components/MessageBox";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { ConvertToItalianDate, SplitCammelCase } from "utils";
import { DivideName } from "utils/divideName";
import { updateFidoRequestProperty } from "../fetchData/updateFidoRequestProperty";
import { FidoRequestUserAvatar } from "./FidoRequestUserAvatar";
import {
    buildFidoOverviewDetailsCardModel,
    isDetailRecord,
    toDetailEntries,
} from "../utils/buildFidoOverviewDetailsCardModel";
import {
    FidoRequestDTO,
    FidoRequestEditingAction,
    AllowedFidoRequestStatus,
} from "../types/fidoRequestTypes";
import { UserState } from "types/UserContext";

interface FormatDetailValueOptions {
    indicator?: boolean;
    topLevel?: boolean;
}

interface FidoRequestDetailsOverviewProps {
    data: FidoRequestDTO[];
    setData: React.Dispatch<React.SetStateAction<FidoRequestDTO[]>>;
    abortController: React.MutableRefObject<AbortController | null>;
    rowSelected: number | null;
    setRowSelected: React.Dispatch<React.SetStateAction<number | null>>;
    statusBox: boolean;
    setStatusBox: React.Dispatch<React.SetStateAction<boolean>>;
    listOfRequestStatus: Record<AllowedFidoRequestStatus, string>;
    chronoPanelStatus: boolean;
    userContext: UserState | null;
    canManage: boolean;
    CheckLUGotTheST: (dataElement: FidoRequestDTO, user: UserState | null) => boolean;
    TaskAssignment: () => void;
    ChangeStatus: (statusID: AllowedFidoRequestStatus) => void;
    onClose?: () => void;
    lockChat: boolean;
    isActive: boolean;
    onActionLoad: boolean;
}

import ConvertClass from "classes/convert.ts";
const Convert = new ConvertClass();

// Le classi mantengono il significato cromatico storico senza dipendere dal vecchio tema globale.
const REQUEST_STATUS_CLASSES = [
    "nex-op-panel-subtle nex-op-secondary",
    "nex-op-panel-warning-bg nex-op-warning",
    "nex-op-panel-success-bg nex-op-panel-success-text",
    "nex-op-panel-danger-bg nex-op-danger",
];
const DETAIL_ICON_CLASSES = "h-5 w-5 nex-op-muted";
// Le sole eccezioni linguistiche correggono la label senza cambiare le chiavi ricevute dal backend.
const formatDetailLabel = (key: string) =>
    key === "SocietaCorrelate" ? "Società Correlate" : SplitCammelCase({ string: key });

export function FidoRequestDetailsOverview({
    data,
    setData,
    abortController,
    rowSelected,
    setRowSelected,
    statusBox,
    setStatusBox,
    listOfRequestStatus,
    chronoPanelStatus,
    userContext,
    canManage,
    CheckLUGotTheST,
    TaskAssignment,
    ChangeStatus,
    onClose,
    lockChat,
    isActive = true,
    onActionLoad,
}: FidoRequestDetailsOverviewProps) {
    const { openChat, createChatBlock } = useGeneralDataContext();
    const [expandHeader, setExpandHeader] = useState(true);
    const [scrollOverviewAnimStatus, setScrollOverviewAnimStatus] = useState(false);
    const [editMode, setEditMode] = useState<string | null>(null);
    const [editChanges, setEditChanges] = useState<Record<string, string>>({});
    const scrollableDivRef = useRef<HTMLDivElement | null>(null);
    const overviewVisible = Boolean(
        !chronoPanelStatus && !openChat && statusBox && rowSelected !== null
    );

    useEffect(() => {
        setEditMode(null);
        setEditChanges({});
    }, [rowSelected]);

    const HandleChangeFido = (value: string, field: string) => {
        const isValidInput = /^-?\d*,?\d*$/.test(value);
        setEditChanges((previous) => ({
            ...previous,
            [field]: isValidInput ? value : previous[field],
        }));
    };

    const DoActions = async (
        action: FidoRequestEditingAction,
        field: string,
        originalValue: unknown
    ) => {
        if (!canManage || !isFidoSessionCurrent(userContext) || rowSelected === null || !CheckLUGotTheST(data[rowSelected], userContext)) return;
        switch (action) {
            case "edit":
                setEditMode(field);
                break;
            case "save": {
                setEditMode(null);
                const editedValue = editChanges[field];
                if (editedValue && editedValue !== String(originalValue)) {
                    const normalizedValue = editedValue.replace(",", ".");
                    const parsedValue = Number(normalizedValue);
                    if (!/^\d+(?:\.\d+)?$/.test(normalizedValue) || !Number.isFinite(parsedValue) || parsedValue > Number.MAX_SAFE_INTEGER) {
                        enqueueSnackbar(`Il valore inserito per "${field}" non è un numero valido.`, { title: "Ops..", variant: "error" });
                        break;
                    }

                    await updateFidoRequestProperty({
                        userContext,
                        abortController,
                        elementSelected: data[rowSelected],
                        editChanges: { [field]: normalizedValue },
                        setFidoRequestList: setData,
                        rowSelected,
                        field,
                        previousValue: Number(originalValue),
                        parsedValue,
                    });
                }
                break;
            }
            case "reset":
                setEditChanges((previous) => ({ ...previous, [field]: String(originalValue) }));
                setEditMode(null);
                break;
            case "close":
                setEditMode(null);
                setEditChanges((previous) => {
                    const copy = { ...previous };
                    delete copy[field];
                    return copy;
                });
                break;
            default:
                break;
        }
    };

    // Mantiene i formati storici conosciuti e offre un fallback leggibile ai nuovi valori backend.
    const formatDetailValue = (
        key: string,
        value: unknown,
        options: FormatDetailValueOptions = {}
    ): string => {
        if (value === null || value === undefined || value === "") return "Non presente";
        if (typeof value === "boolean") return value ? "Sì" : "No";
        if (key === "DataRichiesta" && (typeof value === "string" || typeof value === "number")) {
            return new Date(value).toLocaleString("it-IT");
        }
        if (key === "Eta") return `${String(value)} anni`;
        if (key === "FatturatoPrevisto" && (typeof value === "string" || typeof value === "number")) {
            return Convert.euro(value).Data ?? "Non presente";
        }
        if (
            options.indicator &&
            key === "IncassoCrediti" &&
            (typeof value === "string" || typeof value === "number")
        ) {
            return Convert.euro(value).Data ?? "Non presente";
        }
        if (options.topLevel && typeof value === "number") {
            return Convert.euro(value).Data ?? "Non presente";
        }
        return String(value);
    };

    // Gli array backend possono contenere testi oppure oggetti e vengono mostrati senza ipotesi sul loro schema.
    const renderArrayValue = (parentKey: string, values: unknown[]) => {
        if (values.length === 0)
            return <p className="text-[11px] nex-op-muted">Non presente</p>;
        return (
            <FDBox variant="ghost" className="space-y-2">
                {values.map((item, index) => (
                    <FDBox
                        key={`${parentKey}-${index}`}
                        variant="ghost"
                        className="rounded-lg border nex-op-border p-2"
                    >
                        {isDetailRecord(item) ? (
                            <FDBox variant="ghost" className="space-y-2">
                                {renderRecordValue(parentKey, item)}
                            </FDBox>
                        ) : (
                            <SectionKeyValue k={`${index + 1}`} v={formatDetailValue(parentKey, item)} />
                        )}
                    </FDBox>
                ))}
            </FDBox>
        );
    };

    // Gli oggetti annidati restano dinamici: ogni coppia chiave-valore diventa una riga della card.
    const renderRecordValue = (parentKey: string, value: unknown) => {
        const entries = toDetailEntries(value).filter(({ key }) => key !== "_id");
        if (entries.length === 0)
            return <p className="text-[11px] nex-op-muted">Non presente</p>;
        return entries.map(({ key, value: nestedValue }) => {
            if (Array.isArray(nestedValue)) {
                if (nestedValue.length === 0) {
                    return (
                        <SectionKeyValue key={key} k={SplitCammelCase({ string: key }) ?? key} v="Non presente" />
                    );
                }
                return (
                    <FDBox key={key} variant="ghost" className="space-y-2">
                        <p className="text-[11px] nex-op-muted">
                            {SplitCammelCase({ string: key })}
                        </p>
                        {renderArrayValue(key, nestedValue)}
                    </FDBox>
                );
            }
            if (isDetailRecord(nestedValue)) {
                if (toDetailEntries(nestedValue).length === 0) {
                    return (
                        <SectionKeyValue key={key} k={SplitCammelCase({ string: key }) ?? key} v="Non presente" />
                    );
                }
                return (
                    <FDBox key={key} variant="ghost" className="space-y-2">
                        <p className="text-[11px] nex-op-muted">
                            {SplitCammelCase({ string: key })}
                        </p>
                        <FDBox
                            variant="ghost"
                            className="border-l nex-op-border pl-3"
                        >
                            {renderRecordValue(key, nestedValue)}
                        </FDBox>
                    </FDBox>
                );
            }
            return (
                <SectionKeyValue
                    key={key}
                    k={SplitCammelCase({ string: key }) ?? key}
                    v={formatDetailValue(key, nestedValue, { indicator: parentKey === "Indicatori" })}
                />
            );
        });
    };

    // La modifica del fido conserva gli stessi controlli, permessi e chiamata backend del layout precedente.
    const renderRequestedCredit = (value: unknown) => {
        if (rowSelected === null) return;
        const key = "FidoRichiesto";
        const canEdit = canManage && CheckLUGotTheST(data[rowSelected], userContext);
        return (
            <FDBox variant="ghost" className="space-y-2">
                <FDBox variant="ghost" className="flex items-center justify-between gap-3">
                    <p className="text-[11px] nex-op-muted">Fido richiesto</p>
                    {canEdit && (
                        <FDBox variant="ghost" className="flex items-center gap-1">
                            <FDIconButton
                                className="h-fit"
                                dataTooltipId="general-webapp-tooltip"
                                dataTooltipContent="Modifica il valore"
                                onClick={() => DoActions(editMode !== key ? "edit" : "save", key, value)}
                                icon={editMode !== key ? <FiEdit2 /> : <FiSave />}
                            />
                            {editMode === key && (
                                <FDIconButton
                                    className="h-fit"
                                    dataTooltipId="general-webapp-tooltip"
                                    dataTooltipContent="Chiudi la modifica"
                                    onClick={() => DoActions(editChanges[key] ? "reset" : "close", key, value)}
                                    icon={editChanges[key] ? <FiRefreshCw /> : <FiX />}
                                />
                            )}
                        </FDBox>
                    )}
                </FDBox>
                {editMode !== key ? (
                    <p className="text-lg font-semibold nex-op-info">
                        {formatDetailValue(key, value, { topLevel: true })}
                    </p>
                ) : (
                    <FDInput
                        fullWidth
                        label="Ammontare"
                        leftIcon={<FiDollarSign />}
                        placeholder={String(value)}
                        type="text"
                        value={editChanges[key] ?? ""}
                        onChange={(event) => HandleChangeFido(event.target.value, key)}
                    />
                )}
            </FDBox>
        );
    };

    // Le due card derivano direttamente da Dettagli e non richiedono modifiche quando il backend aggiunge proprietà.
    const renderDetailsCards = () => {
        if (rowSelected === null) return;
        const model = buildFidoOverviewDetailsCardModel(data[rowSelected]?.Dettagli);
        const scalarInformation = model.information.filter(
            ({ key, value }) =>
                key === "FidoRichiesto" || (!Array.isArray(value) && !isDetailRecord(value))
        );
        const structuredInformation = model.information.filter(
            ({ key, value }) => key !== "FidoRichiesto" && (Array.isArray(value) || isDetailRecord(value))
        );

        return (
            <Fragment>
                <SectionContainer className="shrink-0 overflow-hidden" dataTour="dettagli-card-indicatori">
                    <SectionHeader
                        showDot={false}
                        icon={<FiActivity className={DETAIL_ICON_CLASSES} />}
                        title="Indicatori"
                        description="Indicatori economici forniti dalla richiesta"
                    />
                    <FDBox variant="ghost" className="p-4">
                        <SectionBlock contentClassName="space-y-3">
                            {model.indicators.length > 0 ? (
                                model.indicators.map(({ key, value }) => (
                                    <FDBox
                                        key={key}
                                        variant="ghost"
                                        className="flex items-center justify-between gap-4"
                                    >
                                        <SectionPill tone="neutral">{SplitCammelCase({ string: key })}</SectionPill>
                                        <span className="text-right text-[11px] font-semibold nex-op-text">
                                            {formatDetailValue(key, value, { indicator: true })}
                                        </span>
                                    </FDBox>
                                ))
                            ) : (
                                <p className="text-[11px] nex-op-muted">
                                    Nessun indicatore disponibile
                                </p>
                            )}
                        </SectionBlock>
                    </FDBox>
                </SectionContainer>

                <SectionContainer
                    className="shrink-0 overflow-hidden"
                    dataTour="dettagli-card-informazioni"
                >
                    <SectionHeader
                        showDot={false}
                        icon={<FiFileText className={DETAIL_ICON_CLASSES} />}
                        title="Informazioni richiesta"
                        description="Dati aziendali e informazioni trasmesse dal richiedente"
                    />
                    <FDBox
                        variant="ghost"
                        className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3 p-4"
                    >
                        {structuredInformation.map(({ key, value }) => (
                            <SectionBlock key={key} title={formatDetailLabel(key)} contentClassName="space-y-2">
                                {Array.isArray(value)
                                    ? renderArrayValue(key, value)
                                    : renderRecordValue(key, value)}
                            </SectionBlock>
                        ))}
                        {scalarInformation.length > 0 && (
                            <SectionBlock title="Richiesta" contentClassName="space-y-3">
                                {scalarInformation.map(({ key, value }) =>
                                    key === "FidoRichiesto" ? (
                                        <Fragment key={key}>{renderRequestedCredit(value)}</Fragment>
                                    ) : (
                                        <SectionKeyValue
                                            key={key}
                                            k={SplitCammelCase({ string: key }) ?? key}
                                            v={formatDetailValue(key, value, { topLevel: true })}
                                        />
                                    )
                                )}
                            </SectionBlock>
                        )}
                        {model.information.length === 0 && (
                            <p className="text-[11px] nex-op-muted">
                                Nessuna informazione disponibile
                            </p>
                        )}
                    </FDBox>
                </SectionContainer>
            </Fragment>
        );
    };

    // La freccia inferiore sparisce quando il contenuto ha raggiunto il fondo.
    const checkScrollBarPosition = (nextPosition?: number) => {
        const scrollableDiv = scrollableDivRef.current;
        if (!scrollableDiv) return;
        const scrollTop = nextPosition ?? scrollableDiv.scrollTop;
        setScrollOverviewAnimStatus(
            scrollableDiv.scrollHeight - (scrollTop + scrollableDiv.clientHeight) <= 1
        );
    };

    useEffect(() => {
        if (!scrollableDivRef.current || rowSelected == null) return;
        scrollableDivRef.current.scrollTop = 0;
        checkScrollBarPosition(0);
    }, [rowSelected]);

    const CreateChat = async () => {
        if (!canManage || !isFidoSessionCurrent(userContext)) return;
        if (rowSelected == null) return;
        const row = data?.[rowSelected];
        if (!row) {
            enqueueSnackbar(
                "Sembra che ci sia stato un problema nella creazione della chat, per favore contatta l'assistenza.",
                { title: "Ops..", type: "error" }
            );
            return;
        }
        const userID = row.DettagliCommerciale?.ID;
        if (!userID) {
            enqueueSnackbar(
                "Sembra che ci sia stato un problema nella creazione della chat, per favore contatta l'assistenza.",
                { title: "Ops..", type: "error" }
            );
            return;
        }

        const [nome, cognome] = DivideName(row.DettagliCommerciale?.NomeCompleto ?? "");
        await createChatBlock({
            data: {
                idBlock: row._id,
                titleBlock: `Richiesta Fido ${row.Dettagli?.Azienda?.Nome ?? ""}`,
                userID,
                nome,
                cognome,
                path: "fido",
                disabilitato: false,
            },
            settings: { loadFromRemote: true, createRemoteBlock: true, loadState: true },
            openAfter: true,
            markViewedIfOther: true,
        });
        if (typeof onClose === "function") onClose();
        else {
            setStatusBox(false);
            setRowSelected(null);
        }
    };

    const genActionButton = () => {
        if (!canManage || !isFidoSessionCurrent(userContext) || rowSelected == null) return;
        switch (data[rowSelected]?.Stato) {
            case 0:
                return (
                    <FDButton asMotion={false} variant="solid" color="primary" onClick={TaskAssignment} loading={onActionLoad}>
                        Prendi in carico
                    </FDButton>
                );
            case 1:
                if (!CheckLUGotTheST(data[rowSelected], userContext)) return null;
                return (
                    <>
                        <FDButton
                            asMotion={false}
                            variant="outline"
                            color="warning"
                            onClick={() => ChangeStatus(0)}
                            loading={onActionLoad}
                        >
                            Re-imposta in attesa
                        </FDButton>
                        <FDButton
                            asMotion={false}
                            variant="soft"
                            color="primary"
                            onClick={() => ChangeStatus(2)}
                            loading={onActionLoad}
                            className="!ml-auto"
                        >
                            Accetta
                        </FDButton>
                        <FDButton
                            asMotion={false}
                            variant="outline"
                            color="error"
                            onClick={() => ChangeStatus(3)}
                            loading={onActionLoad}
                        >
                            Rifiuta
                        </FDButton>
                    </>
                );
            default:
                return null;
        }
    };

    const renderActionFooter = () => (
        <div
            className={`${scrollOverviewAnimStatus ? "shadow-none" : "nex-op-finance-top-shadow"} flex w-full gap-2 rounded-b-2xl border-t nex-op-border nex-op-panel-translucent p-4 transition-shadow`}
        >
            {genActionButton()}
        </div>
    );

    return (
        <AnimatePresence>
            {overviewVisible && (
                <>
                    {/* Il backdrop replica la superficie modale delle schede cliente e utente e intercetta il click esterno. */}
                    <motion.button
                        type="button"
                        aria-label="Chiudi dettagli della richiesta"
                        className="fixed inset-0 z-40 cursor-default nex-op-portfolio-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.16 } }}
                        exit={{ opacity: 0, transition: { duration: 0.16 } }}
                        onClick={onClose}
                    />

                    {/* Il mount condizionale fa partire la transizione `hidden -> visible` della SidePanelShell a ogni apertura. */}
                    <div
                        className="pointer-events-none fixed inset-0 z-40 flex justify-end"
                        role="dialog"
                        aria-modal="true"
                    >
                        <aside
                            data-tour="dettagli-richiesta"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => {
                                if (!isActive) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                }
                            }}
                            className="relative ml-auto h-full w-full max-w-xl pointer-events-auto lg:max-w-2xl"
                        >
                            {!isActive && <div aria-hidden="true" className="absolute inset-0 z-50 nex-op-finance-scrim-light" />}
                            <SidePanelShell
                                title="Dettagli della Richiesta"
                                onClose={onClose}
                                bodyScrollable={false}
                                className="relative"
                                headerActions={
                                    <FDBox variant="ghost" className="flex items-center gap-1">
                                        <span data-tour="dettagli-header-chat">
                                            <FDIconButton
                                                icon={<FiMessageSquare />}
                                                onClick={lockChat || !canManage ? undefined : CreateChat}
                                                disabled={lockChat || !canManage}
                                                dataTooltipId="general-fido-tooltip"
                                                dataTooltipContent="Chatta con il richiedente della richiesta"
                                            />
                                        </span>
                                        <FDIconButton
                                            ariaLabel={expandHeader ? "Nascondi riepilogo" : "Mostra riepilogo"}
                                            icon={
                                                <FiChevronDown
                                                    className={`${expandHeader ? "rotate-180" : "rotate-0"} transition-transform duration-200`}
                                                />
                                            }
                                            onClick={() => setExpandHeader((previous) => !previous)}
                                        />
                                    </FDBox>
                                }
                                footer={renderActionFooter()}
                            >
                                <FDBox
                                    variant="ghost"
                                    aria-disabled={!isActive}
                                    className={`${isActive ? "" : "pointer-events-none select-none opacity-60"} relative flex h-full min-h-0 flex-col`}
                                >
                                    {rowSelected !== null && (
                                        <Fragment>
                                            <FDBox
                                                variant="ghost"
                                                className={`${expandHeader ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"} grid flex-none transition-all duration-200`}
                                            >
                                                <FDBox variant="ghost" className="min-h-0 overflow-hidden">
                                                    <SectionContainer
                                                        className="flex flex-col justify-center gap-2 p-4"
                                                        dataTour="dettagli-header"
                                                    >
                                                        <FDBox variant="ghost" className="flex items-center gap-5">
                                                            <FDBox variant="ghost" className="flex items-center gap-2">
                                                                <FiVolume2 className="h-5 w-5" />
                                                                <p className="text-xs font-semibold">Status</p>
                                                            </FDBox>
                                                            <span
                                                                className={`${REQUEST_STATUS_CLASSES[data[rowSelected].Stato] ?? REQUEST_STATUS_CLASSES[0]} rounded-full px-3 py-1 text-xs font-semibold`}
                                                            >
                                                                {listOfRequestStatus[data[rowSelected].Stato]}
                                                            </span>
                                                        </FDBox>
                                                        <FDBox variant="ghost" className="flex items-center gap-5">
                                                            <FDBox variant="ghost" className="flex items-center gap-2">
                                                                <FiClock className="h-5 w-5" />
                                                                <p className="text-xs font-semibold">Data</p>
                                                            </FDBox>
                                                            <p className="text-[0.7rem] font-semibold">
                                                                {data[rowSelected].Dettagli?.DataRichiesta
                                                                    ? ConvertToItalianDate(data[rowSelected].Dettagli.DataRichiesta, {
                                                                        time: true,
                                                                    })
                                                                    : "Non presente"}
                                                            </p>
                                                        </FDBox>
                                                        <FDBox variant="ghost" className="flex items-center justify-between">
                                                            <FDBox variant="ghost" className="flex items-center gap-4">
                                                                <FDBox variant="ghost" className="flex items-center gap-2">
                                                                    <FiUsers className="h-5 w-5" />
                                                                    <p
                                                                        data-tooltip-id="general-fido-tooltip"
                                                                        data-tooltip-content="Amministrativo che ha preso in carico il fido"
                                                                        className="text-xs font-semibold"
                                                                    >
                                                                        Assegnato
                                                                    </p>
                                                                </FDBox>
                                                                <FidoRequestUserAvatar
                                                                    actor={data[rowSelected].DettagliUtenteTaskInCarico}
                                                                    sourceLabel="gestione richieste fido · assegnatario"
                                                                />
                                                            </FDBox>
                                                            <div
                                                                aria-hidden="true"
                                                                className="h-10 w-px nex-op-panel-subtle"
                                                            />
                                                            <FDBox variant="ghost" className="flex items-center gap-4">
                                                                <FDBox variant="ghost" className="flex items-center gap-2">
                                                                    <FiUser className="h-5 w-5" />
                                                                    <p
                                                                        data-tooltip-id="general-fido-tooltip"
                                                                        data-tooltip-content="Commerciale che ha richiesto il fido"
                                                                        className="text-xs font-semibold"
                                                                    >
                                                                        Richiesto
                                                                    </p>
                                                                </FDBox>
                                                                <FidoRequestUserAvatar
                                                                    actor={data[rowSelected].DettagliCommerciale}
                                                                    sourceLabel="gestione richieste fido · richiedente"
                                                                />
                                                            </FDBox>
                                                        </FDBox>
                                                    </SectionContainer>
                                                </FDBox>
                                            </FDBox>
                                            {/* Le due card restano leggibili e il contenitore scorre quando supera lo spazio disponibile. */}
                                            <FDBox
                                                variant="ghost"
                                                className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden pb-4 pt-4"
                                                ref={scrollableDivRef}
                                                onScroll={() => checkScrollBarPosition()}
                                                data-tour="dettagli-sections"
                                            >
                                                {renderDetailsCards()}
                                            </FDBox>
                                        </Fragment>
                                    )}
                                </FDBox>
                            </SidePanelShell>
                        </aside>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}
