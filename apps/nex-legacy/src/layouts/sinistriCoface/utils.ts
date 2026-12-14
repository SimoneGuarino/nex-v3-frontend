import type {
    CofaceClaimBreakdownRow,
    CofaceClaimDetail,
    CofaceClaimListItem,
    CofaceFormMode,
    CofaceFormValidationErrors,
    CofaceFiltersDraft,
    CofaceFormValues,
    CofacePortfolioSnapshotRow,
    CofaceSortState,
    CofaceTotals,
    CofaceTrendBucket,
} from "./types";

// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
/**
 * Anno di fallback applicato a filtri e dialog quando manca una selezione esplicita.
 */
export const COFACE_MIN_YEAR = 2019;

/**
 * Restituisce l'ultimo anno disponibile per il dominio COFACE.
 * @param referenceDate
 * @returns
 */
export function getCofaceLastAvailableYear(referenceDate = new Date()): number {
    return Math.max(COFACE_MIN_YEAR, referenceDate.getFullYear() - 1);
}

export const COFACE_DEFAULT_YEAR = getCofaceLastAvailableYear();

/**
 * Anni disponibili nel filtro principale del layout.
 */
export function getCofaceYearOptions(args?: {
    startYear?: number;
    endYear?: number;
    includeYears?: Array<string | number>;
}) {
    const startYear = Math.max(COFACE_MIN_YEAR, Number(args?.startYear ?? COFACE_MIN_YEAR));
    const endYear = Math.max(startYear, Number(args?.endYear ?? COFACE_DEFAULT_YEAR));
    const years = new Set<number>();

    for (let year = startYear; year <= endYear; year += 1) {
        years.add(year);
    }

    (args?.includeYears ?? []).forEach((value) => {
        const normalized = Number(value);
        if (!Number.isFinite(normalized)) return;
        years.add(normalized);
    });

    return Array.from(years)
        .sort((a, b) => a - b)
        .map((year) => ({
            value: String(year),
            label: String(year),
        }));
}

/**
 * Formati export supportati dal backend COFACE.
 */
export const COFACE_EXPORT_FORMATS = [
    { value: "csv", label: "CSV" },
    { value: "xlsx", label: "Excel" },
] as const;

/**
 * Mapping tra chiave colonna FE e nome campo richiesto dal backend per il sort.
 */
export const COFACE_SORT_FIELD_BY_COLUMN_KEY: Record<string, string> = {
    claimCode: "claimCode",
    competenceYear: "competenceYear",
    periodLabel: "periodLabel",
    customerLabel: "customerName",
    customerCode: "customerCode",
    agentLabel: "agentName",
    reportedAt: "reportedAt",
    creditInsoluto: "creditInsoluto",
    insuredCredit: "insuredCredit",
    grossIndemnity: "grossIndemnity",
    netIndemnity: "netIndemnity",
    loss: "loss",
    attachmentsCount: "attachmentsCount",
    updatedAt: "updatedAt",
};

/**
 * Crea il draft filtri iniziale allineato all'anno corrente deciso dal layout.
 * @param year
 * @returns
 */
export const EMPTY_COFACE_FILTERS = (year: number): CofaceFiltersDraft => ({
    competenceYears: [String(year)],
    customerCode: "",
    agentName: "",
});

/**
 * Normalizza la multi-selezione anni mantenendo sempre almeno un anno selezionato.
 * @param years
 * @param fallbackYear
 * @returns
 */
export function normalizeCofaceCompetenceYears(
    years: Array<string | number>,
    fallbackYear = COFACE_DEFAULT_YEAR
): string[] {
    const normalizedYears = Array.from(
        new Set(
            (Array.isArray(years) ? years : [])
                .map((value) => Number(String(value ?? "").trim()))
                .filter((value) => Number.isFinite(value))
        )
    )
        .sort((a, b) => a - b)
        .map((value) => String(value));

    if (normalizedYears.length > 0) return normalizedYears;
    return [String(fallbackYear)];
}

/**
 * Costruisce la label compatta degli anni selezionati per tooltip e subtitle.
 * @param years
 * @returns
 */
export function buildCofaceYearsLabel(years: Array<string | number>): string {
    return normalizeCofaceCompetenceYears(years).join(", ");
}

/**
 * Bozza pratica vuota usata in apertura dialog e reset interni.
 */
export const EMPTY_COFACE_FORM_VALUES: CofaceFormValues = {
    competenceYear: "",
    claimCode: "",
    customerCode: "",
    customerName: "",
    customerMongoCustomerId: "",
    agentCode: "",
    agentName: "",
    agentOverriddenByUser: false,
    reportedAt: "",
    practiceChannel: "",
    fidoType: "",
    fidoAmount: "",
    creditInsoluto: "",
    insuredCredit: "",
    focLoss: "",
    grossIndemnity: "",
    netIndemnity: "",
    recoveries: "",
    balanceAmount: "",
    istruttoriaFees: "",
    legalFeesRecovery: "",
    unifiedContribution: "",
    interestRecovery: "",
    loss: "",
    note: "",
    sourceKind: "",
    stagedFiles: [],
};

/**
 * Campi economici mostrati nel dialog pratica e nella board dettaglio.
 */
export const COFACE_ECONOMIC_FIELDS: Array<{
    key: keyof CofaceFormValues;
    label: string;
}> = [
    { key: "fidoAmount", label: "Importo fido" },
    { key: "creditInsoluto", label: "Credito insoluto" },
    { key: "insuredCredit", label: "Credito assicurato" },
    { key: "focLoss", label: "Perdita FOC" },
    { key: "grossIndemnity", label: "Indennizzo lordo" },
    { key: "netIndemnity", label: "Indennizzo netto" },
    { key: "recoveries", label: "Recuperi" },
    { key: "balanceAmount", label: "Saldo" },
    { key: "istruttoriaFees", label: "Spese istruttoria" },
    { key: "legalFeesRecovery", label: "Recupero spese legali" },
    { key: "unifiedContribution", label: "Contributo unificato" },
    { key: "interestRecovery", label: "Recupero interessi" },
    { key: "loss", label: "Perdita" },
];

/**
 * Stati terminali del job import che interrompono il polling frontend.
 */
export const TERMINAL_IMPORT_STATUSES = new Set([
    "COMPLETED",
    "FAILED",
]);

// ——————————————————————————————————————————————————————————
// FORMATTERS & SANITIZERS
// ——————————————————————————————————————————————————————————
/**
 * Normalizza stringhe e numeri in testo trimmato, altrimenti fallback a stringa vuota.
 * @param value
 * @returns
 */
export function safeString(value: unknown): string {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

/**
 * Gestisce separatori ripetuti distinguendo gruppi migliaia da una parte decimale finale.
 * @param text
 * @param separator
 * @returns
 */
function normalizeRepeatedSeparatorNumber(text: string, separator: "." | ","): string {
    const parts = text.split(separator);
    if (parts.length <= 1) return text;
    if (parts.length === 2) {
        return separator === "," ? `${parts[0]}.${parts[1]}` : text;
    }

    const isThousandsGrouping = parts.slice(1).every((part) => /^\d{3}$/.test(part));
    if (isThousandsGrouping) {
        return parts.join("");
    }

    const decimalPart = parts.pop() ?? "";
    return `${parts.join("")}.${decimalPart}`;
}

/**
 * Normalizza input numerici sia in formato FE/API (`10005.15`) sia localizzato it-IT (`10.005,15`).
 * @param value
 * @returns
 */
function parseOptionalNumber(value: unknown): number | undefined {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : undefined;
    }

    const text = safeString(value).replace(/\s+/g, "").replace(/€/g, "");
    const sanitizedText = text.replace(/\u20AC/g, "");
    if (!sanitizedText) return undefined;

    const hasComma = sanitizedText.includes(",");
    const hasDot = sanitizedText.includes(".");

    let normalized = sanitizedText;
    if (hasComma && hasDot) {
        normalized =
            sanitizedText.lastIndexOf(",") > sanitizedText.lastIndexOf(".")
                ? sanitizedText.replace(/\./g, "").replace(",", ".")
                : sanitizedText.replace(/,/g, "");
    } else if (hasComma) {
        normalized = normalizeRepeatedSeparatorNumber(sanitizedText, ",");
    } else if (hasDot) {
        normalized = normalizeRepeatedSeparatorNumber(sanitizedText, ".");
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Converte valori numerici o stringhe localizzate in numero sicuro.
 * @param value
 * @returns
 */
export function safeNumber(value: unknown): number {
    return parseOptionalNumber(value) ?? 0;
}

/**
 * Come `safeNumber`, ma mantiene `undefined` quando l'input e realmente assente.
 * Utile per non inviare numeri zero artificiali nei payload.
 * @param value
 * @returns
 */
export function maybeNumber(value: unknown): number | undefined {
    return parseOptionalNumber(value);
}

/**
 * Formatta un importo monetario nel formato it-IT.
 * @param value
 * @returns
 */
export function formatCurrency(value: unknown): string {
    return new Intl.NumberFormat("it-IT", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 2,
    }).format(safeNumber(value));
}

/**
 * Formatta un numero intero per KPI e contatori.
 * @param value
 * @returns
 */
export function formatNumber(value: unknown): string {
    return new Intl.NumberFormat("it-IT", {
        maximumFractionDigits: 0,
    }).format(safeNumber(value));
}

/**
 * Formatta una data testuale restituendo `-` se assente.
 * @param value
 * @returns
 */
export function formatDate(value: unknown): string {
    const raw = safeString(value);
    if (!raw) return "-";

    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;

    return new Intl.DateTimeFormat("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);
}

/**
 * Formatta una data con ora/minuti per viste dettaglio e allegati.
 * @param value
 * @returns
 */
export function formatDateTime(value: unknown): string {
    const raw = safeString(value);
    if (!raw) return "-";

    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;

    return new Intl.DateTimeFormat("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

/**
 * Normalizza una data verso il formato `YYYY-MM-DD` richiesto dagli input.
 * @param value
 * @returns
 */
export function toInputDateValue(value: unknown): string {
    const raw = safeString(value);
    if (!raw) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return "";

    return date.toISOString().slice(0, 10);
}

/**
 * Serializza il sort FE nel contratto querystring atteso dal backend.
 * @param sort
 * @returns
 */
export function serializeSort(sort: CofaceSortState): string | undefined {
    const field = COFACE_SORT_FIELD_BY_COLUMN_KEY[String(sort.columnKey ?? "").trim()];
    if (!field) return undefined;
    if (sort.sortDirection === 1) return field;
    if (sort.sortDirection === 2) return `-${field}`;
    return undefined;
}

/**
 * Conta i filtri attivi e costruisce il tooltip descrittivo del top bar.
 * @param filters
 * @returns
 */
export function buildFiltersCount(filters: CofaceFiltersDraft): {
    count: number;
    tooltip: string;
} {
    const labels: string[] = [];
    labels.push(`Anni ${buildCofaceYearsLabel(filters.competenceYears)}`);
    if (safeString(filters.customerCode)) labels.push(`Cliente ${filters.customerCode}`);
    if (safeString(filters.agentName)) labels.push(`Agente ${filters.agentName}`);

    return {
        count: labels.length,
        tooltip: labels.join(" | "),
    };
}

// ——————————————————————————————————————————————————————————
// FORM VALIDATION
// ——————————————————————————————————————————————————————————
/**
 * Verifica che il draft pratica contenga almeno un valore economico compilato.
 * @param values
 * @returns
 */
export function hasAtLeastOneEconomicValue(values: CofaceFormValues): boolean {
    return COFACE_ECONOMIC_FIELDS.some((field) => safeString(values[field.key]));
}

/**
 * Validazione FE minima per creazione/modifica pratica.
 * I messaggi sono progettati per essere mostrati direttamente nel dialog.
 * @param values
 * @param mode
 * @returns
 */
export function validateCofaceForm(
    values: CofaceFormValues,
    mode: CofaceFormMode
): CofaceFormValidationErrors {
    const errors: CofaceFormValidationErrors = {};

    if (!safeString(values.customerCode)) {
        errors.customerCode = "Seleziona un cliente valido.";
    }

    if (!safeString(values.competenceYear)) {
        errors.competenceYear = "L'anno di competenza e obbligatorio.";
    }

    if (!safeString(values.reportedAt)) {
        errors.reportedAt = "La data di segnalazione e obbligatoria.";
    }

    if (!safeString(values.fidoType)) {
        errors.fidoType = "Il tipo fido e obbligatorio.";
    }

    if (mode === "create" && !safeString(values.agentCode)) {
        errors.agentCode = "Il codice agente e obbligatorio in creazione.";
    }

    if (!hasAtLeastOneEconomicValue(values)) {
        errors.economicValues = "Compila almeno un valore economico.";
    }

    return errors;
}

/**
 * Stabilisce se il dizionario errori contiene almeno una violazione.
 * @param errors
 * @returns
 */
export function hasCofaceFormValidationErrors(
    errors: CofaceFormValidationErrors
): boolean {
    return Object.keys(errors).length > 0;
}

/**
 * Restituisce il primo messaggio di validazione utile per snackbar o alert globale.
 * @param errors
 * @returns
 */
export function getFirstCofaceFormValidationMessage(
    errors: CofaceFormValidationErrors
): string {
    return (
        errors.customerCode ||
        errors.competenceYear ||
        errors.reportedAt ||
        errors.fidoType ||
        errors.agentCode ||
        errors.economicValues ||
        "Verifica i dati della pratica."
    );
}

// ——————————————————————————————————————————————————————————
// CLAIM/IMPORT NORMALIZATION HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Identificatore stabile del file selezionato per capire se preview e confirm sono allineati.
 * @param file
 * @returns
 */
export function buildImportFileKey(file?: File | null): string {
    if (!file) return "";
    return [file.name, file.size, file.lastModified].join(":");
}

/**
 * Converte un dettaglio pratica nel draft string-based usato dal dialog.
 * @param claim
 * @returns
 */
export function buildFormValuesFromClaim(claim?: CofaceClaimDetail | null): CofaceFormValues {
    if (!claim) return { ...EMPTY_COFACE_FORM_VALUES, competenceYear: String(COFACE_DEFAULT_YEAR) };

    return {
        competenceYear: safeString(claim.competenceYear),
        claimCode: safeString(claim.claimCode),
        customerCode: safeString(claim.customer?.code),
        customerName: safeString(claim.customer?.name),
        customerMongoCustomerId: safeString(claim.customer?.mongoCustomerId),
        agentCode: safeString(claim.agent?.code),
        agentName: safeString(claim.agent?.name),
        agentOverriddenByUser: Boolean(claim.agent?.overriddenByUser),
        reportedAt: toInputDateValue(claim.data?.reportedAt),
        practiceChannel: safeString(claim.data?.practiceChannel),
        fidoType: safeString(claim.data?.fidoType),
        fidoAmount: safeString(claim.data?.fidoAmount),
        creditInsoluto: safeString(claim.data?.creditInsoluto),
        insuredCredit: safeString(claim.data?.insuredCredit),
        focLoss: safeString(claim.data?.focLoss),
        grossIndemnity: safeString(
            claim.data?.grossIndemnity ?? claim.data?.grossCompensationExpected
        ),
        netIndemnity: safeString(
            claim.data?.netIndemnity ?? claim.data?.netCompensationReceived
        ),
        recoveries: safeString(claim.data?.recoveries),
        balanceAmount: safeString(claim.data?.balanceAmount),
        istruttoriaFees: safeString(claim.data?.istruttoriaFees),
        legalFeesRecovery: safeString(claim.data?.legalFeesRecovery),
        unifiedContribution: safeString(claim.data?.unifiedContribution),
        interestRecovery: safeString(claim.data?.interestRecovery),
        loss: safeString(claim.data?.loss),
        note: safeString(claim.data?.note),
        sourceKind: safeString(claim.source?.kind),
        expectedVersion: typeof claim.version === "number" ? claim.version : undefined,
        stagedFiles: [],
    };
}

/**
 * Normalizza il payload trend backend accettando shape legacy alternative.
 * @param payload
 * @returns
 */
export function normalizeTrendBuckets(payload: any): CofaceTrendBucket[] {
    const rows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.buckets)
                ? payload.buckets
                : [];

    return rows.map((row: any) => ({
        ...row,
        label:
            safeString(row?.monthLabel) ||
            safeString(row?.label) ||
            safeString(row?.periodLabel) ||
            safeString(row?.period) ||
            safeString(row?.competenceYear) ||
            safeString(row?.year) ||
            "-",
        year:
            row?.competenceYear != null
                ? Number(row.competenceYear)
                : row?.year != null
                    ? Number(row.year)
                    : undefined,
        competenceYear:
            row?.competenceYear != null
                ? Number(row.competenceYear)
                : row?.year != null
                    ? Number(row.year)
                    : undefined,
        month: row?.month != null ? Number(row.month) : undefined,
        monthLabel: safeString(row?.monthLabel) || undefined,
        claimsCount:
            row?.claimsCount != null
                ? safeNumber(row.claimsCount)
                : row?.totalClaims != null
                    ? safeNumber(row.totalClaims)
                    : undefined,
        unpaidCredit: safeNumber(
            row?.insoluti ?? row?.unpaidCredit ?? row?.creditInsoluto
        ),
        insuredCredit: safeNumber(
            row?.insolutiAssicurati ?? row?.insuredCredit
        ),
        grossCompensationExpected: safeNumber(
            row?.indennizziLordi ??
                row?.grossCompensationExpected ??
                row?.grossIndemnity
        ),
        netCompensationReceived: safeNumber(
            row?.indennizziNetti ??
                row?.netCompensationReceived ??
                row?.netIndemnity
        ),
        losses:
            safeNumber(row?.perditeFoc ?? row?.focLoss) +
            safeNumber(row?.perdite ?? row?.losses ?? row?.loss),
        recoveries: safeNumber(row?.recuperi ?? row?.recoveries),
    }));
}

// ——————————————————————————————————————————————————————————
// CHARTS & AGGREGATIONS
// ——————————————————————————————————————————————————————————
/**
 * Decide la visualizzazione grafica in base al numero di bucket ricevuti.
 * @param data
 * @returns
 */
export function getCofaceTrendVisualizationMode(
    data: CofaceTrendBucket[]
): "empty" | "single-year" | "multi-year" {
    if (!Array.isArray(data) || data.length === 0) return "empty";
    if (data.length === 1) return "single-year";
    return "multi-year";
}

/**
 * Costruisce lo snapshot portafoglio per il grafico bar a bucket singolo.
 * @param totals
 * @returns
 */
export function buildCofacePortfolioSnapshotRows(
    totals?: CofaceTotals | null
): CofacePortfolioSnapshotRow[] {
    return [
        {
            key: "unpaidCredit",
            label: "Insoluti",
            value: safeNumber(totals?.unpaidCredit),
            color: "var(--nex-color-warning)",
        },
        {
            key: "insuredCredit",
            label: "Insoluti assicurati",
            value: safeNumber(totals?.insuredCredit),
            color: "var(--nex-color-info)",
        },
        {
            key: "grossCompensationExpected",
            label: "Indennizzi lordi",
            value: safeNumber(totals?.grossCompensationExpected),
            color: "var(--nex-color-evolution-ink)",
        },
        {
            key: "netCompensationReceived",
            label: "Indennizzi netti",
            value: safeNumber(totals?.netCompensationReceived),
            color: "var(--nex-color-success)",
        },
        {
            key: "losses",
            label: "Perdite",
            value: safeNumber(totals?.losses),
            color: "var(--nex-color-danger)",
        },
        {
            key: "recoveries",
            label: "Recuperi",
            value: safeNumber(totals?.recoveries),
            color: "var(--nex-color-core-ink)",
        },
    ];
}

/**
 * Somma i recuperi visibili di una singola pratica includendo spese e interessi.
 * @param claim
 * @returns
 */
export function calculateCofaceClaimRecoveries(
    claim?: Pick<CofaceClaimListItem, "data"> | null
): number {
    return (
        safeNumber(claim?.data?.recoveries) +
        safeNumber(claim?.data?.legalFeesRecovery) +
        safeNumber(claim?.data?.interestRecovery)
    );
}

/**
 * Somma i recuperi dell'intero dataset pratiche caricato in memoria.
 * @param claims
 * @returns
 */
export function sumCofaceClaimRecoveries(claims: CofaceClaimListItem[]): number {
    return (Array.isArray(claims) ? claims : []).reduce(
        (total, claim) => total + calculateCofaceClaimRecoveries(claim),
        0
    );
}

/**
 * Sceglie tra recuperi aggregati backend e recuperi ricalcolati localmente se il dataset e completo.
 * @param args
 * @returns
 */
export function resolveEffectiveCofaceRecoveries(args: {
    baseRecoveries?: unknown;
    claims: CofaceClaimListItem[];
    totalClaims: number;
}): number {
    const { baseRecoveries, claims, totalClaims } = args;
    if (hasCompleteCofaceClaimsDataset(claims, totalClaims)) {
        return sumCofaceClaimRecoveries(claims);
    }

    return safeNumber(baseRecoveries);
}

/**
 * Applica gli aggiustamenti FE ai KPI aggregati, senza perdere il payload originale.
 * @param totals
 * @param claims
 * @param totalClaims
 * @returns
 */
export function buildEffectiveCofaceTotals(
    totals: CofaceTotals | null,
    claims: CofaceClaimListItem[],
    totalClaims: number
): CofaceTotals | null {
    if (!totals) return null;

    return {
        ...totals,
        recoveries: resolveEffectiveCofaceRecoveries({
            baseRecoveries: totals.recoveries,
            claims,
            totalClaims,
        }),
    };
}

/**
 * Rapporto tra credito assicurato e insoluto totale.
 * @param totals
 * @returns
 */
export function calculateCofaceCoverageRatio(totals?: CofaceTotals | null): number | null {
    const unpaidCredit = safeNumber(totals?.unpaidCredit);
    const insuredCredit = safeNumber(totals?.insuredCredit);
    if (unpaidCredit <= 0) return null;
    return insuredCredit / unpaidCredit;
}

/**
 * Rapporto tra indennizzo netto incassato e lordo atteso.
 * @param totals
 * @returns
 */
export function calculateCofaceNetYieldRatio(totals?: CofaceTotals | null): number | null {
    const gross = safeNumber(totals?.grossCompensationExpected);
    const net = safeNumber(totals?.netCompensationReceived);
    if (gross <= 0) return null;
    return net / gross;
}

/**
 * Verifica se il dataset pratiche locale copre davvero il totale filtrato.
 * Serve a capire quando e sicuro calcolare breakdown locali.
 * @param claims
 * @param totalClaims
 * @returns
 */
export function hasCompleteCofaceClaimsDataset(
    claims: CofaceClaimListItem[],
    totalClaims: number
): boolean {
    if (!Array.isArray(claims) || claims.length === 0) return false;
    if (!Number.isFinite(totalClaims) || totalClaims <= 0) return false;
    return claims.length === totalClaims;
}

/**
 * Costruisce il breakdown per claim/cliente usato dal grafico composed.
 * @param claims
 * @returns
 */
export function buildCofaceClaimBreakdownRows(
    claims: CofaceClaimListItem[]
): CofaceClaimBreakdownRow[] {
    return (Array.isArray(claims) ? claims : [])
        .map((claim) => {
            const customerCode = safeString(claim?.customer?.code);
            const customerName = safeString(claim?.customer?.name);
            const claimCode = safeString(claim?.claimCode) || "-";
            const competenceYearLabel = safeString(claim?.competenceYear) || "-";
            const unpaidCredit = safeNumber(
                claim?.data?.creditInsoluto ?? claim?.data?.unpaidCredit
            );
            const insuredCredit = safeNumber(claim?.data?.insuredCredit);
            const netIndemnity = safeNumber(
                claim?.data?.netIndemnity ?? claim?.data?.netCompensationReceived
            );

            return {
                key: safeString(claim?._id) || claimCode,
                claimCode,
                customerCodeLabel: customerCode || claimCode || "-",
                customerDisplayLabel:
                    (customerCode && customerName
                        ? `${customerCode} - ${customerName}`
                        : customerName || customerCode) ||
                    claimCode ||
                    "-",
                competenceYearLabel,
                unpaidCredit,
                insuredCredit,
                uncoveredCredit: Math.max(unpaidCredit - insuredCredit, 0),
                netIndemnity,
            };
        })
        .sort((left, right) => right.unpaidCredit - left.unpaidCredit);
}
