/** Quotazioni-compatible presentation only; never changes Workplane workflow or task status. */
export function workplaneProgressVisual(rawValue: number) {
    const value = Number.isFinite(rawValue) ? Math.max(0, Math.min(100, rawValue)) : 0;
    if (value === 0) return {
        value, label: 'Da iniziare', bar: 'bg-amber-500',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    };
    if (value === 100) return {
        value, label: 'Completato', bar: 'bg-emerald-500',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    };
    return {
        value, label: 'In corso', bar: 'bg-sky-500',
        badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
    };
}
