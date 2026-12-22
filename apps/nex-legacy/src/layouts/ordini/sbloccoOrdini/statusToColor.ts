export const statusList = ['in Attesa', 'Accettata', 'Rifiutata'];

// Optional legacy argument only for external compatibility; CSS tokens follow the active theme.
export function StatusToColor(type: string | undefined, _legacyMode?: boolean) {
    switch (type?.toLowerCase()) {
        case 'in lavorazione':
            return { color: "var(--nex-color-warning)", backgroundColor: "var(--nex-color-warning-soft)" };
        case 'accettata':
            return { color: "var(--nex-color-success)", backgroundColor: "var(--nex-color-success-soft)" };
        case 'rifiutata':
            return { color: "var(--nex-color-danger)", backgroundColor: "var(--nex-color-danger-soft)" };
        default:
            return { color: "var(--nex-color-text-muted)", backgroundColor: "var(--nex-color-surface-subtle)" };
    }
}

/** Presentation only: never changes persisted state codes or filters. */
export function resolveSbloccoStatus(state: number | null | undefined, processing = false) {
    const text = processing ? "Richiesta già in Elaborazione." :
        (state === 0 || state === 1 || state === 2) ? statusList[state] : "Stato non disponibile";
    const colors = StatusToColor(processing ? "in lavorazione" : text);
    return { text, ...colors };
}
