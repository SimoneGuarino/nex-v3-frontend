/** Canonical non-chromatic FD Evolution geometry and adapter-neutral motion.
 * getSemanticThemeTokens remains the sole color authority. Pure resolvers never write the DOM.
 * comfortable is the retained compatibility name for standard density.
 */
export type FDEvolutionDensity = "compact" | "comfortable" | "touch" | "standard";
export type FDEvolutionMotion = "full" | "reduced";

export const fdEvolutionGeometry = {
    typography: { body: 14, metadata: 12, section: 24, page: 30 },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, intermediate: 20, xl: 24, xxl: 32 },
    radius: { control: 9, panel: 14, overlay: 18, pill: 999 },
    density: { standard: { control: 38, row: 48, padding: 16 }, compact: { control: 32, row: 36, padding: 8 }, touch: { control: 48, row: 52, padding: 16 } },
    motion: { instant: 80, hover: 160, press: 150, overlay: 240, spatial: 260, signature: 600 },
} as const;

const g = fdEvolutionGeometry;
const px = (value: number) => `${value}px`;
const geometry = {
    "--nex-radius-control": px(g.radius.control),
    "--nex-radius-surface": px(g.radius.panel),
    "--nex-radius-overlay": px(g.radius.overlay),
    "--nex-radius-pill": px(g.radius.pill),
    "--nex-space-1": px(g.spacing.xs),
    "--nex-space-2": px(g.spacing.sm),
    "--nex-space-3": px(g.spacing.md),
    "--nex-space-4": px(g.spacing.lg),
    "--nex-space-5": px(g.spacing.intermediate),
    "--nex-space-6": px(g.spacing.xl),
    "--nex-font-ui": "Inter, system-ui, sans-serif",
    "--nex-font-size-caption": px(g.typography.metadata),
    "--nex-font-size-control": px(g.typography.body),
    "--nex-font-size-body": px(g.typography.body),
    "--nex-font-size-heading": px(g.typography.section),
    "--nex-font-weight-normal": "400",
    "--nex-font-weight-medium": "500",
    "--nex-font-weight-semibold": "600",
    "--nex-line-height-body": "1.5",
    "--nex-line-height-control": "1.4",
    "--nex-focus-width": "2px",
    "--nex-focus-offset": "2px",
    "--nex-focus-color": "var(--nex-color-focus-ring)",
    "--nex-material-solid": "var(--nex-color-surface)",
    "--nex-material-satin": "linear-gradient(145deg, var(--nex-color-surface-elevated), var(--nex-color-surface-subtle))",
    // Opaque fallback is intentional. Glass is only enabled on audited overlays.
    "--nex-material-glass-fallback": "var(--nex-color-surface-overlay)",
    "--nex-material-glass": "color-mix(in srgb, var(--nex-color-surface-overlay) 92%, transparent)",
    "--nex-material-glass-blur": "12px",
    "--nex-material-chromatic": "var(--nex-gradient-signature)",
    "--nex-elevation-overlay": "var(--nex-panel-shadow)",
    "--nex-elevation-drawer": "var(--nex-panel-shadow-drawer)",
    "--nex-motion-ease-out": "cubic-bezier(.16, 1, .3, 1)",
    "--nex-motion-ease-standard": "cubic-bezier(.2, 0, 0, 1)",
} as const;

const densities = { ...g.density, comfortable: g.density.standard } as const;
const durations = { instant: g.motion.instant, quick: g.motion.hover, standard: g.motion.overlay, spatial: g.motion.spatial, signature: g.motion.signature } as const;

/** Resolve at the preview/consumer boundary. No localStorage, DOM or animation side effects.
 * Motion preference must be provided by the consumer (e.g. prefers-reduced-motion).
 * These are CSS variables, not overrides for existing component props or MUI defaults.
 */
export function getFDEvolutionTokens(density: FDEvolutionDensity = "comfortable", motion: FDEvolutionMotion = "full") {
    const d = densities[density];
    const duration = (key: FDEvolutionMotionRole) => getFDEvolutionMotionSpec(key, motion).cssDuration;
    return {
        ...geometry,
        "--nex-control-height-sm": px(g.density.compact.control),
        "--nex-control-height-md": px(g.density.standard.control),
        "--nex-control-height-lg": px(g.density.touch.control),
        "--nex-density-control-height": px(d.control),
        "--nex-density-control-padding-inline": px(d.padding),
        "--nex-density-row-min-height": px(d.row),
        "--nex-motion-instant": duration("instant"),
        "--nex-motion-quick": duration("quick"),
        "--nex-motion-standard": duration("standard"),
        "--nex-motion-spatial": duration("spatial"),
        "--nex-motion-signature": duration("signature"),
    };
}
export type FDEvolutionTokens = ReturnType<typeof getFDEvolutionTokens>;

/** P05.2: one timing authority for CSS and animation adapters. */
export type FDEvolutionMotionRole = keyof typeof durations;
export type FDEvolutionMotionPreference = "system" | FDEvolutionMotion;

/** An explicit Full preference must never override the OS accessibility setting. */
export function resolveFDEvolutionMotion(preference: FDEvolutionMotionPreference, systemReduced: boolean): FDEvolutionMotion {
    return systemReduced || preference === "reduced" ? "reduced" : "full";
}

/** Fresh adapter-neutral timing. Reduced mode has no elapsed animation time. */
export function getFDEvolutionMotionSpec(role: FDEvolutionMotionRole, motion: FDEvolutionMotion = "full") {
    const cssDuration = motion === "reduced" ? "0ms" : `${durations[role]}ms`;
    const durationMs = Number.parseInt(cssDuration, 10);
    return {
        cssDuration,
        durationMs,
        durationSeconds: durationMs / 1000,
        cssEase: geometry["--nex-motion-ease-out"],
        enabled: motion === "full",
    };
}

/** P07: canonical timing for the actual CSS, Framer and MUI adapters.
 * Existing P05 roles remain stable; these names distinguish intent, not another palette.
 */
const functionalDurations = {
    press: g.motion.press, quick: g.motion.hover, overlay: g.motion.overlay,
    spatial: g.motion.spatial, signature: g.motion.signature,
    feedback: 180, dismiss: 200, drawerExit: 220, menuExit: 120,
    notificationEnter: 380, notificationExit: 220,
    menuTap: 60, teamArrival: 220, pulse: 1800, spin: 1000, reasoningCycle: 8000, windowMode: 500,
} as const;
const functionalCurves = {
    enter: [.16, 1, .3, 1], exit: [.2, 0, 0, 1], navigation: [.2, .8, .2, 1],
} as const;

export function getFunctionalMotionSpec(role: keyof typeof functionalDurations, reduced = false, curve: keyof typeof functionalCurves = "enter") {
    const durationMs = reduced ? 0 : functionalDurations[role];
    const points = functionalCurves[curve];
    const ease: [number, number, number, number] = [points[0], points[1], points[2], points[3]];
    return { durationMs, cssDuration: `${durationMs}ms`, cssEase: `cubic-bezier(${ease.join(", ")})`, duration: durationMs / 1000, ease };
}

/** Framer-compatible structural value, without importing an animation library into Theme System. */
export function getFunctionalTransition(role: keyof typeof functionalDurations, reduced = false, curve: keyof typeof functionalCurves = "enter") {
    const { duration, ease } = getFunctionalMotionSpec(role, reduced, curve);
    return { type: "tween" as const, duration, ease };
}

/** P08.0B: shared notification presentation and stack geometry. */
export const fdNotificationGeometry = {
    width: 360, radius: 12, iconSize: 20, iconBox: 36,
    titleSize: 13, messageSize: 12, gap: 10, viewportMargin: 24, mobileMargin: 12,
} as const;
