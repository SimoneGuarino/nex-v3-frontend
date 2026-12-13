import React from "react";

import { fetchCustomerAddresses, type CustomerAddressItem } from "../../../../../../layouts/clienti/fetchData/getCustomerAddresses";
import type { AnyRecord } from "../../types";
import type { CustomerProfileInternalResponse } from "../types";
import { buildCustomerProfileInterviewSourceContext } from "./sourceContext";

export type InterviewAddressLoadState = "idle" | "loading" | "success" | "error";

export function useCustomerProfileInterviewSourceContext({
    enabled,
    customerCode,
    anagrafica,
    creditsProfile,
    creditSafe,
    internalProfile,
}: {
    enabled: boolean;
    customerCode: string | number;
    anagrafica?: AnyRecord | null;
    creditsProfile?: AnyRecord | null;
    creditSafe?: AnyRecord | null;
    internalProfile?: CustomerProfileInternalResponse | null;
}) {
    const [addresses, setAddresses] = React.useState<CustomerAddressItem[]>([]);
    const [addressLoadState, setAddressLoadState] = React.useState<InterviewAddressLoadState>("idle");
    const [addressError, setAddressError] = React.useState<string | null>(null);
    const [reloadToken, setReloadToken] = React.useState(0);

    React.useEffect(() => {
        setAddresses([]);
        setAddressLoadState("idle");
        setAddressError(null);
    }, [customerCode]);

    React.useEffect(() => {
        if (!enabled) return;
        const normalizedCustomerCode = String(customerCode ?? "").trim();
        if (!/^\d+$/.test(normalizedCustomerCode)) return;

        const abortController = new AbortController();
        setAddressLoadState("loading");
        setAddressError(null);

        fetchCustomerAddresses({
            customerCode: normalizedCustomerCode,
            abortController,
        })
            .then((items) => {
                if (abortController.signal.aborted) return;
                setAddresses(items);
                setAddressLoadState("success");
            })
            .catch((error: any) => {
                if (abortController.signal.aborted || error?.name === "AbortError") return;
                setAddresses([]);
                setAddressLoadState("error");
                setAddressError(
                    typeof error?.message === "string" && error.message.trim()
                        ? error.message.trim()
                        : "Indirizzi cliente non disponibili"
                );
            });

        return () => abortController.abort();
    }, [enabled, customerCode, reloadToken]);

    const context = React.useMemo(
        () => buildCustomerProfileInterviewSourceContext({
            customerCode,
            anagrafica,
            creditsProfile,
            creditSafe,
            internalProfile,
            addresses,
        }),
        [customerCode, anagrafica, creditsProfile, creditSafe, internalProfile, addresses]
    );

    const reloadAddresses = React.useCallback(() => {
        setReloadToken((value) => value + 1);
    }, []);

    return {
        context,
        addresses,
        addressLoadState,
        addressError,
        reloadAddresses,
    };
}
