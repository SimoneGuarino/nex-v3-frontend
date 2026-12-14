/** Quotazioni-compatible presentation only; never changes Workplane workflow or task status. */
export function workplaneProgressVisual(rawValue: number) {
    const value = Number.isFinite(rawValue) ? Math.max(0, Math.min(100, rawValue)) : 0;
    if (value === 0) return {
        value, label: 'Da iniziare', bar: 'nex-op-status-bar-warning',
        badge: 'nex-op-status-warning',
    };
    if (value === 100) return {
        value, label: 'Completato', bar: 'nex-op-status-bar-success',
        badge: 'nex-op-status-success',
    };
    return {
        value, label: 'In corso', bar: 'nex-op-status-bar-info',
        badge: 'nex-op-status-info',
    };
}
