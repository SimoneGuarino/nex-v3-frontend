import type { FDColor } from "assets/palette/palette";
import type { MepaDocumentTag, MepaDocumentTagColor } from "../../types";

export const DOCUMENT_TAG_COLOR_OPTIONS: Array<{ value: MepaDocumentTagColor; label: string }> = [
    { value: "primary", label: "Blu" },
    { value: "secondary", label: "Viola" },
    { value: "info", label: "Azzurro" },
    { value: "success", label: "Verde" },
    { value: "warning", label: "Ambra" },
    { value: "error", label: "Rosso" },
    { value: "purple", label: "Porpora" },
    { value: "lightPurple", label: "Fucsia" },
    { value: "teal", label: "Teal" },
    { value: "light", label: "Chiaro" },
    { value: "neutral", label: "Neutro" },
    { value: "dark", label: "Scuro" },
];

export const documentTagColorClass: Record<MepaDocumentTagColor, string> = {
    primary: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200",
    secondary: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200",
    info: "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900/60 dark:bg-cyan-950/40 dark:text-cyan-200",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200",
    warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
    error: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200",
    purple: "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-200",
    lightPurple: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-900/60 dark:bg-fuchsia-950/40 dark:text-fuchsia-200",
    teal: "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200",
    light: "border-neutral-300 bg-white text-neutral-800 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100",
    neutral: "border-slate-200 bg-slate-50 text-slate-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
    dark: "border-slate-700 bg-slate-800 text-white dark:border-neutral-500 dark:bg-neutral-200 dark:text-neutral-900",
};

export function asFDColor(color: MepaDocumentTagColor): FDColor {
    return color as FDColor;
}

export function resolveDocumentTags(tagIds: string[] | null | undefined, catalog: MepaDocumentTag[]): MepaDocumentTag[] {
    const byId = new Map(catalog.map((tag) => [tag.tagId, tag]));
    return (tagIds ?? []).map((tagId) => byId.get(tagId)).filter((tag): tag is MepaDocumentTag => Boolean(tag));
}
