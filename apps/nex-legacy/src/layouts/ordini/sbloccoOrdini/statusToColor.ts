export const statusList = ['in Attesa', 'Accettata', 'Rifiutata'];

// Keep the old caller signature; the CSS tokens already follow the active mode.
export function StatusToColor(type: string, _darkMode: boolean) {
    switch (type.toLowerCase()) {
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
