import type {
    WorkplaneProductDisposition, WorkplaneProductInput, WorkplaneProductLine,
    WorkplaneProductOption, WorkplaneTaskDetail, WorkplaneTaskPatch, WorkplaneV2TaskCreate, WorkplanePartyType, WorkplaneCarrier,
} from "./types";

const ID = /^[a-f\d]{24}$/i;
const LINE_ID = /^[A-Za-z0-9._:-]{1,80}$/;
const DISPOSITIONS = ["RESALE", "REL", "SCRAP", "RETURN_TO_SUPPLIER", "THEFT_WAREHOUSE"] as const;
const ANOMALIES = ["DAMAGED", "MISSING", "EXCESS"] as const;
const CARRIERS = ["BRT", "GLS", "TNT", "ALTO", "SUPPLIER_COURIER"] as const;

/** Local ID is exclusively a React key and never reaches Logistics. */
export interface WorkplaneProductDraft extends WorkplaneProductInput {
    localId: string;
    productCode: string;
    productDescription: string;
}

export interface OperationalTaskDraft {
    projectId: string;
    title: string;
    description: string;
    priority: string;
    context: string;
    visibility: "INTERNAL" | "PRIVATE";
    ownerId: string;
    customerId: string;
    partyType: WorkplanePartyType;
    shipmentNumber: string;
    carrier: WorkplaneCarrier | null;
    practiceReference: string | null;
    insured: boolean | null;
    products: WorkplaneProductDraft[];
    progress?: number;
}

export interface OperationalDraftState {
    draft: OperationalTaskDraft;
    idempotencyKey: string;
}

/** One new object per form opening; no shared arrays or implicit catalog selection. */
export function createEmptyOperationalDraft(): OperationalTaskDraft {
    return {
        projectId: "", title: "", description: "", priority: "NORMAL", context: "WORK",
        visibility: "INTERNAL", ownerId: "", customerId: "", partyType: "CUSTOMER", shipmentNumber: "",
        practiceReference: null, insured: null, carrier: null, products: [],
    };
}

/** Editing uses the canonical snapshot, preserving the server lineId for CAS writes. */
export function draftFromTask(task: WorkplaneTaskDetail, makeLocalId: () => string): OperationalTaskDraft {
    return {
        projectId: task.projectId, title: task.title, description: task.description,
        priority: task.priority, context: task.context, visibility: task.visibility,
        ownerId: task.ownerId ?? "", customerId: task.supplier?.supplierId ?? task.customer?.customerId ?? "",
        partyType: task.supplier ? "SUPPLIER" : "CUSTOMER",
        shipmentNumber: task.shipmentNumber ?? "", practiceReference: task.practiceReference ?? null,
        carrier: task.carrier ?? null,
        insured: task.insured ?? null, progress: task.progress,
        products: (task.products ?? []).map(line => ({
            localId: line.lineId || makeLocalId(), lineId: line.lineId,
            productId: line.productId, productCode: line.productCode,
            productDescription: line.productDescription, declaredValue: line.declaredValue,
            quantity: line.quantity ?? null, damaged: line.damaged, disposition: line.disposition,
            anomalyType: line.anomalyType ?? (line.damaged === true ? "DAMAGED" : null),
            serialNumber: line.serialNumber ?? null,
        })),
    };
}

/** Display strings belong to the draft only and are stripped by serialization. */
export function productDraftFromOption(
    product: WorkplaneProductOption, makeLocalId: () => string,
): WorkplaneProductDraft {
    return {
        localId: makeLocalId(), productId: product.id,
        productCode: product.code, productDescription: product.description,
        declaredValue: null, quantity: null, damaged: null, disposition: null, anomalyType: null, serialNumber: null,
    };
}

/** REL marks a choice, not a completed warehouse workflow. */
export function setRelDisposition(
    current: WorkplaneProductDisposition | null, enabled: boolean,
): WorkplaneProductDisposition | null {
    return enabled ? "REL" : current === "REL" ? null : current;
}

export function appendProductDraft(rows: WorkplaneProductDraft[], line: WorkplaneProductDraft): WorkplaneProductDraft[] {
    if (!line.localId || rows.some(row => row.localId === line.localId) || rows.length >= 100) {
        throw new Error("Identificativo riga non valido o numero massimo di prodotti raggiunto.");
    }
    return [...rows, line];
}

export function removeProductDraft(rows: WorkplaneProductDraft[], localId: string): WorkplaneProductDraft[] {
    return rows.filter(row => row.localId !== localId);
}

/** Stable retry key for identical payloads; a real draft change rotates it once. */
export function updateOperationalDraftState(
    state: OperationalDraftState,
    changes: Partial<OperationalTaskDraft>,
    makeKey: () => string,
): OperationalDraftState {
    const next = { ...state.draft, ...changes };
    if (JSON.stringify(next) === JSON.stringify(state.draft)) return state;
    const idempotencyKey = makeKey();
    if (!idempotencyKey) throw new Error("Chiave di creazione non disponibile.");
    return { draft: next, idempotencyKey };
}

function requiredId(raw: string, label: string): string {
    if (typeof raw !== "string" || !ID.test(raw)) throw new Error(`${label} non valido.`);
    return raw.toLowerCase();
}

function requiredText(raw: string, label: string, max: number): string {
    if (typeof raw !== "string" || !raw.trim() || raw.trim().length > max) throw new Error(`${label} non valido.`);
    return raw.trim();
}

function optionalText(raw: string | null, label: string, max: number): string | null {
    if (raw === null) return null;
    if (typeof raw !== "string" || raw.trim().length > max) throw new Error(`${label} non valido.`);
    return raw.trim() || null;
}

function triState(raw: boolean | null, label: string): boolean | null {
    if (raw !== null && typeof raw !== "boolean") throw new Error(`${label} non valido.`);
    return raw;
}

/** Explicit allowlist: no price in JS floats or user-supplied catalog/customer snapshots. */
export function serializeProductDrafts(rows: WorkplaneProductDraft[]): WorkplaneProductInput[] {
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 100) {
        throw new Error("Prodotti: indicare da 1 a 100 righe.");
    }
    const knownLines = new Set<string>();
    return rows.map(row => {
        const result: WorkplaneProductInput = {
            productId: requiredId(row.productId, "Prodotto"),
            declaredValue: typeof row.declaredValue === "string" ? row.declaredValue.replace(",", ".") : row.declaredValue,
            damaged: triState(row.damaged, "Danneggiamento"),
            anomalyType: row.anomalyType ?? null,
            serialNumber: optionalText(row.serialNumber ?? null, "Seriale", 160),
            disposition: row.disposition,
        };
        if (result.declaredValue !== null && (typeof result.declaredValue !== "string" ||
            !/^\d+(?:\.\d+)?$/.test(result.declaredValue) || result.declaredValue.length > 64)) {
            throw new Error("Valore dichiarato non valido: inserisci un numero non negativo (es. 23,49 oppure 23.49).");
        }
        if (result.anomalyType != null && !ANOMALIES.includes(result.anomalyType)) {
            throw new Error("Tipo anomalia prodotto non valido.");
        }
        if (result.anomalyType !== "DAMAGED" && result.damaged === true && result.anomalyType !== null) {
            throw new Error("Tipo anomalia e danneggiamento non coerenti.");
        }
        if (result.disposition !== null && !DISPOSITIONS.includes(result.disposition)) {
            throw new Error("Destinazione prodotto non valida.");
        }
        if (row.lineId !== undefined) {
            if (typeof row.lineId !== "string" || !LINE_ID.test(row.lineId) || knownLines.has(row.lineId.toLowerCase())) {
                throw new Error("Identificativo riga prodotto non valido o duplicato.");
            }
            knownLines.add(row.lineId.toLowerCase());
            result.lineId = row.lineId;
        }
        if (row.quantity !== undefined) {
            if (row.quantity !== null && (!Number.isSafeInteger(row.quantity) || row.quantity < 1)) {
                throw new Error("Quantità non valida.");
            }
            result.quantity = row.quantity;
        }
        return result;
    });
}

function validatedOperationalFields(draft: OperationalTaskDraft) {
    return {
        ...(draft.partyType === "SUPPLIER"
            ? { supplierId: requiredId(draft.customerId, "Fornitore") }
            : { customerId: requiredId(draft.customerId, "Cliente") }),
        shipmentNumber: requiredText(draft.shipmentNumber, "Numero spedizione", 180),
        practiceReference: optionalText(draft.practiceReference, "Numero pratica", 160),
        insured: triState(draft.insured, "Assicurazione"),
        carrier: draft.carrier == null ? null : CARRIERS.includes(draft.carrier) ? draft.carrier : (() => { throw new Error("Corriere non valido."); })(),
        products: serializeProductDrafts(draft.products),
    };
}

function commonFields(draft: OperationalTaskDraft) {
    return {
        projectId: requiredId(draft.projectId, "Progetto"),
        title: requiredText(draft.title, "Titolo", 240),
        description: draft.description.trim(),
        priority: draft.priority,
        context: draft.context,
        visibility: draft.visibility,
    };
}

export function buildOperationalTaskCreateInput(
    draft: OperationalTaskDraft, canAssign: boolean,
): WorkplaneV2TaskCreate {
    if (draft.visibility === "PRIVATE" && (!canAssign || !draft.ownerId)) {
        throw new Error("La pratica privata richiede un responsabile e l'autorizzazione di assegnazione.");
    }
    if (draft.description.length > 20000) throw new Error("Descrizione troppo lunga.");
    const fields = validatedOperationalFields(draft);
    return {
        ...commonFields(draft), ...fields, dataVersion: 2,
        visibility: canAssign ? draft.visibility : "INTERNAL",
        ...(canAssign && draft.ownerId ? { ownerId: requiredId(draft.ownerId, "Responsabile") } : {}),
    };
}

function comparableServerProducts(rows: WorkplaneProductLine[] | undefined): WorkplaneProductInput[] {
    return (rows ?? []).map(row => ({
        lineId: row.lineId, productId: row.productId,
        declaredValue: row.declaredValue, quantity: row.quantity ?? null,
        damaged: row.damaged, disposition: row.disposition,
        anomalyType: row.anomalyType ?? (row.damaged === true ? "DAMAGED" : null),
        serialNumber: row.serialNumber ?? null,
    }));
}

/** Pure builder: on 409 the caller keeps the draft intact and must request a fresh task before retry. */
export function buildOperationalTaskPatch(
    draft: OperationalTaskDraft,
    task: Pick<WorkplaneTaskDetail,
        "projectId" | "title" | "description" | "priority" | "context" | "visibility" |
        "ownerId" | "progress" | "version" | "status" | "dataVersion" | "customer" | "supplier" |
        "shipmentNumber" | "practiceReference" | "insured" | "carrier" | "products">,
): WorkplaneTaskPatch {
    if (task.status !== "OPEN") throw new Error("Pratica chiusa: sola lettura.");
    if (draft.visibility === "PRIVATE" && !task.ownerId) throw new Error("Assegna prima un responsabile.");
    const common = commonFields(draft);
    const patch: WorkplaneTaskPatch = { expectedVersion: task.version };
    for (const key of ["projectId", "title", "description", "priority", "context", "visibility"] as const) {
        if (common[key] !== task[key]) patch[key] = common[key] as never;
    }
    if (draft.progress !== undefined) {
        if (!Number.isInteger(draft.progress) || draft.progress < 0 || draft.progress > 100) {
            throw new Error("Avanzamento: inserire un intero da 0 a 100.");
        }
        if (draft.progress !== task.progress) patch.progress = draft.progress;
    }
    const existingType = task.supplier ? "SUPPLIER" : "CUSTOMER";
    const existingCustomerId = task.supplier?.supplierId ?? task.customer?.customerId ?? "";
    const customerChanged = draft.customerId !== existingCustomerId || (draft.partyType ?? "CUSTOMER") !== existingType;
    const shipmentChanged = draft.shipmentNumber.trim() !== (task.shipmentNumber ?? "");
    const referenceChanged = (draft.practiceReference?.trim() || null) !== (task.practiceReference ?? null);
    const insuredChanged = draft.insured !== (task.insured ?? null);
    const carrierChanged = (draft.carrier ?? null) !== (task.carrier ?? null);
    // Omitted products on priority-only PATCH is critical for concurrent safety.
    const hasProductChanges = JSON.stringify(draft.products.map(row => ({
        lineId: row.lineId, productId: row.productId,
        declaredValue: row.declaredValue, quantity: row.quantity ?? null,
        damaged: row.damaged, disposition: row.disposition,
        anomalyType: row.anomalyType ?? (row.damaged === true ? "DAMAGED" : null),
        serialNumber: row.serialNumber ?? null,
    }))) !== JSON.stringify(comparableServerProducts(task.products));
    const operationalChanged = customerChanged || shipmentChanged || referenceChanged || insuredChanged || carrierChanged || hasProductChanges;
    if (operationalChanged) {
        const fields = validatedOperationalFields(draft);
        const prior = new Map((task.products ?? []).map(row => [row.lineId.toLowerCase(), row]));
        for (const row of fields.products) {
            const old = row.lineId ? prior.get(row.lineId.toLowerCase()) : undefined;
            if (row.lineId && (!old || old.productId.toLowerCase() !== row.productId)) {
                throw new Error("Riga prodotto non coerente: ricaricare la pratica.");
            }
        }
        if (task.dataVersion !== 2) {
            Object.assign(patch, { dataVersion: 2, ...fields });
        } else {
            if (customerChanged) {
                if ("supplierId" in fields) patch.supplierId = fields.supplierId;
                else patch.customerId = fields.customerId;
            }
            if (shipmentChanged) patch.shipmentNumber = fields.shipmentNumber;
            if (referenceChanged) patch.practiceReference = fields.practiceReference;
            if (insuredChanged) patch.insured = fields.insured;
            if (carrierChanged) patch.carrier = fields.carrier;
            if (hasProductChanges) patch.products = fields.products;
        }
    }
    if (Object.keys(patch).length === 1) throw new Error("Nessuna modifica da salvare.");
    return patch;
}
