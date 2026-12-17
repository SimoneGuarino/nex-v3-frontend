import { CAPS } from "../caps";
import type { UserState } from "../../types/UserContext";

export type QuotationDetailMode = "ADMIN" | "AGENT" | "BUYER" | "NONE";

/** Same precedence as Orders. Never derive authority from a tutorial persona or legacy role. */
export function resolveQuotationDetailMode(user?: UserState | null): QuotationDetailMode {
    const authz = user?.details?.authz;
    if (!authz?.activeGroupId || !Array.isArray(authz.caps)) return "NONE";
    if (authz.caps.includes(CAPS.QUOTAZIONI_ADMIN_MODE)) return "ADMIN";
    if (authz.caps.includes(CAPS.QUOTAZIONI_AGENT_MODE)) return "AGENT";
    if (authz.caps.includes(CAPS.QUOTAZIONI_BUYER_MODE)) return "BUYER";
    return "NONE";
}

type BuyerRow = { codice_buyer?: string | null };
type BuyerWorkContext = { canOperate?: boolean; mode?: string; assignedBuyerCode?: string | null };
const normalizeCode = (value: unknown) => String(value ?? "").trim().toUpperCase();

/** Server row scope takes precedence. An explicit READ_ONLY cannot be overridden by a local code.
 * An own-code fallback retains existing behavior for rows returned by mutation endpoints without
 * the enrichment. Delegations always require a matching server context. Orders rechecks every write.
 */
export function canBuyerOperateDetailRow(
    mode: QuotationDetailMode, row: BuyerRow | null | undefined, buyerCode: string,
): boolean {
    if (mode !== "BUYER" || !row) return false;
    const assigned = normalizeCode(row.codice_buyer);
    if (!assigned) return false;
    const context = (row as BuyerRow & { buyerWorkContext?: BuyerWorkContext | null }).buyerWorkContext;
    const own = Boolean(normalizeCode(buyerCode) && assigned === normalizeCode(buyerCode));
    if (context != null) {
        return context.canOperate === true && normalizeCode(context.assignedBuyerCode) === assigned &&
            ((context.mode === "OWN" && own) || context.mode === "DELEGATED");
    }
    // Tour fixtures and legacy mutation response DTOs contain only ownership, never delegation.
    return own;
}

export function resolveQuotationProductActions(input: {
    isBuyer: boolean; isAgent: boolean; isAdmin: boolean; buyerCanOperate: boolean;
    locked: boolean; quotationState: string | null; productState: string;
}) {
    const { isBuyer, isAgent, isAdmin, buyerCanOperate, locked, quotationState, productState } = input;
    const isQtsLockedState = ["OK", "KO", "VALIDAZIONE", "BOZZA"].includes(quotationState ?? "");
    const isBuyerFlowState = ["ATTESA_VALUTAZIONE", "CONTROPROPOSTA_RICHIESTA",
        "ATTESA_APPROVAZIONE", "CONTROPROPOSTA_INVIATA"].includes(productState);
    const canActAsBuyer = isBuyer && buyerCanOperate;
    return {
        showBuyerActions: !locked && !isAgent && (isAdmin || canActAsBuyer) && isBuyerFlowState && !isQtsLockedState,
        showAgentActions: (isAdmin || isAgent) && !locked && !isBuyer && !isQtsLockedState,
        canWriteNote: !locked && (isAdmin || isAgent || canActAsBuyer),
        modeLabel: isAdmin ? "Admin / Dev" : isBuyer ? "Buyer" : isAgent ? "Commerciale" : "Sola lettura",
    };
}
