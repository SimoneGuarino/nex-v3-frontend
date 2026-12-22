export type FbProgram = "expiring" | "cnr";
export type FbTable = { dati: any[]; dataLength: number; warehouseToT: number };
export const emptyFbTable = (): FbTable => ({ dati: [], dataLength: 0, warehouseToT: 0 });

export function fbDays(value: unknown): number {
    const n = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
    return Number.isInteger(n) && n >= 1 && n <= 31 ? n : 3;
}

export function fbReadRequest(program: FbProgram, canManage: boolean, agent: string | null, filter: unknown) {
    const code = canManage ? agent : null;
    return program === "expiring"
        ? { path: "orders/fb-pistb", body: { ut: code, days: fbDays(filter) } }
        : { path: "orders/fb-dnrtb", body: { ag: code, cnl: filter ?? null } };
}

function record(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function parseFbTable(program: FbProgram, response: unknown): FbTable {
    const envelope = record(response);
    if (program === "cnr" && envelope.Success !== true) throw new Error("Risposta FB CNR non valida");
    const result = program === "cnr" ? record(envelope.Data) : envelope;
    if (!Array.isArray(result.data) || typeof result.warehouseToT !== "number" || !Number.isFinite(result.warehouseToT)) {
        throw new Error("Risposta tabella FB non valida");
    }
    return { dati: result.data, dataLength: result.data.length, warehouseToT: result.warehouseToT };
}

// One request per slot. Cancellation invalidates even a transport that ignores abort.
export function createFbRequestSlot() {
    let current: AbortController | null = null;
    return {
        begin() {
            if (current) return null;
            current = new AbortController();
            return current;
        },
        isCurrent(controller: AbortController) { return current === controller && !controller.signal.aborted; },
        finish(controller: AbortController) { if (current === controller) current = null; },
        cancel() {
            const previous = current;
            current = null;
            previous?.abort();
        },
    };
}
