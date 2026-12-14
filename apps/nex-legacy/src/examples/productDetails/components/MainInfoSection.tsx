import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronDown } from "react-icons/fi";
import { ProductDetailsDTO } from "../types/product";

const FiChevronDownIcon = FiChevronDown as React.FC<{ className?: string }>;

type MainInfoSectionProps = {
    product: ProductDetailsDTO;
};

const SPECS_COLLAPSED_COUNT = 8;

const MainInfoSection: React.FC<MainInfoSectionProps> = ({ product }) => {
    const bullets = product.marketing?.bulletPoints ?? [];
    const longDesc = product.marketing?.longDescription;

    const attributes = product.attributes ?? [];

    const highlightAttrs = useMemo(
        () => attributes.filter((a) => a.highlight),
        [attributes],
    );

    const otherAttrs = useMemo(
        () => attributes.filter((a) => !a.highlight),
        [attributes],
    );

    const [showAllSpecs, setShowAllSpecs] = useState(false);

    const visibleSpecs = showAllSpecs
        ? otherAttrs
        : otherAttrs.slice(0, SPECS_COLLAPSED_COUNT);

    const extraSpecsCount = Math.max(otherAttrs.length - visibleSpecs.length, 0);

    return (
        <section
            className="
                flex flex-col gap-4
                rounded-2xl border nex-op-border
                nex-op-panel-surface
                shadow-sm
                p-4 md:p-5
 dark:shadow-none
            "
        >
            {/* HIGHLIGHTS */}
            {highlightAttrs.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {highlightAttrs.map((attr, idx) => (
                        <div
                            key={idx}
                            className="
                                rounded-xl border nex-op-border
                                nex-op-panel-subtle px-3 py-2
                                text-xs
                                transition
                                nex-op-profile-border-hover nex-op-hover


                            "
                        >
                            <div className="text-[10px] uppercase tracking-[0.14em] nex-op-muted">
                                {attr.name}
                            </div>
                            <div className="mt-0.5 nex-op-text">
                                {attr.value}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* DESCRIZIONE MARKETING */}
            {(bullets.length > 0 || longDesc) && (
                <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold nex-op-text">
                        Scheda prodotto
                    </h3>

                    {bullets.length > 0 && (
                        <ul className="list-disc space-y-1 pl-4 text-xs nex-op-secondary">
                            {bullets.map((b, idx) => (
                                <li key={idx}>{b}</li>
                            ))}
                        </ul>
                    )}

                    {longDesc && (
                        <p className="text-xs leading-relaxed nex-op-secondary whitespace-pre-line">
                            {longDesc}
                        </p>
                    )}

                    {product.marketing?.pdfDatasheetUrl && (
                        <a
                            href={product.marketing.pdfDatasheetUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium nex-op-accent nex-op-hover-text"
                        >
                            <span>Apri datasheet PDF</span>
                            <span>↗</span>
                        </a>
                    )}
                </div>
            )}

            {/* SPECIFICHE TECNICHE (SEZIONE COLLASSABILE) */}
            {otherAttrs.length > 0 && (
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold nex-op-text">
                            Specifiche tecniche
                        </h3>

                        <div className="flex items-center gap-2">
                            <span className="rounded-full border nex-op-border nex-op-panel-subtle px-2.5 py-0.5 text-[11px] nex-op-secondary">
                                {otherAttrs.length} voci
                            </span>

                            {otherAttrs.length > SPECS_COLLAPSED_COUNT && (
                                <button
                                    type="button"
                                    onClick={() => setShowAllSpecs((v) => !v)}
                                    className="
                                        inline-flex items-center gap-1
                                        rounded-full border nex-op-border
                                        nex-op-panel-surface px-2.5 py-1
                                        text-[11px] font-medium nex-op-secondary
                                        shadow-sm
                                        nex-op-hover
                                        transition


                                    "
                                >
                                    <span>
                                        {showAllSpecs
                                            ? "Riduci elenco"
                                            : `Mostra tutte${extraSpecsCount > 0 ? ` (+${extraSpecsCount})` : ""}`}
                                    </span>
                                    <FiChevronDownIcon
                                        className={`h-3 w-3 transition-transform ${showAllSpecs ? "rotate-180" : ""
                                            }`}
                                    />
                                </button>
                            )}
                        </div>
                    </div>

                    <AnimatePresence initial={false}>
                        {visibleSpecs.length > 0 && (
                            <motion.div
                                key={showAllSpecs ? "all" : "collapsed"}
                                initial={{ opacity: 0, y: -4, height: 0 }}
                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                exit={{ opacity: 0, y: -4, height: 0 }}
                                transition={{
                                    duration: 0.22,
                                    ease: [0.22, 0.61, 0.36, 1],
                                }}
                                className="overflow-hidden"
                            >
                                <div className="mt-1 grid gap-2 md:grid-cols-2">
                                    {visibleSpecs.map((attr, idx) => (
                                        <div
                                            key={`${attr.group}-${attr.name}-${idx}`}
                                            className="
                                                flex flex-col
                                                rounded-xl border nex-op-border
                                                nex-op-panel-subtle
                                                px-3 py-2
                                                text-xs
                                                transition
                                                nex-op-profile-border-hover nex-op-hover


                                            "
                                        >
                                            {attr.group && (
                                                <span className="text-[10px] uppercase tracking-[0.14em] nex-op-muted">
                                                    {attr.group}
                                                </span>
                                            )}
                                            <span className="text-[11px] nex-op-secondary">
                                                {attr.name}
                                            </span>
                                            <span className="mt-0.5 nex-op-text">
                                                {attr.value}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </section>
    );
};

export default MainInfoSection;
