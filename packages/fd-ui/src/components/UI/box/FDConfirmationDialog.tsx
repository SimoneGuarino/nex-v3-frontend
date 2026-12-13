import React from "react";
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiTrash2 } from "react-icons/fi";
import FDDialog, { type FDDialogSize } from "./FDDialog";
import FDButton from "../buttons/FDButton";
import type { FDColor } from "../../palette/palette";

export type FDConfirmationTone = "primary" | "warning" | "danger" | "success" | "neutral";

type Props = {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    title: React.ReactNode;
    description?: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    tone?: FDConfirmationTone;
    loading?: boolean;
    confirmDisabled?: boolean;
    children?: React.ReactNode;
    details?: React.ReactNode;
    icon?: React.ReactNode;
    size?: FDDialogSize;
    disableBackdropClose?: boolean;
};

const toneClasses: Record<FDConfirmationTone, { shell: string; icon: string; button: FDColor }> = {
    primary: {
        shell: "border-blue-100 bg-blue-50/70 dark:border-blue-900/40 dark:bg-blue-950/20",
        icon: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-200",
        button: "primary",
    },
    warning: {
        shell: "border-amber-100 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20",
        icon: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-200",
        button: "warning",
    },
    danger: {
        shell: "border-red-100 bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/20",
        icon: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200",
        button: "error",
    },
    success: {
        shell: "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20",
        icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
        button: "success",
    },
    neutral: {
        shell: "border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900",
        icon: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-200",
        button: "neutral",
    },
};

function defaultIcon(tone: FDConfirmationTone) {
    if (tone === "danger") return <FiTrash2 />;
    if (tone === "warning") return <FiAlertTriangle />;
    if (tone === "success") return <FiCheckCircle />;
    return <FiInfo />;
}

/**
 * Confirmation dialog condiviso NEX.
 * Centralizza azioni esplicite e potenzialmente distruttive usando esclusivamente componenti FD.
 */
export default function FDConfirmationDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = "Conferma",
    cancelText = "Annulla",
    tone = "primary",
    loading = false,
    confirmDisabled = false,
    children,
    details,
    icon,
    size = "md",
    disableBackdropClose = false,
}: Props) {
    const visual = toneClasses[tone];
    return (
        <FDDialog
            open={open}
            onClose={() => { if (!loading) onClose(); }}
            title={title}
            titleIcon={icon ?? defaultIcon(tone)}
            size={size}
            hideActions
            disableBackdropClose={disableBackdropClose || loading}
        >
            <div className="space-y-4">
                {(description || details) && (
                    <div className={`rounded-2xl border p-4 ${visual.shell}`}>
                        <div className="flex items-start gap-3">
                            <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${visual.icon}`}>
                                {icon ?? defaultIcon(tone)}
                            </span>
                            <div className="min-w-0 space-y-1">
                                {description && <div className="text-sm leading-6 text-slate-700 dark:text-neutral-200">{description}</div>}
                                {details && <div className="text-xs leading-5 text-slate-500 dark:text-neutral-400">{details}</div>}
                            </div>
                        </div>
                    </div>
                )}
                {children}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-neutral-800 sm:flex-row sm:justify-end">
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={loading}>
                        {cancelText}
                    </FDButton>
                    <FDButton
                        variant="solid"
                        color={visual.button}
                        onClick={() => { if (!loading && !confirmDisabled) void onConfirm(); }}
                        loading={loading}
                        disabled={loading || confirmDisabled}
                    >
                        {confirmText}
                    </FDButton>
                </div>
            </div>
        </FDDialog>
    );
}
