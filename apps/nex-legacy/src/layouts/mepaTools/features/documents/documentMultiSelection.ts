import type { MepaDocumentFolder, MepaTenderDocument } from "../../types";
import { createDocumentMoveSource, documentMoveExitLanes, resolveCurrentMoveDocument, type DocumentMoveSource } from "./documentMoveDropPolicy";
import { resolveDocumentDropDestination } from "./documentDropPolicy";

export type SelectionRect = { left: number; top: number; right: number; bottom: number };
export function selectionRect(x: number, y: number, endX: number, endY: number): SelectionRect {
    return { left: Math.min(x,endX), top: Math.min(y,endY), right: Math.max(x,endX), bottom: Math.max(y,endY) };
}
export function intersectsSelection(a: SelectionRect, b: SelectionRect): boolean {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
export function toggleDocumentSelection(previous: ReadonlySet<string>, id: string, additive: boolean): Set<string> {
    if (!additive) return new Set([id]);
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
}
export function marqueeSelection(baseline: ReadonlySet<string>, hits: readonly string[], additive: boolean): Set<string> {
    const next = additive ? new Set(baseline) : new Set<string>();
    for (const id of new Set(hits)) {
        if (additive && next.has(id)) next.delete(id); else next.add(id);
    }
    return next;
}
export type DocumentMoveGroup = { sources: DocumentMoveSource[]; token: string };
export function createDocumentMoveGroup(doc: MepaTenderDocument, selected: ReadonlySet<string>, visible: MepaTenderDocument[], tenderId: string): DocumentMoveGroup | null {
    const ids = selected.has(doc.documentId) ? selected : new Set([doc.documentId]);
    const byId = new Map(visible.map(item => [item.documentId,item]));
    const sources: DocumentMoveSource[] = [];
    for (const id of ids) {
        const current = byId.get(id);
        const source = current && createDocumentMoveSource(current,tenderId);
        if (!source) return null;
        sources.push(source);
    }
    if (!sources.length) return null;
    return { sources, token: JSON.stringify(sources.map(source => source.documentId)) };
}
export function resolveGroupMove(group: DocumentMoveGroup, tenderId: string, docs: MepaTenderDocument[], lane: string, folders: MepaDocumentFolder[]) {
    const destination = resolveDocumentDropDestination(lane,folders);
    if (!destination || destination.scope !== "WORKSPACE_REFERENCE" || !group.sources.length) return null;
    const current = new Map(docs.map(doc => [doc.documentId,doc]));
    const toMove: MepaTenderDocument[] = [];
    const skipped: string[] = [];
    for (const source of group.sources) {
        const doc = current.get(source.documentId);
        if (!doc || !resolveCurrentMoveDocument(source,tenderId,[doc])) return null;
        if (source.folderId === destination.folderId) skipped.push(source.documentId);
        else toMove.push(doc);
    }
    return toMove.length ? { destination, toMove, skipped } : null;
}
export function groupExitLanes(group: DocumentMoveGroup, folders: MepaDocumentFolder[]): string[] {
    if (!group.sources.some(source => source.folderId)) return [];
    const first = group.sources[0];
    return group.sources.every(source => source.folderId === first.folderId) ? documentMoveExitLanes(first,folders) : ["WORKSPACE_REFERENCE"];
}
export type BatchMoveResult = { moved: string[]; failed: string[]; remaining: string[] };
/** One request at a time; stop on authorization, rate limiting, abort or ambiguous transport failure. */
export async function executeDocumentMoves<T extends {documentId:string}>(docs: readonly T[], move: (doc:T)=>Promise<unknown>, canContinue:()=>boolean, onProgress:(done:number,total:number)=>void): Promise<BatchMoveResult> {
    const result: BatchMoveResult = {moved:[],failed:[],remaining:[]};
    for (let i=0;i<docs.length;i++) {
        if (!canContinue()) { result.remaining.push(...docs.slice(i).map(doc=>doc.documentId)); break; }
        const doc=docs[i];
        let stop=false;
        try {
            const response=await move(doc);
            if (!response || (response as {success?:boolean}).success !== true) throw new Error("Unconfirmed document move");
            result.moved.push(doc.documentId);
        } catch (error) {
            result.failed.push(doc.documentId);
            const status=(error as {status?:number}|null)?.status;
            // Continue only for definitive per-document validation/conflict failures.
            stop=!(status===400 || status===404 || status===409 || status===422);
        }
        onProgress(i+1,docs.length);
        if (stop) { result.remaining.push(...docs.slice(i+1).map(doc=>doc.documentId)); break; }
    }
    return result;
}
