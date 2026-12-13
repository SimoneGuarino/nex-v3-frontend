import { format, startOfMonth } from "date-fns";
import type {
    AnalyticsPeriod,
    AnalyticsCustomerSelection,
    AnalyticsFiltersDraft,
    AnalyticsGranularity,
    AnalyticsSectionKey,
    AppliedAnalyticsFilters,
    SummaryDrilldownSeriesItem,
    SummaryResponse,
    SummarySeriesItem,
} from "../types/analytics";

const currencyFormatter = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("it-IT", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

const MS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MS_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR * SECONDS_PER_MINUTE * MS_PER_SECOND;

/** Timezone di business delle analytics Quotazioni. Non dipende dal timezone del browser. */
export const ANALYTICS_TIMEZONE = "Europe/Rome";
/** Una serie giornaliera oltre questa soglia diventa poco leggibile e troppo costosa. */
export const ANALYTICS_MAX_DAY_RANGE_DAYS = 45;
/** Oltre questa soglia il dettaglio settimanale viene promosso a mensile. */
export const ANALYTICS_MAX_WEEK_RANGE_DAYS = 180;
/** Guardia assoluta per evitare query analitiche non bounded dal pannello. */
export const ANALYTICS_MAX_RANGE_DAYS = 1_830;

type AnalyticsCalendarParts = {
    year: number;
    month: number;
    day: number;
};

const analyticsTimeZoneDateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: ANALYTICS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
});

/** Seleziona la Panoramica e le sole sezioni operative già consultate dall'utente. */
export function getRequestedAnalyticsSections(
    visibleSections: AnalyticsSectionKey[],
    requestedSections: ReadonlySet<AnalyticsSectionKey>
): AnalyticsSectionKey[] {
    return visibleSections.filter(
        (section) => section === "summary" || requestedSections.has(section)
    );
}

/** Interpreta YYYY-MM-DD come data di calendario, senza applicare il timezone del browser. */
function toDateFromInput(value: string): Date | null {
    const raw = String(value ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

    const [yearStr, monthStr, dayStr] = raw.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
        return null;
    }

    const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    // Date.UTC normalizza automaticamente giorni inesistenti: il confronto li rifiuta invece di spostarli al mese seguente.
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
}

/** Estrae la data di calendario nel timezone Analytics da un istante assoluto. */
function getAnalyticsCalendarParts(date: Date): AnalyticsCalendarParts | null {
    if (Number.isNaN(date.getTime())) return null;

    const parts = analyticsTimeZoneDateTimeFormatter.formatToParts(date);
    const values = new Map(parts.map((part) => [part.type, part.value]));
    const year = Number(values.get("year"));
    const month = Number(values.get("month"));
    const day = Number(values.get("day"));

    if (![year, month, day].every(Number.isFinite)) return null;
    return { year, month, day };
}

/** Calcola l'offset effettivo Europe/Rome per un istante, includendo ora legale/solare. */
function getAnalyticsTimezoneOffsetMs(date: Date): number | null {
    if (Number.isNaN(date.getTime())) return null;

    const parts = analyticsTimeZoneDateTimeFormatter.formatToParts(date);
    const values = new Map(parts.map((part) => [part.type, part.value]));
    const year = Number(values.get("year"));
    const month = Number(values.get("month"));
    const day = Number(values.get("day"));
    const hour = Number(values.get("hour"));
    const minute = Number(values.get("minute"));
    const second = Number(values.get("second"));

    if (![year, month, day, hour, minute, second].every(Number.isFinite)) return null;

    const representedAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const instantWithoutMs = Math.floor(date.getTime() / MS_PER_SECOND) * MS_PER_SECOND;
    return representedAsUtc - instantWithoutMs;
}

/** Converte la mezzanotte di calendario Europe/Rome nel corrispondente istante UTC. */
function analyticsLocalMidnightToUtc(value: string): Date | null {
    const calendarDate = toDateFromInput(value);
    if (!calendarDate) return null;

    const localAsUtc = calendarDate.getTime();
    let candidateMs = localAsUtc;

    // Due/tre iterazioni coprono il cambio DST senza hardcodare CET/CEST.
    for (let index = 0; index < 3; index += 1) {
        const offsetMs = getAnalyticsTimezoneOffsetMs(new Date(candidateMs));
        if (offsetMs === null) return null;
        const nextCandidateMs = localAsUtc - offsetMs;
        if (nextCandidateMs === candidateMs) break;
        candidateMs = nextCandidateMs;
    }

    return new Date(candidateMs);
}

/** Aggiunge giorni sul calendario, non millisecondi, per restare corretto sui cambi DST. */
function addAnalyticsCalendarDays(date: Date, amount: number): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + amount));
}

/** Serializza una pseudo-data UTC usata esclusivamente per aritmetica di calendario. */
function formatAnalyticsCalendarDate(date: Date): string {
    const year = String(date.getUTCFullYear()).padStart(4, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/** Converte un istante API in una pseudo-data UTC che rappresenta il giorno Europe/Rome. */
function toAnalyticsCalendarDateFromInstant(value: string): Date | null {
    const instant = new Date(value);
    if (Number.isNaN(instant.getTime())) return null;

    const parts = getAnalyticsCalendarParts(instant);
    if (!parts) return null;
    return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

/** Normalizza i clienti applicati eliminando codici vuoti o duplicati e preservando il primo ordine. */
function normalizeAppliedCustomers(
    selections: AnalyticsCustomerSelection[]
): AppliedAnalyticsFilters["customerCodes"] {
    const customers = new Map<string, AppliedAnalyticsFilters["customerCodes"][number]>();

    for (const customer of selections) {
        const code = String(customer.codiceCliente ?? "").trim();
        if (!code || customers.has(code)) continue;

        const ragioneSociale = String(customer.ragioneSociale ?? "").trim();
        customers.set(code, {
            code,
            ragioneSociale,
            label: ragioneSociale ? `${ragioneSociale} (${code})` : code,
        });
    }

    return Array.from(customers.values());
}

/** Allinea una data di calendario all'inizio del bucket richiesto, sempre in UTC logico. */
function alignBucketDate(date: Date, granularity: AnalyticsGranularity): Date {
    if (granularity === "day") {
        return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    }

    if (granularity === "week") {
        // getUTCDay: domenica=0; il backend tronca le settimane a lunedi.
        const daysSinceMonday = (date.getUTCDay() + 6) % 7;
        return addAnalyticsCalendarDays(date, -daysSinceMonday);
    }

    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/** Serializza un bucket nel formato previsto dalle serie backend. */
function formatBucket(date: Date, granularity: AnalyticsGranularity): string {
    if (granularity === "month") {
        return formatAnalyticsCalendarDate(date).slice(0, 7);
    }

    return formatAnalyticsCalendarDate(date);
}

/** Avanza esattamente di un bucket rispettando la granularita selezionata. */
function nextBucket(date: Date, granularity: AnalyticsGranularity): Date {
    if (granularity === "day") return addAnalyticsCalendarDays(date, 1);
    if (granularity === "week") return addAnalyticsCalendarDays(date, 7);
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

/** Restituisce i filtri iniziali della dashboard per il mese corrente. */
export function defaultAnalyticsDraftFilters(): AnalyticsFiltersDraft {
    const defaultPeriod = getDefaultAnalyticsPeriodRange();

    return {
        from: defaultPeriod.from,
        to: defaultPeriod.to,
        granularity: "day",
        tipologie: [],
        agentIds: [],
        customerSelections: [],
        buyerCodes: [],
        brands: [],
        minRequestedRows: "5",
    };
}

/** Calcola l'intervallo inclusivo del mese corrente secondo il calendario Europe/Rome. */
export function getDefaultAnalyticsPeriodRange(
    referenceDate = new Date()
): Pick<AnalyticsFiltersDraft, "from" | "to"> {
    const parts = getAnalyticsCalendarParts(referenceDate);
    if (!parts) {
        return {
            from: format(startOfMonth(referenceDate), "yyyy-MM-dd"),
            to: format(referenceDate, "yyyy-MM-dd"),
        };
    }

    const currentDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    const firstOfMonth = new Date(Date.UTC(parts.year, parts.month - 1, 1));
    return {
        from: formatAnalyticsCalendarDate(firstOfMonth),
        to: formatAnalyticsCalendarDate(currentDate),
    };
}

/** Conta i criteri applicati trattando l'intervallo date come un unico filtro. */
export function getAppliedAnalyticsFiltersCount(appliedFilters: AppliedAnalyticsFilters): number {
    let count = 0;

    if (appliedFilters.from && appliedFilters.to) count += 1;
    if (appliedFilters.granularity !== "day") count += 1;
    count += appliedFilters.tipologie.length;
    count += appliedFilters.agentIds.length;
    count += appliedFilters.customerCodes.length;
    count += appliedFilters.buyerCodes.length;
    count += appliedFilters.brands.length;
    if (appliedFilters.minRequestedRows !== 5) count += 1;

    return count;
}

/** Elimina valori vuoti e duplicati preservando il primo ordine di comparsa. */
export function normalizeUniqueStrings(values: string[]): string[] {
    return Array.from(new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean)));
}

/** Converte la soglia brand in un intero positivo o usa il valore predefinito. */
export function normalizeMinRequestedRows(value: string): number {
    const parsed = Number.parseInt(String(value ?? "").trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
        return 5;
    }

    return parsed;
}

/** Restituisce i giorni di calendario inclusi nella selezione utente. */
export function getAnalyticsSelectedRangeDays(from: string, to: string): number | null {
    const fromDate = toDateFromInput(from);
    const toDate = toDateFromInput(to);
    if (!fromDate || !toDate || fromDate > toDate) return null;
    return Math.floor((toDate.getTime() - fromDate.getTime()) / MS_PER_DAY) + 1;
}

/** Promuove solo le granularita troppo fini, preservando una scelta utente gia piu aggregata. */
export function normalizeAnalyticsGranularityForRange(
    granularity: AnalyticsGranularity,
    rangeDays: number
): AnalyticsGranularity {
    if (rangeDays > ANALYTICS_MAX_WEEK_RANGE_DAYS && granularity !== "month") {
        return "month";
    }

    if (rangeDays > ANALYTICS_MAX_DAY_RANGE_DAYS && granularity === "day") {
        return "week";
    }

    return granularity;
}

/** Valida e normalizza la bozza UI nel formato stabile usato da cache e richieste HTTP. */
export function toAppliedAnalyticsFilters(
    draft: AnalyticsFiltersDraft
): { ok: true; filters: AppliedAnalyticsFilters } | { ok: false; error: string } {
    const rawFrom = String(draft.from ?? "").trim();
    const rawTo = String(draft.to ?? "").trim();
    const defaultPeriod = !rawFrom && !rawTo ? getDefaultAnalyticsPeriodRange() : null;
    const from = rawFrom || defaultPeriod?.from || "";
    const to = rawTo || defaultPeriod?.to || "";

    if ((rawFrom && !rawTo) || (!rawFrom && rawTo)) {
        return {
            ok: false,
            error: 'I campi "Da" e "A" devono essere valorizzati insieme.',
        };
    }

    let normalizedGranularity = draft.granularity;
    if (from && to) {
        const fromDate = toDateFromInput(from);
        const toDate = toDateFromInput(to);

        if (!fromDate || !toDate) {
            return {
                ok: false,
                error: "Intervallo date non valido.",
            };
        }

        if (fromDate > toDate) {
            return {
                ok: false,
                error: 'La data "Da" deve essere precedente o uguale alla data "A".',
            };
        }

        const rangeDays = getAnalyticsSelectedRangeDays(from, to);
        if (!rangeDays || rangeDays > ANALYTICS_MAX_RANGE_DAYS) {
            return {
                ok: false,
                error: `L'intervallo massimo consentito per le analytics e di ${ANALYTICS_MAX_RANGE_DAYS} giorni.`,
            };
        }

        normalizedGranularity = normalizeAnalyticsGranularityForRange(draft.granularity, rangeDays);
    }

    return {
        ok: true,
        filters: {
            from,
            to,
            granularity: normalizedGranularity,
            tipologie: normalizeUniqueStrings(draft.tipologie) as AppliedAnalyticsFilters["tipologie"],
            agentIds: normalizeUniqueStrings(draft.agentIds),
            customerCodes: normalizeAppliedCustomers(draft.customerSelections),
            buyerCodes: normalizeUniqueStrings(draft.buyerCodes.map((value) => value.toUpperCase())),
            brands: normalizeUniqueStrings(draft.brands.map((value) => value.toUpperCase())),
            minRequestedRows: normalizeMinRequestedRows(draft.minRequestedRows),
        },
    };
}

/** Confronta una bozza normalizzata con i filtri realmente applicati. */
export function isDraftEquivalentToApplied(
    draft: AnalyticsFiltersDraft,
    applied: AppliedAnalyticsFilters
): boolean {
    const normalizedDraft = toAppliedAnalyticsFilters(draft);
    if (!normalizedDraft.ok) return false;

    return JSON.stringify(normalizedDraft.filters) === JSON.stringify(applied);
}

/** Ricostruisce l'opzione cliente richiesta dai controlli partendo dal filtro applicato. */
function toCustomerSelection(
    customer: AppliedAnalyticsFilters["customerCodes"][number]
): AnalyticsCustomerSelection {
    const code = String(customer.code ?? "").trim();
    const rawLabel = String(customer.label ?? "").trim();
    const suffix = code ? `(${code})` : "";
    const ragioneSociale =
        String(customer.ragioneSociale ?? "").trim() ||
        (suffix && rawLabel.endsWith(suffix)
            ? rawLabel.slice(0, rawLabel.length - suffix.length).trim()
            : rawLabel !== code
                ? rawLabel
                : "");

    return {
        id: code,
        codiceCliente: code,
        ragioneSociale,
    };
}

/** Ricostruisce una bozza editabile senza condividere gli array dello stato applicato. */
export function toAnalyticsDraftFilters(applied: AppliedAnalyticsFilters): AnalyticsFiltersDraft {
    return {
        from: applied.from,
        to: applied.to,
        granularity: applied.granularity,
        tipologie: [...applied.tipologie],
        agentIds: [...applied.agentIds],
        customerSelections: applied.customerCodes.map(toCustomerSelection),
        buyerCodes: [...applied.buyerCodes],
        brands: [...applied.brands],
        minRequestedRows: String(applied.minRequestedRows),
    };
}

/** Converte la mezzanotte Europe/Rome della data iniziale nel timestamp UTC dell'API. */
export function toApiDateStart(value: string): string | null {
    const date = analyticsLocalMidnightToUtc(value);
    return date ? date.toISOString() : null;
}

/** Converte il giorno successivo alla data finale nella mezzanotte Europe/Rome, come limite esclusivo. */
export function toApiDateExclusiveEnd(value: string): string | null {
    const date = toDateFromInput(value);
    if (!date) return null;

    const nextCalendarDate = formatAnalyticsCalendarDate(addAnalyticsCalendarDays(date, 1));
    const exclusiveEnd = analyticsLocalMidnightToUtc(nextCalendarDate);
    return exclusiveEnd ? exclusiveEnd.toISOString() : null;
}

/** Inserisce i bucket mancanti nella serie Summary senza alterare quelli ricevuti. */
export function fillSparseSummarySeries(response: SummaryResponse): SummaryResponse {
    if (!Array.isArray(response.series)) {
        return response;
    }

    const from = toAnalyticsCalendarDateFromInstant(response.period.from);
    const to = toAnalyticsCalendarDateFromInstant(response.period.to);
    if (!from || !to) {
        return response;
    }

    const seriesMap = new Map<string, SummarySeriesItem>();
    for (const item of response.series) {
        seriesMap.set(item.bucket, item);
    }

    const filled: SummarySeriesItem[] = [];
    let cursor = alignBucketDate(from, response.period.granularity);

    while (cursor < to) {
        const bucket = formatBucket(cursor, response.period.granularity);
        filled.push(
            seriesMap.get(bucket) ?? {
                bucket,
                createdQuotes: 0,
                okQuotes: 0,
                koQuotes: 0,
                annullate: 0,
                pendingQuotes: 0,
                quotedValue: 0,
                wonQuotedValue: 0,
                linkedQuotedValue: 0,
                linkedWonRows: 0,
            }
        );
        cursor = nextBucket(cursor, response.period.granularity);
    }

    return {
        ...response,
        series: filled,
    };
}

/** Inserisce i bucket mancanti in una serie di drilldown usando valori numerici nulli. */
export function fillSparseDrilldownSeries(
    period: Pick<AnalyticsPeriod, "from" | "to" | "granularity">,
    items: SummaryDrilldownSeriesItem[]
): SummaryDrilldownSeriesItem[] {
    const from = toAnalyticsCalendarDateFromInstant(period.from);
    const to = toAnalyticsCalendarDateFromInstant(period.to);
    if (!from || !to) {
        return items;
    }

    const seriesMap = new Map<string, SummaryDrilldownSeriesItem>();
    for (const item of items) {
        seriesMap.set(item.bucket, item);
    }

    const filled: SummaryDrilldownSeriesItem[] = [];
    let cursor = alignBucketDate(from, period.granularity);

    while (cursor < to) {
        const bucket = formatBucket(cursor, period.granularity);
        filled.push(
            seriesMap.get(bucket) ?? {
                bucket,
                value: 0,
                secondaryValue: 0,
                tertiaryValue: 0,
            }
        );
        cursor = nextBucket(cursor, period.granularity);
    }

    return filled;
}

/** Formatta un importo Analytics in euro secondo la lingua italiana. */
export function formatAnalyticsCurrency(value: number): string {
    return currencyFormatter.format(Number(value ?? 0));
}

/** Formatta un conteggio Analytics senza decimali. */
export function formatAnalyticsInteger(value: number): string {
    return integerFormatter.format(Number(value ?? 0));
}

/** Formatta una percentuale Analytics con al massimo due decimali. */
export function formatAnalyticsPercent(value: number): string {
    return `${percentFormatter.format(Number(value ?? 0))}%`;
}

/** Normalizza il numero di campioni evitando valori negativi o non finiti. */
function normalizeAnalyticsSamples(samples: number | undefined): number {
    const numeric = Math.trunc(Number(samples ?? 0));
    if (!Number.isFinite(numeric) || numeric <= 0) {
        return 0;
    }

    return numeric;
}

/** Restituisce una durata valida in millisecondi oppure segnala l'assenza del dato. */
function normalizeDurationValue(ms: number | undefined): number | null {
    const numeric = Number(ms ?? 0);
    if (!Number.isFinite(numeric) || numeric < 0) {
        return null;
    }

    return numeric;
}

/** Formatta una durata media soltanto quando esistono durata e campioni validi. */
export function formatAnalyticsDurationMs(
    ms: number | undefined,
    samples: number | undefined
): string {
    if (normalizeAnalyticsSamples(samples) <= 0) {
        return "N/D";
    }

    const durationMs = normalizeDurationValue(ms);
    if (durationMs === null) {
        return "N/D";
    }

    const totalSeconds = Math.max(0, Math.round(durationMs / MS_PER_SECOND));
    if (totalSeconds < SECONDS_PER_MINUTE) {
        return `${totalSeconds}s`;
    }

    const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
    const seconds = totalSeconds % SECONDS_PER_MINUTE;
    if (totalMinutes < MINUTES_PER_HOUR) {
        return `${totalMinutes}m ${seconds}s`;
    }

    const totalHours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
    const minutes = totalMinutes % MINUTES_PER_HOUR;
    if (totalHours < HOURS_PER_DAY) {
        return `${totalHours}h ${minutes}m`;
    }

    const days = Math.floor(totalHours / HOURS_PER_DAY);
    const hours = totalHours % HOURS_PER_DAY;
    return `${days}g ${hours}h`;
}

/** Produce l'etichetta singolare o plurale del numero di campioni. */
export function formatAnalyticsSampleLabel(samples: number | undefined): string {
    const normalizedSamples = normalizeAnalyticsSamples(samples);
    return `${integerFormatter.format(normalizedSamples)} ${normalizedSamples === 1 ? "campione" : "campioni"}`;
}

/** Combina durata media e numerosita del campione in una singola stringa. */
export function formatAnalyticsDurationWithSamples(
    ms: number | undefined,
    samples: number | undefined
): string {
    const durationLabel = formatAnalyticsDurationMs(ms, samples);
    if (durationLabel === "N/D") {
        return durationLabel;
    }

    return `${durationLabel} (${formatAnalyticsSampleLabel(samples)})`;
}

/** Formatta una pseudo-data UTC senza dipendere dal timezone della macchina/browser. */
function formatAnalyticsCalendarLabel(date: Date, includeYear = true): string {
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return includeYear ? `${day}/${month}/${date.getUTCFullYear()}` : `${day}/${month}`;
}

/** Trasforma la chiave tecnica di un bucket in un'etichetta italiana leggibile. */
export function formatAnalyticsBucketLabel(
    bucket: string,
    granularity: AnalyticsGranularity
): string {
    if (granularity === "month") {
        const parsed = toDateFromInput(`${bucket}-01`);
        if (!parsed) return bucket;
        return new Intl.DateTimeFormat("it-IT", {
            month: "short",
            year: "2-digit",
            timeZone: "UTC",
        }).format(parsed);
    }

    const parsed = toDateFromInput(bucket);
    if (!parsed) return bucket;

    if (granularity === "week") {
        return `W ${formatAnalyticsCalendarLabel(parsed, false)}`;
    }

    return formatAnalyticsCalendarLabel(parsed, false);
}

/** Risolve input UI date-only o timestamp API in una data di calendario Analytics. */
function resolveAnalyticsCalendarDate(value: string): Date | null {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return toDateFromInput(value);
    }
    return toAnalyticsCalendarDateFromInstant(value);
}

/** Formatta un intervallo API gestendo correttamente l'estremo finale esclusivo anche nei cambi DST. */
function formatAnalyticsRangeLabel(from: string, to: string, inclusiveEnd: boolean): string {
    if (!from || !to) return "";

    const resolvedFrom = resolveAnalyticsCalendarDate(from);
    const resolvedToRaw = resolveAnalyticsCalendarDate(to);
    if (!resolvedFrom || !resolvedToRaw) return "";

    const resolvedTo = inclusiveEnd ? resolvedToRaw : addAnalyticsCalendarDays(resolvedToRaw, -1);
    return `${formatAnalyticsCalendarLabel(resolvedFrom)} → ${formatAnalyticsCalendarLabel(resolvedTo)}`;
}

/** Formatta l'intervallo inclusivo selezionato nei controlli della UI. */
export function formatAnalyticsUiPeriodLabel(from: string, to: string): string {
    return formatAnalyticsRangeLabel(from, to, true);
}

/** Formatta il periodo restituito dall'API, il cui estremo finale e esclusivo. */
export function formatAnalyticsPeriodLabel(from: string, to: string): string {
    return formatAnalyticsRangeLabel(from, to, false);
}