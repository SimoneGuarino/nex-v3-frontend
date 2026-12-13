import React, { useMemo, useRef, useState } from "react";
import { FiFilter, FiRotateCcw } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { singleSelectValue } from "../../utils/formatters";

type Props = {
    statusOptions: FDSelectOption<string>[];
    statusFilter: string;
    onStatusChange: (value: string) => void;
    matchOptions: FDSelectOption<string>[];
    matchFilter: string;
    onMatchChange: (value: string) => void;
    lotOptions: FDSelectOption<string>[];
    lotFilter: string;
    onLotChange: (value: string) => void;
    showLotFilter: boolean;
    resultCount: number;
    totalCount: number;
};

/**
 * Menu compatto per i filtri della review prodotti.
 *
 * La ricerca resta sempre visibile nella toolbar; i filtri strutturati vivono qui
 * per non consumare spazio orizzontale con select prive di contesto. Il menu usa
 * esclusivamente controlli FD e non modifica mai stato backend.
 */
export function ProductReviewFiltersMenu({
    statusOptions,
    statusFilter,
    onStatusChange,
    matchOptions,
    matchFilter,
    onMatchChange,
    lotOptions,
    lotFilter,
    onLotChange,
    showLotFilter,
    resultCount,
    totalCount,
}: Props) {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);

    const activeFilterCount = useMemo(
        () =>
            Number(statusFilter !== "ALL") +
            Number(matchFilter !== "ALL") +
            Number(showLotFilter && lotFilter !== "ALL"),
        [lotFilter, matchFilter, showLotFilter, statusFilter],
    );

    const resetFilters = () => {
        onStatusChange("ALL");
        onMatchChange("ALL");
        onLotChange("ALL");
    };

    return (
        <>
            <FDButton
                ref={triggerRef as any}
                type="button"
                radius="2xl"
                variant={activeFilterCount > 0 ? "soft" : "outline"}
                color={activeFilterCount > 0 ? "primary" : "neutral"}
                icon={<FiFilter />}
                aria-expanded={open}
                aria-haspopup="menu"
                dataTooltipId="general-mepa-ai-tooltip"
                dataTooltipContent="Filtra le righe visualizzate"
                onClick={() => setOpen((current) => !current)}
                className="shrink-0"
            >
                <span>Filtri</span>
                {activeFilterCount > 0 ? (
                    <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-black leading-none text-white dark:bg-blue-400 dark:text-blue-950">
                        {activeFilterCount}
                    </span>
                ) : null}
            </FDButton>

            <ContextMenu
                openFor={open ? "mepa-product-review-filters" : null}
                pos={triggerRef as any}
                placement="auto"
                onClose={() => setOpen(false)}
                panel={
                    <div className="flex flex-col gap-3 w-[380px] max-h-180 overflow-auto p-2">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm">Filtri</p>
                                <p className="mt-1 text-[11px] leading-4 text-neutral-400">
                                    {activeFilterCount > 0
                                        ? `${resultCount} di ${totalCount} righe visualizzate`
                                        : `${totalCount} righe nel perimetro corrente`}
                                </p>
                            </div>
                            {activeFilterCount > 0 ? (
                                <span className="rounded-full px-2 py-1 text-[10px] font-black bg-blue-800/40 text-blue-300">
                                    {activeFilterCount} attivi
                                </span>
                            ) : null}
                        </div>

                        <div className="flex flex-col gap-3">
                            <FDSelect
                                label="Stato revisione"
                                animatedLabel={false}
                                options={statusOptions}
                                value={statusFilter}
                                size="sm"
                                radius="xl"
                                fullWidth
                                color="dark"
                                clearable={false}
                                menuPortal
                                menuZIndex={1700}
                                onChange={(value) => onStatusChange(singleSelectValue(value))}
                            />
                            <FDSelect
                                label="Esito catalogo"
                                animatedLabel={false}
                                options={matchOptions}
                                value={matchFilter}
                                size="sm"
                                radius="xl"
                                fullWidth
                                color="dark"
                                clearable={false}
                                menuPortal
                                menuZIndex={1700}
                                onChange={(value) => onMatchChange(singleSelectValue(value))}
                            />
                            {showLotFilter ? (
                                <FDSelect
                                    label="Lotto"
                                    animatedLabel={false}
                                    options={lotOptions}
                                    value={lotFilter}
                                    size="sm"
                                    radius="xl"
                                    fullWidth
                                    color="dark"
                                    clearable={false}
                                    menuPortal
                                    menuZIndex={1700}
                                    onChange={(value) => onLotChange(singleSelectValue(value))}
                                />
                            ) : null}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end pt-1 mt-3">
                            <FDButton
                                data-tour="fatturati-topbar-filters-reset"
                                size="small"
                                radius="md"
                                variant="outline"
                                color="dark"
                                icon={<FiRotateCcw />}
                                disabled={activeFilterCount === 0}
                                 onClick={resetFilters}

                            >
                                Reimposta filtri
                            </FDButton>
                        </div>
                    </div>
                }
            />
        </>
    );
}
