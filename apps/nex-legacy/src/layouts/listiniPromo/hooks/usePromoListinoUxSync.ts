/**
 * contiene la sincronizzazione UX del preset listino in Promo/Listini
 * non tocca scelte manuali utente 
 * hook dedicato per alleggerire `index.tsx`
 */

import { useEffect, type Dispatch, type SetStateAction } from "react";

import type { PromoDetailsResponse } from "../fetchdatas/promos/detailsData";

type UsePromoListinoUxSyncParams = {
    searchMode: "PROMO" | "WAREHOUSE";
    expanded: boolean;
    promoDetails: PromoDetailsResponse | null;
    selectedListino: string[];
    appliedListino: string[] | null;
    promoListinoPresetAuto: boolean;
    setSelectedListino: Dispatch<SetStateAction<string[]>>;
    setAppliedListino: Dispatch<SetStateAction<string[] | null>>;
    setPromoListinoPresetAuto: Dispatch<SetStateAction<boolean>>;
};

/**
 * Mantiene coerente il preset listino automatico nel flusso Promo/Listini.
 *
 * - evita mismatch UX tra listino mostrato a schermo e filtro listino nel menu;
 * - non modifica scelte manuali dell'utente (quando presetAuto = false).
 *
 * Comportamento invariato rispetto alla versione precedente in `index.tsx`:
 * - preset iniziale quando non c'è alcuna selezione;
 * - riallineamento solo in caso di preset automatico non più valido.
 */
export function usePromoListinoUxSync({
    searchMode,
    expanded,
    promoDetails,
    selectedListino,
    appliedListino,
    promoListinoPresetAuto,
    setSelectedListino,
    setAppliedListino,
    setPromoListinoPresetAuto,
}: UsePromoListinoUxSyncParams) {
    useEffect(() => {
        if (searchMode !== "PROMO") return;
        if (!expanded || !promoDetails) return;

        const availableCodes = Array.from(
            new Set(
                (promoDetails.products ?? [])
                    .flatMap((product) => {
                        const rows =
                            (product.listini ?? []).length > 0
                                ? product.listini!
                                : [{ codiceListino: product.codiceListino }];
                        return rows
                            .map((row) => String(row.codiceListino ?? "").trim())
                            .filter((code) => code !== "");
                    })
            )
        );

        const firstProduct = promoDetails.products?.[0];
        const firstVisibleCode = String(
            firstProduct?.selectedListinoCode ??
            firstProduct?.codiceListino ??
            availableCodes[0] ??
            ""
        ).trim();
        if (!firstVisibleCode) return;

        const selectedCode = String(selectedListino?.[0] ?? "").trim();
        const appliedCode = String(appliedListino?.[0] ?? "").trim();
        const hasSelection = selectedCode !== "" || appliedCode !== "";

        if (!hasSelection) {
            setSelectedListino([firstVisibleCode]);
            setAppliedListino([firstVisibleCode]);
            setPromoListinoPresetAuto(true);
            return;
        }

        if (!promoListinoPresetAuto) return;
        const codeToValidate = selectedCode || appliedCode;
        if (!codeToValidate) return;
        if (availableCodes.includes(codeToValidate)) return;

        setSelectedListino([firstVisibleCode]);
        setAppliedListino([firstVisibleCode]);
        setPromoListinoPresetAuto(true);
    }, [
        searchMode,
        expanded,
        promoDetails,
        selectedListino,
        appliedListino,
        promoListinoPresetAuto,
        setSelectedListino,
        setAppliedListino,
        setPromoListinoPresetAuto,
    ]);
}
