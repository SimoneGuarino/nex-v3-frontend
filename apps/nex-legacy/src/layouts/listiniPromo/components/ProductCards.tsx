// src/layouts/listiniPromo/components/ProductCards.tsx
import React, { useMemo } from "react";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FiEye, FiList } from "react-icons/fi";
import { TbWorldShare } from "react-icons/tb";
import { FaClock } from "react-icons/fa";
import type { PromotionProduct, WarehouseAvailability } from "../fetchdatas/promos/detailsData";
import { useTour } from "tour/TourProvider";
import type { WarehouseProductListino } from "../fetchdatas/promos/warehouseData";
import { formatPromoPeriod, formatDateIt } from "../utils/formatDate";
import ProductImage from "./ProductImage";

const FiEyeIcon = FiEye as React.FC<{ size?: number; className?: string }>;
const ListIcon = FiList as React.FC<{ size?: number; className?: string }>;
const WorldShareIcon = TbWorldShare as React.FC<{ size?: number; className?: string }>;
const ClockIcon = FaClock as React.FC<{ size?: number; className?: string }>;

type OpenWarehouseDialogPayload = {
    mode: "availability" | "price";
    productCode?: string;
    productDescription?: string;
    magazzini?: WarehouseAvailability[] | null;
    listini?: WarehouseProductListino[] | null;
    showListiniSection: boolean;
    showAvailabilitySection: boolean;
};

type Props = {
    product: PromotionProduct;
    mode?: "PROMO" | "WAREHOUSE";
    onOpenWarehouseDialog: (payload: OpenWarehouseDialogPayload) => void;
};

function formatPrice(value: number | null): string {
    if (value == null) return "-";
    return value.toLocaleString("it-IT", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function getAvailabilityTotal(product: PromotionProduct): number | null {
    if (typeof product.disponibilitaTotale === "number") {
        return product.disponibilitaTotale;
    }

    const numericValues = (product.disponibilitaMagazzini ?? [])
        .map((item) => item.disponibilita)
        .filter((value): value is number => value !== null && value !== undefined);

    if (numericValues.length === 0) {
        return null;
    }

    return numericValues.reduce((sum, value) => sum + value, 0);
}

// Quantità in arrivo totale. Usa il valore del BE; se assente, somma le quantitaInArrivo dei magazzini.
function getIncomingTotal(product: PromotionProduct): number | null {
    if (typeof product.quantitaInArrivoTotale === "number") {
        return product.quantitaInArrivoTotale;
    }

    const numericValues = (product.disponibilitaMagazzini ?? [])
        .map((item) => item.quantitaInArrivo)
        .filter((value): value is number => value !== null && value !== undefined);

    if (numericValues.length === 0) return null;

    return numericValues.reduce((sum, value) => sum + value, 0);
}

function buildPriceDetailRows(product: PromotionProduct): WarehouseProductListino[] {
    if ((product.listini ?? []).length > 0) {
        return product.listini ?? [];
    }

    return [
        {
            promoCode: "",
            promoDescription: "",
            startDate: null,
            endDate: null,
            codiceListino: product.codiceListino ?? "",
            descrizioneListino: product.descrizioneListino ?? "",
            firstTierPrice: product.firstTierPrice ?? null,
            firstTierQtyFrom: null,
            firstTierQtyTo: null,
            firstTierDiscount: null,
            secondTierPrice: null,
            secondTierQtyFrom: null,
            secondTierQtyTo: null,
            secondTierDiscount: null,
        },
    ];
}

const PromoProductCard: React.FC<Props> = ({ product, mode = "PROMO", onOpenWarehouseDialog }) => {
    // Indica se è stato richiesto il prezzo personalizzato per un cliente
    const customerPriceRequested = mode === "WAREHOUSE" && product.customerPriceRequested === true;

    // Prezzo listino selezionato
    const listinoPrice = product.firstTierPrice ?? null;

    // Prezzo personalizzato del cliente. Null indica che non esiste una riga prezzo per cliente e articolo.
    const customerPrice = customerPriceRequested ? (product.selectedCustomerPrice ?? null) : null;

    // Promo attiva trovata durante l'interrogazione magazzino.
    const hasActivePromoPrice =
        mode === "WAREHOUSE" && product.hasActivePromo === true && product.selectedPromoPrice != null;

    // Prezzo della promo attiva, se disponibile.
    const promoPrice = hasActivePromoPrice ? (product.selectedPromoPrice ?? null) : null;

    const availabilityTotal = useMemo(() => getAvailabilityTotal(product), [product]);
    const incomingTotal = useMemo(() => getIncomingTotal(product), [product]); // Totale quantità in arrivo mostrato accanto alla disponibilità totale
    const priceDetailRows = useMemo(() => buildPriceDetailRows(product), [product]);

    const hasAvailabilityRows = (product.disponibilitaMagazzini ?? []).length > 0;
    const hasPriceDetailRows = priceDetailRows.length > 0;

    // Informazioni promo richieste come nello screen di riferimento.
    const promoLabel =
        [product.activePromoCode, product.activePromoDescription].filter(Boolean).join(" - ") ||
        "Promo attiva";
    const promoPeriod = formatPromoPeriod(product.activePromoStartDate, product.activePromoEndDate);

    // Titolo della colonna di destra
    const rightColumnLabel =
        mode === "PROMO" || hasActivePromoPrice ? "Prezzo promo" : "Prezzo listino";

    // La riga della chip promo esiste solo in "Interroga magazzino". 
    const showPromoRow = mode === "WAREHOUSE";

    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions = isOpen && activeStepSelector === '[data-tour="listiniPromo-card"]';

    return (
        <FDBox
            data-tour="listiniPromo-card"
            radius="lg"
            pad="md"
            className="w-full flex flex-col gap-2 bg-white dark:bg-neutral-900/60 dark:border dark:border-white/10 dark:shadow-xl shadow-sm h-full"
        >
            {lockInteractions && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 10,
                        pointerEvents: "auto",
                    }}
                    onClickCapture={(e) => e.stopPropagation()}
                />
            )}

            {/* Header: immagine + codice, denominazione, descrizione + link Focelda*/}
            <div className="flex items-start gap-2.5 mb-1">
                <ProductImage product={product} variant="card" />

                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <div>
                        {/* Riga 1: codice prodotto + link Focelda.*/}
                        <div className="h-7 flex items-center justify-between gap-2">
                            <span className="min-w-0 text-sm leading-4 font-semibold text-neutral-600 dark:text-neutral-400 truncate">
                                Codice {product.productCode}
                            </span>
                            <a
                                href={`https://www.focelda.com/vendita?cerca=${encodeURIComponent(
                                    product.denominazioneUscita
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 inline-flex"
                            >
                                <FDIconButton
                                    icon={<WorldShareIcon size={17} />}
                                    variant="outline"
                                    size="small"
                                    rounded="md"
                                    ariaLabel="Vai al sito Focelda"
                                    dataTooltipId="ListiniPromo-tooltip"
                                    dataTooltipContent="Vai al sito Focelda"
                                />
                            </a>
                        </div>

                        {/* Riga 2: denominazione di uscita */}
                        <h4 className="text-sm font-semibold truncate" title={product.denominazioneUscita}>
                            {product.denominazioneUscita}
                        </h4>
                    </div>
                    {/* Riga 3: descrizione */}
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 min-h-8">
                        {product.descrizioneArticolo}
                    </p>
                </div>
            </div>

            {/* Disponibilità e quantità in arrivo */}
            <div className="w-full min-h-9 flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                <div className="flex flex-col items-start gap-0.5">
                    <span>
                        Disponibilità totale:{" "}
                        <strong className="text-neutral-900 dark:text-neutral-100 tabular-nums">
                            {availabilityTotal === null ? "-" : availabilityTotal.toLocaleString("it-IT")}
                        </strong>
                    </span>
                    <span>
                        Quantità in arrivo totale:{" "}
                        <strong className="text-neutral-900 dark:text-neutral-100 tabular-nums">
                            {incomingTotal === null ? "-" : incomingTotal.toLocaleString("it-IT")}
                        </strong>
                    </span>
                </div>
                <FDIconButton
                    data-tour="listiniPromo-disp-magazzino"
                    icon={<FiEyeIcon size={15} />}
                    variant="outline"
                    size="small"
                    rounded="md"
                    ariaLabel="Vedi disponibilità per magazzino"
                    dataTooltipId="ListiniPromo-tooltip"
                    dataTooltipContent="Vedi disponibilità per magazzino"
                    disabled={!hasAvailabilityRows}
                    onClick={() =>
                        onOpenWarehouseDialog({
                            mode: "availability",
                            productCode: product.productCode,
                            productDescription: product.descrizioneArticolo || product.denominazioneUscita,
                            magazzini: product.disponibilitaMagazzini ?? [],
                            listini: product.listini,
                            showListiniSection: false,
                            showAvailabilitySection: true,
                        })
                    }
                />
            </div>

            {/* Blocco prezzi */}
            <div
                className={`mt-auto pt-2 border-t border-neutral-200 dark:border-neutral-800 w-full flex flex-col justify-between ${showPromoRow ? "h-[125px]" : "h-[105px]"}`}
            >
                {/* Riga 1: chip del listino +  pulsante "Vedi listini". */}
                <div className="h-7 w-full flex items-center justify-between gap-2 pl-2 rounded-md bg-neutral-100 dark:bg-neutral-800">
                    <div
                        data-tooltip-id="ListiniPromo-tooltip"
                        data-tooltip-content={`${product.codiceListino}${product.descrizioneListino ? ` - ${product.descrizioneListino}` : ""}`}
                        className="min-w-0 flex items-center gap-1.5 text-[11px] leading-4"
                    >
                        <ListIcon size={12} className="shrink-0" />
                        <span className="truncate">
                            Listino {product.codiceListino}{product.descrizioneListino ? ` - ${product.descrizioneListino}` : ""}
                        </span>
                    </div>
                    <FDIconButton
                        data-tour="listiniPromo-prezzo-promo"
                        icon={<FiEyeIcon size={15} />}
                        variant="outline"
                        size="small"
                        rounded="md"
                        ariaLabel="Vedi listini prodotto"
                        dataTooltipId="ListiniPromo-tooltip"
                        dataTooltipContent="Vedi listini prodotto"
                        disabled={!hasPriceDetailRows}
                        onClick={() =>
                            onOpenWarehouseDialog({
                                mode: "price",
                                productCode: product.productCode,
                                productDescription: product.descrizioneArticolo || product.denominazioneUscita,
                                magazzini: [],
                                listini: priceDetailRows,
                                showListiniSection: true,
                                showAvailabilitySection: false,
                            })
                        }
                    />
                </div>
                {/* Riga 2: colonne prezzi (due con cliente selezionato, una senza). */}
                <div
                    className={`grid gap-1 h-14 pt-1 ${customerPriceRequested ? "grid-cols-2" : "grid-cols-1"}`}
                >
                    {customerPriceRequested && (
                        <div className="min-w-0 flex flex-col justify-between">
                            <span className="h-5 flex items-center text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                                Prezzo cliente
                            </span>

                            <div className="h-8 flex items-center">
                                {customerPrice != null ? (
                                    <span
                                        className={`truncate text-[14px] font-bold tabular-nums ${hasActivePromoPrice
                                                ? "text-neutral-500 line-through decoration-1"
                                                : "text-sky-800 dark:text-sky-200"
                                            }`}
                                    >
                                        {formatPrice(customerPrice)}
                                    </span>
                                ) : (
                                    <span className="text-sm font-semibold text-neutral-500">Non disponibile</span>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="min-w-0 flex flex-col justify-between">
                        <span className="h-5 flex items-center text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                            {rightColumnLabel}
                        </span>

                        <div className="h-8 flex items-center justify-between gap-1">
                            <div className="min-w-0 flex items-baseline gap-1.5">
                                {hasActivePromoPrice ? (
                                    <>
                                        {listinoPrice != null && (
                                            <span className="min-w-0 truncate text-[12px] tabular-nums text-neutral-500 line-through decoration-1">
                                                {formatPrice(listinoPrice)}
                                            </span>
                                        )}
                                        <span className="shrink-0 text-[14px] font-bold tabular-nums text-red-600 dark:text-red-400">
                                            {formatPrice(promoPrice)}
                                        </span>
                                    </>
                                ) : listinoPrice != null ? (
                                    <span className="truncate text-[14px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                        {formatPrice(listinoPrice)}
                                    </span>
                                ) : (
                                    <span className="text-sm font-semibold text-neutral-500">Non disponibile</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Riga 3: chip nome promo + scadenza. Solo in modalità WAREHOUSE. */}
                {showPromoRow && (
                    <div className="h-5 w-full">
                        {hasActivePromoPrice && (
                            <div className="h-5 w-full flex items-center justify-between gap-2 px-2 rounded-md bg-amber-200 text-amber-900 dark:bg-amber-300 dark:text-amber-950 text-[11px] font-semibold">
                                <span
                                    className="min-w-0 truncate"
                                    data-tooltip-id="ListiniPromo-tooltip"
                                    data-tooltip-content="Codice promo - Nome promo"
                                >
                                    {promoLabel}
                                </span>

                                <span className="shrink-0 flex items-center gap-1">
                                    <ClockIcon size={11} />
                                    <span
                                        data-tooltip-id="ListiniPromo-tooltip"
                                        data-tooltip-content={`Promo valida ${promoPeriod}`}
                                    >
                                        {formatDateIt(product.activePromoEndDate)}
                                    </span>
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </FDBox>
    );
};

export default PromoProductCard;
