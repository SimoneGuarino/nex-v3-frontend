import { memo } from "react";

import { Stack } from "@mui/material";
import MDTypography from "components/MDTypography";
import { icon_file } from "config/icons";



function HintBox(props) {
    const { data, SendDataAPI, setInfiniteScrollAnim, setHandleSearchText } = props;

    const dataToDisplay = [
        { key: 'cartella', value: data.nomeCartella },
        { key: 'estensione file', value: data.tipo },
        { key: 'data creazione file', value: new Date(data.creato).toLocaleDateString('it') },
    ]

    const callRequestData = () => {
        setInfiniteScrollAnim(true);
        SendDataAPI(data);
    };


    return (
        <div onClick={callRequestData} className="itemHintBox">
            <Stack direction='row' gap={2} alignItems='center' width='100%'>
                {icon_file({ color: "var(--nex-color-text-muted)", width: 30, height: 30 })}
                <Stack gap={1} width='100%'>
                    <Stack direction='row' width='100%' alignItems='center' gap={1}>
                        <MDTypography component="h5" style={{
                            fontSize: '1rem',
                            color: "var(--nex-color-text-primary)", fontWeight: 400
                        }}>
                            {data.nome}
                        </MDTypography>
                        <MDTypography variant="body2" sx={{ml: 'auto', fontSize: '0.7rem'}}>
                            {data.dimensione} MB
                        </MDTypography>
                    </Stack>
                    <Stack direction='row' gap={3}>
                        {dataToDisplay.map((item, y) => (
                            <Stack key={y}>
                                <MDTypography component="h5" style={{ color: "var(--nex-color-text-muted)", fontSize: '0.67rem', textAlign: "center" }}>
                                    {item.key}
                                </MDTypography>
                                <MDTypography component="h5" style={{
                                    color: "var(--nex-color-text-secondary)",
                                    fontSize: '0.82rem', fontWeight: 100, textAlign: "center"
                                }}>
                                    {item.value}
                                </MDTypography>
                            </Stack>
                        ))}
                    </Stack>
                </Stack>
            </Stack>
        </div>
    )
}
export default memo(HintBox);