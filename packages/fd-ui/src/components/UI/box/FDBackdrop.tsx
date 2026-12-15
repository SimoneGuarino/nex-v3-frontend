import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import { motion } from "framer-motion";

export const FDBackdrop: React.FC<{ onClick: () => void; passThrough?: boolean }> = ({ onClick, passThrough }) => {
    const reducedMotion = useReducedMotion();
    return <motion.div
        className={`fixed inset-0 z-10 nex-fd-overlay-backdrop backdrop-blur-xs ${passThrough ? "pointer-events-none" : ""}`}
        onClick={!passThrough ? onClick : undefined}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={getFunctionalTransition("overlay", reducedMotion)}
        aria-hidden={passThrough ? "true" : "false"}
    />;
};

export default FDBackdrop;