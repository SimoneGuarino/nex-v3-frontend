import { clsx } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { motion, useReducedMotion } from "framer-motion";
import { IoInformationCircleOutline } from "react-icons/io5";
import { TbAlertTriangle, TbDatabaseOff, TbLock } from "react-icons/tb";
import type { AnalyticsSectionError } from "../../types/analytics";
import {
    formatAnalyticsCurrency,
    formatAnalyticsDurationMs,
    formatAnalyticsDurationWithSamples,
    formatAnalyticsInteger,
    formatAnalyticsPercent,
    formatAnalyticsSampleLabel,
} from "../../utils/analytics";
import { analyticsToneClasses, type AnalyticsTone } from "../../utils/analyticsColorSystem";
export { AnalyticsChartTooltip, AnalyticsTrendChart, formatAnalyticsAxisValue } from "./AnalyticsTrendChart";

const AlertIcon = TbAlertTriangle as React.FC<{ size?: number; className?: string }>;
const EmptyIcon = TbDatabaseOff as React.FC<{ size?: number; className?: string }>;
const LockIcon = TbLock as React.FC<{ size?: number; className?: string }>;
// L'icona informativa resta separata dalle azioni che aprono i dettagli.
const InfoIcon = IoInformationCircleOutline as React.FC<{ size?: number }>;

type AnalyticsPanelProps = {
    title: string | React.ReactNode;
    subtitle?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    bodyClassName?: string;
    embedded?: boolean;
    /** Nasconde l'intestazione quando titolo e descrizione sono gia forniti dal contenitore esterno. */
    hideHeader?: boolean;
};

type AnalyticsNoticeProps = {
    kind: "loading" | "empty" | "error" | "unauthorized";
    title: string;
    message: string;
    onRetry?: () => void;
    retryTooltipContent?: string;
    compact?: boolean;
};

type AnalyticsMetricCardProps = {
    label: string;
    value: string;
    helper?: string;
    tone?: "neutral" | "success" | "warning" | "info";
    emphasis?: boolean;
    interactive?: boolean;
    expanded?: boolean;
    onClick?: () => void;
    tooltipContent?: string;
    icon?: React.ReactNode;
    /** Permette ai contenuti lunghi della singola card di andare a capo invece di essere troncati. */
    wrapContent?: boolean;
};

type AnalyticsSpotlightSecondaryAction = {
    label: string;
    onClick: () => void;
    tooltipContent: string;
    icon?: React.ReactNode;
};

type AnalyticsSpotlightCardProps = {
    title: string;
    icon?: React.ReactNode;
    value: string;
    helper?: string;
    tone?: AnalyticsTone;
    expanded?: boolean;
    onClick?: () => void;
    badgeLabel?: string;
    expandedBadgeLabel?: string;
    /** Testo puramente informativo associato alla (i), senza azioni applicative. */
    infoContent?: string;
    /** Tooltip dell'hero action che apre/chiude il dettaglio Analytics. */
    actionTooltipContent?: string;
    secondaryAction?: AnalyticsSpotlightSecondaryAction;
    heroIcon?: React.ReactNode;
};

export const analyticsTooltipId = "general-quotations-tooltip";

function toneClasses(tone: AnalyticsTone) {
    return analyticsToneClasses[tone];
}

export function AnalyticsPanel({
    title,
    subtitle,
    actions,
    children,
    className,
    bodyClassName,
    embedded = false,
    hideHeader = false,
}: AnalyticsPanelProps) {
    const content = (
        <div className="flex h-full min-h-0 flex-col">
            {!hideHeader && (
                // L'intestazione interna resta disponibile per gli utilizzi autonomi del pannello.
                <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-extrabold tracking-tight text-neutral-950 dark:text-neutral-50">{title}</h2>
                        {subtitle && (
                            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>
                        )}
                    </div>
                    {actions}
                </div>
            )}
            <div className={clsx(hideHeader ? "flex flex-col gap-4" : "mt-4 flex flex-col gap-4", bodyClassName)}>
                {children}
            </div>
        </div>
    );

    if (embedded) {
        return (
            <div className={clsx("flex h-full min-h-0 flex-col", className)}>
                {content}
            </div>
        );
    }

    return (
        <>
            {content}
        </>
    );
}

export function AnalyticsPill({
    children,
    tone = "neutral",
    active = false,
    onClick,
    tooltipContent,
}: {
    children: React.ReactNode;
    tone?: AnalyticsTone;
    active?: boolean;
    onClick?: () => void;
    tooltipContent?: string;
}) {
    const className = clsx(
        `inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${toneClasses(tone).pill}`,
        onClick && "transition-all hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40",
        active && "ring-2 ring-sky-300/70 dark:ring-sky-500/40",
    );

    if (onClick) {
        return (
            <button
                type="button"
                onClick={onClick}
                className={className}
                data-tooltip-id={tooltipContent ? analyticsTooltipId : undefined}
                data-tooltip-content={tooltipContent}
            >
                {children}
            </button>
        );
    }

    return (
        <span
            className={className}
            data-tooltip-id={tooltipContent ? analyticsTooltipId : undefined}
            data-tooltip-content={tooltipContent}
        >
            {children}
        </span>
    );
}

export function AnalyticsSegmentButton({
    active,
    onClick,
    children,
    tooltipContent,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
    tooltipContent: string;
}) {
    return (
        <button
            type="button"
            // Ruolo e stato permettono alle tecnologie assistive di leggere correttamente le tab.
            role="tab"
            aria-selected={active}
            onClick={onClick}
            data-tooltip-id={analyticsTooltipId}
            data-tooltip-content={tooltipContent}
            className={clsx(
                "inline-flex min-h-10 items-center justify-center border-b-2 px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500/40",
                active
                    ? "border-sky-500 text-sky-800 dark:border-sky-400 dark:text-sky-300"
                    : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-100",
            )}
        >
            {children}
        </button>
    );
}

export function AnalyticsNotice({
    kind,
    title,
    message,
    onRetry,
    retryTooltipContent,
    compact = false,
}: AnalyticsNoticeProps) {
    const icon = kind === "unauthorized"
        ? <LockIcon size={26} className="text-amber-500" />
        : kind === "error"
            ? <AlertIcon size={26} className="text-rose-500" />
            : kind === "empty"
                ? <EmptyIcon size={26} className="text-sky-500" />
                : null;

    return (
        <div
            className={clsx(
                "flex w-full flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-300 bg-white/50 px-5 text-center dark:border-neutral-700 dark:bg-neutral-950/40",
                compact ? "min-h-[120px] py-6" : "min-h-[220px] py-10",
            )}
        >
            {kind === "loading" ? (
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-2 border-neutral-300 border-t-sky-500" />
                    <div className="space-y-1">
                        <p className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">{title}</p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">{message}</p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-3">
                    {icon}
                    <div className="space-y-1">
                        <p className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">{title}</p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">{message}</p>
                    </div>
                    {onRetry && kind === "error" && (
                        <FDButton
                            size="small"
                            radius="md"
                            variant="outline"
                            color="dark"
                            onClick={onRetry}
                            dataTooltipId={analyticsTooltipId}
                            dataTooltipContent={retryTooltipContent ?? "Riprova il caricamento della sezione"}
                        >
                            Riprova
                        </FDButton>
                    )}
                </div>
            )}
        </div>
    );
}

export function AnalyticsMetricCard({
    label,
    value,
    helper,
    tone = "neutral",
    emphasis = false,
    interactive = false,
    expanded = false,
    onClick,
    tooltipContent,
    icon,
    wrapContent = false,
}: AnalyticsMetricCardProps) {
    const classes = toneClasses(tone);
    const cardClassName = clsx(
        // Tutte le metriche usano lo stesso raggio e la stessa densità delle sezioni principali.
        "group relative min-h-[118px] min-w-0 overflow-hidden rounded-2xl border border-neutral-200 p-4 shadow-sm dark:border-neutral-700",
        emphasis
            ? `bg-gradient-to-br ${classes.accent}`
            : classes.card,
        interactive && "cursor-pointer text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40",
        expanded && "ring-2 ring-sky-300/70 dark:ring-sky-500/40",
    );
    const interactiveBadge = interactive
        ? (
            <span className="absolute right-3 top-3 rounded-full border border-sky-200/80 bg-white/90 px-2 py-1 text-[0.58rem] font-bold uppercase tracking-[0.16em] text-sky-800 shadow-sm dark:border-sky-500/30 dark:bg-neutral-950/85 dark:text-sky-300">
                {expanded ? "Aperto" : "Dettaglio"}
            </span>
        )
        : null;
    const content = (
        <>
            {interactiveBadge}
            <div className="min-w-0">
                <div className="flex items-start justify-between gap-3">
                    <p className={clsx(
                        "text-[0.66rem] font-bold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400",
                        wrapContent ? "whitespace-normal break-words" : "truncate",
                    )}>
                        {label}
                    </p>
                    {icon && (
                        <span className={clsx(
                            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/80 shadow-sm dark:border-white/5 dark:bg-neutral-900/70",
                            classes.value,
                        )}>
                            {icon}
                        </span>
                    )}
                </div>
                <p className={clsx(
                    `mt-3 py-1 text-[1.35rem] font-extrabold leading-none tracking-tight ${classes.value}`,
                    wrapContent ? "whitespace-normal break-words" : "truncate",
                )}>
                    {value}
                </p>
            </div>
            {helper && (
                <p className={clsx(
                    "mt-2 text-[0.75rem] font-medium text-neutral-500 dark:text-neutral-400",
                    wrapContent ? "whitespace-normal break-words" : "truncate",
                )}>
                    {helper}
                </p>
            )}
        </>
    );

    if (onClick) {
        return (
            <button
                type="button"
                onClick={onClick}
                className={cardClassName}
                data-tooltip-id={tooltipContent ? analyticsTooltipId : undefined}
                data-tooltip-content={tooltipContent}
            >
                {content}
            </button>
        );
    }

    return <article className={cardClassName}>{content}</article>;
}

export function AnalyticsSpotlightCard({
    title,
    icon,
    value,
    helper,
    tone = "neutral",
    expanded = false,
    onClick,
    badgeLabel = "Dettaglio",
    expandedBadgeLabel = "Aperto",
    infoContent,
    actionTooltipContent,
    secondaryAction,
    heroIcon,
}: AnalyticsSpotlightCardProps) {
    const classes = toneClasses(tone);
    const prefersReducedMotion = useReducedMotion();
    const hasPrimaryAction = Boolean(onClick);
    const hasSecondaryAction = Boolean(secondaryAction);
    const cardClassName = clsx(
        // La card riempie la cella con una superficie piatta, distinta senza aggiungere un'altra ombra alla Panoramica.
        "relative flex min-w-0 flex-col overflow-hidden rounded-xl border",
        classes.card,
        expanded && "ring-2 ring-sky-300/70 dark:ring-sky-500/40",
    );
    // La superficie resta stabile: la (i) informa, mentre l'hero icon comunica chiaramente l'azione di approfondimento.
    const surfaceClassName = "relative min-h-[128px] min-w-0 w-full flex-1 p-4";
    const infoLabel = infoContent ? `Informazioni su ${title}: ${infoContent}` : undefined;
    const content = (
        <div className="relative min-h-[96px] pr-20">
            {infoContent && (
                <span
                    className="absolute right-0 top-0 z-10 inline-flex h-7 w-7 cursor-help items-center justify-center rounded-lg border border-neutral-200/80 bg-white/80 text-neutral-600 shadow-sm outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    tabIndex={0}
                    aria-label={infoLabel}
                    data-tooltip-id={analyticsTooltipId}
                    data-tooltip-content={infoContent}
                >
                    <InfoIcon size={18} />
                </span>
            )}
            <div className="flex items-center gap-2 pr-8">
                {icon && <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80 text-current shadow-sm dark:bg-neutral-900/80">{icon}</span>}
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">{title}</p>
            </div>
            <p className={`mt-2 truncate text-base font-extrabold leading-tight ${classes.value}`}>{value}</p>
            {helper && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{helper}</p>
            )}
        </div>
    );

    // Con un'azione primaria l'hero icon diventa il vero affordance del dettaglio: hover, tap e focus restano circoscritti al controllo.
    const heroAction = heroIcon ? (
        hasPrimaryAction ? (
            <motion.button
                type="button"
                className={clsx(
                    "cursor-pointer group/hero absolute bottom-3 right-3 z-[2] inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/90 shadow-sm outline-none transition-[box-shadow,background-color,border-color] hover:bg-white hover:shadow-lg focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:border-white/5 dark:bg-neutral-900/85 dark:hover:bg-neutral-900",
                    classes.value,
                    expanded && "ring-2 ring-sky-300/70 shadow-md dark:ring-sky-500/40",
                )}
                onClick={onClick}
                aria-label={`${expanded ? "Chiudi" : "Apri"} il dettaglio ${title.toLowerCase()}`}
                aria-pressed={expanded}
                data-tooltip-id={analyticsTooltipId}
                data-tooltip-content={actionTooltipContent ?? `${expanded ? "Chiude" : "Apre"} il dettaglio ${title.toLowerCase()}`}
                initial={false}
                whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.06 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
            >
                <span className="transition-transform duration-150 group-hover/hero:scale-105">{heroIcon}</span>
            </motion.button>
        ) : (
            <span className={clsx(
                "pointer-events-none absolute bottom-3 right-3 z-[1] inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/80 shadow-sm dark:border-white/5 dark:bg-neutral-900/70",
                classes.value,
            )}>
                {heroIcon}
            </span>
        )
    ) : null;

    if (hasPrimaryAction && !hasSecondaryAction) {
        return (
            <article className={clsx(cardClassName, surfaceClassName)}>
                {content}
                {heroAction}
            </article>
        );
    }

    if (hasSecondaryAction) {
        const spotlightSecondaryAction = secondaryAction;

        return (
            <article className={cardClassName}>
                {hasPrimaryAction ? (
                    <div className={surfaceClassName}>
                        {content}
                    </div>
                ) : (
                    <div className="p-3">{content}</div>
                )}

                <div className="shrink-0 border-t border-neutral-200/70 px-4 pb-4 pt-3 pr-24 dark:border-neutral-800/80">
                    <FDButton
                        size="small"
                        radius="md"
                        variant="outline"
                        color="neutral"
                        icon={spotlightSecondaryAction?.icon}
                        onClick={spotlightSecondaryAction?.onClick}
                        dataTooltipId={analyticsTooltipId}
                        dataTooltipContent={spotlightSecondaryAction?.tooltipContent}
                    >
                        {spotlightSecondaryAction?.label}
                    </FDButton>
                </div>
                {heroAction}
            </article>
        );
    }

    return (
        <article className={cardClassName}>
            <div className="p-3">{content}</div>
            {heroAction}
        </article>
    );
}

export function AnalyticsErrorMessage({
    error,
    onRetry,
    retryTooltipContent,
}: {
    error: AnalyticsSectionError;
    onRetry?: () => void;
    retryTooltipContent?: string;
}) {
    const message = error.status === 500
        ? "Si e verificato un errore interno. Prova a ricaricare la sezione."
        : error.message;

    return (
        <AnalyticsNotice
            kind="error"
            title={`Errore ${error.status}`}
            message={message}
            onRetry={onRetry}
            retryTooltipContent={retryTooltipContent}
        />
    );
}

export const analyticsFormatters = {
    currency: formatAnalyticsCurrency,
    duration: formatAnalyticsDurationMs,
    durationWithSamples: formatAnalyticsDurationWithSamples,
    integer: formatAnalyticsInteger,
    percent: formatAnalyticsPercent,
    sampleLabel: formatAnalyticsSampleLabel,
};
