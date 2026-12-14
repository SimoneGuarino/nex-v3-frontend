import type { ThemeOptions } from "@mui/material/styles";
import { getSemanticThemeTokens, type ThemePreferences } from "./tokens";
import { legacyMdRadius as radius } from "./legacyMdPresentation";

/** Transitional MUI presentation contract for the existing operational UI.
 * No palette or state of its own. Only NexThemeProvider may compose it.
 * Keep operational geometry until the shared FD UI/Chromatic rollout replaces it.
 */
export function getLegacyMuiPresentation(preferences: ThemePreferences): ThemeOptions {
    const t = getSemanticThemeTokens(preferences);
    const ink = t["--nex-color-text-primary"];
    const muted = t["--nex-color-text-secondary"];
    const surface = t["--nex-color-surface"];
    const border = t["--nex-color-border"];
    const strong = t["--nex-color-border-strong"];
    const accent = t["--nex-color-accent"];
    const selected = t["--nex-color-accent-soft"];
    const selectedInk = t["--nex-color-accent-ink"];
    const hover = t["--nex-color-hover"];
    const focus = { outline: `2px solid ${t["--nex-color-focus-ring"]}`, outlineOffset: 2 };
    const shadow = t["--nex-panel-shadow"];
    const elevated = { backgroundColor: t["--nex-color-surface-elevated"], backgroundImage: "none", boxShadow: shadow };
    const overlay = { backgroundColor: t["--nex-color-surface-overlay"], backgroundImage: "none", boxShadow: shadow };
    const sizes = { small: { minHeight: 32, padding: "6px 16px", fontSize: "0.75rem" }, large: { minHeight: 47, padding: "12px 28px", fontSize: "0.875rem" } };
    const buttonDimensions = { minHeight: 40, padding: "10px 24px" };
    const values = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1280, xxl: 1400 };
    // Same breakpoints in both modes; a mode switch must not reflow the layout.
    return {
        breakpoints: { values },
        typography: {
            fontWeightLight: 300, fontWeightRegular: 400, fontWeightMedium: 600, fontWeightBold: 700,
            h1: { fontSize: "3rem", lineHeight: 1.25, fontWeight: 700 },
            h2: { fontSize: "2.25rem", lineHeight: 1.3, fontWeight: 700 },
            h3: { fontSize: "1.875rem", lineHeight: 1.375, fontWeight: 700 },
            h4: { fontSize: "1.5rem", lineHeight: 1.375, fontWeight: 700 },
            h5: { fontSize: "1.25rem", lineHeight: 1.375, fontWeight: 700 },
            h6: { fontSize: "1rem", lineHeight: 1.625, fontWeight: 700 },
            subtitle1: { fontSize: "1.25rem", fontWeight: 300, lineHeight: 1.625 },
            subtitle2: { fontSize: "1rem", fontWeight: 300, lineHeight: 1.6 },
            body1: { fontSize: "1.25rem", fontWeight: 400, lineHeight: 1.625 },
            body2: { fontSize: "1rem", fontWeight: 300, lineHeight: 1.6 },
            button: { fontSize: "0.875rem", fontWeight: 300, lineHeight: 1.5, textTransform: "uppercase" },
            caption: { fontSize: "0.75rem", fontWeight: 300, lineHeight: 1.25 },
        },
        components: {
            // CssBaseline is document-wide even across independent roots. Keep
            // its body geometry aligned with the default shared MUI baseline.
            MuiCssBaseline: { styleOverrides: { body: { fontSize: "1rem", lineHeight: 1.5, fontWeight: 400 } } },
            MuiContainer: { styleOverrides: { root: { paddingLeft: 24, paddingRight: 24, marginLeft: "auto", marginRight: "auto", width: "100%", position: "relative", "@media (min-width:576px)": { maxWidth: 540 }, "@media (min-width:768px)": { maxWidth: 720 }, "@media (min-width:992px)": { maxWidth: 960 }, "@media (min-width:1280px)": { maxWidth: 1140 }, "@media (min-width:1400px)": { maxWidth: 1320 } } } },
            MuiDrawer: { styleOverrides: { root: { width: 250, whiteSpace: "nowrap", border: "none" }, paper: { width: 250, backgroundColor: surface, backgroundImage: "none", height: "calc(100vh - 32px)", margin: 16, borderRadius: radius.xl, border: "none" }, paperAnchorDockedLeft: { borderRight: "none" } } },
            MuiList: { styleOverrides: { padding: { paddingTop: 0, paddingBottom: 0 } } },
            MuiListItem: { defaultProps: { disableGutters: true }, styleOverrides: { root: { paddingTop: 0, paddingBottom: 0 } } },
            MuiListItemText: { styleOverrides: { root: { marginTop: 0, marginBottom: 0 } } },
            MuiCard: { styleOverrides: { root: { display: "flex", flexDirection: "column", position: "relative", minWidth: 0, wordWrap: "break-word", backgroundClip: "border-box", border: 0, borderRadius: radius.xl, overflow: "visible", ...elevated, backgroundColor: surface } } },
            MuiCardMedia: { styleOverrides: { root: { borderRadius: radius.xl, margin: "16px 16px 0" }, media: { width: "auto" } } },
            MuiCardContent: { styleOverrides: { root: { marginTop: 0, marginBottom: 0, padding: "8px 24px 24px" } } },
            MuiButton: { styleOverrides: {
                root: { fontSize: "0.75rem", fontWeight: 700, borderRadius: radius.lg, lineHeight: 1.4, "&.Mui-focusVisible": focus },
                contained: buttonDimensions, outlined: buttonDimensions, text: buttonDimensions,
                containedSizeSmall: sizes.small, outlinedSizeSmall: sizes.small, textSizeSmall: sizes.small,
                containedSizeLarge: sizes.large, outlinedSizeLarge: sizes.large, textSizeLarge: sizes.large,
            } },
            MuiIconButton: { styleOverrides: { root: { "&.Mui-focusVisible": focus } } },
            MuiInput: { styleOverrides: { root: { fontSize: "0.875rem", color: ink, "&:before": { borderColor: strong }, "&:after": { borderColor: accent } } } },
            MuiInputLabel: { styleOverrides: { root: { fontSize: "0.875rem", color: muted, lineHeight: 0.9, "&.Mui-focused": { color: accent }, "&.MuiInputLabel-shrink": { lineHeight: 1.5, fontSize: "1rem", "~ .MuiInputBase-root .MuiOutlinedInput-notchedOutline legend": { fontSize: "0.85em" } } }, sizeSmall: { fontSize: "0.75rem", lineHeight: 1.625, "&.MuiInputLabel-shrink": { lineHeight: 1.6, fontSize: "0.875rem", "~ .MuiInputBase-root .MuiOutlinedInput-notchedOutline legend": { fontSize: "0.72em" } } } } },
            MuiOutlinedInput: { styleOverrides: { root: { fontSize: "0.875rem", borderRadius: radius.md, "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: ink }, "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: accent }, "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: t["--nex-color-danger"] }, "&.Mui-disabled .MuiOutlinedInput-notchedOutline": { borderColor: border } }, notchedOutline: { borderColor: strong }, input: { padding: 12 }, inputSizeSmall: { fontSize: "0.75rem", padding: 10 }, multiline: { padding: 0 } } },
            MuiMenu: { styleOverrides: { paper: { minWidth: 160, padding: "16px 8px", fontSize: "0.875rem", color: ink, textAlign: "left", borderRadius: radius.md, ...overlay } } },
            MuiMenuItem: { styleOverrides: { root: { minWidth: 160, minHeight: "unset", padding: "4.8px 16px", borderRadius: radius.md, fontSize: "0.875rem", color: ink, "&:hover, &.Mui-focusVisible": { backgroundColor: hover }, "&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible": { backgroundColor: selected, color: selectedInk } } } },
            MuiDivider: { styleOverrides: { root: { margin: "16px 0", borderColor: border }, vertical: { margin: "0 16px", height: "100%" } } },
            MuiTableContainer: { styleOverrides: { root: { backgroundColor: surface, boxShadow: shadow, borderRadius: radius.xl } } },
            MuiTableHead: { styleOverrides: { root: { display: "block", padding: "16px 16px 0", borderRadius: `${radius.xl} ${radius.xl} 0 0` } } },
            MuiTableCell: { styleOverrides: { root: { padding: "12px 16px", borderBottom: `1px solid ${border}` } } },
            MuiLinearProgress: { styleOverrides: { root: { height: 6, borderRadius: radius.md, backgroundColor: t["--nex-color-surface-subtle"] }, bar: { height: 6, borderRadius: radius.sm } } },
            MuiBreadcrumbs: { styleOverrides: { li: { lineHeight: 0 }, separator: { fontSize: "0.875rem", color: muted } } },
            MuiSlider: { styleOverrides: { root: { width: "100%" }, rail: { height: 2, backgroundColor: strong, opacity: 1 }, track: { height: 2, border: "none" }, thumb: { width: 14, height: 14, "&.Mui-focusVisible": focus } } },
            MuiAvatar: { styleOverrides: { rounded: { borderRadius: radius.lg }, img: { height: "auto" } } },
            MuiTooltip: { defaultProps: { arrow: true }, styleOverrides: { tooltip: { maxWidth: 200, backgroundColor: ink, color: surface, fontSize: "0.875rem", fontWeight: 400, textAlign: "center", borderRadius: radius.md, padding: "5px 8px 4px" }, arrow: { color: ink } } },
            MuiAppBar: { defaultProps: { color: "transparent" }, styleOverrides: { root: { boxShadow: "none" } } },
            MuiTabs: { styleOverrides: { root: { position: "relative", backgroundColor: t["--nex-color-surface-subtle"], borderRadius: radius.xl, minHeight: "unset", padding: 4 }, flexContainer: { height: "100%", position: "relative", zIndex: 1 }, vertical: { "& .MuiTabs-indicator": { width: "100%" } }, indicator: { height: "100%", borderRadius: radius.lg, backgroundColor: selected } } },
            MuiTab: { styleOverrides: { root: { display: "flex", alignItems: "center", flexDirection: "row", flex: "1 1 auto", maxWidth: "unset", minWidth: "unset", minHeight: "unset", fontSize: "1rem", fontWeight: 400, textTransform: "none", lineHeight: "inherit", padding: 4, borderRadius: radius.lg, color: muted, "&.Mui-selected": { color: selectedInk }, "&.Mui-focusVisible": focus, "& svg, & .material-icons, & .material-icons-round": { marginBottom: 0, marginRight: 6 } }, labelIcon: { paddingTop: 4 } } },
            MuiStepper: { styleOverrides: { root: { backgroundColor: surface, padding: "24px 0 16px", borderRadius: radius.lg } } },
            MuiStep: { styleOverrides: { root: { padding: "0 6px" } } },
            MuiStepConnector: { styleOverrides: { line: { borderWidth: 2, borderColor: border }, root: { "&.Mui-active .MuiStepConnector-line, &.Mui-completed .MuiStepConnector-line": { borderColor: accent } } } },
            MuiStepLabel: { styleOverrides: { label: { marginTop: 8, fontWeight: 400, fontSize: "0.75rem", textTransform: "uppercase" } } },
            MuiFormControlLabel: { styleOverrides: { root: { display: "block", minHeight: 24, marginBottom: 2 }, label: { display: "inline-block", fontSize: "0.875rem", fontWeight: 700, lineHeight: 1, transform: "translateY(1px)", marginLeft: 4 } } },
            MuiCheckbox: { styleOverrides: { root: { color: strong, "& .MuiSvgIcon-root": { width: 20, height: 20 }, "&.Mui-focusVisible": focus } } },
            MuiRadio: { styleOverrides: { root: { color: strong, "& .MuiSvgIcon-root": { width: 20, height: 20 }, "&.Mui-focusVisible": focus } } },
            MuiSwitch: { styleOverrides: { track: { backgroundColor: strong }, switchBase: { "&.Mui-focusVisible .MuiSwitch-thumb": focus } } },
            MuiAutocomplete: { styleOverrides: { paper: { ...overlay, padding: 8, borderRadius: radius.md, fontSize: "0.875rem" }, option: { padding: "4.8px 16px", borderRadius: radius.md, fontSize: "0.875rem", color: ink, '&[aria-selected="true"]': { backgroundColor: selected, color: selectedInk } }, noOptions: { fontSize: "0.875rem" }, loading: { fontSize: "0.875rem" }, tag: { height: "auto", padding: 4, backgroundColor: selected, color: selectedInk } } },
            MuiPopover: { styleOverrides: { paper: { ...overlay, padding: 8, borderRadius: radius.md } } },
            MuiBackdrop: { styleOverrides: { root: { backgroundColor: t["--nex-overlay-backdrop"], "&.MuiBackdrop-invisible": { backgroundColor: "transparent" } } } },
            MuiIcon: { defaultProps: { baseClassName: "material-icons-round", fontSize: "inherit" }, styleOverrides: { fontSizeInherit: { fontSize: "inherit" }, fontSizeSmall: { fontSize: 20 }, fontSizeLarge: { fontSize: 36 } } },
            MuiSvgIcon: { defaultProps: { fontSize: "inherit" }, styleOverrides: { fontSizeInherit: { fontSize: "inherit" }, fontSizeSmall: { fontSize: 20 }, fontSizeLarge: { fontSize: 36 } } },
            MuiLink: { defaultProps: { underline: "none", color: "inherit" } },
            MuiDialog: { styleOverrides: { paper: { ...overlay, borderRadius: radius.lg }, paperFullScreen: { borderRadius: 0 } } },
            MuiDialogTitle: { styleOverrides: { root: { padding: 16, fontSize: "1.25rem" } } },
            MuiDialogContent: { styleOverrides: { root: { padding: 16, fontSize: "1rem", color: ink }, dividers: { borderTop: `1px solid ${border}`, borderBottom: `1px solid ${border}` } } },
            MuiDialogContentText: { styleOverrides: { root: { fontSize: "1rem", color: muted } } },
            MuiDialogActions: { styleOverrides: { root: { padding: 16 } } },
        },
    };
}
