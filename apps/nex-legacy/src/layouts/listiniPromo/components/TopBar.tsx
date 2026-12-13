// src/layouts/listiniPromo/components/TopBar.tsx
import React from "react";
import { motion } from "framer-motion";

import { FDBox } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { IoSearch } from "react-icons/io5";

import type { PromoPeriod } from "../fetchdatas/promos/detailsData";
import type { PromoListPeriod } from "../fetchdatas/promos/listData";
import { useTour } from "tour/TourProvider";


const IoSearchIcon = IoSearch as React.FC<{ size?: number; className?: string }>;

// easing cubic-bezier (simile a ease-out)
const easeOutCurve = [0.25, 0.1, 0.25, 1] as const;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type Props = {
    expanded: boolean; //true dopo la prima submit (layout compatto)

    // periodo usato per le chiamate di dettaglio (ATTUALI | SCADUTE | FUTURE)
    period: PromoPeriod; //periodo “logico” per i dettagli (non include CUSTOM)

    // periodo usato per la lista promo (ATTUALI | SCADUTE | FUTURE | CUSTOM)
    listPeriod: PromoListPeriod | null; //periodo per listare le promo (include CUSTOM)
    listCustomFrom?: string; //from per intervallo custom (solo se listPeriod === "CUSTOM")
    listCustomTo?: string; //to per intervallo custom (solo se listPeriod === "CUSTOM")

    promoOptions: FDSelectOption<string>[]; //opzioni promo per la select
    loadingPromos: boolean; //stato loading della lista promo
    selectedPromoCode: string | null; //promo attualmente selezionata
    onPromoChange: (value: string | null) => void; //callback quando cambia la promo selezionata

    // cambio periodo "logico" (dettagli/search) → solo ATTUALI/SCADUTE/FUTURE
    onPeriodChange: (value: PromoPeriod) => void; //callback cambio periodo dettagli

    // cambio periodo per la lista (può essere anche CUSTOM)
    onListPeriodChange: (value: PromoListPeriod) => void; //callback cambio periodo lista promo

    // cambio intervallo custom per la lista (usato solo se listPeriod === "CUSTOM")
    onListCustomRangeChange: (range: { from?: string; to?: string }) => void; //callback cambio date custom

    onSubmit: () => void; //submit ricerca (carica dettagli promo)
    forceEmptySelectors?: boolean; //se true mostra select vuote (usato in risultati magazzino)

    submitLoading: boolean;
};

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Normalizza value proveniente da FDSelect (tipizzato come unknown) verso PromoListPeriod
 * @param value
 * @returns PromoListPeriod | null
 */
const parsePromoListPeriod = (value: unknown): PromoListPeriod | null => {
    return typeof value === "string" ? (value as PromoListPeriod) : null;
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * TopBar ListiniPromo:
 * - prima della submit: solo select promo + pulsante cerca (layout centrato)
 * - dopo la submit: selezione periodo (anche CUSTOM) + eventuale range date + promo + pulsante cerca
 * @returns
 */
const TopBar: React.FC<Props> = ({
    expanded,
    // period, // se in futuro ti serve puoi riusarlo
    listPeriod,
    listCustomFrom,
    listCustomTo,
    promoOptions,
    loadingPromos,
    selectedPromoCode,
    onPromoChange,
    onPeriodChange,
    onListPeriodChange,
    onListCustomRangeChange,
    onSubmit,
    forceEmptySelectors = false,
    submitLoading
}) => {
    const periodOptions: FDSelectOption<PromoListPeriod>[] = [
        // { value: "SCADUTE", label: "Scadute" },
        { value: "ATTUALI", label: "Attuali" },
        { value: "FUTURE", label: "Future" },
        { value: "CUSTOM", label: "Intervallo personalizzato" },
    ]; //opzioni periodo lista promo (include CUSTOM)

    /**
     * Cambio periodo lista:
     * - aggiorna sempre listPeriod
     * - aggiorna period dettagli solo se NON è CUSTOM
     * @param value
     */
    const handleListPeriodChange = (value: unknown) => {
        const val = parsePromoListPeriod(value);
        if (!val) return;

        onListPeriodChange(val);

        // standard attuale: il periodo dei dettagli resta solo ATTUALI/SCADUTE/FUTURE.
        // Se l’utente sceglie CUSTOM, NON cambiamo il period dei dettagli.
        if (val !== "CUSTOM") {
            onPeriodChange(val as PromoPeriod);
        }
    };

    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions = isOpen && activeStepSelector === '[data-tour="listiniPromo-bar"]';

    return (
        <motion.div
            layout
            transition={{
                layout: {
                    duration: 0.8,
                    ease: easeOutCurve,
                },
            }}
            className="w-full"
        >
            <FDBox
                className={`
                    w-full
                    ${expanded ? "w-full" : "md:w-[75%] lg:w-[50%] mx-auto"}
                    flex items-center
                `}
                variant="gradient-simple"
                border={true}
                pad="md"
                radius="lg"
            >
                {/* stato iniziale (prima ricerca): select promo + cerca, centrati */}
                {!expanded && (
                    <div className="w-full flex gap-2 items-center" data-tour="listiniPromo-scegliPromo">
                        <FDSelect
                            options={promoOptions}
                            value={selectedPromoCode ?? null}
                            onChange={(v) => onPromoChange(typeof v === "string" ? v : null)}
                            placeholder="Cerca una promo o selezionane una dalla lista"
                            fullWidth
                            searchable
                            clearable
                            loading={loadingPromos}
                            radius="md"
                        />

                        {/* cerca mobile */}
                        <div className="flex sm:hidden justify-center items-center">
                            <FDIconButton
                                disabled={
                                    submitLoading || !selectedPromoCode || lockInteractions || loadingPromos
                                }
                                icon={<IoSearchIcon size={18} />}
                                onClick={onSubmit}
                                dataTooltipId="ListiniPromo-tooltip"
                                dataTooltipContent="Cerca"
                            />
                        </div>

                        {/* cerca desktop */}
                        <div className="hidden sm:flex justify-center items-center relative">
                            <FDButton
                                variant="solid"
                                color="primary"
                                onClick={onSubmit}
                                size="medium"
                                disabled={
                                    submitLoading || !selectedPromoCode || lockInteractions || loadingPromos
                                }
                            >
                                <IoSearchIcon className="mr-1.5" />
                                Cerca
                            </FDButton>
                        </div>
                    </div>
                )}

                {/* stato dopo la prima ricerca:
                    - a sinistra: periodo + eventuale date range + select promo
                    - a destra: solo il pulsante Cerca (responsive) */}
                {expanded && (
                    <div
                        className="w-full flex flex-col md:flex-row md:flex-wrap gap-3 items-center"
                        data-tour="listiniPromo-bar"
                    >
                        <div className="w-full md:w-auto md:flex-[0_0_210px]">
                            <FDSelect
                                dataTour="listiniPromo-scegliPeriodo"
                                options={periodOptions}
                                value={forceEmptySelectors ? null : (listPeriod ?? null)}
                                onChange={forceEmptySelectors ? () => null : handleListPeriodChange}
                                fullWidth
                                placeholder="Seleziona il periodo"
                                clearable={forceEmptySelectors}
                                size="sm"
                                radius="md"
                                searchable={false}
                                disabled={submitLoading || lockInteractions}
                            />
                        </div>

                        {/* range date visibile solo in CUSTOM */}
                        {!forceEmptySelectors && listPeriod === "CUSTOM" && (
                            <div className="w-full md:w-auto md:flex-[0_0_350px]">
                                <FDDate
                                    range
                                    value={{
                                        from: listCustomFrom || undefined,
                                        to: listCustomTo || undefined,
                                    }}
                                    onChange={onListCustomRangeChange}
                                    size="sm"
                                    radius="md"
                                    variant="outline"
                                    color="neutral"
                                    fullWidth
                                    disabled={submitLoading || lockInteractions}
                                />
                            </div>
                        )}

                        {/* select promo */}
                        <div className="w-full md:w-auto md:min-w-[200px] md:flex-[999_1_300px]">
                            <FDSelect
                                dataTourMenu="listiniPromo-scegliPromo"
                                dataTourMenuScope="firstOption"
                                options={forceEmptySelectors ? [] : promoOptions}
                                value={forceEmptySelectors ? null : selectedPromoCode}
                                radius="md"
                                onChange={(value) =>
                                    forceEmptySelectors
                                        ? undefined
                                        : onPromoChange(typeof value === "string" ? value : null)
                                }
                                placeholder="Cerca una promo o selezionane una dalla lista"
                                fullWidth
                                searchable
                                clearable
                                loading={loadingPromos}
                                size="sm"
                                disabled={submitLoading || lockInteractions}
                            />
                        </div>

                        {/* CTA submit */}
                        <div className="relative flex w-full items-center justify-end md:ml-auto md:w-auto md:flex-none">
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
                            <FDButton
                                data-tour="listiniPromo-scegliPromo-search"
                                variant="solid"
                                color="primary"
                                onClick={onSubmit}
                                size="small"
                                disabled={
                                    submitLoading ||
                                    forceEmptySelectors ||
                                    loadingPromos ||
                                    !selectedPromoCode ||
                                    !listPeriod ||
                                    (listPeriod === "CUSTOM" && (!listCustomFrom || !listCustomTo))
                                }
                            >
                                <IoSearchIcon className="mr-1.5" />
                                Applica
                            </FDButton>
                        </div>
                    </div>
                )}
            </FDBox>
        </motion.div>
    );
};

export default TopBar;
