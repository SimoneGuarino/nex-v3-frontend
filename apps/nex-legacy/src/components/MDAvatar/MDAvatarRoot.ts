import Avatar from "@mui/material/Avatar";
import { styled } from "@mui/material/styles";
import { getLegacyMdAction, resolveLegacyMdShadow } from "@nex/theme-system";

type OwnerState = {
  bgColor: "transparent" | "primary" | "secondary" | "info" | "success" | "warning" | "error" | "light" | "dark";
  size: "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
  shadow: "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "inset";
};
const geometry = {
  xs: [24, 12], sm: [36, 14], md: [48, 16], lg: [58, 14], xl: [74, 16], xxl: [110, 16],
} as const;

export default styled(Avatar, {
  shouldForwardProp: (prop) => prop !== "ownerState",
})<{ ownerState: OwnerState }>(({ ownerState }) => {
  const { shadow, bgColor, size } = ownerState;
  const [dimension, fontSize] = geometry[size] ?? geometry.md;
  const role = getLegacyMdAction(bgColor);
  return {
    background: bgColor === "transparent" ? "transparent" : role.fill,
    color: bgColor === "transparent" ? "var(--nex-color-text-primary)" : role.on,
    fontWeight: 400,
    boxShadow: resolveLegacyMdShadow(shadow),
    width: `${dimension / 16}rem`, height: `${dimension / 16}rem`, fontSize: `${fontSize / 16}rem`,
  };
});
