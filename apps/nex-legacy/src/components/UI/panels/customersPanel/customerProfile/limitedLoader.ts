import type { AnyRecord } from "../types";
import { projectExternalCustomerSnapshot } from "./access";
import {
    getInternalCustomerProfile,
    getInternalCustomerProfileOptions,
    getExternalCustomerProfile,
    getExternalCustomerProfileOptions,
    getCustomerProfileSummary,
} from "./api";

/** Registry-only loader. The caller must not run the full customer loader in parallel. */
export async function loadExternalProfileData({
    customerCode,
    customerSnapshot,
    abortController,
}: {
    customerCode: string | number;
    customerSnapshot?: AnyRecord | null;
    abortController: AbortController;
}) {
    const code = String(customerCode).trim();
    if (!/^\d+$/.test(code)) throw new Error("Codice cliente non valido");
    const ensureActive = () => {
        if (abortController.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    };
    ensureActive();
    const [external, internal] = await Promise.allSettled([
        getExternalCustomerProfile(code, abortController),
        getInternalCustomerProfile(code, abortController),
    ]);
    ensureActive();
    if (external.status === "rejected") throw external.reason;
    if (external.value.access?.canRead !== true) throw new Error("Profilazione esterna non autorizzata");
    const externalProfile = external.value;
    const internalProfile = internal.status === "fulfilled" && internal.value.access?.canRead === true
        ? internal.value : null;
    const [externalOptions, internalOptions, summary] = await Promise.allSettled([
        getExternalCustomerProfileOptions(code, abortController),
        internalProfile ? getInternalCustomerProfileOptions(code, abortController) : Promise.resolve(null),
        internalProfile ? getCustomerProfileSummary(code, abortController) : Promise.resolve(null),
    ]);
    ensureActive();
    // Registry identity takes precedence over a possibly stale table snapshot.
    const anagrafica = projectExternalCustomerSnapshot({
        ...(String(customerSnapshot?.CODICE_CLIENTE ?? customerSnapshot?.customerCode ?? "").trim() === code ? customerSnapshot : {}),
        CODICE_CLIENTE: code,
        RAGIONE_SOCIALE: externalProfile.customer?.ragioneSociale ?? "",
        CANALE_VENDITA: externalProfile.customer?.canaleVendita ?? "",
    }, code);
    return {
        anagrafica,
        customerProfileInternal: internalProfile,
        customerProfileInternalOptions: internalOptions.status === "fulfilled" ? internalOptions.value : null,
        customerProfileExternal: externalProfile,
        customerProfileExternalOptions: externalOptions.status === "fulfilled" ? externalOptions.value : null,
        customerProfileExternalAssignment: externalProfile.assignment ?? null,
        customerProfileSummary: summary.status === "fulfilled" ? summary.value : null,
    };
}
