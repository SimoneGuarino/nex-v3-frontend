import React from "react";
import { Stack, SxProps, Theme } from "@mui/material";

import MDTypography from "components/MDTypography";

import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { FDIconButton } from "@nex/fd-ui";

// Tipi per il tema passato a ChooseColor
type ThemeKey = string | null | undefined;

interface ColorChoice {
    bg: string;
    text: string;
}

// Historical "info" selects the attention/warning appearance; default is informational.
function ChooseColor(key: ThemeKey): ColorChoice {
    return key?.toLowerCase() === "info"
        ? { bg: "var(--nex-color-warning-soft)", text: "var(--nex-color-warning)" }
        : { bg: "var(--nex-color-info-soft)", text: "var(--nex-color-info)" };
}

// Props per PopupInfo
interface PopupInfoProps {
    title?: string;
    body: string;
    handleChangeinfo?: () => void;
    close?: boolean;
    icon?: React.ReactNode;
    theme?: ThemeKey;
    sx?: SxProps<Theme>;
    className?: string;
}

/**
 * Popup dedicato a dei alert veloci da mostrare all'interno delle pagine
 */
export function PopupInfo({
    title = "INFO",
    body,
    handleChangeinfo,
    close,
    icon,
    theme,
    sx,
    className,
}: PopupInfoProps): JSX.Element {

    const closeVar = close === undefined ? true : close;
    const iconVar = icon === undefined ? <HomeOutlinedIcon /> : icon;

    const infoMemo = React.useMemo(
        () => (
            <Stack
                className={className}
                sx={{
                    ...sx,
                    backgroundColor: ChooseColor(theme).bg,
                    color: ChooseColor(theme).text,
                    p: 1.5,
                    borderRadius: 10,
                    flexWrap: "wrap",
                }}
            >
                <Stack direction="row" gap={1.2} alignItems="center">
                    {iconVar}
                    <MDTypography
                        component="p"
                        style={{
                            color: ChooseColor(theme).text,
                            textAlign: "center",
                            fontSize: "0.7em",
                            fontWeight: 500,
                        }}
                    >
                        {title}
                    </MDTypography>
                    <MDTypography
                        component="p"
                        style={{
                            color: ChooseColor(theme).text,
                            textAlign: "center",
                            fontSize: "0.6em",
                            fontWeight: 200,
                        }}
                    >
                        {body}
                    </MDTypography>
                    {closeVar && (
                        <FDIconButton
                            icon={<CloseRoundedIcon />}
                            onClick={handleChangeinfo}
                            className="ml-auto"
                        />
                    )}
                </Stack>
            </Stack>
        ),
        [className, sx, theme, iconVar, title, body, closeVar, handleChangeinfo]
    );

    return infoMemo;
}
