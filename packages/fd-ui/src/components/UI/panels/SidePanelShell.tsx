import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React from "react";
import clsx from "clsx";
import { motion, type Variants } from "framer-motion";
import { FiX } from "react-icons/fi";
import FDIconButton from "../buttons/FDIconButton";
import FDBox, { type FDBoxProps } from "../box/FDBox";

const slideFromRightVariants: Variants = {
    hidden: {
        x: "100%",
        opacity: 0,
    },
    visible: {
        x: 0,
        scale: 1,
        opacity: 1,
        transition: {
            ...getFunctionalTransition("spatial"),
        },
    },
    background: {
        x: 56,
        scale: 0.94,
        opacity: 0.7,
        transition: {
            ...getFunctionalTransition("spatial"),
        },
    },
    exit: {
        x: "100%",
        opacity: 0,
        transition: {
            ...getFunctionalTransition("drawerExit", false, "exit"),
        },
    },
};

const contentVariants: Variants = {
    front: {
        opacity: 1,
        filter: "none",
        transition: getFunctionalTransition("feedback", false, "exit"),
    },
    background: {
        opacity: 0,
        filter: "none",
        transition: getFunctionalTransition("feedback", false, "exit"),
    },
};

export interface SidePanelShellProps extends Omit<FDBoxProps, "title"> {
    title?: React.ReactNode;
    headerActions?: React.ReactNode;
    footer?: React.ReactNode;
    onClose?: () => void;
    /**
     * Disabilita il pulsante di chiusura (X) in base alle regole del tour.
     */
    closeDisabled?: boolean;
    /**
     * Overlay locale sul body del pannello: blocca le interazioni interne
     * senza impattare la topbar o il resto della pagina.
     */
    lockBodyInteractions?: boolean;
    /** "visible" → pannello in primo piano, "background" → pannello rimpicciolito */
    animateVariant?: "visible" | "background";
    contentState?: "front" | "background";
    bodyScrollable?: boolean;
    bodyClassName?: string;
    children: React.ReactNode;
}

/**
 * Shell riusabile dei pannelli laterali (primario e secondario).
 * Centralizza animazioni, header, body scrollabile e footer opzionale.
 */
export const SidePanelShell: React.FC<SidePanelShellProps> = ({
    title,
    headerActions,
    onClose,
    closeDisabled = false,
    lockBodyInteractions = false,
    animateVariant = "visible",
    contentState = "front",
    footer,
    bodyScrollable = true,
    bodyClassName,
    className,
    children,
    ...rest
}) => {
    const reducedMotion = useReducedMotion();
    const panelVariants = reducedMotion ? {
        hidden: { x: 0, opacity: 0, transition: { duration: 0 } },
        visible: { x: 0, scale: 1, opacity: 1, transition: { duration: 0 } },
        background: { x: 56, scale: 0.94, opacity: 0.7, transition: { duration: 0 } },
        exit: { opacity: 0, transition: { duration: 0 } },
    } : slideFromRightVariants;
    const bodyVariants = reducedMotion ? {
        front: { opacity: 1, filter: "none", transition: { duration: 0 } },
        background: { opacity: 0, filter: "none", transition: { duration: 0 } },
    } : contentVariants;
    return (
        <FDBox
            asMotion
            initial={reducedMotion ? false : "hidden"}
            animate={animateVariant}
            exit="exit"
            variants={panelVariants}
            radius="2xl"
            shadow="2xl"
            pad="none"
            color="light"
            variant={rest.gradientFrom || rest.gradientTo ? "gradient" : "solid"}
            border
            style={{
                transformOrigin: "right center",
                ...(rest.style || {}),
            }}
            className={clsx(
                "pointer-events-auto",
                "h-full w-full",
                "flex flex-col",
                "will-change-transform",
                !rest.shadow && "nex-fd-overlay-drawer-shadow",
                className,
            )}
            {...rest}
        >
            <header className="flex items-center justify-between nex-fd-evo-drawer-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider">
                <div className="min-w-0">
                    {title && (
                        <h2 className="nex-fd-evo-drawer-title tracking-tight nex-fd-overlay-text truncate">
                            {title}
                        </h2>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {headerActions}
                    {onClose && (
                        <FDIconButton
                            dataTour="scheda-cliente-close"
                            icon={FiX({})}
                            onClick={onClose}
                            disabled={!onClose || closeDisabled}
                        />
                    )}
                </div>
            </header>

            <div className={clsx("relative flex-1 nex-fd-evo-drawer-body", bodyScrollable ? "overflow-y-auto" : "overflow-hidden", bodyClassName)} >
                <motion.div
                    initial={false}
                    animate={contentState}
                    variants={bodyVariants}
                    className={clsx(
                        "h-full",
                        /**
                         * Lock "soft" del contenuto:
                         * - blocca click/tap sui controlli interni della scheda cliente;
                         * - non mette un overlay assoluto sopra il body, quindi lo scroll
                         *   verticale resta disponibile anche con viewport più piccoli.
                         */
                        lockBodyInteractions && "pointer-events-none",
                    )}
                >
                    {children}
                </motion.div>
            </div>

            {footer && footer}
        </FDBox>
    );
};

export default SidePanelShell;