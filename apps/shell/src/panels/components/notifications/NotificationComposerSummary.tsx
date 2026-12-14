import React from "react";
import { FDBox } from "@nex/fd-ui";
import type { NotificationDraft, SenderOption } from "./shared";

export default function NotificationComposerSummary({
  draft,
  selectedSender,
}: {
  draft: NotificationDraft;
  selectedSender: SenderOption;
}) {
  return (
    <div className="space-y-5">
      <FDBox variant="soft" color="neutral" radius="2xl" pad="md" className="border nex-workspace-border">
        <h4 className="text-sm font-semibold uppercase tracking-wide nex-workspace-muted">Riepilogo invio</h4>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4">
            <dt className="nex-workspace-muted">Mittente</dt>
            <dd className="text-right font-medium nex-workspace-text">{selectedSender.label}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="nex-workspace-muted">Tipologia</dt>
            <dd className="text-right font-medium nex-workspace-text">{draft.type}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="nex-workspace-muted">Modalità</dt>
            <dd className="text-right font-medium nex-workspace-text">{draft.modality}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="nex-workspace-muted">Stato utenti</dt>
            <dd className="text-right font-medium nex-workspace-text">{draft.usersTargetStatus}</dd>
          </div>
          {draft.modality === "Singola" ? (
            <div className="flex items-start justify-between gap-4">
              <dt className="nex-workspace-muted">Destinatari</dt>
              <dd className="text-right font-medium nex-workspace-text">{draft.user_target.length}</dd>
            </div>
          ) : null}
          {draft.modality === "Ruolo" ? (
            <div className="flex items-start justify-between gap-4">
              <dt className="nex-workspace-muted">Ruolo</dt>
              <dd className="text-right font-medium nex-workspace-text">{draft.targetRole || "—"}</dd>
            </div>
          ) : null}
          {draft.timerMode ? (
            <div className="flex items-start justify-between gap-4">
              <dt className="nex-workspace-muted">Timer</dt>
              <dd className="text-right font-medium nex-workspace-text">{draft.timer || "—"}</dd>
            </div>
          ) : null}
        </dl>
      </FDBox>

      <FDBox variant="soft" color="neutral" radius="2xl" pad="md" className="border nex-workspace-border">
        <h4 className="text-sm font-semibold uppercase tracking-wide nex-workspace-muted">Validazioni</h4>
        <ul className="mt-4 space-y-3 text-sm leading-6 nex-workspace-secondary">
          <li>Il messaggio è obbligatorio.</li>
          <li>In modalità <strong>Singola</strong> serve almeno una email target.</li>
          <li>In modalità <strong>Ruolo</strong> serve un ruolo selezionato.</li>
          <li>Se il timer è attivo, data e ora devono essere valorizzate.</li>
        </ul>
      </FDBox>
    </div>
  );
}
