import { fdNotificationGeometry as g, getFunctionalMotionSpec } from "./fdEvolutionTokens";

// P08.0B: presentation only; queue, persistence and actions belong to the caller.
const c = (name: string) => `var(--nex-color-${name})`;
const px = (value: number) => `${value}px`;
const root = ".nex-fluid-snackbar";
const tone = (ink: string, soft: string) => ({ "--nex-snack-ink": c(ink), "--nex-snack-soft": c(soft) });
export const fluidNotificationStyles = {
    // Higher specificity only for the historical MEPA colored-surface opt-in.
    [root + ", " + root + ".nex-op-mepa-snackbar.notistack-MuiContent"]: {
        position: "relative", isolation: "isolate", boxSizing: "border-box", display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto", alignItems: "start", gap: px(g.gap),
        width: px(g.width), maxWidth: "100%", minWidth: 0, padding: "12px 12px 12px 15px",
        border: `1px solid ${c("border")}`, borderRadius: px(g.radius),
        backgroundColor: c("surface-overlay"), backgroundImage: `linear-gradient(145deg, ${c("surface-elevated")}, ${c("surface-overlay")})`,
        color: c("text-primary"), boxShadow: "0 6px 20px color-mix(in srgb, var(--nex-overlay-backdrop) 55%, transparent)",
        fontFamily: "Inter, system-ui, sans-serif", lineHeight: 1.45, fontSize: px(g.messageSize),
    },
    [root]: tone("text-secondary", "surface-subtle"),
    ...Object.fromEntries(Object.entries({ success: tone("success", "success-soft"), error: tone("danger", "danger-soft"), warning: tone("warning", "warning-soft"), info: tone("info", "info-soft"), ai: tone("evolution-ink", "surface-subtle") }).map(([name, vars]) => [root + `[data-tone="${name}"]`, vars])),
    [root + ":before"]: {
        content: '""', position: "absolute", insetInlineStart: 0, top: "11px", bottom: "11px", width: "3px", borderRadius: "3px", backgroundColor: "var(--nex-snack-ink)", pointerEvents: "none",
    },
    [root + ":after"]: {
        content: '""', position: "absolute", insetInline: "12px", bottom: 0, height: "2px", borderRadius: "2px", backgroundImage: "var(--nex-gradient-signature)",
        transformOrigin: "left center", opacity: 0, pointerEvents: "none", animation: `nex-snack-passage ${getFunctionalMotionSpec("signature").cssDuration} ${getFunctionalMotionSpec("signature").cssEase} 1`,
    },
    "@keyframes nex-snack-passage": { "0%": { transform: "scaleX(0)", opacity: 0 }, "30%": { opacity: 0.9 }, "100%": { transform: "scaleX(1)", opacity: 0 } },
    [root + " .nex-fluid-snackbar-icon"]: { gridColumn: 1, display: "grid", placeItems: "center", width: px(g.iconBox), height: px(g.iconBox), borderRadius: "10px", backgroundColor: "var(--nex-snack-soft)", color: "var(--nex-snack-ink)" },
    [root + " .nex-fluid-snackbar-icon > svg"]: { width: px(g.iconSize), height: px(g.iconSize), margin: 0 },
    [root + " .nex-fluid-snackbar-body"]: { gridColumn: 2, minWidth: 0, alignSelf: "center", overflowWrap: "anywhere" },
    [root + " .nex-fluid-snackbar-body:first-child"]: { gridColumn: "1 / 3" },
    [root + " .nex-fluid-snackbar-body:last-child"]: { gridColumnEnd: -1 },
    [root + " .nex-fluid-snackbar-title"]: { fontSize: px(g.titleSize), fontWeight: 600, color: c("text-primary"), marginBottom: "3px" },
    [root + " .nex-fluid-snackbar-message"]: { color: c("text-primary"), whiteSpace: "pre-wrap" },
    [root + " .nex-fluid-snackbar-title + .nex-fluid-snackbar-message, " + root + " .nex-fluid-snackbar-meta"]: { color: c("text-secondary") },
    [root + " .nex-fluid-snackbar-meta"]: { marginTop: "4px", fontSize: "11px" },
    [root + " .nex-fluid-snackbar-action"]: { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center", marginTop: "8px", color: "var(--nex-snack-ink)" },
    [root + " .nex-fluid-snackbar-trailing"]: { gridColumn: 3, display: "flex", alignItems: "center", gap: "4px" },
    [root + " .nex-fluid-snackbar-close, " + root + " .nex-op-mepa-snackbar-dismiss"]: { border: 0, background: "transparent", color: c("text-muted"), width: "28px", height: "28px", borderRadius: "7px", display: "grid", placeItems: "center", cursor: "pointer", padding: 0, transition: `background-color ${getFunctionalMotionSpec("quick").cssDuration} ${getFunctionalMotionSpec("quick").cssEase}` },
    [root + " .nex-fluid-snackbar-close:hover, " + root + " .nex-op-mepa-snackbar-dismiss:hover"]: { backgroundColor: c("hover"), color: c("text-primary") },
    [root + " .nex-fluid-snackbar-close:focus-visible, " + root + " .nex-op-mepa-snackbar-dismiss:focus-visible"]: { outline: `2px solid ${c("focus-ring")}`, outlineOffset: "1px" },
    [root + " .nex-fluid-snackbar-progress"]: { gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: "8px", color: "var(--nex-snack-ink)", fontVariantNumeric: "tabular-nums" },
    [root + " progress"]: { flex: 1, minWidth: 0, height: "4px", border: 0, borderRadius: "4px", overflow: "hidden", appearance: "none", background: c("surface-subtle"), accentColor: "var(--nex-snack-ink)" },
    [root + " progress::-webkit-progress-bar"]: { background: c("surface-subtle") },
    [root + " progress::-webkit-progress-value"]: { background: "var(--nex-snack-ink)", borderRadius: "4px" },
    [root + " progress::-moz-progress-bar"]: { background: "var(--nex-snack-ink)", borderRadius: "4px" },
    "@media (max-width:599.95px)": { [root]: { width: "100%" } },
    "@media (prefers-reduced-motion: reduce)": { [root + ":after"]: { animation: "none !important" }, [root + ", " + root + " .nex-fluid-snackbar-close, " + root + " .nex-op-mepa-snackbar-dismiss, .notistack-CollapseWrapper, .notistack-SnackbarContainer, .notistack-SnackbarContainer > div"]: { transition: "none !important" } },
};
