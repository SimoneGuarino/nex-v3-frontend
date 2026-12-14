import React from "react";

/** Shared, non-scrolling action bar for questions and the final evaluation. */
export function InterviewActionFooter({ navigation, actions }: {
    navigation: React.ReactNode;
    actions?: React.ReactNode;
}) {
    return (
        <footer className="shrink-0 border-t nex-op-border nex-op-panel-surface px-4 py-3 md:px-5" data-testid="interview-action-footer">
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">{navigation}</div>
                {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
            </div>
        </footer>
    );
}
