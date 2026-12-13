import BrtLogo from "assets/images/corrieri/brt.webp";
import GlsLogo from "assets/images/corrieri/gls.webp";
import TntLogo from "assets/images/corrieri/tnt.webp";
import type { ShippingCostDetailsResponse } from "../fetchdata/detailsData";

export interface ReportComponents {
    fuelSurcharge: string | null;
    nolo: string | null;
    dirittoAssegno: string | null;
    importoVarie: string | null;
    giorniGiacenza: string | null;
    costoGiacenza: string | null;
}

/**
 * elimina possibili spazi da un testo e lo restituisce in minuscolo
 * @param value 
 * @returns 
 */
export function cleanText(value: unknown): string {
    const text = String(value ?? "").trim();
    if (!text) return "";

    const normalized = text.toLowerCase();
    if (normalized === "undefined" || normalized === "null" || normalized === "nan") return "";
    return text;
}

/**
 * converte un valore a string e se non presente restituisce "/"
 * @param value 
 * @param fallback 
 * @returns 
 */
export function toText(value: unknown, fallback = "/"): string {
    return cleanText(value) || fallback;
}

/**
 * converte un valore a string e se non presente restituisce null
 * @param value 
 * @returns 
 */
export function toNullableText(value: unknown): string | null {
    const normalized = cleanText(value);
    return normalized || null;
}

/**
 * converte un valore a numero
 * @param value 
 * @returns 
 */
export function toNumber(value: unknown): number | null {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;

    const text = cleanText(value);
    if (!text) return null;

    let normalized = text.replace(/\s/g, "");
    if (normalized.includes(",") && normalized.includes(".")) {
        normalized = normalized.replace(/\./g, "").replace(/,/g, ".");
    } else if (normalized.includes(",")) {
        normalized = normalized.replace(/,/g, ".");
    }

    normalized = normalized.replace(/[^0-9.-]/g, "");
    if (!normalized) return null;

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * converte un valore a numero aggiungetto il suffisso "EUR" o diverso se passato
 * se il valore è null restituisce "N.D."
 * @param value 
 * @param param1 
 * @returns 
 */
export function toCurrency(
    value: unknown,
    {
        fallback = "N.D.",
        suffix = " EUR",
    }: {
        fallback?: string;
        suffix?: string;
    } = {}
): string {
    const parsed = toNumber(value);
    if (parsed === null) return fallback;
    return `${parsed.toFixed(2)}${suffix}`;
}

/**
 * converte un valore a numero aggiungetto il suffisso "%" se il valore passato è null
 * restituisce "0%" o diverso se passato
 * @param value 
 * @param fallback 
 * @returns 
 */
export function toPercent(value: unknown, fallback = "0%"): string {
    const parsed = toNumber(value);
    if (parsed === null) return fallback;
    return `${parsed}%`;
}

/**
 * converte S | N in Si | No
 * @param value 
 * @returns 
 */
export function toYesNo(value: unknown): string {
    const normalized = cleanText(value).toUpperCase();
    if (normalized === "S") return "Si";
    if (normalized === "N") return "No";
    return "/";
}

/**
 * converte F | B in Fattura | Bolla
 * @param value 
 * @returns 
 */
export function toDocumentType(value: unknown): string {
    const normalized = cleanText(value).toUpperCase();
    if (normalized === "F") return "Fattura";
    if (normalized === "B") return "Bolla";
    return "/";
}

/**
 * recupera in base al supplier passato, il path del logo corretto
 * @param supplier 
 * @returns 
 */
export function getSupplierLogo(supplier: string | undefined): string | null {
    if (!supplier) return null;

    const logoMap: Record<string, string> = {
        TNT: TntLogo,
        GLS: GlsLogo,
        GLSN: GlsLogo,
        BRT: BrtLogo,
        BART: BrtLogo,
    };

    return logoMap[supplier.toUpperCase()] ?? null;
}

/**
 * una volta passata la response dei details restituisce i campi corretti normalizzati
 * in modo da poterci accedere in dot notation da "components"
 * @param details 
 * @returns 
 */
export function getReportComponents(details: ShippingCostDetailsResponse | null): ReportComponents {
    const report = details?.normalizedRows?.[0] as any;
    const supplier = String(details?.supplier ?? "").trim().toUpperCase();
    const components: ReportComponents = {
        fuelSurcharge: null,
        nolo: null,
        dirittoAssegno: null,
        importoVarie: null,
        giorniGiacenza: null,
        costoGiacenza: null,
    };

    if (!report) return components;

    if (supplier === "TNT") {
        components.fuelSurcharge = toNullableText(report?.normalizedPayload?.rawComponents?.fuelSurcharge?.[0]);
        components.nolo = toNullableText(report?.normalizedPayload?.rawComponents?.nolo?.[0]);
        components.giorniGiacenza = toNullableText(report?.normalizedPayload?.rawComponents?.storageDays?.[0]);
        components.costoGiacenza = toNullableText(report?.normalizedPayload?.rawComponents?.storageCost?.[0]);
        return components;
    }

    if (supplier === "GLS") {
        components.fuelSurcharge = toNullableText(report?.normalizedPayload?.components?.["Costo Fuel Surcharge"]);
        components.nolo = toNullableText(report?.normalizedPayload?.components?.Nolo);
        components.importoVarie = toNullableText(report?.normalizedPayload?.components?.["Importo Varie"]);
        components.dirittoAssegno = toNullableText(report?.normalizedPayload?.components?.["Diritto Assegno"]);
        return components;
    }

    return components;
}

