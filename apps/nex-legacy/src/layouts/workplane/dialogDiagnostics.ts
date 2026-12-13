/** Opt-in, session-only diagnostics for Workplane detail lifecycle.
 * No practice IDs, personal data, URLs, network bodies or authorization tokens are logged.
 * Enable from browser console: sessionStorage.setItem('workplane:dialog-debug', '1'); location.reload();
 */
export type WorkplaneDiagnosticFields = {
    open?: boolean;
    optionsReady?: boolean;
    authzReady?: boolean;
    canView?: boolean;
    reason?: "escape" | "backdrop" | "footer" | "delete" | "dismiss";
};

let sequence = 0;

export function traceWorkplaneDialog(event: string, fields: WorkplaneDiagnosticFields = {}): void {
    if (typeof window === "undefined") return;
    try {
        if (window.sessionStorage.getItem("workplane:dialog-debug") !== "1") return;
    } catch {
        return;
    }
    console.info("[Workplane-dialog]", {
        seq: ++sequence,
        ms: Math.round(window.performance.now()),
        event,
        ...fields,
    });
}
