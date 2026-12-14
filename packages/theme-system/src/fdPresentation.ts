import type { SemanticThemeTokens } from "./tokens";

// FD presentation is authored here, not in each component or a Tailwind palette.
// These references resolve against the document-wide theme store, including portals.
const css = (key: keyof SemanticThemeTokens) => `var(${key})`;
const text = css("--nex-color-text-primary");
const surface = css("--nex-color-surface");
const subtle = css("--nex-color-surface-subtle");
const hover = css("--nex-color-hover");
const pressed = css("--nex-color-pressed");
const border = css("--nex-color-border-strong");
const focus = css("--nex-color-focus-ring");

type Tone = { fill: string; soft: string; ink: string; on: string; ring: string; hover: string; pressed: string };
const action = (fill: string, soft: string, ink: string, on: string, over = fill, down = over): Tone =>
    ({ fill, soft, ink, on, ring: ink, hover: over, pressed: down });
const neutral = (fill: string): Tone => ({ fill, soft: subtle, ink: text, on: text, ring: border, hover, pressed });
const state = (name: "info" | "success" | "warning" | "danger"): Tone => action(
    css(`--nex-color-${name}`), css(`--nex-color-${name}-soft`), css(`--nex-color-${name}`), css(`--nex-color-${name}-contrast`),
);
const evolution = action(css("--nex-color-brand-evolution"), subtle, css("--nex-color-evolution-ink"), css("--nex-color-evolution-contrast"));
export const fdTones = {
    primary: action(css("--nex-color-accent"), css("--nex-color-accent-soft"), css("--nex-color-accent-ink"), css("--nex-color-accent-contrast"), css("--nex-color-accent-hover"), css("--nex-color-accent-pressed")),
    secondary: evolution,
    purple: evolution,
    lightPurple: { ...neutral(subtle), ink: evolution.ink, ring: evolution.ring },
    teal: action(css("--nex-color-core-action"), css("--nex-color-core-soft"), css("--nex-color-core-ink"), css("--nex-color-core-contrast"), css("--nex-color-core-hover"), css("--nex-color-core-pressed")),
    info: state("info"), success: state("success"), warning: state("warning"), error: state("danger"),
    light: neutral(surface), dark: neutral(css("--nex-color-surface-overlay")), neutral: neutral(subtle),
    transparent: { ...neutral("transparent"), soft: "transparent" },
} satisfies Record<string, Tone>;

const v = (key: keyof Tone) => `var(--nex-fd-${key})`;
const components = ".nex-fd-button, .nex-fd-box, .nex-fd-badge";
// One selector per class; no generated Tailwind palette, no local mode branch.
const roles = Object.fromEntries(Object.entries(fdTones).map(([name, tone]) => [
    `.nex-fd-tone-${name}`, Object.fromEntries(Object.entries(tone).map(([key, value]) => [`--nex-fd-${key}`, value])),
]));
const rule = (variant: string) => `:is(${components}):where(.nex-fd-variant-${variant})`;
const btn = (variant: string) => `.nex-fd-button:where(.nex-fd-variant-${variant})`;
// Field colors are independent of action fills: readable text on semantic surfaces.
const fieldBg = css("--nex-color-surface");
const muted = css("--nex-color-text-muted");
const disabledBg = css("--nex-color-disabled-bg");
const disabledText = css("--nex-color-disabled-text");
const danger = css("--nex-color-danger");
const fieldStyles = {
    ".nex-fd-field": { color: text, backgroundColor: fieldBg, borderColor: border, caretColor: text },
    ".nex-fd-field-filled": { backgroundColor: v("soft") },
    ".nex-fd-field-filled:where(.nex-fd-tone-light)": { backgroundColor: fieldBg },
    ".nex-fd-field-filled:where(.nex-fd-tone-dark)": { backgroundColor: css("--nex-color-surface-overlay") },
    ".nex-fd-field-underline, .nex-fd-field-ghost, .nex-fd-field-text, .nex-fd-field:where(.nex-fd-tone-transparent)": { backgroundColor: "transparent" },
    ".nex-fd-field:where(.nex-fd-tone-primary, .nex-fd-tone-secondary, .nex-fd-tone-info, .nex-fd-tone-success, .nex-fd-tone-warning, .nex-fd-tone-error, .nex-fd-tone-purple, .nex-fd-tone-lightPurple, .nex-fd-tone-teal)": { borderColor: v("ring") },
    ".nex-fd-field::placeholder": { color: muted, opacity: 1 },
    ".nex-fd-field:focus, .nex-fd-field[aria-expanded=true]": { borderColor: focus, outline: `2px solid ${focus}`, outlineOffset: "1px" },
    ".nex-fd-field.nex-fd-field-error": { borderColor: danger, outline: `1px solid ${danger}`, outlineOffset: "1px" },
    ".nex-fd-field.nex-fd-field-error:focus": { outlineWidth: "2px" },
    ".nex-fd-field:disabled": { backgroundColor: disabledBg, color: disabledText, borderColor: css("--nex-color-border"), outline: "none" },
    ".nex-fd-field:disabled::placeholder, .nex-fd-field:disabled .nex-fd-field-muted, .nex-fd-field:disabled .nex-fd-field-adornment": { color: disabledText },
    ".nex-fd-field-muted": { color: muted },
    ".nex-fd-field-adornment": { color: muted },
    ".nex-fd-field-adornment:hover": { color: text },
    ".nex-fd-field-message-error": { color: danger },
    ".nex-fd-field-floating": { color: muted, backgroundColor: fieldBg },
    ".nex-fd-field-floating.nex-fd-field-filled": { backgroundColor: v("soft") },
    ".nex-fd-field-floating.nex-fd-field-filled:where(.nex-fd-tone-light)": { backgroundColor: fieldBg },
    ".nex-fd-field-floating.nex-fd-field-filled:where(.nex-fd-tone-dark)": { backgroundColor: css("--nex-color-surface-overlay") },
    ".nex-fd-field-floating:where(.nex-fd-tone-transparent)": { backgroundColor: "transparent" },
    ".nex-fd-field-hide-native::-webkit-calendar-picker-indicator": { opacity: 0, display: "none", WebkitAppearance: "none" },
    ".nex-fd-field-hide-native::-ms-clear, .nex-fd-field-hide-native::-ms-reveal": { display: "none" },
    ".nex-fd-select-menu": { backgroundColor: css("--nex-color-surface-elevated"), color: text, borderColor: border, boxShadow: css("--nex-panel-shadow") },
    ".nex-fd-select-search": { borderColor: css("--nex-color-border") },
    ".nex-fd-select-search-input": { color: text },
    ".nex-fd-select-search-input::placeholder": { color: muted },
    ".nex-fd-select-search-input:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "1px" },
    ".nex-fd-select-option": { color: text },
    ".nex-fd-select-option:enabled:hover, .nex-fd-select-option:enabled[data-active=true]": { backgroundColor: hover },
    ".nex-fd-select-option[aria-selected=true]": { backgroundColor: css("--nex-color-accent-soft"), color: css("--nex-color-accent-ink") },
    ".nex-fd-select-option:enabled[aria-selected=true][data-active=true], .nex-fd-select-option:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "-2px" },
    ".nex-fd-select-option:disabled": { color: disabledText },
    ".nex-fd-checkbox": { color: text, borderColor: "transparent" },
    ".nex-fd-checkbox[data-checked=true]": { borderColor: focus, backgroundColor: css("--nex-color-accent-soft") },
    ".nex-fd-checkbox[data-disabled=false][data-checked=false]:hover": { backgroundColor: hover },
    ".nex-fd-checkbox[data-disabled=true]": { color: disabledText },
    ".nex-fd-checkbox-input": { accentColor: css("--nex-color-accent") },
    ".nex-fd-checkbox-input:focus-visible, .nex-fd-switch:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "2px" },
    ".nex-fd-switch": { backgroundColor: border },
    ".nex-fd-switch[aria-checked=true]": { backgroundColor: v("fill") },
    ".nex-fd-switch[aria-checked=true]:where(.nex-fd-tone-neutral)": { backgroundColor: text },
    ".nex-fd-switch-thumb": { backgroundColor: fieldBg },
    ".nex-fd-switch[aria-checked=true] .nex-fd-switch-thumb": { backgroundColor: v("on") },
    ".nex-fd-switch[aria-checked=true]:where(.nex-fd-tone-neutral) .nex-fd-switch-thumb": { backgroundColor: fieldBg },
    ".nex-fd-switch:disabled": { opacity: .6 },
};
export const fdPresentationStyles = {
    ...fieldStyles,
    ...roles,
    // Editor chrome only: document content and explicitly chosen swatches remain data.
    ".nex-fd-code": { backgroundColor: surface, color: text, borderColor: border },
    ".nex-fd-code-filled, .nex-fd-code-ghost": { backgroundColor: subtle },
    ".nex-fd-code-ghost, .nex-fd-code-text": { borderColor: "transparent" },
    ".nex-fd-code-text": { backgroundColor: "transparent" },
    ".nex-fd-code:not(.nex-fd-code-disabled):focus-within": { borderColor: v("ring"), outline: `2px solid ${v("ring")}`, outlineOffset: "1px" },
    ".nex-fd-code:where(.nex-fd-tone-neutral, .nex-fd-tone-transparent):not(.nex-fd-code-disabled):focus-within": { borderColor: focus, outlineColor: focus },
    ".nex-fd-code.nex-fd-code-error": { borderColor: danger },
    ".nex-fd-code.nex-fd-code-error:not(.nex-fd-code-disabled):focus-within": { borderColor: danger, outlineColor: danger },
    ".nex-fd-code.nex-fd-code-disabled": { backgroundColor: disabledBg, borderColor: css("--nex-color-border"), color: disabledText },
    ".nex-fd-code-gutter": { backgroundColor: subtle, color: muted, borderColor: css("--nex-color-border") },
    ".nex-fd-editor-frame": { backgroundColor: surface, color: text, borderColor: css("--nex-color-border") },
    ".nex-fd-editor-toolbar": { backgroundColor: subtle, color: text, borderColor: css("--nex-color-border") },
    ".nex-fd-editor-content": { color: text, caretColor: text },
    ".nex-fd-editor-content::placeholder": { color: muted, opacity: 1 },
    ".nex-fd-editor-content:disabled": { color: disabledText },
    ".nex-fd-editor-content:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "-2px" },
    ".nex-fd-code .nex-fd-editor-content:focus-visible": { outline: "none" },
    ".nex-fd-editor-muted": { color: muted },
    ".nex-fd-editor-divider": { backgroundColor: css("--nex-color-border") },
    ".nex-fd-editor-tool": { color: muted },
    ".nex-fd-editor-tool:enabled:hover": { color: text, backgroundColor: hover },
    ".nex-fd-editor-tool[aria-pressed=true], .nex-fd-editor-tool[aria-pressed=true]:enabled:hover": { color: css("--nex-color-accent-ink"), backgroundColor: css("--nex-color-accent-soft"), boxShadow: `inset 0 0 0 1px ${focus}` },
    ".nex-fd-editor-tool:disabled": { color: disabledText },
    ".nex-fd-editor-tool:focus-visible, .nex-fd-color-swatch:focus-visible, .nex-fd-color-swatch[aria-pressed=true]": { outline: `2px solid ${focus}`, outlineOffset: "2px" },
    [rule("solid")]: { backgroundColor: v("fill"), color: v("on") },
    [rule("soft")]: { backgroundColor: v("soft"), color: v("ink") },
    [rule("outline")]: { backgroundColor: "transparent", color: v("ink"), borderColor: v("ring") },
    [rule("ghost")]: { backgroundColor: "transparent", color: v("ink") },
    [rule("textHover")]: { backgroundColor: "transparent", color: v("ink") },
    [rule("underline")]: { backgroundColor: "transparent", color: v("ink"), borderColor: v("ring") },
    [rule("gradient")]: { backgroundColor: v("fill"), backgroundImage: `linear-gradient(135deg, ${v("fill")}, ${v("pressed")})`, color: v("on") },
    // Explicit caller gradient utilities remain supported during migration.
    [rule("custom-gradient")]: { color: v("on") },
    [`${rule("solid")}.nex-fd-bordered, ${rule("soft")}.nex-fd-bordered, ${rule("ghost")}.nex-fd-bordered, ${rule("gradient")}.nex-fd-bordered, ${rule("custom-gradient")}.nex-fd-bordered`]: { borderColor: v("ring") },
    [`${btn("solid")}:enabled:hover, ${btn("gradient")}:enabled:hover`]: { backgroundColor: v("hover") },
    [`${btn("solid")}:enabled:active, ${btn("gradient")}:enabled:active`]: { backgroundColor: v("pressed") },
    [`${btn("soft")}:enabled:hover, ${btn("outline")}:enabled:hover, ${btn("textHover")}:enabled:hover`]: { backgroundColor: v("soft") },
    // A non-selected, still interactive toggle is not a disabled button.
    ".nex-fd-button.nex-fd-toggle-inactive:enabled": { backgroundColor: subtle, color: muted, backgroundImage: "none" },
    ".nex-fd-button.nex-fd-toggle-inactive:enabled:hover, .nex-fd-button.nex-fd-toggle-inactive:enabled:active": { backgroundColor: hover, color: text },
    ".nex-fd-button:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "2px" },
    ".nex-fd-button.nex-fd-error": { outline: `2px solid ${css("--nex-color-danger")}` },
    ".nex-fd-button:disabled": { backgroundColor: css("--nex-color-disabled-bg"), backgroundImage: "none", color: css("--nex-color-disabled-text"), borderColor: css("--nex-color-border") },
    // Menu chrome and user previews use semantic document tokens, including portals.
    ".nex-fd-menu-surface": { backgroundColor: css("--nex-color-surface-elevated"), color: text, borderColor: css("--nex-color-border"), boxShadow: css("--nex-panel-shadow") },
    ".nex-fd-menu-item:enabled:hover, .nex-fd-menu-item:enabled:focus": { backgroundColor: hover },
    ".nex-fd-menu-item:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "-2px" },
    ".nex-fd-menu-selected, .nex-fd-menu-item.nex-fd-menu-selected:enabled:hover, .nex-fd-menu-item.nex-fd-menu-selected:enabled:focus": { backgroundColor: css("--nex-color-accent-soft"), color: css("--nex-color-accent-ink") },
    ".nex-fd-menu-danger": { color: danger },
    ".nex-fd-menu-accent": { color: css("--nex-color-accent-ink") },
    ".nex-fd-menu-success": { color: css("--nex-color-success") },
    ".nex-fd-menu-disabled": { color: disabledText },
    ".nex-fd-menu-mode-swatch": { border: `1px solid ${border}` },
    ".nex-fd-menu-mode-swatch[aria-pressed=true], .nex-fd-menu-mode-swatch:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "2px" },
    ".nex-fd-avatar-cover": { backgroundImage: css("--nex-gradient-signature") },
    ".nex-fd-avatar-cover-overlay": { backgroundColor: css("--nex-overlay-backdrop") },
    ".nex-fd-avatar-fallback": { backgroundColor: css("--nex-color-accent"), color: css("--nex-color-accent-contrast") },
    ".nex-fd-avatar-ring": { boxShadow: `0 0 0 2px ${css("--nex-color-border")}` },
    // Operational overlays inherit the document tokens, including detached portals.
    ".nex-fd-overlay-surface": { backgroundColor: css("--nex-color-surface-elevated"), color: text },
    ".nex-fd-overlay-divider": { borderColor: css("--nex-color-border") },
    ".nex-fd-overlay-shadow": { boxShadow: css("--nex-panel-shadow") },
    ".nex-fd-overlay-drawer-shadow": { boxShadow: css("--nex-panel-shadow-drawer") },
    ".nex-fd-overlay-backdrop": { backgroundColor: css("--nex-overlay-backdrop") },
    ".nex-fd-overlay-lock": { backgroundColor: css("--nex-overlay-backdrop"), opacity: .4 },
    ".nex-fd-overlay-text": { color: text },
    ".nex-fd-overlay-secondary": { color: css("--nex-color-text-secondary") },
    ".nex-fd-overlay-muted": { color: muted },
    ".nex-fd-overlay-subtle": { backgroundColor: subtle },
    ".nex-fd-overlay-skeleton": { backgroundColor: pressed },
    ".nex-fd-overlay-item:not(:disabled):hover, .nex-fd-overlay-item:not(:disabled):focus-visible": { backgroundColor: hover },
    ".nex-fd-overlay-item:focus-visible": { outline: `2px solid ${focus}`, outlineOffset: "-2px" },
    ".nex-fd-overlay-item.nex-fd-overlay-selected, .nex-fd-overlay-item[aria-pressed=true]": { backgroundColor: css("--nex-color-accent-soft"), color: css("--nex-color-accent-ink"), boxShadow: `inset 0 0 0 1px ${focus}` },
    ".nex-fd-overlay-item.nex-fd-overlay-selected:not(:disabled):hover, .nex-fd-overlay-item[aria-pressed=true]:not(:disabled):hover": { backgroundColor: css("--nex-color-accent-soft") },
    ".nex-fd-overlay-item:disabled": { color: disabledText },
    ".nex-fd-overlay-action": { color: css("--nex-color-accent-ink") },
    ".nex-fd-overlay-action:disabled": { color: disabledText },
    ".nex-fd-overlay-highlight": { backgroundColor: css("--nex-color-warning-soft"), color: css("--nex-color-warning") },
    ".nex-fd-overlay-accent-icon": { backgroundColor: css("--nex-color-accent"), color: css("--nex-color-accent-contrast") },
    ".nex-fd-overlay-notice": { backgroundColor: v("soft"), borderColor: v("ring"), color: text },
    ".nex-fd-overlay-notice-icon": { backgroundColor: v("fill"), color: v("on") },
};
