import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import { resolveLegacyMdColor, resolveLegacyMdRadius, resolveLegacyMdShadow } from "@nex/theme-system";
import type { OwnerState } from "./types";

export default styled(Box, {
  shouldForwardProp: (prop) => prop !== "ownerState",
})<{ ownerState?: OwnerState }>(({ ownerState = {} }) => {
  const { variant, bgColor, color, opacity, borderRadius, shadow, coloredShadow } = ownerState;
  const background = resolveLegacyMdColor(bgColor, "background");
  return {
    opacity,
    // Legacy gradient variants now use the semantic solid surface; decorative
    // effects are reserved for explicitly designed Evolution experiences.
    background: variant === "gradient" && !background ? "var(--nex-color-surface)" : background,
    color: resolveLegacyMdColor(color, "foreground"),
    borderRadius: resolveLegacyMdRadius(borderRadius),
    boxShadow: resolveLegacyMdShadow(shadow, coloredShadow),
  };
});
