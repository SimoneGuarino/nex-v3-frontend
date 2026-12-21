import React, { useState, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BsBoxSeam, BsPiggyBank } from "react-icons/bs";
import {
    IoEllipsisVertical,
    IoInformation,
    IoPersonSharp,
    IoMapSharp
} from "react-icons/io5";
import { LuBoxes, LuChartNoAxesCombined, LuShoppingCart } from "react-icons/lu";
import { HiOutlineDocumentText } from "react-icons/hi2";
import { FiTruck } from "react-icons/fi";
import { BiNote } from "react-icons/bi";
import { useTour } from "tour/TourProvider";
import { useLegacyNavigationRoutes } from "runtime/navigation/useLegacyNavigationRoutes";
import legacyRouteRegistry from "runtime/navigation/legacyRouteRegistry";
import { hasCustomerShortcutRoute } from "../scope";
import { CUSTOMER_MENU_TOUR_TARGET } from "../tour";

import { ContextMenu } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import type { CustomerAccessContext } from "components/UI/panels/customersPanel/types";
import type { CustomerProfileSummary } from "components/UI/panels/customersPanel/customerProfile/types";
import { canUseFullCustomerMenu, normalizeCustomerAccessContext } from "components/UI/panels/customersPanel/customerProfile/access";

import { BackordersDetailsPanel } from "./BackordersDetailsPanel";
import AddressesDialog from "./AddressesDialog";
import type { ViewId } from "../types/view";
import CustomerNotesPanel from "components/UI/panels/customerNotes";
import { IoIosMore } from "react-icons/io";

type CustomerPayload = {
    codice: string;
    denominazione?: string;
    accessContext?: CustomerAccessContext;
    rowSnapshot?: Record<string, any> | null;
};

type UseCustomerOptionsMenuArgs = {
    currentView: ViewId | "reportAltriProblemi" | "reportCambioAgente" | "reportDiffEconomica";
    userContext: any;
    companySelected?: any;
    agentCodes?: string[];
    customerOptionsMenuOpen?: boolean;
    setCustomerOptionsMenuOpen?: React.Dispatch<React.SetStateAction<boolean>>;
    onCustomerProfileSummaryChange?: (
        customerCode: string,
        summary: CustomerProfileSummary
    ) => void;
    onNavigateToCustomerView: (
        targetView: ViewId,
        customer: { codice: string; denominazione?: string }
    ) => void;
};

type RenderOptionsTriggerArgs = {
    codice: string;
    denominazione?: string | null;
    rowKey: string;
    accessContext?: CustomerAccessContext | string | null;
    rowSnapshot?: Record<string, any> | null;
};

type CustomerMenuButton = {
    title: string;
    icon?: React.ReactNode;
    disabled?: boolean;
    "data-tour"?: string;
    onClick?: () => void;
    childrenMenu?: { component: React.ReactNode }[];
};

export function useCustomerOptionsMenu({
    currentView,
    userContext,
    companySelected,
    agentCodes,
    customerOptionsMenuOpen,
    setCustomerOptionsMenuOpen,
    onCustomerProfileSummaryChange,
    onNavigateToCustomerView,
}: UseCustomerOptionsMenuArgs) {
    const navigate = useNavigate();
    const navigation = useLegacyNavigationRoutes({ registry: legacyRouteRegistry, userDetails: userContext?.details });
    const canOpenRoute = useCallback((path: string) =>
        !navigation.loading && !navigation.error && !navigation.failedClosed &&
        hasCustomerShortcutRoute(navigation.routes, path),
        [navigation]
    );

    const optionBtnRef = useRef<HTMLElement | null>(null);
    const [openOption, setOpenOption] = useState<string | null>(null);
    const [selectedCustomer, setSelectedCustomer] = useState<CustomerPayload | null>(null);

    const [customerPanelCode, setCustomerPanelCode] = useState("");
    const [customerPanelAccessContext, setCustomerPanelAccessContext] = useState<CustomerAccessContext>("OWN");
    const [customerPanelSnapshot, setCustomerPanelSnapshot] = useState<Record<string, any> | null>(null);
    const [openCustomerPanel, setOpenCustomerPanel] = useState(false);
    const [openCustomerNotes, setOpenCustomerNotes] = useState(false);

    const [openBackordersDetails, setOpenBackordersDetails] = useState(false);
    const [detailsCustomer, setDetailsCustomer] = useState<{
        codice: string | null;
        denominazione: string | null;
    }>({ codice: null, denominazione: null });

    const [openAddresses, setOpenAddresses] = useState(false);
    const [addressesCustomer, setAddressesCustomer] = useState<{
        codice: string | null;
        denominazione: string | null;
    }>({ codice: null, denominazione: null });

    const customerPanelRequestBody = useMemo(
        () => ({
            ...(companySelected !== undefined ? { cmp: companySelected } : {}),
            ...(agentCodes?.length ? { agentCodes } : {}),
        }),
        [companySelected, agentCodes]
    );

    const closeOptionsMenu = useCallback(() => {
        setOpenOption(null);
        setSelectedCustomer(null);
        setCustomerOptionsMenuOpen?.(false);
    }, [setCustomerOptionsMenuOpen]);

    //tour
    const { isOpen: isTourOpen, activeStepSelector, activeKeys } = useTour();
    const isClientiCustomerMenuTour =
        isTourOpen && !!activeKeys?.includes("clienti") && activeStepSelector === CUSTOMER_MENU_TOUR_TARGET;
    React.useEffect(() => {
        if (!isClientiCustomerMenuTour && !customerOptionsMenuOpen) closeOptionsMenu();
    }, [isClientiCustomerMenuTour, customerOptionsMenuOpen, closeOptionsMenu]);

    //funzione per ignorare la chiusura dei menu contestuali durante il tour
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!isClientiCustomerMenuTour) return false;
        // se chiudo da codice (no reason) → NON bloccare
        if (!reason) return false;
        // durante il tour: ignora solo click fuori ed ESC
        return (
            reason === "backdropClick" ||
            reason === "clickAway" ||
            reason === "escapeKeyDown" ||
            reason === "itemClick"
        );
    };


    const openOptionsMenu = useCallback(
        (
            e: React.MouseEvent<HTMLButtonElement>,
            customer: CustomerPayload,
            menuKey: string
        ) => {
            e.stopPropagation();
            optionBtnRef.current = e.currentTarget;
            setSelectedCustomer(customer);
            setOpenOption(menuKey);
            setCustomerOptionsMenuOpen?.(true);
        },
        [setCustomerOptionsMenuOpen]
    );

    const openCustomerPanelFor = useCallback((customer: CustomerPayload) => {
        const codice = String(customer.codice ?? "").trim();
        if (!codice) return;
        setCustomerPanelCode(codice);
        setCustomerPanelAccessContext(normalizeCustomerAccessContext(customer.accessContext));
        setCustomerPanelSnapshot(customer.rowSnapshot ?? null);
        setOpenCustomerPanel(true);
    }, []);

    const openCustomerNotesFor = useCallback((customer: CustomerPayload) => {
        const codice = String(customer.codice ?? "").trim();
        if (!codice) return;
        setCustomerPanelCode(codice);
        setOpenCustomerNotes(true);
    }, []);

    const openBackordersDetailsFor = useCallback((customer: CustomerPayload) => {
        const codice = String(customer.codice ?? "").trim();
        const denominazione = String(customer.denominazione ?? "").trim();
        if (!codice) return;

        setDetailsCustomer({
            codice,
            denominazione: denominazione || null,
        });
        setOpenBackordersDetails(true);
    }, []);

    const openAddressesFor = useCallback((customer: CustomerPayload) => {
        const codice = String(customer.codice ?? "").trim();
        const denominazione = String(customer.denominazione ?? "").trim();
        if (!codice) return;

        setAddressesCustomer({
            codice,
            denominazione: denominazione || null,
        });
        setOpenAddresses(true);
    }, []);

    const menuButtons = useMemo(() => {
        if (!selectedCustomer) return [];

        const codice = String(selectedCustomer.codice ?? "").trim();
        const denominazione = String(selectedCustomer.denominazione ?? "").trim();
        if (!codice) return [];

        const customerPayload: CustomerPayload = {
            codice,
            denominazione,
            accessContext: normalizeCustomerAccessContext(selectedCustomer.accessContext),
            rowSnapshot: selectedCustomer.rowSnapshot ?? null,
        };

        const buttons: CustomerMenuButton[] = [];

        const mainTabTargets: Array<{ id: ViewId; title: string; icon: React.ReactNode; dataTour: string }> = [
            { id: "anagrafica", title: "Anagrafica", icon: IoPersonSharp({}), dataTour: "clienti-customer-menu-anagrafica" },
            { id: "fido", title: "Fido", icon: BsPiggyBank({}), dataTour: "clienti-customer-menu-fido" },
            { id: "backorders", title: "Backorders", icon: BsBoxSeam({}), dataTour: "clienti-customer-menu-backorders-view" },
        ];

        buttons.push({
            title: "Scheda Cliente",
            icon: IoInformation({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-scheda",
            onClick: () => openCustomerPanelFor(customerPayload),
        });

        // Un cliente visibile esclusivamente per PROFILE_EXTERNAL non eredita le azioni
        // degli altri domini (note, fido, ordini, fatturato, backorders, indirizzi...).
        if (!canUseFullCustomerMenu(customerPayload.accessContext)) {
            return buttons;
        }

        buttons.push({
            title: "Note Cliente",
            icon: BiNote({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-note",
            onClick: () => openCustomerNotesFor(customerPayload),
        });

        buttons.push(
            {
                title: "Dettagli Backorders",
                icon: FiTruck({}),
                disabled: isClientiCustomerMenuTour,
                "data-tour": "clienti-customer-menu-backorders",
                onClick: () => openBackordersDetailsFor(customerPayload),
            });

        if (canOpenRoute("/logistica/trackings")) buttons.push({
            title: "Trackings",
            icon: FiTruck({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-trackings",
            onClick: () => {
                navigate(`/logistica/trackings`, {
                    state: {
                        payload: {
                            ccli: [{ codice }],
                        },
                    }
                }
                )
            },
        })

        if (canOpenRoute("/contabilita/fatturati")) buttons.push({
            title: "Fatturato",
            icon: LuChartNoAxesCombined({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-fatturato",
            onClick: () => {
                const searchParams = new URLSearchParams({
                    CLI: codice,
                    dimension: "CLIENT",
                    sysInfo: "FOCELDA",
                });

                navigate(`/contabilita/fatturati?${searchParams.toString()}`);
            },
        });

        if (canOpenRoute("/contabilita/preventivi")) buttons.push({
            title: "Preventivi",
            icon: HiOutlineDocumentText({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-preventivi",
            onClick: () => {
                navigate("/contabilita/preventivi", {
                    state: {
                        customerCode: codice,
                    },
                });
            },
        });

        if (canOpenRoute("/contabilita/acquisti_clienti")) buttons.push({
            title: "Acquisti cliente",
            icon: HiOutlineDocumentText({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-acquisti",
            onClick: () => {
                /**
                 * Apriamo la vista completa acquisti con filtro cliente preimpostato.
                 * Usiamo location.state per non sporcare la URL con parametri temporanei
                 * e mantenere coerenza con il pattern già usato per Preventivi.
                 */
                navigate("/contabilita/acquisti_clienti", {
                    state: {
                        customerCode: codice,
                        customerName: denominazione,
                    },
                });
            },
        });

        buttons.push({
            title: "Indirizzi Cliente",
            icon: IoMapSharp({}),
            disabled: isClientiCustomerMenuTour,
            "data-tour": "clienti-customer-menu-indirizzi",
            onClick: () => openAddressesFor(customerPayload),
        });

        mainTabTargets.forEach((target) => {
            if (currentView === target.id) return;

            buttons.push({
                title: target.title,
                icon: target.icon,
                disabled: isClientiCustomerMenuTour,
                "data-tour": target.dataTour,
                onClick: () => onNavigateToCustomerView(target.id, customerPayload),
            });
        });


        return buttons;
    }, [
        selectedCustomer,
        currentView,
        onNavigateToCustomerView,
        navigate,
        openCustomerPanelFor,
        openCustomerNotesFor,
        openBackordersDetailsFor,
        openAddressesFor,
        closeOptionsMenu,
        canOpenRoute,
        isClientiCustomerMenuTour,
    ]);

    const renderOptionsTrigger = useCallback(
        ({ codice, denominazione, rowKey, accessContext, rowSnapshot }: RenderOptionsTriggerArgs) => {
            const customerCode = String(codice ?? "").trim();
            if (!customerCode) return null;

            const customerLabel = String(denominazione ?? "").trim();

            return (
                <div className="w-full h-full flex justify-center items-center">
                    <FDIconButton
                        data-tour="clienti-topbar-backorders-short-cut"
                        icon={IoEllipsisVertical({})}
                        dataTooltipId="customers-tooltip"
                        dataTooltipContent="Opzioni cliente"
                        asMotion={false}
                        onClick={(e) =>
                            openOptionsMenu(
                                e,
                                {
                                    codice: customerCode,
                                    denominazione: customerLabel,
                                    accessContext: normalizeCustomerAccessContext(accessContext),
                                    rowSnapshot: rowSnapshot ?? null,
                                },
                                rowKey
                            )
                        }
                    />
                </div>
            );
        },
        [openOptionsMenu]
    );

    const optionsOverlays = (
        <>
            <ContextMenu
                data-tour="clienti-customer-menu"
                openFor={
                    (customerOptionsMenuOpen ?? Boolean(openOption)) &&
                        openOption &&
                        selectedCustomer
                        ? openOption
                        : null
                }
                pos={optionBtnRef}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    closeOptionsMenu();
                }}
                placement="bottom"
                className="min-w-[220px]"
                menuButtons={menuButtons}
            />

            <CustomersPanel
                cliente={customerPanelCode}
                openFor={openCustomerPanel}
                onClose={() => setOpenCustomerPanel(false)}
                onCustomerProfileSummaryChange={onCustomerProfileSummaryChange}
                requestBody={customerPanelRequestBody}
                accessContext={customerPanelAccessContext}
                customerSnapshot={customerPanelSnapshot}
            />

            <CustomerNotesPanel
                cliente={customerPanelCode}
                openFor={openCustomerNotes}
                onClose={() => setOpenCustomerNotes(false)}
            />

            <BackordersDetailsPanel
                open={openBackordersDetails}
                onClose={() => setOpenBackordersDetails(false)}
                userContext={userContext}
                companySelected={companySelected}
                agentCodes={agentCodes ?? []}
                customerCode={detailsCustomer.codice}
                customerLabel={detailsCustomer.denominazione}
            />

            <AddressesDialog
                open={openAddresses}
                onClose={() => setOpenAddresses(false)}
                userContext={userContext}
                customerCode={addressesCustomer.codice}
                customerLabel={addressesCustomer.denominazione}
            />
        </>
    );

    return {
        renderOptionsTrigger,
        optionsOverlays,
    };
}
