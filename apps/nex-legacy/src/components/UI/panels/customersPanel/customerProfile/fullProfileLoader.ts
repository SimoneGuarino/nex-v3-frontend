import * as api from "./api";
import type { loadExternalProfileData } from "./limitedLoader";
import type { CustomerProfileExternalResponse } from "./types";

export type ProfileData = Omit<Awaited<ReturnType<typeof loadExternalProfileData>>, "customerProfileExternal"> & {
    customerProfileExternal: CustomerProfileExternalResponse | null;
};
const fulfilled = <T,>(result: PromiseSettledResult<T>): T | null => result.status === "fulfilled" ? result.value : null;

/** Full scope can have independent internal/external permissions. */
export async function loadFullProfile(code: string, controller: AbortController): Promise<ProfileData> {
    if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    const [internalResult, externalResult] = await Promise.allSettled([
        api.getInternalCustomerProfile(code, controller), api.getExternalCustomerProfile(code, controller),
    ]);
    const internal = fulfilled(internalResult);
    const external = fulfilled(externalResult);
    const readableInternal = internal?.access?.canRead === true ? internal : null;
    const readableExternal = external?.access?.canRead === true ? external : null;
    if (!readableInternal && !readableExternal) throw new Error("Profilazione non disponibile o non autorizzata");
    if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    const [internalOptions, externalOptions, summary] = await Promise.allSettled([
        readableInternal ? api.getInternalCustomerProfileOptions(code, controller) : Promise.resolve(null),
        readableExternal ? api.getExternalCustomerProfileOptions(code, controller) : Promise.resolve(null),
        readableInternal ? api.getCustomerProfileSummary(code, controller) : Promise.resolve(null),
    ]);
    if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    return {
        anagrafica: null, customerProfileInternal: readableInternal,
        customerProfileExternal: readableExternal,
        customerProfileInternalOptions: fulfilled(internalOptions),
        customerProfileExternalOptions: fulfilled(externalOptions),
        customerProfileExternalAssignment: readableExternal?.assignment ?? null,
        customerProfileSummary: fulfilled(summary),
    };
}
