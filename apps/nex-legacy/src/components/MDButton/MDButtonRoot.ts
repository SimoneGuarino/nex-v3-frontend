import Button, { type ButtonProps } from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import { getLegacyMdAction, legacyMdRadius, legacyMdState as state } from "@nex/theme-system";
import type { MDColor, MDVariant, MDSize } from "./index";

export type MDButtonOwnerState = {
  color: MDColor;
  variant: MDVariant;
  size: MDSize;
  circular?: boolean;
  iconOnly?: boolean;
  darkMode?: boolean;
};

// The wrapper translates gradient to MUI contained and owns custom color.
// Forward the native variant/size so MUI preserves its interaction semantics.
const shouldForwardProp = (prop: PropertyKey) => !["ownerState", "color", "circular", "iconOnly", "darkMode", "sx", "as", "theme"].includes(prop as string);

export default styled(Button, { shouldForwardProp })<ButtonProps & { ownerState: MDButtonOwnerState }>(({ ownerState }) => {
  const { color, variant, size, circular, iconOnly } = ownerState;
  const role = getLegacyMdAction(color);
  const solid = variant === "contained" || variant === "gradient";
  const outlined = variant === "outlined";
  const dimensions = size === "small" ? { minHeight: 32, padding: "6px 16px", fontSize: "0.75rem" }
    : size === "large" ? { minHeight: 47, padding: "12px 28px", fontSize: "0.875rem" }
    : { minHeight: 40, padding: "10px 24px", fontSize: "0.75rem" };
  const iconDimension = size === "small" ? 25.4 : size === "large" ? 52 : 38;
  const iconPadding = size === "small" ? "4.5px" : size === "large" ? "16px" : "11px 11px 10px";
  return {
    ...dimensions,
    borderRadius: circular ? legacyMdRadius.section : legacyMdRadius.lg,
    background: solid ? role.fill : "transparent",
    color: solid ? role.on : role.ink,
    ...(outlined ? { border: `1px solid ${role.ink}` } : {}),
    boxShadow: "none",
    "&:hover": { background: solid ? role.hover : state.hover, color: solid ? role.on : role.ink, ...(outlined ? { borderColor: role.ink } : {}), boxShadow: "none" },
    "&:active": { background: solid ? role.pressed : state.pressed, color: solid ? role.on : role.ink },
    "&.Mui-focusVisible, &:focus-visible": { outline: `2px solid ${state.focus}`, outlineOffset: 2 },
    "&.Mui-disabled": { background: solid ? state.disabledBg : "transparent", color: state.disabledText, ...(outlined ? { borderColor: state.disabledText } : {}) },
    ...(iconOnly ? { width: iconDimension, minWidth: iconDimension, height: iconDimension, minHeight: iconDimension, padding: iconPadding, "& .material-icons": { marginTop: 0 }, "&:hover, &:focus, &:active": { transform: "none" } } : {}),
  };
});
