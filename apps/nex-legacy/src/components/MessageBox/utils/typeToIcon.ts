import { icon_allertContained, icon_infoContained, icon_sucessContained, icon_warningContained } from "config/icons";

export function TypeToIcon({ type }: { type: string }) {
    const style = { width: 50, height: 50, p: 1.5, borderRadius: "50%" };
    switch (type) {
        case 'warning':
            return icon_warningContained({ ...style, color: "var(--nex-color-warning)", backgroundColor: "var(--nex-color-warning-soft)" });
        case 'success':
            return icon_sucessContained({ ...style, color: "var(--nex-color-success)", backgroundColor: "var(--nex-color-success-soft)" });
        case 'error':
            return icon_allertContained({ ...style, color: "var(--nex-color-danger)", backgroundColor: "var(--nex-color-danger-soft)" });
        default:
            return icon_infoContained({ ...style, color: "var(--nex-color-info)", backgroundColor: "var(--nex-color-info-soft)" });
    }
}
