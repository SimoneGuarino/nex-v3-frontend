import { FidoSessionGate } from "layouts/fido/shared/FidoSessionGate";
import type { FidoAuthority } from "authz/policies/fido";
import { isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import { useContext, useState, useMemo, useRef, useEffect, useCallback, FC } from "react";

//@internal components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";

import { VirtuosoGridVI } from "../components/VirtuosoGridVI";
import { useUserContext } from "context/UserContext";
import { getFidoRequestList } from "../fetchData/getFidoRequestList";
import { takeChargeOfFidoRequest } from "../fetchData/takeChargeOfFidoRequest";
import { updateFidoRequestStatus } from "../fetchData/updateFidoRequestStatus";
import { NoData } from "components/NoData/index";
import { Tooltip } from "react-tooltip";
import { FiltersBar } from "../components/FiltersBar";
import { Fade, Skeleton } from "@mui/material";
import { ChronologyPanel } from "../components/ChronologyPanel";
import { NotePanel } from "../components/NotePanel";
import { DivideName, Notifications } from "utils/index.js";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { enqueueSnackbar } from "components/MessageBox";
import { useSectionTour } from "tour/useSectionTour";
import { Role } from "tour/types";
// Il tipo condiviso documenta il profilo pubblico aggiunto dal servizio fido ai due attori.

import {
    AllowedFidoRequestStatus,
    ChronologyRecordDTO,
    FidoRequestDTO,
} from "../types/fidoRequestTypes";
import { useFidoRequestStatusList } from "layouts/fido/shared/hooks/useFidoRequestStatusList";
import { requireUserDetails } from "../utils/fidoUserGuards";

const FidoManagement: FC<{}> = () => <FidoSessionGate kind="queue">{(authority, key) => <FidoManagementScoped key={key} authority={authority} />}</FidoSessionGate>;

const FidoManagementScoped: FC<{authority: FidoAuthority}> = ({ authority }) => {
    const {
        createChatBlock,
        DeleteBlock,
        ActionOnBlock,
        CloseBlock,
        setOpenChat,
        setOverviewMessage,
    } = useGeneralDataContext();

    /*   const [userContext, setUserContext] = useContext<any>(UserContext); */
    const [userContext, setUserContext] = useUserContext();
    /*   const socketNTIF = useRef(null); */

    const fidoRequestStatusList = useFidoRequestStatusList();

    const [fidoRequestList, setFidoRequestList] = useState<FidoRequestDTO[]>([]);
    //indica qual'è box è stato selezionato inserendo nello stato l'index del elemento nell'array madre.
    const [rowSelected, setRowSelected] = useState<number | null>(null);
    const [itemInIspection, setItemInIspection] = useState<{
        e: FidoRequestDTO;
        statusID: AllowedFidoRequestStatus;
    } | null>(null);



    const [loadState, setLoadState] = useState<boolean>(true);
    const [loadActionState, setLoadActionState] = useState<boolean>(false);

    const [chronoPanelStatus, setChronoPanelStatus] = useState<boolean>(false);
    const [statusBox, setStatusBox] = useState(false);
    const ChangeChronoVisibility = () => setChronoPanelStatus(!chronoPanelStatus);

    const [commentsPanelStatus, setCommentsPanelStatus] = useState<boolean>(false);
    const ChangeCommentsVisibility = () => setCommentsPanelStatus(!commentsPanelStatus);
    const CommentsVisibilityOff = () => {
        setCommentsPanelStatus(false);
        setHandleComments(""); //resetta lo stato quando il pannello viene chiuso.
    };
    const [handleComments, setHandleComments] = useState<string>("");
    const ChangeComments = (e: string) => setHandleComments(e);

    const [itemChronoToView, setItemChronoToView] = useState<{
        chrono: Array<ChronologyRecordDTO> | null;
        date: string;
    } | null>(null);
    const ChangeItemChrono = (item: FidoRequestDTO) => {
        if (item?.Dettagli?.DataRichiesta) {
            setItemChronoToView({ chrono: item.cronologia ?? null, date: item.Dettagli.DataRichiesta });
        }
        ChangeChronoVisibility();
    };

    const CreateChat = async ({ item }: { item: FidoRequestDTO }) => {
        if (!authority.manage || !isFidoSessionCurrent(userContext)) return;
        if (!item) {
            enqueueSnackbar(
                "Sembra che ci sia stato un problema nella creazione della chat, perfavore contatta l'assistenza.",
                { title: "Ops..", type: "error" }
            );
            return;
        }

        const userID = item.DettagliCommerciale?.ID;
        if (!userID) {
            enqueueSnackbar(
                "Sembra che ci sia stato un problema nella creazione della chat, perfavore contatta l'assistenza.",
                { title: "Ops..", type: "error" }
            );
            return;
        }

        const [nome, cognome] = DivideName(item.DettagliCommerciale?.NomeCompleto ?? "");

        await createChatBlock({
            data: {
                idBlock: item._id,
                titleBlock: `Richiesta Fido ${item.Dettagli?.Azienda?.Nome ?? ""}`,
                userID,
                nome,
                cognome,
                disabilitato: true,
                path: "fido",
            },
            settings: { loadFromRemote: true, createRemoteBlock: true, loadState: true },
            openAfter: true, // apre la chat come facevi prima
            markViewedIfOther: true, // opzionale: marca letti se ci sono messaggi dell’altro
        });
    };

    /*const CreateChat = ({ item }: { item: any }) => {
          if (item) {
              setMessagesData((prevMessages: any) => {
                  const data__ = {
                      idBlock: item._id,
                      titleBlock: `Richiesta Fido ${item.Dettagli.Azienda.Nome}`,
                      userID: item.DettagliCommerciale.ID,
                      nome: DivideName(item.DettagliCommerciale.NomeCompleto)[0],
                      cognome: DivideName(item.DettagliCommerciale.NomeCompleto)[1],
                      disabilitato: true,
                      path: "fido",
                  };
                  const {messages} = CreateNewChatBlock({
                      data: data__,
                      settings: { loadFromRemote: true, createRemoteBlock: true, loadState: true },
                      messagesData_: prevMessages, // Passa l'ultima versione di messagesData
                  });
  
                  return messages?.length > 0 ? messages : prevMessages;
              });
  
              setOpenChat(true);
          } else {
              enqueueSnackbar("Sembra che ci sia stato un problema nella creazione della chat, perfavore contatta l'assistenza.", {
                  title: 'Ops..',
                  type: 'error',
              });
          };
      };*/

    const [overviewActive, setOverviewActive] = useState(true);
    const tour = useSectionTour({
        id: "nex_v2_gestioneRichiesteFido",
        version: "2.0.0",
        user: {
            id: userContext?.details?._id ?? "",
            role: (userContext?.details?.ruolo as Role) ?? "Tester",
        },
        keys: "gestioneRichiesteFido",
        actions: {
            4: () => {
                setStatusBox(false);
                setRowSelected(null);
            },
            5: () => {
                setChronoPanelStatus(false);
                setStatusBox(false);
                setRowSelected(null);
            },
            6: () => {
                setChronoPanelStatus(true);
                setStatusBox(false);
                setRowSelected(null);
            },
            7: () => {
                setChronoPanelStatus(false);
                if (fidoRequestList.length === 0) return;
                setRowSelected((prev) => (prev === null ? 0 : prev));
                setStatusBox(true);
                setOverviewActive(false);
            },
            8: () => {
                setStatusBox(true);
                if (fidoRequestList.length === 0) return;
                setRowSelected((prev) => (prev === null ? 0 : prev));
                setOpenChat(false);
                setOverviewActive(true);
            },
            9: () => {
                if (fidoRequestList.length === 0) return;
                const index = rowSelected ?? 0;
                const item = fidoRequestList[index];
                setStatusBox(false);
                setRowSelected(null);
                void CreateChat({ item });
            },
            10: () => {
                setOpenChat(false);
                setStatusBox(true);
                setRowSelected((prev) => (prev === null ? 0 : prev));
            },
            11: () => {
                setStatusBox(true);
                setRowSelected((prev) => (prev === null ? 0 : prev));
            },
            12: () => {
                setStatusBox(true);
                setRowSelected((prev) => (prev === null ? 0 : prev));
            },
            13: () => {
                setStatusBox(false);
                setRowSelected(null);
            },
        },
    });

    const lockCrono = tour.isOpen && tour.index === 4;
    const lockChatCard = tour.isOpen && tour.index === 9;
    const lockOverviewOpen = tour.isOpen && tour.index !== 7;
    const lockChronoPanel = tour.isOpen && tour.index === 6;

    // step in cui vuoi la modale aperta
    const OPEN_STEP = 7;

    // 2) helper: si può aprire solo allo step 7 quando il tour è aperto;
    //    se il tour non è aperto, si può aprire sempre
    const canOpenOverview = useCallback(() => {
        if (!tour?.isOpen) return true;
        return tour.index === OPEN_STEP;
    }, [tour?.isOpen, tour?.index]);

    // 3) apertura solo su azione utente (click sulla row / tasto apposito)
    const openOverview = useCallback(
        (idx?: number) => {
            if (!canOpenOverview()) return;
            if (typeof idx === "number") setRowSelected(idx);
            if (!statusBox) setStatusBox(true);
        },
        [canOpenOverview, statusBox]
    );

    const CLOSE_STEP = 10;

    const closeOverviewGuarded = () => {
        if (tour?.isOpen && tour.index < CLOSE_STEP) return; // blocca fino allo step 10
        setStatusBox(false);
        setRowSelected(null);
    };

    //

    // Abort il panding del fetch all server
    const abortController = useRef<AbortController | null>(null);
    const cancelRequest = () => {
        if (abortController.current) {
            abortController.current.abort();
        }
    };

    useEffect(() => {
        if (!requireUserDetails(userContext)) return;
        getFidoRequestList({
            userContext,
            abortController,
            setFidoRequestList,
            setLoadState,
        });
        // Pulisci l'abortController quando il componente si smonta
        return () => {
            cancelRequest();
        };
    }, []);

    const TakeRequest = useCallback((e: FidoRequestDTO) => {
            if (!authority.manage || !isFidoSessionCurrent(userContext) || !e || e.Stato !== 0 || loadActionState) return;
            takeChargeOfFidoRequest({
                userContext,
                abortController,
                elementSelected: e,
                reloadData: getFidoRequestList,
                setFidoRequestList,
                setLoadState: setLoadActionState,
                rowSelected,
                ActionOnBlock,
            });
        },
    [rowSelected, userContext, abortController, ActionOnBlock, authority.manage, loadActionState]);

    const ChangeStatusDB = (e: FidoRequestDTO, statusID: AllowedFidoRequestStatus) => {
        if (!authority.manage || !isFidoSessionCurrent(userContext) || !e || loadActionState) return;
        setItemInIspection((_) => {
            return { e: e, statusID: statusID };
        });
        ChangeCommentsVisibility();
    };

    const ChangeStatusRequest = () => {
        if (!authority.manage || !isFidoSessionCurrent(userContext) || loadActionState) return;
        if (itemInIspection) {
            if (!requireUserDetails(userContext) || !userContext.token) return;
            const currentUser = userContext.details;

            setLoadActionState(true);
            updateFidoRequestStatus({
                userContext: userContext,
                abortController: abortController,
                fidoRequestSelected: itemInIspection.e,
                newStatus: itemInIspection.statusID,
                comment: handleComments,
                setFidoRequestList: setFidoRequestList,
                rowSelected,
                setLoadState: setLoadActionState,
                closeCommentPanel: CommentsVisibilityOff,
                finalAction: async () => {
                    if (!isFidoSessionCurrent(userContext)) return;
                    //se stai per disimpegnare la richiesta modifica il blocco della chat
                    if (itemInIspection.statusID == 0) {
                        ActionOnBlock({ data: { idb: itemInIspection.e._id }, tp: 2 });
                        DeleteBlock({ idBlock: itemInIspection.e._id });
                    } else if ([2, 3].includes(itemInIspection.statusID)) {
                        //comunica la chiusa del blocco in tempo reale.
                        CloseBlock({ idBlock: itemInIspection.e._id, settings: { emit: true } });
                    }

                    if (itemInIspection.statusID == 2 || itemInIspection.statusID == 3) {
                        const recipientId = itemInIspection.e.DettagliCommerciale?.ID ?? itemInIspection.e.DettagliCommerciale?.Utente?._id;
                        if (!recipientId || !/^[a-f\d]{24}$/i.test(recipientId)) {
                            enqueueSnackbar("Stato salvato; destinatario della notifica non disponibile.", { type: "warning" });
                            return;
                        }

                        const body_: any = {
                            desc: `<p>Gentile utente, riguardo alla sua richiesta di <em>fido</em> per il cliente:
                            <strong>${itemInIspection.e.Dettagli?.Azienda?.Nome ?? ""}</strong>,
                            la informiamo che il fido da Lei richiesto è stato <strong><em>${itemInIspection.statusID == 2 ? "Approvato" : "Rifiutato"
                                }.</strong></em></p><p>${handleComments?.trim() !== "" ? "Per il seguente motivo: " : ""}</p>${handleComments}`,
                            modality: "Singola",
                            timerMode: false,
                            type: "Info",
                            user_from: currentUser.username,
                            user_from_details: { nome: "Sistema", fullName: "Sistema", system: true },
                            user_target: [],
                            users_ids_target: [recipientId],
                            usersTargetStatus: "Tutti",
                        };

                        await Notifications({ body: body_, userToken: userContext.token });
                    }
                }
            });


        }
    };

    const euroTotal = useMemo(() => {
        if (fidoRequestList && fidoRequestList.length > 0) {
            return fidoRequestList.reduce((currentValue: number, item) => {
                const fido = item.Dettagli?.FidoRichiesto || 0; // Usa 0 se FidoRichiesto non esiste o è undefined
                return currentValue + fido;
            }, 0);
        }
        return 0; // Valore predefinito se `fidoRequestList` è vuoto o nullo
    }, [fidoRequestList]);

    return (
        <DashboardLayout>
            <FiltersBar
                userContext={userContext}
                canIndicators={authority.indicators}
                setData={next => { setRowSelected(null); setStatusBox(false); CommentsVisibilityOff(); setFidoRequestList(next); }}
                setLoadState={setLoadState}
                totalNumber={fidoRequestList.length}
                euroTotal={euroTotal}
            />
            {!loadState ? (
                fidoRequestList.length > 0 ? (
                    <VirtuosoGridVI
                        canManage={authority.manage}
                        setData={setFidoRequestList}
                        abortController={abortController}
                        data={fidoRequestList}
                        ChangeItemChrono={ChangeItemChrono}
                        listOfRequestStatus={fidoRequestStatusList}
                        TakeRequest={TakeRequest}
                        ChangeStatusDB={ChangeStatusDB}
                        rowSelected={rowSelected}
                        setRowSelected={setRowSelected}
                        CreateChat={CreateChat}
                        chronoPanelStatus={chronoPanelStatus}
                        statusBox={statusBox}
                        setStatusBox={setStatusBox}
                        openOverview={openOverview}
                        closeOverview={closeOverviewGuarded}
                        lockCrono={lockCrono}
                        lockChatCard={lockChatCard}
                        lockOverviewOpen={lockOverviewOpen}
                        isActive={!tour.isOpen || overviewActive}
                        onActionLoad={loadActionState}
                    />
                ) : (
                    <NoData height={70} />
                )
            ) : (
                <Fade in={true} timeout={200}>
                    <Skeleton variant="rounded" sx={{ mt: 2 }} height="100%" />
                </Fade>
            )}
            {authority.manage && <NotePanel
                status={commentsPanelStatus}
                ChangePanelStatus={CommentsVisibilityOff}
                ChangeComments={ChangeComments}
                handleComments={handleComments}
                Send={ChangeStatusRequest}
                onSendLoad={loadActionState}
            />}
            {itemChronoToView && (
                <ChronologyPanel
                    status={chronoPanelStatus}
                    ChangeVisibility={ChangeChronoVisibility}
                    creationDate={itemChronoToView?.date}
                    dataList={itemChronoToView?.chrono}
                    isActive={!lockChronoPanel}
                />
            )}
            <Tooltip
                id="general-fido-tooltip"
                place="bottom"
                style={{
                    maxWidth: "15vw",
                    minWidth: 150,
                    fontSize: "0.87rem",
                    zIndex: 9999,
                    textAlign: "center",
                }}
            />

        </DashboardLayout>
    );
};

export default FidoManagement;
