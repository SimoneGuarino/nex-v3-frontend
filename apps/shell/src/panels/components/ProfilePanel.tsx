import { clearSession, closeGlobalPanel, readSharedSessionSnapshot } from "@nex/shared-platform";
import { FDButton } from "@nex/fd-ui";

export default function ProfilePanel() {
    const session = readSharedSessionSnapshot();
    return (
        <div style={{ minHeight: 360, display: "grid", gridTemplateRows: "auto 1fr auto" }}>
            <div className="border-b nex-workspace-border" style={{ padding: 16 }}>
                <div style={{ fontSize: 18, fontWeight: 700 }}>Profilo utente</div>
                <div className="nex-workspace-muted" style={{ fontSize: 12 }}>Pannello globale shell-owned</div>
            </div>
            <div style={{ padding: 16, display: "grid", gap: 10 }}>
                <div><strong>Nome:</strong> {session?.details?.nome ?? "-"}</div>
                <div><strong>Cognome:</strong> {session?.details?.cognome ?? "-"}</div>
                <div><strong>Ruolo:</strong> {String(session?.details?.ruolo ?? "-")}</div>
                <div><strong>ID:</strong> {session?.details?._id ?? "-"}</div>
            </div>
            <div className="border-t nex-workspace-border" style={{ padding: 16, display: "flex", justifyContent: "space-between" }}>
                <FDButton asMotion={false} type="button" color="neutral" variant="outline" onClick={() => closeGlobalPanel("profile-close")}>Chiudi</FDButton>
                <FDButton asMotion={false} type="button" color="error" variant="soft" onClick={() => { clearSession(); window.location.assign('/login'); }}>Logout</FDButton>
            </div>
        </div>
    );
}
