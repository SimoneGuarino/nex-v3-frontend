import { Backdrop, Card, Divider, IconButton, Stack } from "@mui/material";
import { MainTheme } from "assets/settingsTheme";
import MDTypography from "components/MDTypography";
import { Tag } from "components/Tag/Tag";
import { icon_ArrowRight, icon_close, icon_info } from "config/icons";
import { useMaterialUIController } from "context/index";
import { ConvertToItalianDate } from "utils/italianDate";
import { NumberToEuro } from "utils/numberToEuro";
import { StringToHTML } from "utils/stringToHTML";
import { AllowedFidoRequestStatus, ChronologyRecordDTO } from "../types/fidoRequestTypes";
import { generateFidoRequestStatusColor } from "layouts/fido/shared/generateFidoRequestStatusColor";
import { useFidoRequestStatusList } from "layouts/fido/shared/hooks/useFidoRequestStatusList";

interface ChronologyRecordProps {
    index: number;
    details: ChronologyRecordDTO;
    status: AllowedFidoRequestStatus;
    status_prev?: AllowedFidoRequestStatus;
}
const ChronologyRecord: React.FC<ChronologyRecordProps> = ({
    details,
    index,
    status,
    status_prev,
}) => {
    const [controller, dispatch] = useMaterialUIController();
    const { darkMode } = controller;
    const palette = MainTheme().palette;
    const listOfRequestStatus = useFidoRequestStatusList();

    const statusIsChanged = status_prev !== undefined && status !== status_prev;

    return (
        <Card
            key={index}
            sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}` }}
        >
            <Stack p={2}>
                {statusIsChanged ? (
                    <>
                        <MDTypography fontWeight="light" fontSize="0.8rem" sx={{ mb: 1 }}>
                            Lo stato della richiesta è cambiata
                        </MDTypography>
                        <Stack direction="row" alignItems="center">
                            <Tag
                                text={listOfRequestStatus[status_prev]}
                                fontSize={"1rem"}
                                textColor={generateFidoRequestStatusColor(status_prev, darkMode).color}
                                color={generateFidoRequestStatusColor(status_prev, darkMode).backgroundColor}
                            />
                            {icon_ArrowRight({ m: "0px 20px" })}
                            <Tag
                                text={listOfRequestStatus[status]}
                                fontSize={"1rem"}
                                textColor={generateFidoRequestStatusColor(status, darkMode).color}
                                color={generateFidoRequestStatusColor(status, darkMode).backgroundColor}
                            />
                        </Stack>
                    </>
                ) : (
                    <Tag text={listOfRequestStatus[status]} fontSize={"1rem"} />
                )}

                {details.fido && (
                    <>
                        <Divider
                            sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }}
                        />
                        <MDTypography fontWeight="light" fontSize="0.8rem" sx={{ mb: 1 }}>
                            Fido richiesto variato
                        </MDTypography>
                        <Stack direction="row" alignItems="center">
                            <Tag
                                text={NumberToEuro({ convert: details.fido?.valore })}
                                fontSize={"1rem"}
                                color={`${darkMode ? palette.grey[600] : palette.grey[200]}`}
                            />
                            {icon_ArrowRight({ m: "0px 20px" })}
                            <Tag
                                text={NumberToEuro({ convert: details.fido?.variazione })}
                                fontSize={"1rem"}
                                color={`${darkMode ? palette.grey[600] : palette.grey[200]}`}
                            />
                        </Stack>
                    </>
                )}
                <Divider sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />
                <Stack mt={2} gap={2}>
                    <Stack>
                        <MDTypography variant="body2" fontWeight="light" fontSize="0.8rem">
                            Cambiamento fatto da:
                        </MDTypography>
                        <MDTypography variant="body1">{details.amministrativo.username}</MDTypography>
                    </Stack>

                    {details.commento && (
                        <Stack>
                            <MDTypography variant="body2" fontWeight="light" fontSize="0.8rem">
                                Commento lasciato dall'utente:
                            </MDTypography>
                            <p
                                style={{ fontSize: "0.9rem", fontWeight: "300", maxHeight: 200, overflow: "auto" }}
                                dangerouslySetInnerHTML={{ __html: StringToHTML({ string: details.commento }) }}
                            ></p>
                        </Stack>
                    )}

                    <MDTypography variant="body2" fontSize="0.8rem" sx={{ ml: "auto" }}>
                        {new Date(details.data).toLocaleString("it-IT")}
                    </MDTypography>
                </Stack>
            </Stack>
        </Card>
    );
};

interface ChronoPanelProps {
    dataList: Array<ChronologyRecordDTO> | null;
    creationDate: string;
    status: boolean;
    ChangeVisibility: () => void;
    isActive?: boolean;
}
export const ChronologyPanel: React.FC<ChronoPanelProps> = ({
    dataList,
    creationDate,
    status,
    ChangeVisibility,
    isActive = true,
}) => {
    const disabled = !isActive;
    const palette = MainTheme().palette;

    return (
        <Backdrop open={status} sx={{ color: "#fff", zIndex: (theme: any) => theme.zIndex.drawer + 1 }}>
            {status && (
                <Card
                    sx={{
                        width: "40%",
                        maxHeight: 800,
                        minHeight: 300,
                        minWidth: 450,
                        borderRadius: 5,
                        transition: "all 200ms ease-in",
                        p: 2,
                        display: "flex",
                        flexDirection: "column",
                        pointerEvents: disabled ? "none" : "auto",
                        userSelect: disabled ? "none" : "auto",
                        opacity: disabled ? 0.98 : 1,
                    }}
                    style={{ maxHeight: "100vh" }}
                    data-tour="crono-change-status-2"
                    aria-disabled={disabled}
                >
                    <Stack direction="row" pl={1}>
                        <Stack direction="row" alignItems="center" gap={1}>
                            {icon_info()}
                            <MDTypography variant="h4">Cronologia Stati Precedenti</MDTypography>
                        </Stack>

                        <IconButton
                            sx={{
                                ml: "auto",
                                backgroundColor: "var(--nex-color-danger)",
                                "&:hover": { backgroundColor: "var(--nex-color-danger)", filter: "brightness(.9)" },
                            }}
                            onClick={disabled ? undefined : () => ChangeVisibility()}
                            tabIndex={disabled ? -1 : 0}
                            aria-disabled={disabled}
                        >
                            {icon_close({ color: "var(--nex-color-danger-contrast)" })}
                        </IconButton>
                    </Stack>
                    <MDTypography sx={{ pl: 1.5 }} variant="body2">
                        La richiesta è stata creata: {ConvertToItalianDate(creationDate, { time: true })}
                    </MDTypography>

                    <Divider sx={{ width: "100%", backgroundColor: "#ccc" }} />
                    <Stack gap={2} sx={{ height: "100%", p: 1, overflow: "auto", maxHeight: 800 }}>
                        {dataList ? (
                            dataList.length > 0 ? (
                                (dataList || []).sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()).map((item: ChronologyRecordDTO, index: number) => (
                                    <ChronologyRecord
                                        key={index}
                                        details={item}
                                        status={item.stato}
                                        index={index}
                                        status_prev={item.statoPrecedente}
                                    />
                                ))
                            ) : (
                                <MDTypography sx={{ textAlign: "center" }} variant="body2">
                                    Sembra che questa richiesta non abbia cambiamenti di stato precedenti
                                </MDTypography>
                            )
                        ) : (
                            <MDTypography sx={{ textAlign: "center" }} variant="body2">
                                Sembra che questa richiesta non abbia cambiamenti di stato precedenti
                            </MDTypography>
                        )}
                    </Stack>
                </Card>
            )}
        </Backdrop>
    );
};
