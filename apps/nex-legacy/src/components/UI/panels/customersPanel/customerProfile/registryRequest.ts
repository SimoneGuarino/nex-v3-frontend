import { FetchData } from "examples/Fetch";

/** Legacy v3 FetchData expects an actual controller or ref, even for optional callers. */
export function fetchRegistryJson(
    url: string,
    method: string,
    body: unknown,
    abortController?: AbortController
): Promise<any> {
    return FetchData(url, method, body, abortController ?? new AbortController());
}
