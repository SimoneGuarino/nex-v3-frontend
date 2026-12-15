import React, { forwardRef } from "react";
import clsx from "clsx";

export type FDSnackbarTone = "default" | "success" | "error" | "warning" | "info" | "ai";
export interface FDSnackbarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
    tone?: FDSnackbarTone;
    title?: React.ReactNode;
    message?: React.ReactNode;
    icon?: React.ReactNode;
    hideIcon?: boolean;
    action?: React.ReactNode;
    trailingAction?: React.ReactNode;
    metadata?: React.ReactNode;
    progress?: number;
    onDismiss?: () => void;
}

function SemanticIcon({ tone }: { tone: FDSnackbarTone }) {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {tone === "ai" ? <path d="M12 2c1.2 6 3.8 8.6 10 10-6.2 1.4-8.8 4-10 10-1.2-6-3.8-8.6-10-10 6.2-1.4 8.8-4 10-10Z" /> : tone === "warning" ? <><path d="M12 3 22 20H2L12 3Z"/><path d="M12 9v4m0 3h.01"/></> : <><circle cx="12" cy="12" r="9"/>{tone === "success" ? <path d="m8 12 3 3 5-6"/> : tone === "error" ? <path d="M12 7v6m0 3h.01"/> : <path d="M12 11v5m0-8h.01"/>}</>}
    </svg>;
}

/** Stateless renderer: the existing provider owns lifecycle, keys and timers. */
const FDSnackbar = forwardRef<HTMLDivElement, FDSnackbarProps>(({
    tone = "default", title, message, icon, hideIcon, action, trailingAction, metadata, progress, onDismiss,
    className, role, ...rootProps
}, ref) => {
    const hasProgress = typeof progress === "number" && Number.isFinite(progress) && progress >= 0 && progress <= 100;
    const hasTitle = title !== undefined && title !== null && title !== "";
    return <div {...rootProps} ref={ref} className={clsx("nex-fluid-snackbar", className)} data-tone={tone}
        role={role ?? (tone === "error" || tone === "warning" ? "alert" : "status")}>
        {!hideIcon && icon !== null && icon !== false && <span className="nex-fluid-snackbar-icon" aria-hidden="true">{icon ?? <SemanticIcon tone={tone} />}</span>}
        <div className="nex-fluid-snackbar-body">
            {hasTitle && <div className="nex-fluid-snackbar-title">{title}</div>}
            {message != null && <div className="nex-fluid-snackbar-message">{message}</div>}
            {metadata != null && <div className="nex-fluid-snackbar-meta">{metadata}</div>}
            {action != null && <div className="nex-fluid-snackbar-action">{action}</div>}
        </div>
        {(onDismiss || trailingAction != null) && <div className="nex-fluid-snackbar-trailing">
            {trailingAction}
            {onDismiss && <button type="button" className="nex-fluid-snackbar-close" onClick={onDismiss} aria-label="Chiudi notifica" title="Chiudi notifica">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>}
        </div>}
        {hasProgress && <div className="nex-fluid-snackbar-progress"><progress max={100} value={progress} aria-label="Avanzamento"/><span>{Math.round(progress!)}%</span></div>}
    </div>;
});
FDSnackbar.displayName = "FDSnackbar";
export default FDSnackbar;
