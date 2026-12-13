import type { CofaceClaimListItem, CofaceFormValues } from "./types";
import {
    COFACE_ECONOMIC_FIELDS,
    formatCurrency,
    formatDate,
    formatDateTime,
    safeNumber,
    safeString,
} from "./utils";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export type CofaceClaimCardMetricTone = "default" | "primary";

/**
 * Metrica evidenziata nel tab di sintesi della card.
 */
export type CofaceClaimCardMetric = {
    key: string;
    label: string;
    value: string;
    helper?: string;
    tone?: CofaceClaimCardMetricTone;
};

/**
 * Riga key/value riusabile per tab economici e dettagli.
 */
export type CofaceClaimCardRow = {
    key: string;
    label: string;
    value: string;
    isEmpty: boolean;
};

/**
 * View-model completo consumato da `CofaceClaimsBoard`.
 */
export type CofaceClaimCardModel = {
    id: string;
    primaryPill: string;
    secondaryPill?: string;
    provenanceLabel?: string;
    title: string;
    metaItems: string[];
    customerCode: string;
    agentDisplay: string;
    reportedAtLabel: string;
    attachmentsLabel: string;
    summaryMetrics: CofaceClaimCardMetric[];
    economicRows: CofaceClaimCardRow[];
    detailRows: CofaceClaimCardRow[];
    note: string;
    noteEmpty: boolean;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Stabilisce se un valore e abbastanza significativo da essere mostrato in UI.
 * @param value
 * @returns
 */
function hasDisplayValue(value: unknown): boolean {
    if (typeof value === "number") return Number.isFinite(value);
    return safeString(value).length > 0;
}

/**
 * Format condizionale per importi economici.
 * @param value
 * @returns
 */
function formatMaybeCurrency(value: unknown): string {
    return hasDisplayValue(value) ? formatCurrency(value) : "-";
}

/**
 * Format condizionale per date semplici.
 * @param value
 * @returns
 */
function formatMaybeDate(value: unknown): string {
    return hasDisplayValue(value) ? formatDate(value) : "-";
}

/**
 * Format condizionale per date/ore.
 * @param value
 * @returns
 */
function formatMaybeDateTime(value: unknown): string {
    return hasDisplayValue(value) ? formatDateTime(value) : "-";
}

/**
 * Riallinea alcune chiavi economiche FE con le varianti legacy del backend.
 * @param claim
 * @param key
 * @returns
 */
function getClaimEconomicValue(
    claim: CofaceClaimListItem,
    key: keyof CofaceFormValues
): unknown {
    switch (key) {
        case "grossIndemnity":
            return claim.data?.grossIndemnity ?? claim.data?.grossCompensationExpected;
        case "netIndemnity":
            return claim.data?.netIndemnity ?? claim.data?.netCompensationReceived;
        default:
            return claim.data?.[key];
    }
}

/**
 * Costruisce una riga dettagli pronta per il rendering.
 * @param label
 * @param value
 * @param key
 * @returns
 */
function buildDetailRow(label: string, value: string, key: string): CofaceClaimCardRow {
    return {
        key,
        label,
        value: value || "-",
        isEmpty: !value || value === "-",
    };
}


// ——————————————————————————————————————————————————————————
// MAIN BUILDER
// ——————————————————————————————————————————————————————————
/**
 * Converte una pratica raw nel view-model completo usato dalla board a card.
 * @param claim
 * @returns
 */
export function buildCofaceClaimCardModel(claim: CofaceClaimListItem): CofaceClaimCardModel {
    const id = safeString(claim?._id);
    const customerCode = safeString(claim?.customer?.code);
    const customerName = safeString(claim?.customer?.name);
    const agentCode = safeString(claim?.agent?.code);
    const agentName = safeString(claim?.agent?.name);
    const agentDisplay = agentName || agentCode;
    const reportedAt = claim?.data?.reportedAt;
    const practiceChannel = safeString(claim?.data?.practiceChannel);
    const sourceLabel = safeString(claim?.source?.label);
    const sourceKind = safeString(claim?.source?.kind);
    const note = safeString(claim?.data?.note);
    const grossIndemnity = claim?.data?.grossIndemnity ?? claim?.data?.grossCompensationExpected;
    const netIndemnity = claim?.data?.netIndemnity ?? claim?.data?.netCompensationReceived;
    const attachmentsCount = Math.max(0, safeNumber(claim?.attachmentsCount));
    const year = safeString(claim?.competenceYear);
    const title = customerName || customerCode || id || "Pratica COFACE";

    return {
        id,
        primaryPill: year ? `COFACE ${year}` : "COFACE",
        secondaryPill: practiceChannel || sourceLabel || sourceKind || undefined,
        provenanceLabel: sourceKind || sourceLabel || undefined,
        title,
        metaItems: [
            customerCode ? `Cliente ${customerCode}` : "",
            agentDisplay ? `Agente ${agentDisplay}` : "",
        ].filter(Boolean),
        customerCode,
        agentDisplay,
        reportedAtLabel: formatMaybeDate(reportedAt),
        attachmentsLabel: attachmentsCount === 1 ? "1 allegato" : `${attachmentsCount} allegati`,
        summaryMetrics: [
            {
                key: "creditInsoluto",
                label: "Credito insoluto",
                value: formatMaybeCurrency(claim?.data?.creditInsoluto),
            },
            {
                key: "insuredCredit",
                label: "Credito assicurato",
                value: formatMaybeCurrency(claim?.data?.insuredCredit),
            },
            {
                key: "netIndemnity",
                label: "Indennizzo netto",
                value: formatMaybeCurrency(netIndemnity),
                helper: hasDisplayValue(grossIndemnity)
                    ? `Lordo: ${formatCurrency(grossIndemnity)}`
                    : undefined,
                tone: "primary",
            },
            {
                key: "loss",
                label: "Perdita",
                value: formatMaybeCurrency(claim?.data?.loss) + formatMaybeCurrency(claim?.data?.focLoss),
            },
        ],
        economicRows: COFACE_ECONOMIC_FIELDS.map((field) => {
            const value = getClaimEconomicValue(claim, field.key);

            return {
                key: String(field.key),
                label: field.label,
                value: formatMaybeCurrency(value),
                isEmpty: !hasDisplayValue(value),
            };
        }),
        detailRows: [
            buildDetailRow("Segnalato il", formatMaybeDate(reportedAt), "reportedAt"),
            buildDetailRow("Ultimo aggiornamento", formatMaybeDateTime(claim?.updatedAt), "updatedAt"),
            buildDetailRow("Tipo fido", safeString(claim?.data?.fidoType) || "-", "fidoType"),
            buildDetailRow("Canale pratica", practiceChannel || "-", "practiceChannel"),
            buildDetailRow("Provenienza", sourceLabel || sourceKind || "-", "source"),
            buildDetailRow("Codice cliente", customerCode || "-", "customerCode"),
            buildDetailRow("Codice agente", agentCode || "-", "agentCode"),
            buildDetailRow("Nome agente", agentName || "-", "agentName"),
        ],
        note,
        noteEmpty: !note,
    };
}
