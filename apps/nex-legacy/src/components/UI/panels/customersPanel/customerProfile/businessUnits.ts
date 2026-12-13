import type { CustomerProfileInternalContent } from "./types";

export const BUSINESS_UNIT_OPTIONS = [
    { value: "SERVER", label: "Server e infrastruttura" },
    { value: "AUDIO_VIDEO", label: "Audio video e sale conferenze" },
    { value: "CYBERSECURITY", label: "Cybersecurity" },
] as const;

type BusinessUnits = CustomerProfileInternalContent["businessUnits"];

export function selectedBusinessUnitCodes(value: BusinessUnits | null | undefined): string[] {
    return BUSINESS_UNIT_OPTIONS.filter((option) => (
        option.value === "SERVER" ? value?.server === "YES"
            : option.value === "AUDIO_VIDEO" ? value?.audioVideo === "YES"
            : value?.cybersecurity === "YES"
    )).map((option) => option.value);
}

export function selectedBusinessUnitLabels(value: BusinessUnits | null | undefined): string[] {
    const codes = selectedBusinessUnitCodes(value);
    return BUSINESS_UNIT_OPTIONS.filter((option) => codes.includes(option.value)).map((option) => option.label);
}

/** L'array vuoto indica una scelta esplicita: nessuna BU, quindi tutti NO. */
export function businessUnitsFromSelection(selected: readonly string[]): BusinessUnits {
    const choices = new Set(selected);
    return {
        server: choices.has("SERVER") ? "YES" : "NO",
        audioVideo: choices.has("AUDIO_VIDEO") ? "YES" : "NO",
        cybersecurity: choices.has("CYBERSECURITY") ? "YES" : "NO",
    };
}
