import { abortError, captureRequestOwner, type AbortLike } from './request';

type Dataset = { active: Set<AbortController> };
// Keys are stable React setters. No serialisation of filters and no global strong references to pages.
const datasets = new WeakMap<object, Dataset>();

/** A first-page request invalidates reads of the SAME dataset, including reads started by a filter child. */
export function beginDatasetRequest(key: object, abortLike?: AbortLike, replace = false) {
    let dataset = datasets.get(key);
    if (!dataset || replace) {
        dataset?.active.forEach(controller => controller.abort());
        dataset = { active: new Set() };
        datasets.set(key, dataset);
    }
    const owner = captureRequestOwner(abortLike);
    const controller = new AbortController();
    const forwardAbort = () => controller.abort();
    if (!owner.isCurrent()) controller.abort();
    else owner.controller.signal.addEventListener('abort', forwardAbort, { once: true });
    dataset.active.add(controller);
    const capturedDataset = dataset;
    const isCurrent = () => datasets.get(key) === capturedDataset && owner.isCurrent() && !controller.signal.aborted;
    return {
        controller, isCurrent,
        assertCurrent: () => { if (!isCurrent()) throw abortError(); },
        dispose: () => {
            capturedDataset.active.delete(controller);
            owner.controller.signal.removeEventListener('abort', forwardAbort);
        },
    };
}

export function requirePageRows(rows: unknown): any[] {
    if (!Array.isArray(rows)) throw new Error('Formato della pagina non valido. Riprova il caricamento.');
    return rows;
}
