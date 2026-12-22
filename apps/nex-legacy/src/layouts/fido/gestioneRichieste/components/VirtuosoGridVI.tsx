import { useMemo, Fragment } from "react";
//@Internal Packages
import "../styles/virtuosoGridVI.css";
import { FidoRequestDetailsOverview } from "./FidoRequestDetailsOverview";
import { useUserContext } from "context/UserContext";
//@External Packages
import { GroupedVirtuoso } from "react-virtuoso";
import styled from "@emotion/styled";
import { Stack } from "@mui/material";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { FidoRequestRow } from "./FidoRequestRow";

import MDTypography from "components/MDTypography";
import { AllowedFidoRequestStatus, FidoRequestDTO } from "../types/fidoRequestTypes";
import { UserState } from "types/UserContext";

const ItemContainer = styled.div`
  padding: 0.5rem;
  width: 100%;
  height: 116px;

  display: flex;
  flex: none;
  align-content: stretch;
  box-sizing: border-box;

  @media (max-width: 1024px) {
    height: 116px;
  }
`;

const ListContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
`;

/**
 * Check Login User Got The Selected Task
 */
function CheckLUGotTheST(dataElement: FidoRequestDTO, user: UserState | null): boolean {
    if (user === null || user.details === undefined) return false;
    const userID = user.details._id;
    return dataElement.DettagliUtenteTaskInCarico?.ID === userID && dataElement.Stato === 1;
}

interface VirtuosoGridVIProps {
    canManage: boolean;
    setData: React.Dispatch<React.SetStateAction<FidoRequestDTO[]>>;
    abortController: React.MutableRefObject<AbortController | null>;
    CreateChat: ({ item }: { item: FidoRequestDTO }) => Promise<void>;
    chronoPanelStatus: boolean;
    data: FidoRequestDTO[];
    listOfRequestStatus: Record<AllowedFidoRequestStatus, string>;
    TakeRequest: (e: FidoRequestDTO) => void;
    ChangeStatusDB: (e: FidoRequestDTO, statusID: AllowedFidoRequestStatus) => void;
    ChangeItemChrono: (item: FidoRequestDTO) => void;
    rowSelected: number | null;
    setRowSelected: React.Dispatch<React.SetStateAction<number | null>>;
    statusBox: boolean;
    setStatusBox: React.Dispatch<React.SetStateAction<boolean>>;
    openOverview: (idx?: number | undefined) => void;
    closeOverview: () => void;
    lockCrono: boolean;
    lockChatCard: boolean;
    lockOverviewOpen: boolean;
    isActive: boolean;
    onActionLoad: boolean;
}

export function VirtuosoGridVI({
    setData,
    abortController,
    CreateChat,
    chronoPanelStatus,
    data,
    listOfRequestStatus,
    canManage,
    TakeRequest,
    ChangeStatusDB,
    ChangeItemChrono,
    rowSelected,
    setRowSelected,
    statusBox,
    setStatusBox,
    openOverview,
    closeOverview,
    lockCrono,
    lockChatCard,
    lockOverviewOpen,
    isActive,
    onActionLoad,
}: VirtuosoGridVIProps) {

    /*   const [userContext] = useContext(UserContext); */
    const [userContext] = useUserContext();

    //Stato delle animazioni di scroll nel pannello laterale di Overview (Dettagli della richiesta)

    //const [statusBox, setStatusBox] = React.useState(false); //stato che indica se è aperto o meno il box Overview.

    //i nomi dei gruppi
    const { groups, groupCounts } = useMemo(() => {
        const stack: Record<string, number> = {};
        //i nomi dei gruppi
        const groups: string[] = []; // exmp: const groups = ['Ieri', 'Oggi'];
        //deve contenere la lunghezza degli array per definire quanti oggetti deve separare un gruppo dal'altro
        const groupCounts: number[] = []; // exmp: const groupCounts = [3, 3];

        //splitta e sistema i dati creando una proprietà con il numero effettivo di quanti
        //elementi ci sono all'interno dei dati con la stessa data, creando un oggetto composto:
        //{ "23/11/2023": 1, "27/11/2023": 3 }
        for (let i = 0; i < data.length; i++) {
            const e = data[i];
            const dateTime = e.Dettagli?.DataRichiesta; //format(parseISO(e.Dettagli.DataRichiesta), 'dd/MM/yyyy', { locale: it })
            // Salta le richieste senza data valida, invece di raggrupparle sotto una chiave sbagliata.
            if (!dateTime) continue;
            if (stack[dateTime]) {
                stack[dateTime]++;
            } else {
                stack[dateTime] = 1;
            }
        }

        //Separa effettivamente il count degli elementi con il nome delle date in due array
        //differenti in base alla necessità richiesta da @GroupedVirtuoso.
        for (const key in stack) {
            const e = stack[key];

            // Elabora la data facendo la differenza tra la data di attuale e la data inserita in key.
            const oggi = new Date();
            oggi.setHours(0, 0, 0, 0); // Azzerare le ore, i minuti, i secondi e i millisecondi per confrontare solo le date.
            const dateToValutate = new Date(key);
            dateToValutate.setHours(0, 0, 0, 0);
            const differenzaGiorni = Math.floor(
                (oggi.getTime() - dateToValutate.getTime()) / (24 * 60 * 60 * 1000)
            );

            let dataNameToInsert;

            //gestisci il caso e associalo alla variabile let dataNameToInsert.
            switch (differenzaGiorni) {
                case -1:
                case 0:
                    dataNameToInsert = "Oggi";
                    break;
                case 1:
                    dataNameToInsert = "Ieri";
                    break;
                case 2:
                    dataNameToInsert = "L'altro ieri";
                    break;
                default:
                    dataNameToInsert = format(parseISO(key), "dd/MM/yyyy", { locale: it });
                    break;
            }
            const checkIfDateAlreadyExist = groups.findIndex((e) => e === dataNameToInsert);
            if (checkIfDateAlreadyExist === -1) {
                //inserisci i risultati nei due array.
                groups.push(dataNameToInsert);
                groupCounts.push(e);
            } else {
                groupCounts[checkIfDateAlreadyExist]++;
            }
        }

        return { groups, groupCounts };
    }, [data]);

    /**
     * function focused on task assignment
     */
    function TaskAssignment() {
        if (!canManage || rowSelected === null || userContext === null || userContext.details === undefined) return;
        TakeRequest(data[rowSelected]);
    }

    function ChangeStatus(statusID: AllowedFidoRequestStatus) {
        if (!canManage || statusID === 1) return; // "in lavorazione" per ora non consentito
        if (rowSelected === null) return;
        ChangeStatusDB(data[rowSelected], statusID);
    }

    return (
        <Fragment>
            <Stack direction="row" height="calc(100vh - 150px)" width="100%" translate="no">
                <GroupedVirtuoso
                    style={{ width: "inherit" }}
                    /*    totalCount={data.length} */
                    components={{
                        Item: ItemContainer,
                        List: ListContainer,
                    }}
                    itemContent={(index) => (
                        <FidoRequestRow
                            index={index}
                            elm={data[index]}
                            rowSelected={rowSelected}
                            listOfRequestStatus={listOfRequestStatus}
                            ChangeItemChrono={ChangeItemChrono}
                            canManage={canManage}
                            CreateChat={CreateChat}
                            openOverview={openOverview}
                            lockCrono={lockCrono}
                            lockChatCard={lockChatCard}
                            lockOverviewOpen={lockOverviewOpen}
                        />
                    )}
                    groupCounts={groupCounts}
                    groupContent={(index) => (
                        <MDTypography
                            style={{
                                fontSize: "1.5em",
                                fontWeight: 600,
                                padding: "0.5rem 0.5rem 0",
                                width: "100%",
                                background: 'var(--nex-color-bg-app)',
                                borderBottomRightRadius: 20,
                                backdropFilter: "blur(10px)",
                            }}
                        >
                            {groups[index]}
                        </MDTypography>
                    )}
                />
            </Stack>
            <FidoRequestDetailsOverview
                data={data}
                setData={setData}
                abortController={abortController}
                rowSelected={rowSelected}
                setRowSelected={setRowSelected}
                statusBox={statusBox}
                setStatusBox={setStatusBox}
                listOfRequestStatus={listOfRequestStatus}
                userContext={userContext}
                canManage={canManage}
                CheckLUGotTheST={CheckLUGotTheST}
                TaskAssignment={TaskAssignment}
                ChangeStatus={ChangeStatus}
                chronoPanelStatus={chronoPanelStatus}
                onClose={closeOverview}
                lockChat={lockChatCard}
                isActive={isActive}
                onActionLoad={onActionLoad}
            />
        </Fragment>
    );
}
