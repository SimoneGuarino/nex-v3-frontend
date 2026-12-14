import { Theme } from "@mui/material/styles";

type NavbarOwnerState = {
  transparentNavbar: boolean;
  absolute: boolean;
  light: boolean;
  darkMode: boolean;
};

type NavbarRowOwnerState = {
  isMini: boolean;
};

// navbar
function navbar(theme: Theme, ownerState: NavbarOwnerState) {
  const { transitions, breakpoints } = theme;
  const { transparentNavbar, absolute } = ownerState;

  const pxToRem = (value: number) => `${value / 16}rem`;

    return {
        zIndex: 10,
        boxShadow: transparentNavbar || absolute ? "none" : "var(--nex-panel-shadow)",
        backdropFilter: transparentNavbar || absolute ? "none" : `saturate(200%) blur(${pxToRem(30)})`,
        backgroundColor:
            transparentNavbar || absolute
                ? "transparent !important"
                : "var(--nex-color-surface-overlay)",

        color: "var(--nex-color-text-primary)",
        top: absolute ? 0 : pxToRem(12),
        minHeight: pxToRem(75),
        display: "grid",
        alignItems: "center",
        borderRadius: "0.75rem",
        paddingTop: pxToRem(8),
        paddingBottom: pxToRem(8),
        paddingRight: absolute ? pxToRem(8) : 0,
        paddingLeft: absolute ? pxToRem(16) : 0,

        "& > *": {
            transition: transitions.create("all", {
                easing: transitions.easing.easeInOut,
                duration: transitions.duration.standard,
            }),
        },

        "& .MuiToolbar-root": {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",

            [breakpoints.up("sm")]: {
                minHeight: "auto",
                padding: `${pxToRem(4)} ${pxToRem(16)}`,
            },
        },
    };
}

// navbarContainer
const navbarContainer = ({ breakpoints }: Theme) => ({
  flexDirection: "column",
  alignItems: "flex-start",
  justifyContent: "space-between",
  pt: 0.5,
  pb: 0.5,

    [breakpoints.up("md")]: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: "0",
        paddingBottom: "0",
    },
});

// navbarRow
const navbarRow = ({ breakpoints }: Theme, { isMini }: NavbarRowOwnerState) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",

    [breakpoints.up("md")]: {
        justifyContent: isMini ? "space-between" : "stretch",
        width: isMini ? "100%" : "max-content",
    },

    [breakpoints.up("xl")]: {
        justifyContent: "stretch !important",
        width: "max-content !important",
    },
});

// navbarIconButton
const navbarIconButton = ({ breakpoints }: Theme) => ({
  px: 1,

    "& .material-icons, .material-icons-round": {
        fontSize: "1.25rem !important",
    },

    "& .MuiTypography-root": {
        display: "none",

        [breakpoints.up("sm")]: {
            display: "inline-block",
            lineHeight: 1.2,
            ml: 0.5,
        },
    },
});

// navbarMobileMenu
const navbarMobileMenu = ({ breakpoints }: Theme) => ({
  display: "inline-block",
  lineHeight: 0,

    [breakpoints.up("xl")]: {
        display: "none",
    },
});

export { navbar, navbarContainer, navbarRow, navbarIconButton, navbarMobileMenu };
