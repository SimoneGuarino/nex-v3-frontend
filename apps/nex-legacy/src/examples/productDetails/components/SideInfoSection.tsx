import React from "react";
import type { ProductDetailsDTO, ProductPricingSummaryDTO } from "../types/product";
import { FiTag, FiHash, FiBarChart2, FiDollarSign } from "react-icons/fi";
import { formatMoney } from "../hook/useProductDetails";

const FiTagIcon = FiTag as React.FC<{ className?: string }>;
const FiHashIcon = FiHash as React.FC<{ className?: string }>;
const FiBarChart2Icon = FiBarChart2 as React.FC<{ className?: string }>;
const FiDollarSignIcon = FiDollarSign as React.FC<{ className?: string }>;

type SideInfoSectionProps = {
    product: ProductDetailsDTO;
    canSeePrices: boolean;
};

const getStatusBadgeClasses = (status?: string | null) => {
    if (!status) {
        return "nex-op-panel-subtle nex-op-text border nex-op-border";
    }
    const normalized = status.toUpperCase();

    if (normalized === "ATTIVO") {
        return "nex-op-panel-success-bg nex-op-panel-success-text border nex-op-panel-success-border";
    }
    if (
        normalized.includes("ESAURITO") ||
        normalized.includes("NON_CODIFICATO") ||
        normalized.includes("INATTIVO")
    ) {
        return "nex-op-panel-danger-bg nex-op-danger border nex-op-panel-danger-border";
    }
    if (normalized.includes("ARRIVO")) {
        return "nex-op-panel-warning-bg nex-op-warning border nex-op-panel-warning-border";
    }
    return "nex-op-panel-subtle nex-op-text border nex-op-border";
};

const SideInfoSection: React.FC<SideInfoSectionProps> = ({ product, canSeePrices }) => {
    const { id, codice, codiceProduttore, ean, brand, status, categoryPath, marketing, attributes } =
        product;

    const keywords = marketing?.bulletPoints ?? [];

    const highlightedAttributes =
        attributes?.filter((attr) => attr.highlight) ?? [];
    const mainAttributes =
        highlightedAttributes.length > 0
            ? highlightedAttributes.slice(0, 6)
            : (attributes ?? []).slice(0, 6);

    const extraAttributesCount =
        (attributes?.length ?? 0) - (mainAttributes?.length ?? 0);

    const pricing: ProductPricingSummaryDTO | undefined = product.pricingSummary;

    return (
        <aside className="flex flex-col gap-3">
            {/* STATO + CATEGORIA */}
            <section
                className="
                    rounded-2xl border nex-op-border
                    nex-op-panel-surface
                    p-4 shadow-sm
 dark:shadow-none
                "
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] nex-op-muted">
                            Stato prodotto
                        </span>
                        <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusBadgeClasses(
                                status
                            )}`}
                        >
                            <span className="mr-1 h-1.5 w-1.5 rounded-full bg-current/60" />
                            {status ?? "N/D"}
                        </span>
                    </div>

                    {id && (
                        <div className="text-right">
                            <div className="text-[11px] uppercase tracking-[0.14em] nex-op-muted">
                                ID NEX
                            </div>
                            <div className="mt-0.5 max-w-[180px] truncate font-mono text-xs nex-op-text">
                                {id}
                            </div>
                        </div>
                    )}
                </div>

                {categoryPath && categoryPath.length > 0 && (
                    <div className="mt-4">
                        <div className="text-[11px] font-medium uppercase tracking-[0.14em] nex-op-muted">
                            Categoria
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1 text-[11px] nex-op-text">
                            {categoryPath.map((segment, idx) => (
                                <React.Fragment key={`${segment}-${idx}`}>
                                    {idx > 0 && (
                                        <span className="px-0.5 nex-op-muted">
                                            ›
                                        </span>
                                    )}
                                    <span className="rounded-full nex-op-panel-subtle px-2 py-0.5">
                                        {segment}
                                    </span>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            {/* IDENTIFICATIVI */}
            <section className="rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none">
                <h3 className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary">
                    <FiHashIcon className="h-3 w-3" />
                    Identificativi
                </h3>

                <dl className="mt-2 space-y-1.5 text-xs">
                    {codice && (
                        <div className="flex justify-between gap-2">
                            <dt className="nex-op-muted">
                                Codice interno
                            </dt>
                            <dd className="max-w-[65%] truncate font-mono nex-op-text">
                                {codice}
                            </dd>
                        </div>
                    )}
                    {codiceProduttore && (
                        <div className="flex justify-between gap-2">
                            <dt className="nex-op-muted">
                                Codice produttore
                            </dt>
                            <dd className="max-w-[65%] truncate font-mono nex-op-text">
                                {codiceProduttore}
                            </dd>
                        </div>
                    )}
                    {ean && (
                        <div className="flex justify-between gap-2">
                            <dt className="nex-op-muted">EAN</dt>
                            <dd className="max-w-[65%] truncate font-mono nex-op-text">
                                {ean}
                            </dd>
                        </div>
                    )}
                    {brand && (
                        <div className="flex justify-between gap-2">
                            <dt className="nex-op-muted">Brand</dt>
                            <dd className="max-w-[65%] truncate font-semibold nex-op-text">
                                {brand}
                            </dd>
                        </div>
                    )}
                </dl>
            </section>

            {/* PRICING SINTETICO (SE DISPONIBILE) */}
            {canSeePrices && pricing && (
                <section className="rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-4 shadow-sm dark:shadow-none">
                    <h3 className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-panel-success-text">
                        <FiDollarSignIcon className="h-3 w-3" />
                        Sintesi prezzi
                    </h3>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] nex-op-panel-success-text">
                        {pricing.listPrice !== undefined && (
                            <div className="space-y-0.5">
                                <span className="nex-op-panel-success-text">
                                    Listino
                                </span>
                                <div className="font-medium">
                                    {formatMoney(
                                        pricing.listPrice,
                                        pricing.currency ?? "€"
                                    )}
                                </div>
                            </div>
                        )}
                        {pricing.netPrice !== undefined && (
                            <div className="space-y-0.5">
                                <span className="nex-op-panel-success-text">
                                    Netto migliore
                                </span>
                                <div className="font-semibold">
                                    {formatMoney(
                                        pricing.netPrice,
                                        pricing.currency ?? "€"
                                    )}
                                </div>
                            </div>
                        )}
                        {pricing.minNetPrice !== undefined &&
                            pricing.maxNetPrice !== undefined && (
                                <div className="space-y-0.5 space-x-2 col-span-2">
                                    <span className="nex-op-panel-success-text">
                                        Range fornitori
                                    </span>
                                    <div className="inline-flex items-center gap-1 font-medium">
                                        <FiBarChart2Icon className="h-3 w-3" />
                                        {formatMoney(
                                            pricing.minNetPrice,
                                            pricing.currency ?? "€"
                                        )}
                                        <span className="nex-op-panel-success-text">
                                            –
                                        </span>
                                        {formatMoney(
                                            pricing.maxNetPrice,
                                            pricing.currency ?? "€"
                                        )}
                                    </div>
                                </div>
                            )}
                        {pricing.supplierCount !== undefined && (
                            <div className="col-span-2 text-[10px] nex-op-panel-success-text">
                                Basato su {pricing.supplierCount}{" "}
                                {pricing.supplierCount === 1
                                    ? "fornitore"
                                    : "fornitori"}
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* KEYWORDS */}
            {keywords.length > 0 && (
                <section className="rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none">
                    <h3 className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary">
                        <FiTagIcon className="h-3 w-3" />
                        Keywords &amp; tag
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {keywords.slice(0, 12).map((keyword) => (
                            <span
                                key={keyword}
                                className="inline-flex items-center rounded-full border nex-op-border nex-op-panel-subtle px-2 py-0.5 text-[11px] nex-op-text"
                            >
                                #{keyword}
                            </span>
                        ))}
                        {keywords.length > 12 && (
                            <span className="text-[11px] nex-op-muted">
                                +{keywords.length - 12} altri
                            </span>
                        )}
                    </div>
                </section>
            )}

            {/* SPECIFICHE IN EVIDENZA */}
            {mainAttributes && mainAttributes.length > 0 && (
                <section className="rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none">
                    <h3 className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary">
                        <FiTagIcon className="h-3 w-3" />
                        Specifiche in evidenza
                    </h3>

                    <dl className="mt-2 space-y-1.5 text-xs">
                        {mainAttributes.map((attr, idx) => (
                            <div
                                key={idx ?? `${attr.name}-${attr.value}`}
                                className="flex justify-between gap-2"
                            >
                                <dt className="max-w-[55%] truncate nex-op-muted">
                                    {attr.group ? `${attr.group} · ` : ""}
                                    {attr.name}
                                </dt>
                                <dd className="max-w-[45%] truncate nex-op-text">
                                    {attr.value}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {extraAttributesCount > 0 && (
                        <div className="mt-2 text-[11px] nex-op-muted">
                            +{extraAttributesCount} specifiche aggiuntive
                        </div>
                    )}
                </section>
            )}
        </aside>
    );
};

export default SideInfoSection;
