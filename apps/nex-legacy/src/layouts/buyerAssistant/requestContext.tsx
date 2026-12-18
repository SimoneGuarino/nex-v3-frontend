import { createContext, useContext } from "react";
import type { BuyerAssistantRequestContext } from "./scope";

export const BuyerAssistantRequest = createContext<BuyerAssistantRequestContext | null>(null);

export function useBuyerAssistantRequest(): BuyerAssistantRequestContext {
    const context = useContext(BuyerAssistantRequest);
    if (!context) throw new Error("Buyer Assistant scope unavailable");
    return context;
}
