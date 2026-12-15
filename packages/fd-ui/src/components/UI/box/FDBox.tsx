//src\components\UI\box\FDBox.tsx
import React, { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { fdTone, fdVariant, fdGradient } from "../../palette/semanticClasses";

type FDVariant = "solid" | "soft" | "outline" | "ghost" | "gradient" | "gradient-simple";
type FDColor =
    | "primary" | "secondary" | "info" | "success" | "warning" | "error"
    | "light" | "dark" | "purple" | "lightPurple" | "teal" | "neutral";

type FDShadow = "none" | "sm" | "md" | "lg" | "xl" | "2xl";
type FDRadius = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";
type FDSize = "none" | "xs" | "sm" | "md" | "lg"; // padding helper

export interface FDBoxProps extends Omit<HTMLMotionProps<"div">, "color"> {
    variant?: FDVariant;
    color?: FDColor;               // semantico (non CSS color)
    radius?: FDRadius;             // default "none"
    shadow?: FDShadow;             // default "none"
    pad?: FDSize;                  // padding rapido (p-*)
    gradientFrom?: string;         // opzionale override gradient (e.g. "from-blue-500")
    gradientTo?: string;           // opzionale override gradient (e.g. "to-indigo-600")
    fullWidth?: boolean;
    asMotion?: boolean;            // se true usa motion.div
    border?: boolean;              // se true aggiunge bordo (utile per variant outline)
    translate?: "no" | "yes"
}

const radiusMap: Record<FDRadius, string> = {
    none: "rounded-none", sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg",
    xl: "nex-fd-evo-panel-radius", "2xl": "nex-fd-evo-overlay-radius", full: "rounded-full",
};

const shadowMap: Record<FDShadow, string> = {
    none: "shadow-none", sm: "shadow-sm", md: "shadow-md", lg: "shadow-lg",
    xl: "shadow-xl", "2xl": "shadow-2xl",
};

const padMap: Record<FDSize, string> = {
    none: "", xs: "p-2", sm: "p-3", md: "p-4", lg: "p-6",
};

export function clsx(...x: Array<string | undefined | false>) {
    return x.filter(Boolean).join(" ");
}

function variantClasses(variant: FDVariant, gradientFrom?: string, gradientTo?: string, border?: boolean) {
    const bordered = border ? "border nex-fd-bordered" : "";
    switch (variant) {
        case "solid": return clsx(fdVariant("solid"), bordered);
        case "soft": return clsx(fdVariant("soft"), bordered);
        case "outline": return clsx("border", fdVariant("outline"));
        case "ghost": return clsx(fdVariant("ghost"), bordered);
        case "gradient": return clsx(fdGradient(gradientFrom, gradientTo), bordered, "backdrop-blur supports-[backdrop-filter]:backdrop-blur");
        case "gradient-simple": return clsx(fdGradient(gradientFrom, gradientTo), bordered);
    }
}

export const FDBox = forwardRef<HTMLDivElement, FDBoxProps>(function FDBox(
    {
        variant = "solid",
        color = "light",
        radius = "none",
        shadow = "none",
        pad = "none",
        className,
        fullWidth,
        asMotion,
        gradientFrom,
        gradientTo,
        translate = "no",
        border = false,
        ...rest
    },
    ref
) {
    const base = clsx(
        "nex-fd-box relative",
        fdTone(color),
        "nex-fd-evo-surface",
        radiusMap[radius],
        shadowMap[shadow],
        padMap[pad],
        fullWidth && "w-full",
        variantClasses(variant, gradientFrom, gradientTo, border),
        className
    );

    const Comp = asMotion ? motion.div : ("div" as any);
    return <Comp ref={ref} className={base} {...rest} translate={translate} />;
});

export default FDBox;
