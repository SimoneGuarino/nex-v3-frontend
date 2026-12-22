import { authenticatedFetch, readSharedSessionSnapshot } from "@nex/shared-platform";
import { getAuthToken } from "utils/auth/authToken";
import { RetriveSupplierFromCookies } from "utils/retriveSupplierFromCookies";
import { contributionScopeKey, type ContributionRequestContext } from "../../scope";
import type { UserState } from "types/UserContext";

type Buyer = { _id: string; name: string; value: string };
type Budget = { idBudget: string; codBuyer?: string; [key: string]: unknown };
type Categories = { brand: unknown[]; categories: unknown[] };

export function isContributionCurrent(context: ContributionRequestContext, request: AbortController): boolean {
    if (request.signal.aborted || getAuthToken() !== context.token) return false;
    const snapshot = readSharedSessionSnapshot();
    if (snapshot?.token !== context.token) return false;
    const user = snapshot as unknown as UserState;
    const caps = user.details?.authz?.caps ?? [];
    return contributionScopeKey(user, cap => caps.includes(cap)) === context.scope;
}

async function postJson(context: ContributionRequestContext, request: AbortController, path: string, body: object): Promise<unknown> {
    const assertCurrent = () => {
        if (!isContributionCurrent(context, request)) throw new DOMException("Scope Contribuzione non corrente", "AbortError");
    };
    assertCurrent();
    const response = await authenticatedFetch(`${import.meta.env.VITE_API_PRODUCTS}${path}`, {
        method: "POST", cache: "no-store", signal: request.signal,
        headers: { Authorization: `Bearer ${context.token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }, { source: "contribution", invalidateOnAuthFailure: false });
    assertCurrent();
    const data = await response.json();
    assertCurrent();
    return data;
}

function buyerBody(buyerId: string | null) {
    return buyerId ? { byid: buyerId } : {};
}

export async function readContributionProducts(context: ContributionRequestContext, request: AbortController,
    buyerId: string | null, query: string, cookieName: string) {
    const res = await postJson(context, request, `contribution/gt?${query || "disp=1"}`, {
        ...buyerBody(buyerId), __dist: RetriveSupplierFromCookies(cookieName)
    }) as { data?: unknown[] };
    if (!Array.isArray(res?.data)) throw new Error("Risposta prodotti non valida");
    return res.data;
}

export async function readContributionCategories(context: ContributionRequestContext, request: AbortController,
    buyerId: string | null, cookieName: string): Promise<Categories> {
    const res = await postJson(context, request, "tablecategories", {
        ...buyerBody(buyerId), frm: 0, __dist: RetriveSupplierFromCookies(cookieName)
    }) as Categories;
    if (!Array.isArray(res?.brand) || !Array.isArray(res?.categories)) throw new Error("Risposta categorie non valida");
    return res;
}

export async function readContributionBudgets(context: ContributionRequestContext, request: AbortController,
    buyerId: string | null): Promise<Budget[]> {
    const res = await postJson(context, request, "contribution/gt-ctb", buyerBody(buyerId));
    if (!Array.isArray(res)) throw new Error("Risposta budget non valida");
    return res;
}

export async function readContributionBuyers(context: ContributionRequestContext, request: AbortController): Promise<Buyer[]> {
    const res = await postJson(context, request, "contribution/gt-buy", {});
    if (!Array.isArray(res)) throw new Error("Risposta buyers non valida");
    return res;
}

/** All metadata is scoped to the same buyer as the products, or the effective group when null. */
export async function readContributionWorkspace(context: ContributionRequestContext, request: AbortController,
    buyerId: string | null, query: string, cookieName: string) {
    const [products, categories, budgetState] = await Promise.all([
        readContributionProducts(context, request, buyerId, query, cookieName),
        readContributionCategories(context, request, buyerId, cookieName),
        readContributionBudgets(context, request, buyerId)
            .then(rows => ({ buyerId, rows, status: "ready" as const }))
            .catch(error => {
                if (!isContributionCurrent(context, request)) throw error;
                // IBM i failure must not impersonate an empty budget list or block product browsing.
                return { buyerId, rows: [] as Budget[], status: "error" as const };
            }),
    ]);
    return { products, categories, budgetState };
}

export async function requestContributionBOIMP(context: ContributionRequestContext, request: AbortController,
    buyerId: string | null, rows: object[]) {
    const result = await postJson(context, request, "contribution/gt-xls", { byid: buyerId, data: rows }) as { data?: number[] };
    if (!Array.isArray(result?.data)) throw new Error("Risposta BOIMP non valida");
    return result;
}
