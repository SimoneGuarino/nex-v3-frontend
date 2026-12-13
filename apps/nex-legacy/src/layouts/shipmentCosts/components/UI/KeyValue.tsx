type textSize = "xs" | "sm" | "md" | "lg" | "xl"

const textSizeClassMap: Record<textSize, string> = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-md",
    lg: "text-lg",
    xl: "text-xl",
};

interface KVProp {
    label: string
    value?: string
    textSize?: textSize
    fullWidth?: boolean
    className?: string
}

/**
 * Componente semplice per riportare dati tabellari Key Value
 * @param param0 
 * @returns 
 */
export function KV({
    label,
    value,
    textSize = "sm",
    fullWidth = false,
    className
}: KVProp) {
    const textSizeClass = textSizeClassMap[textSize] ?? textSizeClassMap.sm;
    return (
        <div className={`${fullWidth ? "w-full" : "w-auto"} flex items-center gap-2 ${textSizeClass} ${className}`}>
            <span className="font-semibold">{label}</span>
            <span>{value}</span>
        </div>
    )
}

export default KV
