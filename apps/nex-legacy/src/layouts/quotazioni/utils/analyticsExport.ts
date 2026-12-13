import type {
    AgentsConversionResponse,
    AppliedAnalyticsFilters,
    BrandsConversionResponse,
    BuyersConversionResponse,
    SummaryResponse,
} from "../types/analytics";

export type AnalyticsExportScope = "all" | "summary" | "agents" | "buyers" | "brands";

export type AnalyticsExportBundle = {
    filters: AppliedAnalyticsFilters;
    summary?: SummaryResponse | null;
    agents?: AgentsConversionResponse | null;
    buyers?: BuyersConversionResponse | null;
    brands?: BrandsConversionResponse | null;
};

export type AnalyticsExportSheet = {
    name: string;
    rows: Array<Record<string, string | number | boolean | null>>;
};

function joinValues(values: string[]) {
    return values.length > 0 ? values.join(", ") : "Tutti";
}

function buildContextRows(filters: AppliedAnalyticsFilters): AnalyticsExportSheet["rows"] {
    return [
        { Campo: "Periodo dal", Valore: filters.from },
        { Campo: "Periodo al", Valore: filters.to },
        { Campo: "Granularita", Valore: filters.granularity },
        { Campo: "Tipologie", Valore: joinValues(filters.tipologie) },
        { Campo: "Agenti", Valore: joinValues(filters.agentIds) },
        { Campo: "Clienti", Valore: filters.customerCodes.length > 0 ? filters.customerCodes.map((customer) => `${customer.code}${customer.label ? ` - ${customer.label}` : ""}`).join(", ") : "Tutti" },
        { Campo: "Buyer", Valore: joinValues(filters.buyerCodes) },
        { Campo: "Brand", Valore: joinValues(filters.brands) },
        { Campo: "Soglia minima richieste brand", Valore: filters.minRequestedRows },
        { Campo: "Generato il", Valore: new Date().toLocaleString("it-IT") },
    ];
}

function buildSummarySheets(summary: SummaryResponse): AnalyticsExportSheet[] {
    const funnel = summary.funnel;
    const values = summary.values;

    const overviewRows: AnalyticsExportSheet["rows"] = [
        { Metrica: "Quotazioni create", Valore: funnel.createdQuotes },
        { Metrica: "Quotazioni pendenti", Valore: funnel.pendingQuotes },
        { Metrica: "Quotazioni chiuse", Valore: funnel.closedQuotes },
        { Metrica: "Esito OK", Valore: funnel.okQuotes },
        { Metrica: "Esito KO", Valore: funnel.koQuotes },
        { Metrica: "Annullate", Valore: funnel.annullate },
        { Metrica: "Win rate (%)", Valore: funnel.winRate },
        { Metrica: "Tasso di chiusura (%)", Valore: funnel.closeRate },
        { Metrica: "Valore quotato", Valore: values.quotedValue },
        { Metrica: "Valore vinto", Valore: values.wonQuotedValue },
        { Metrica: "Valore collegato", Valore: values.linkedQuotedValue },
        { Metrica: "Righe vinte e collegate", Valore: values.linkedWonRows },
        { Metrica: "Pipeline - in validazione", Valore: funnel.statuses.VALIDAZIONE },
        { Metrica: "Pipeline - aperte", Valore: funnel.statuses.APERTA },
        { Metrica: "Pipeline - da chiudere", Valore: funnel.statuses.DA_CHIUDERE },
    ];

    const trendRows = summary.series.map((item) => ({
        Periodo: item.bucket,
        Create: item.createdQuotes,
        Pendenti: item.pendingQuotes,
        OK: item.okQuotes,
        KO: item.koQuotes,
        Annullate: item.annullate,
        "Valore quotato": item.quotedValue,
        "Valore vinto": item.wonQuotedValue,
        "Valore collegato": item.linkedQuotedValue,
        "Righe collegate": item.linkedWonRows,
    }));

    const typeRows = summary.breakdown.byTipologia.map((item) => ({
        Tipologia: item.tipologia.replaceAll("_", " "),
        Create: item.createdQuotes,
        Pendenti: item.pendingQuotes,
        OK: item.okQuotes,
        KO: item.koQuotes,
        Annullate: item.annullate,
        "Valore quotato": item.quotedValue,
        "Valore vinto": item.wonQuotedValue,
        "Valore collegato": item.linkedQuotedValue,
        "Righe collegate": item.linkedWonRows,
        "Win rate (%)": item.winRate,
        "Tasso chiusura (%)": item.closeRate,
    }));

    const customerRows = summary.topCustomers.map((item, index) => ({
        Posizione: index + 1,
        "Codice cliente": item.code,
        Cliente: item.label,
        Quotazioni: item.quotations,
        "Esiti OK": item.okQuotes,
        "Valore quotato": item.quotedValue,
        "Valore vinto": item.wonQuotedValue,
        "Win rate (%)": item.winRate,
    }));

    const highlight = summary.highlights?.highestQuotation;
    const highlightRows: AnalyticsExportSheet["rows"] = highlight ? [{
        "ID quotazione": highlight.quotationId,
        Progressivo: highlight.progNum ?? "",
        Titolo: highlight.title,
        Tipologia: highlight.tipologia,
        "Valore quotato": highlight.quotedValue,
        "Codice cliente": highlight.customerCode ?? "",
        Cliente: highlight.customerLabel,
        Agente: highlight.agentLabel,
        Buyer: highlight.buyerLabel ?? "",
        "Creata il": highlight.createdAt,
    }] : [];

    return [
        { name: "Panoramica", rows: overviewRows },
        { name: "Andamento", rows: trendRows },
        { name: "Tipologie", rows: typeRows },
        { name: "Top clienti", rows: customerRows },
        { name: "Top quotazione", rows: highlightRows },
    ];
}

function buildAgentsSheet(data: AgentsConversionResponse): AnalyticsExportSheet {
    return {
        name: "Commerciale",
        rows: data.items.map((item, index) => ({
            Posizione: index + 1,
            "ID agente": item.agentId,
            Agente: item.label,
            Create: item.createdQuotes,
            Pendenti: item.pendingQuotes,
            Chiuse: item.closedQuotes,
            OK: item.okQuotes,
            KO: item.koQuotes,
            Annullate: item.annullate,
            "Win rate (%)": item.winRate,
            "Tasso chiusura (%)": item.closeRate,
            "Valore quotato": item.quotedValue,
            "Valore vinto": item.wonQuotedValue,
            "Valore collegato": item.linkedQuotedValue,
            "Valore medio quotazione": item.avgQuoteValue,
            "Tempo risposta medio (ms)": item.avgResponseTimeMs ?? null,
            "Campioni tempo risposta": item.responseSamples ?? 0,
            "Durata media quotazione (ms)": item.avgQuotationDurationMs ?? null,
            "Campioni durata quotazione": item.quotationDurationSamples ?? 0,
        })),
    };
}

function buildBuyersSheet(data: BuyersConversionResponse): AnalyticsExportSheet {
    return {
        name: "Buyer",
        rows: data.items.map((item, index) => ({
            Posizione: index + 1,
            "Codice buyer": item.buyerCode,
            Buyer: item.label,
            "Righe assegnate": item.assignedRows,
            "Righe completate": item.completedRows,
            "Righe accettate": item.acceptedRows,
            "Righe rifiutate": item.rejectedRows,
            "Righe con controproposta": item.rowsWithCounterproposal,
            "Controproposte accettate": item.acceptedCounterproposalRows,
            "Righe vinte e collegate": item.linkedWonRows,
            "Completamento (%)": item.completionRate,
            "Accettazione (%)": item.acceptanceRate,
            "Conversione collegata (%)": item.linkedConversionRate,
            "Valore quotato": item.quotedValue,
            "Valore collegato": item.linkedQuotedValue,
            "Tempo risposta medio (ms)": item.avgResponseTimeMs ?? null,
            "Campioni tempo risposta": item.responseSamples ?? 0,
            "Durata media quotazione (ms)": item.avgQuotationDurationMs ?? null,
            "Campioni durata quotazione": item.quotationDurationSamples ?? 0,
        })),
    };
}

function isUnassignedBrand(value: string) {
    const normalized = String(value ?? "").trim().toLocaleUpperCase("it-IT");
    return ["", "N/A", "NA", "N.D.", "ND", "UNKNOWN", "NON DISPONIBILE", "NON VALORIZZATO", "SENZA BRAND"].includes(normalized);
}

function buildBrandsSheet(data: BrandsConversionResponse): AnalyticsExportSheet {
    const minRequestedRows = Math.max(1, Number(data.filters?.minRequestedRows ?? 5));

    return {
        name: "Brand",
        rows: data.items.map((item, index) => ({
            Posizione: index + 1,
            Brand: item.brand,
            Classificabile: item.requestedRows >= minRequestedRows && !isUnassignedBrand(item.brand),
            "Soglia minima richieste": minRequestedRows,
            "Righe richieste": item.requestedRows,
            "Righe completate": item.completedRows,
            "Righe OK": item.okRows,
            "Righe vinte e collegate": item.linkedWonRows,
            "Copertura OK (%)": item.winRate,
            "Conversione collegata (%)": item.linkedConversionRate,
            "Valore quotato": item.quotedValue,
            "Valore collegato": item.linkedQuotedValue,
        })),
    };
}

export function buildQuotationAnalyticsExportSheets(
    scope: AnalyticsExportScope,
    bundle: AnalyticsExportBundle,
): AnalyticsExportSheet[] {
    const sheets: AnalyticsExportSheet[] = [
        { name: "Contesto", rows: buildContextRows(bundle.filters) },
    ];

    if ((scope === "all" || scope === "summary") && bundle.summary) {
        sheets.push(...buildSummarySheets(bundle.summary));
    }
    if ((scope === "all" || scope === "agents") && bundle.agents) {
        sheets.push(buildAgentsSheet(bundle.agents));
    }
    if ((scope === "all" || scope === "buyers") && bundle.buyers) {
        sheets.push(buildBuyersSheet(bundle.buyers));
    }
    if ((scope === "all" || scope === "brands") && bundle.brands) {
        sheets.push(buildBrandsSheet(bundle.brands));
    }

    return sheets;
}

function safeFilenamePart(value: string) {
    return value
        .trim()
        .toLocaleLowerCase("it-IT")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-+|-+$/g, "");
}

export async function downloadQuotationAnalyticsExport(
    scope: AnalyticsExportScope,
    bundle: AnalyticsExportBundle,
): Promise<void> {
    // XLSX viene caricato soltanto al click su Scarica, evitando di appesantire il bundle iniziale Analytics.
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    const sheets = buildQuotationAnalyticsExportSheets(scope, bundle);

    for (const sheet of sheets) {
        const worksheet = XLSX.utils.json_to_sheet(sheet.rows);
        XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name.slice(0, 31));
    }

    const from = safeFilenamePart(bundle.filters.from || "inizio");
    const to = safeFilenamePart(bundle.filters.to || "fine");
    const scopeLabel = safeFilenamePart(scope === "all" ? "report-completo" : scope);
    const filename = `quotazioni-analytics-${scopeLabel}-${from}-${to}.xlsx`;
    const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array", compression: true });
    const blob = new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
        anchor.remove();
    }, 0);
}
