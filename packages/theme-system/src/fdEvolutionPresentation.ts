// Non-chromatic FD geometry. Color authority remains tokens.ts/fdPresentation.ts.
// Zero-specificity defaults deliberately yield to explicit consumer utilities/style.
import { fdEvolutionGeometry } from "./fdEvolutionTokens";
import { getFDEvolutionTokens, getFunctionalMotionSpec } from "./fdEvolutionTokens";
export { fdEvolutionGeometry };

const g = fdEvolutionGeometry;
const materials = getFDEvolutionTokens();
const px = (value: number) => `${value}px`;
const density = (value: keyof typeof g.density) => ({
    "--nex-fd-control-height": px(g.density[value].control),
    "--nex-fd-row-height": px(g.density[value].row),
    "--nex-fd-control-padding-inline": px(g.density[value].padding),
});
const v = (name: string) => `var(--nex-fd-${name})`;
const timing = `${v("motion-hover")} ${v("motion-ease-out")}`;
const transition = ["background-color", "border-color", "color", "box-shadow", "outline-color"].map(name => `${name} ${timing}`).join(", ");
const controls = ":where(.nex-fd-button, .nex-fd-field, .nex-fd-checkbox, .nex-fd-switch, .nex-fd-code, .nex-fd-editor-tool, .nex-fd-field-adornment)";
export const fdEvolutionStyles = {
    ":root": {
        ...density("standard"),
        "--nex-fd-body-size": px(g.typography.body),
        "--nex-fd-metadata-size": px(g.typography.metadata),
        "--nex-fd-section-size": px(g.typography.section),
        "--nex-fd-page-size": px(g.typography.page),
        "--nex-fd-control-radius": px(g.radius.control),
        "--nex-fd-panel-radius": px(g.radius.panel),
        "--nex-fd-overlay-radius": px(g.radius.overlay),
        "--nex-fd-material-solid": materials["--nex-material-solid"],
        "--nex-fd-material-satin": materials["--nex-material-satin"],
        "--nex-fd-material-glass-fallback": materials["--nex-material-glass-fallback"],
        "--nex-fd-material-glass": materials["--nex-material-glass"],
        "--nex-fd-material-glass-blur": materials["--nex-material-glass-blur"],
        "--nex-fd-space-xs": px(g.spacing.xs),
        "--nex-fd-space-sm": px(g.spacing.sm),
        "--nex-fd-space-md": px(g.spacing.md),
        "--nex-fd-space-lg": px(g.spacing.lg),
        "--nex-fd-space-xl": px(g.spacing.xl),
        "--nex-fd-space-xxl": px(g.spacing.xxl),
        "--nex-fd-motion-hover": `${g.motion.hover}ms`,
        "--nex-fd-motion-press": `${g.motion.press}ms`,
        "--nex-fd-motion-overlay": `${g.motion.overlay}ms`,
        "--nex-fd-motion-signature": `${g.motion.signature}ms`,
        "--nex-fd-motion-spatial": getFunctionalMotionSpec("spatial").cssDuration,
        "--nex-fd-motion-dismiss": getFunctionalMotionSpec("dismiss").cssDuration,
        "--nex-fd-motion-feedback": getFunctionalMotionSpec("feedback").cssDuration,
        "--nex-fd-motion-team": getFunctionalMotionSpec("teamArrival").cssDuration,
        "--nex-fd-motion-pulse": getFunctionalMotionSpec("pulse").cssDuration,
        "--nex-fd-motion-ease-out": getFunctionalMotionSpec("quick").cssEase,
        "--nex-fd-motion-ease-exit": getFunctionalMotionSpec("dismiss", false, "exit").cssEase,
        "--nex-fd-motion-ease-navigation": getFunctionalMotionSpec("spatial", false, "navigation").cssEase,
    },
    '[data-nex-fd-density="compact"]': density("compact"),
    '[data-nex-fd-density="standard"]': density("standard"),
    '[data-nex-fd-density="comfortable"]': density("standard"),
    '[data-nex-fd-density="touch"]': density("touch"),
    ":where(.nex-fd-evo-control-radius)": { borderRadius: v("control-radius") },
    ":where(.nex-fd-evo-panel-radius)": { borderRadius: v("panel-radius") },
    "button:where(.nex-fd-evo-body), input:where(.nex-fd-evo-body), textarea:where(.nex-fd-evo-body)": { fontSize: v("body-size"), lineHeight: "20px" },
    "button:where(.nex-fd-evo-action-size)": { minHeight: v("control-height"), padding: `6px ${v("control-padding-inline")}`, boxSizing: "border-box" },
    "button:where(.nex-fd-evo-icon-size)": { width: v("control-height"), height: v("control-height"), boxSizing: "border-box", padding: v("space-xs") },
    ":where(.nex-fd-evo-field-size)": { height: v("control-height"), boxSizing: "border-box" },
    // Floating position remains at the border; resting label follows the density.
    ':where(.nex-fd-evo-label[data-fd-floated="false"])': { top: `calc((${v("control-height")} - 20px) / 2)` },
    ':where(.nex-fd-evo-label[data-fd-floated="true"])': { top: "12px" },
    ":where(.nex-fd-evo-label)": { transition: `top ${timing}` },
    [controls]: { transition },
    ":where(.nex-fd-field-outline:not(:disabled):not(:focus):not([aria-expanded=true]):not(.nex-fd-field-error)):hover": {
        boxShadow: "inset 0 0 0 1px var(--nex-color-border-strong)",
    },
    ":where(.nex-fd-evo-action.nex-fd-variant-solid.nex-fd-tone-primary):enabled:hover": {
        boxShadow: "0 2px 6px var(--nex-color-accent-soft)",
    },
    ":where(.nex-fd-switch-thumb)": { transition: `transform ${v("motion-hover")} ${v("motion-ease-out")}` },
    ":where(.nex-fd-evo-toolbar)": { gap: v("space-xs"), padding: v("space-sm") },
    // Operational chrome: scope to actual FD primitives and the measured table engine.
    // No row-height, column-width, scroll, or virtualization override.
    ":where(.nex-fd-evo-overlay-radius)": { borderRadius: v("overlay-radius") },
    ":where(.nex-fd-evo-surface)": { transition },
    ":where(.nex-fd-evo-material-solid)": { backgroundColor: v("material-solid"), backgroundImage: "none" },
    ".nex-fd-evo-material-satin": { backgroundImage: v("material-satin") },
    ".nex-fd-evo-material-glass:not(.nex-fd-menu-legacy-dark)": { backgroundColor: v("material-glass-fallback") },
    "@supports (backdrop-filter: blur(1px)) and (background-color: color-mix(in srgb, currentColor, transparent))": {
        ".nex-fd-evo-material-glass:not(.nex-fd-menu-legacy-dark)": {
            backgroundColor: v("material-glass"), backdropFilter: `blur(${v("material-glass-blur")})`,
        },
    },
    ":where(.nex-fd-evo-dialog-header, .nex-fd-evo-dialog-actions, .nex-fd-evo-drawer-header)": { padding: `${v("space-lg")} ${v("space-xl")}`, flexShrink: 0 },
    ":where(.nex-fd-evo-dialog-body, .nex-fd-evo-drawer-body)": { padding: `${v("space-lg")} ${v("space-xl")}`, minHeight: 0 },
    ":where(.nex-fd-evo-dialog-title)": { fontSize: v("section-size"), lineHeight: 1.25, fontWeight: 600, minWidth: 0, flex: 1, overflowWrap: "anywhere" },
    ":where(.nex-fd-evo-drawer-title)": { fontSize: `calc(${v("body-size")} + ${v("space-xs")})`, lineHeight: 1.35, fontWeight: 600 },
    ".nex-fd-evo-dialog-header": { borderTopLeftRadius: "inherit", borderTopRightRadius: "inherit" },
    ".nex-fd-evo-dialog-actions": { borderBottomLeftRadius: "inherit", borderBottomRightRadius: "inherit", backgroundColor: "var(--nex-color-surface-subtle)" },
    ":where(.nex-fd-evo-drawer-header)": { borderTopLeftRadius: "inherit", borderTopRightRadius: "inherit" },
    ":where(.nex-fd-evo-menu)": { borderRadius: v("panel-radius") },
    ":where(.nex-fd-evo-menu-item)": { borderRadius: v("control-radius"), minHeight: v("control-height"), transition },
    ".nex-fd-evo-table.MuiCard-root": { borderRadius: v("panel-radius"), boxShadow: "0 0 0 1px var(--nex-color-border)" },
    ".nex-fd-evo-table-header": { backgroundImage: v("material-satin"), boxShadow: "inset 0 -1px 0 var(--nex-color-border)" },
    ".nex-fd-evo-table .nex-table-label": { fontWeight: 600, letterSpacing: ".015em" },
    ".nex-fd-evo-table .nex-table-row": { transition: `box-shadow ${timing}` },
    ".nex-fd-evo-table .nex-table-row:not(.nex-table-row-selected):hover": { boxShadow: "inset 0 0 0 1px var(--nex-color-border-strong)" },
    ".nex-fd-evo-table .nex-table-row.nex-table-row-selected": { boxShadow: "inset 3px 0 0 var(--nex-color-accent)" },
    ".nex-fd-evo-table-footer": { backgroundColor: "var(--nex-color-surface-subtle)", minWidth: 0 },
    ".nex-table-group-label": { backgroundColor: "var(--nex-color-surface)", boxShadow: "inset 0 -1px 0 var(--nex-color-border)" },
    // Only actual operational tab implementations with an existing selected predicate.
    ":where(.nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle, .nex-op-coface-tab-active)": { transition },
    ".nex-fd-button.nex-op-analytics-tab-active[aria-selected=true]": { backgroundColor: "var(--nex-color-accent-soft)" },
    ".nex-op-workplane-tab-active[aria-selected=true]": { backgroundColor: "var(--nex-color-accent-soft)" },
    ".nex-fd-button.nex-op-coface-tab-active[aria-selected=true]": { boxShadow: "inset 0 -2px 0 var(--nex-color-accent)" },
    ":where(.nex-fd-evo-skeleton-rect)": { borderRadius: v("control-radius") },
    "@keyframes nexFdSkeletonPulse": { "0%, 100%": { opacity: 1 }, "50%": { opacity: .58 } },
    ".nex-fd-evo-skeleton-pulse": { animation: `nexFdSkeletonPulse ${v("motion-pulse")} ease-in-out infinite` },
    "@media (max-width: 480px)": {
        ":where(.nex-fd-evo-dialog-header, .nex-fd-evo-dialog-actions, .nex-fd-evo-dialog-body, .nex-fd-evo-drawer-header, .nex-fd-evo-drawer-body)": { padding: v("space-md") },
    },
    // P05.6: native operational tables and actual consumer toolbars/tabs.
    // Row and column geometry remain owned by the table; no layout engine changes.
    ".nex-fd-evo-native-table > thead": {
        backgroundImage: v("material-satin"), boxShadow: "inset 0 -1px 0 var(--nex-color-border)",
    },
    ".nex-fd-evo-native-table > thead th": { fontSize: v("metadata-size"), fontWeight: 600, letterSpacing: ".035em", textTransform: "none" },
    ".nex-fd-evo-native-table > tbody > tr": { transition: `background-color ${timing}, box-shadow ${timing}` },
    ".nex-fd-evo-native-table > tbody > tr:hover": { boxShadow: "inset 0 0 0 1px var(--nex-color-border-strong)" },
    ".nex-fd-evo-native-table > tbody > tr:focus-within": { boxShadow: "inset 3px 0 0 var(--nex-color-accent)" },
    ".nex-fd-evo-tablist": { borderRadius: v("panel-radius") },
    ".nex-fd-evo-tab[aria-selected=true]": { boxShadow: "inset 0 -2px 0 currentColor", fontWeight: 600 },
    ".nex-fd-evo-operational-toolbar.nex-fd-box": { borderRadius: v("panel-radius"), backgroundImage: v("material-satin") },
    ".nex-fd-evo-workspace-input": { minHeight: v("control-height"), borderRadius: v("control-radius"), fontSize: v("body-size"), boxSizing: "border-box", transition },
    // Native actions get tactile feedback without transform/geometry changes.
    ".nex-fd-evo-action:enabled:active": { boxShadow: "inset 0 0 0 1px var(--nex-color-border-strong)" },
    ".nex-fd-evo-action[aria-busy=true]": { cursor: "progress" },
    // Actual surfaces only. Entry-only: close/revoke never waits for animation.
    "@keyframes nexFunctionalArrival": { from: { opacity: .9 }, to: { opacity: 1 } },
    "@keyframes nexFunctionalPanelArrival": { from: { opacity: .9 }, to: { opacity: 1 } },
    ".nex-motion-panel-arrival": { animation: `nexFunctionalPanelArrival ${v("motion-overlay")} ${v("motion-ease-out")}` },
    ".nex-motion-ai-history": { transition: `padding-left ${v("motion-spatial")} ${v("motion-ease-out")}` },
    ".nex-motion-content-ready": { animation: `nexFunctionalArrival ${v("motion-feedback")} ${v("motion-ease-out")}` },
    ".nex-fd-evo-tab, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle": { transition: `box-shadow ${timing}, background-color ${timing}, color ${timing}` },
    ".nex-motion-route-loading, .nex-adaptive-breadcrumb strong": { animation: `nexFunctionalArrival ${v("motion-feedback")} ${v("motion-ease-out")}` },
    "@media (prefers-reduced-motion: reduce)": {
        ":root": {
            "--nex-fd-motion-hover": "0ms", "--nex-fd-motion-press": "0ms", "--nex-fd-motion-overlay": "0ms",
            "--nex-fd-motion-signature": "0ms", "--nex-fd-motion-spatial": "0ms", "--nex-fd-motion-dismiss": "0ms",
            "--nex-fd-motion-feedback": "0ms", "--nex-fd-motion-team": "0ms", "--nex-fd-motion-pulse": "0ms",
        },
        ".nex-motion-ai-history": { transition: "none !important" },
        ".nex-motion-panel-arrival, .nex-motion-content-ready, .nex-motion-route-loading, .nex-adaptive-breadcrumb strong": { animation: "none !important" },
        ".nex-fd-evo-tab, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle": { transition: "none !important" },
        ".nex-fd-evo-native-table > tbody > tr, .nex-fd-evo-workspace-input": { transition: "none !important" },
        [controls + ", :where(.nex-fd-evo-label, .nex-fd-switch-thumb, .nex-fd-evo-select-caret)"]: { transition: "none !important" },
        ":where(.nex-fd-evo-action, .nex-fd-evo-spinner, .nex-fd-evo-skeleton-pulse)": { animation: "none !important" },
        ":where(.nex-fd-evo-surface, .nex-fd-evo-menu-item, .nex-fd-evo-table .nex-table-row, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle, .nex-op-coface-tab-active)": { transition: "none !important" },
    },
};
