/** View-only formatters. Backend remains the source of truth for dates and labels. */
export function formatWorkplaneDate(value: string | null | undefined): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(date);
}

export function optionLabel(options: { value: string; label: string }[] | undefined, value: string): string {
    return options?.find((item) => item.value === value)?.label ?? value;
}

/** Palette condivisa tra scheda e tabella; valore canonico fornito dalle opzioni backend. */
export function priorityBadgeClass(priority: string): string {
    switch (priority) {
        case "URGENT":
        case "HIGH": return "nex-op-status-danger";
        case "MEDIUM": return "nex-op-status-warning";
        case "NORMAL": return "nex-op-status-info";
        default: return "nex-op-status-neutral";
    }
}

/** Values in historical documents can be absent: never label null as a negative answer. */
export function formatOperationalBoolean(value: boolean | null | undefined): string {
    return value === true ? "Sì" : value === false ? "No" : "Da definire";
}

/** REL means intended refurbishment/resale, NOT proof that processing is complete. */
export function productDispositionLabel(value: string | null | undefined): string {
    switch (value) {
        case "RESALE": return "Rivendita come integro";
        case "REL": return "REL · Da ricondizionare";
        case "SCRAP": return "Rottamazione";
        case "RETURN_TO_SUPPLIER": return "Reso a fornitore";
        case "THEFT_WAREHOUSE": return "Magazzino furti";
        default: return "Da definire";
    }
}

export function productAnomalyLabel(value: string | null | undefined, legacyDamaged?: boolean | null): string {
    switch (value ?? (legacyDamaged === true ? "DAMAGED" : null)) {
        case "DAMAGED": return "Danneggiato";
        case "MISSING": return "Mancanza";
        case "EXCESS": return "Eccedenza";
        default: return "Da definire";
    }
}

export function carrierLabel(value: string | null | undefined): string {
    switch (value) {
        case "BRT": return "Brt";
        case "GLS": return "Gls";
        case "TNT": return "Tnt";
        case "ALTO": return "Alto";
        case "SUPPLIER_COURIER": return "Coriere Fornitore";
        default: return "Da definire";
    }
}

export function formatOperationalText(value: string | number | null | undefined): string {
    if (typeof value === "string") return value.trim() || "Da definire";
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "Da definire";
}

/** Do not manufacture operational facts from historical free-text descriptions. */
export function operationalDataMissing(task: { dataVersion?: number | null }): boolean {
    return task.dataVersion !== 2;
}
