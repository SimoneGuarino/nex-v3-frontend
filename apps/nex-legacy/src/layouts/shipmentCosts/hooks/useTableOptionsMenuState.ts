import { useCallback, useRef, useState } from "react";
import type { RefObject } from "react";

interface RowWithTableMenuFields {
    orderNumber?: unknown;
    supplier?: string | null;
}

interface UseTableOptionsMenuStateResult {
    openMenu: boolean;
    setOpenMenu: (openMenu: boolean) => void;
    closeMenu: () => void;
    menuBtnRef: RefObject<HTMLButtonElement | null>;
    orderNumber: string;
    setOrderNumber: (value: string) => void;
    carrier: string | null | undefined;
    openForRow: (row: RowWithTableMenuFields, anchor: HTMLButtonElement) => void;
}

/**
 * hook usato per gestire states, callsback e refs per le table options (pulsante con i 3 puntini presente in ogni tabella)
 * @returns 
 */
export function useTableOptionsMenuState(): UseTableOptionsMenuStateResult {
    const [openMenu, setOpenMenu] = useState(false);
    const [orderNumber, setOrderNumber] = useState<string>("");
    const [carrier, setCarrier] = useState<string | null | undefined>("");
    const menuBtnRef = useRef<HTMLButtonElement | null>(null);

    const openForRow = useCallback((row: RowWithTableMenuFields, anchor: HTMLButtonElement) => {
        const nextOrderNumber = String(row?.orderNumber ?? "").trim();
        if (!nextOrderNumber) return;

        menuBtnRef.current = anchor;
        setOrderNumber(nextOrderNumber);
        setCarrier(row?.supplier);
        setOpenMenu(true);
    }, []);

    const closeMenu = useCallback(() => {
        setOpenMenu(false);
    }, []);

    return {
        openMenu,
        closeMenu,
        menuBtnRef,
        orderNumber,
        setOrderNumber,
        carrier,
        openForRow,
        setOpenMenu
    };
}
