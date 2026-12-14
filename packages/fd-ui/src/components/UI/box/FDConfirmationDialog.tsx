import React from "react";
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiTrash2 } from "react-icons/fi";
import FDDialog, { type FDDialogSize } from "./FDDialog";
import FDButton from "../buttons/FDButton";
import type { FDColor } from "../../palette/palette";
import { fdTone } from "../../palette/semanticClasses";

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

const toneToColor: Record<FDConfirmationTone, FDColor> = {
    primary: "primary", warning: "warning", danger: "error", success: "success", neutral: "neutral",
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
    const color = toneToColor[tone];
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
                    <div className={`rounded-2xl border p-4 nex-fd-overlay-notice ${fdTone(color)}`}>
                        <div className="flex items-start gap-3">
                            <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg nex-fd-overlay-notice-icon`}>
                                {icon ?? defaultIcon(tone)}
                            </span>
                            <div className="min-w-0 space-y-1">
                                {description && <div className="text-sm leading-6 nex-fd-overlay-secondary">{description}</div>}
                                {details && <div className="text-xs leading-5 nex-fd-overlay-muted">{details}</div>}
                            </div>
                        </div>
                    </div>
                )}
                {children}
                <div className="flex flex-col-reverse gap-2 border-t nex-fd-overlay-divider pt-4 sm:flex-row sm:justify-end">
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={loading}>
                        {cancelText}
                    </FDButton>
                    <FDButton
                        variant="solid"
                        color={color}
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
