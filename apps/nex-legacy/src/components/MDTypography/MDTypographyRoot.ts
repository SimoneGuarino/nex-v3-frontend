// @mui material components
import Typography, { TypographyProps } from "@mui/material/Typography";
import { styled } from "@mui/material/styles";
import { CSSObject } from "@mui/system";
import { resolveLegacyMdColor } from "@nex/theme-system";

type Color =
  | "inherit"
  | "white"
  | "dark"
  | "light"
  | "primary"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "text";

type FontWeight = "light" | "regular" | "medium" | "bold";

interface OwnerState {
  color?: Color;
  fontWeight?: FontWeight;
  textTransform?: React.CSSProperties["textTransform"];
  verticalAlign?: React.CSSProperties["verticalAlign"];
  opacity?: number;
  textGradient?: boolean;
  darkMode?: boolean;
}

interface StyledTypographyProps extends TypographyProps {
  ownerState: OwnerState;
}

export default styled(Typography, {
  shouldForwardProp: (prop) => prop !== "ownerState",
})<StyledTypographyProps>(({ ownerState }): CSSObject => {
  const {
    color,
    textTransform,
    verticalAlign,
    fontWeight,
    opacity,
    textGradient,
  } = ownerState;

  const fontWeights: Record<FontWeight, number> = { light: 300, regular: 400, medium: 600, bold: 700 };
  const colorValue = resolveLegacyMdColor(color, "foreground") ?? "inherit";
  // The legacy flag remains accepted; inherit has no concrete gradient color.
  const gradient = textGradient && colorValue !== "inherit" && colorValue !== "transparent";
  return {
    opacity, textTransform, verticalAlign, textDecoration: "none", color: colorValue,
    fontWeight: fontWeight ? fontWeights[fontWeight] : undefined,
    ...(gradient ? { backgroundImage: `linear-gradient(195deg, ${colorValue}, ${colorValue})`, display: "inline-block", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", position: "relative", zIndex: 1 } : {}),
  };
});
