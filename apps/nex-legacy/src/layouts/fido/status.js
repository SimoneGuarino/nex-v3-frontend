export const listOfRequestStatus = ["in attesa", "in lavorazione", "approvata", "rifiutata"];

export function GenStatusColor(type) {
    switch (type) {
        case 'in lavorazione':
            return { color: "var(--nex-color-warning)", backgroundColor: "var(--nex-color-warning-soft)" };
        case 'approvata':
            return { color: "var(--nex-color-success)", backgroundColor: "var(--nex-color-success-soft)" };
        case 'rifiutata':
            return { color: "var(--nex-color-danger)", backgroundColor: "var(--nex-color-danger-soft)" };
        default:
            return { color: "var(--nex-color-text-muted)", backgroundColor: "var(--nex-color-surface-subtle)" };
    }
}
