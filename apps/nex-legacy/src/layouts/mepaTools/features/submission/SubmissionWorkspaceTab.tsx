import React, { useEffect, useMemo, useState } from "react";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiLock,
  FiRefreshCw,
  FiSend,
  FiShield,
  FiUser,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption, type FDSelectValue } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { Panel } from "../../components/shared/Panel";
import { InfoMini } from "../../components/shared/InfoMini";
import { EmptyState } from "../../components/shared/EmptyState";
import type {
  MepaSubmissionWorkspace,
  MepaSubmissionWorkspaceItem,
  MepaSubmissionWorkItemStatus,
} from "../../types";

const STATUS_OPTIONS: FDSelectOption<MepaSubmissionWorkItemStatus>[] = [
  { value: "TO_DO", label: "Da preparare" },
  { value: "IN_PROGRESS", label: "In lavorazione" },
  { value: "TO_VERIFY", label: "Da verificare" },
  { value: "DONE", label: "Completato" },
  { value: "BLOCKED", label: "Bloccato" },
  { value: "NOT_APPLICABLE", label: "Non applicabile" },
];

function singleValue<T>(value: FDSelectValue<T>): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

function statusLabel(status: MepaSubmissionWorkItemStatus | string) {
  switch (String(status).toUpperCase()) {
    case "DONE": return "Completato";
    case "IN_PROGRESS": return "In lavorazione";
    case "TO_VERIFY": return "Da verificare";
    case "BLOCKED": return "Bloccato";
    case "NOT_APPLICABLE": return "Non applicabile";
    default: return "Da preparare";
  }
}

function statusClass(status: MepaSubmissionWorkItemStatus | string) {
  switch (String(status).toUpperCase()) {
    case "DONE": return "nex-op-status-success";
    case "IN_PROGRESS": return "nex-op-status-info";
    case "TO_VERIFY": return "nex-op-status-warning";
    case "BLOCKED": return "nex-op-status-danger";
    default: return "nex-op-status-neutral";
  }
}

function humanDomain(domain: string) {
  const normalized = String(domain ?? "").trim().toUpperCase();
  const labels: Record<string, string> = {
    ADMINISTRATIVE: "Amministrazione",
    ADMINISTRATIVE_REQUIREMENTS: "Amministrazione",
    ECONOMIC: "Offerta economica",
    ECONOMIC_TERMS: "Offerta economica",
    GENERAL: "Generale",
    LEGAL: "Legale",
    LEGAL_COMPLIANCE: "Legale",
    PRODUCT: "Prodotti",
    PRODUCT_REQUIREMENTS: "Prodotti",
    SUBMISSION: "Presentazione offerta",
    TECHNICAL: "Tecnica",
    TECHNICAL_REQUIREMENTS: "Tecnica",
  };
  return labels[normalized] ?? normalized.replace(/_/g, " ").toLowerCase().replace(/^./, (char) => char.toUpperCase());
}

function userFacingDescription(item: MepaSubmissionWorkspaceItem) {
  const description = String(item.description ?? "").trim();
  if (!description) return null;
  if (/^fase\s*\/\s*requisito\s*:/i.test(description)) return null;
  return description;
}

function workspaceHeadline(workspace: MepaSubmissionWorkspace) {
  switch (workspace.status) {
    case "READY_FOR_SUBMISSION": return "L'offerta è pronta per il controllo finale";
    case "BLOCKED": return "Ci sono attività bloccate prima della presentazione";
    case "NEEDS_REVIEW": return "Restano verifiche prima di presentare l'offerta";
    case "IN_PROGRESS": return "Preparazione dell'offerta in corso";
    case "NOT_STARTED": return "Puoi iniziare a preparare l'offerta";
    case "BUILDING": return "Sto aggiornando le attività di preparazione";
    default:
      return workspace.access === "LOCKED_NO_GO"
        ? "La preparazione dell'offerta è sospesa"
        : "Prima devi decidere se partecipare alla gara";
  }
}

function backendStatus(status: MepaSubmissionWorkItemStatus) {
  if (status === "TO_DO") return "TO_PREPARE" as const;
  if (status === "DONE") return "READY" as const;
  return status;
}

function SubmissionFunnel({ workspace }: { workspace: MepaSubmissionWorkspace }) {
  const pendingDecision = workspace.access === "LOCKED_PENDING_GO";
  const stopped = workspace.access === "LOCKED_NO_GO";
  const open = workspace.access === "OPEN";
  const stages = [
    { label: "Vale la pena?", helper: "Valutazione iniziale" },
    { label: "Checklist gara", helper: "Verifiche per decidere" },
    {
      label: "GO/NO-GO",
      helper: pendingDecision ? "Decisione richiesta" : stopped ? "Decisione: NO-GO" : "GO confermato",
    },
    {
      label: "Prepara offerta",
      helper: open ? "Fase operativa" : stopped ? "Sospesa" : "Disponibile dopo il GO",
    },
  ];

  const activeIndex = open ? 3 : 2;

  return (
    <div className="rounded-[1.5rem] border nex-op-border nex-op-panel-surface p-3 sm:p-4">
      <div className="mb-3 text-[11px] font-black uppercase tracking-[0.14em] nex-op-secondary">
        Percorso della gara
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
        {stages.map((stage, index) => {
          const active = index === activeIndex;
          const upcoming = index > activeIndex;
          const tone = active
            ? pendingDecision || stopped
              ? "nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning"
              : "nex-op-panel-info-border nex-op-panel-info-bg nex-op-info"
            : upcoming
              ? "nex-op-border nex-op-panel-subtle nex-op-secondary"
              : "nex-op-border nex-op-panel-surface nex-op-text";
          return (
            <div key={stage.label} className={`relative rounded-2xl border px-3 py-3 ${tone}`}>
              <div className="flex items-start gap-2.5">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${active ? "nex-op-panel-surface nex-op-text" : "nex-op-panel-subtle nex-op-text"}`}>
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-black">{stage.label}</div>
                  <div className="mt-0.5 text-[11px]">{stage.helper}</div>
                </div>
              </div>
              {index < stages.length - 1 ? (
                <FiArrowRight className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 nex-op-secondary md:block" />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubmissionItemPreviewCard({ item }: { item: MepaSubmissionWorkspaceItem }) {
  const description = userFacingDescription(item);
  return (
    <article className="rounded-[1.6rem] border nex-op-border nex-op-panel-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-info-bg nex-op-info">
          <FiEye />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ring-1 ${statusClass(item.status)}`}>
              {statusLabel(item.status)}
            </span>
            {item.mandatoryLevel === "MANDATORY" ? (
              <span className="rounded-full px-2.5 py-1 text-[10px] font-black nex-op-submission-mandatory">
                Obbligatorio
              </span>
            ) : null}
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] nex-op-secondary">
              {humanDomain(item.domain)}
            </span>
          </div>
          <h4 className="mt-3 text-base font-black leading-6 nex-op-text">{item.title}</h4>
          {description ? (
            <p className="mt-1 text-sm leading-6 nex-op-secondary">{description}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs nex-op-secondary">
            {item.dueAt ? <span>Scadenza: {new Date(item.dueAt).toLocaleString("it-IT")}</span> : null}
            <span>{item.evidenceRefs.length} {item.evidenceRefs.length === 1 ? "evidenza" : "evidenze"}</span>
            <span>{item.linkedFiles.length} {item.linkedFiles.length === 1 ? "file collegato" : "file collegati"}</span>
          </div>
          <div className="mt-4 rounded-xl nex-op-panel-subtle px-3 py-2.5 text-xs leading-5 nex-op-secondary">
            {item.ownerRole
              ? <>Responsabile previsto: <strong>{item.ownerRole}</strong>.</>
              : <>Il responsabile potrà essere assegnato dopo la conferma GO.</>}
          </div>
        </div>
      </div>
    </article>
  );
}

function SubmissionItemCard(props: {
  item: MepaSubmissionWorkspaceItem;
  loading: boolean;
  onSave?: (itemId: string, patch: {
    expectedRevision: number;
    status: "TO_PREPARE" | "IN_PROGRESS" | "TO_VERIFY" | "READY" | "NOT_APPLICABLE" | "BLOCKED";
    ownerRole: string | null;
    notes: string | null;
  }) => void;
}) {
  const { item, loading } = props;
  const [status, setStatus] = useState<MepaSubmissionWorkItemStatus>(item.status);
  const [ownerRole, setOwnerRole] = useState(item.ownerRole ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  const description = userFacingDescription(item);

  useEffect(() => {
    setStatus(item.status);
    setOwnerRole(item.ownerRole ?? "");
    setNotes(item.notes ?? "");
  }, [item.workItemId, item.revision, item.status, item.ownerRole, item.notes]);

  const changed = status !== item.status
    || ownerRole.trim() !== String(item.ownerRole ?? "").trim()
    || notes.trim() !== String(item.notes ?? "").trim();

  return (
    <article className="rounded-[1.6rem] border nex-op-border nex-op-panel-surface p-4 shadow-sm sm:p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ring-1 ${statusClass(item.status)}`}>
            {statusLabel(item.status)}
          </span>
          {item.mandatoryLevel === "MANDATORY" ? (
            <span className="rounded-full px-2.5 py-1 text-[10px] font-black nex-op-submission-mandatory">
              Obbligatorio
            </span>
          ) : null}
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] nex-op-secondary">
            {humanDomain(item.domain)}
          </span>
        </div>
        <h4 className="mt-3 text-base font-black leading-6 nex-op-text">{item.title}</h4>
        {description ? (
          <p className="mt-1 text-sm leading-6 nex-op-secondary">{description}</p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs nex-op-secondary">
          {item.dueAt ? <span>Scadenza: {new Date(item.dueAt).toLocaleString("it-IT")}</span> : null}
          <span>{item.evidenceRefs.length} {item.evidenceRefs.length === 1 ? "evidenza" : "evidenze"}</span>
          <span>{item.linkedFiles.length} {item.linkedFiles.length === 1 ? "file collegato" : "file collegati"}</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FDSelect
          label="Stato attività"
          animatedLabel={false}
          options={STATUS_OPTIONS}
          value={status}
          onChange={(value) => {
            const next = STATUS_OPTIONS.find(option => option.value === singleValue(value));
            if (next) setStatus(next.value);
          }}
          size="sm"
          radius="xl"
          fullWidth
          color="light"
          clearable={false}
          disabled={loading}
          menuPortal
          menuZIndex={1700}
        />
        <FDInput
          label="Responsabile / ruolo"
          value={ownerRole}
          onChange={(event: any) => setOwnerRole(String(event?.target?.value ?? ""))}
          maxLength={120}
          disabled={loading}
          fullWidth
        />
      </div>

      <div className="mt-4">
        <FDTextArea
          label="Note operative"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          maxLength={4000}
          showCount
          fullWidth
          size="sm"
          radius="xl"
          color="neutral"
          disabled={loading}
          placeholder="Annotazioni su preparazione, firma, caricamento o verifica..."
        />
      </div>

      <div className="mt-4 flex justify-end">
        <FDButton
          type="button"
          variant="solid"
          color="primary"
          radius="xl"
          size="small"
          disabled={loading || !changed}
          loading={loading}
          onClick={() => props.onSave?.(item.workItemId, {
            expectedRevision: item.revision,
            status: backendStatus(status),
            ownerRole: ownerRole.trim() || null,
            notes: notes.trim() || null,
          })}
        >
          Salva attività
        </FDButton>
      </div>
    </article>
  );
}

function SubmissionWorkspaceContent(props: any) {
  const workspace: MepaSubmissionWorkspace | null = props.submissionWorkspace ?? null;
  const loadingKey = String(props.loading ?? "");
  const loading = loadingKey.startsWith("submission-workspace");

  useEffect(() => {
    if (!workspace && !loading) void props.onLoadSubmissionWorkspace?.();
    // The loader is intentionally idempotent and owned by the page controller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = useMemo(() => workspace?.items ?? [], [workspace]);

  if (!workspace) {
    return (
      <div className="space-y-3">
        <EmptyState
          text={loading
            ? "Sto caricando le attività necessarie per preparare e presentare l'offerta."
            : "Le attività di preparazione dell'offerta non sono ancora disponibili. Aggiorna la vista per riprovare."}
        />
        <FDButton
          type="button"
          variant="outline"
          color="primary"
          radius="xl"
          size="small"
          onClick={() => props.onLoadSubmissionWorkspace?.()}
          disabled={loading}
          loading={loading}
        >
          Aggiorna
        </FDButton>
      </div>
    );
  }

  const locked = workspace.access !== "OPEN" || !workspace.consumerSafe;
  const pendingGo = workspace.access === "LOCKED_PENDING_GO";
  const noGo = workspace.access === "LOCKED_NO_GO";

  return (
    <div className="space-y-5">
      <SubmissionFunnel workspace={workspace} />

      <section className="rounded-[2rem] border p-5 sm:p-6 nex-op-border nex-op-panel-surface">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] nex-op-info">
              {locked ? <FiLock /> : workspace.status === "READY_FOR_SUBMISSION" ? <FiCheckCircle /> : <FiSend />}
              Fase 4 · Preparazione offerta
            </div>
            <h3 className="mt-2 text-xl font-black nex-op-text">{workspaceHeadline(workspace)}</h3>
            <p className="mt-2 text-sm leading-6 nex-op-secondary">
              {pendingGo
                ? "Qui puoi vedere in anteprima cosa servirà per presentare l'offerta. Le attività diventano modificabili solo dopo aver confermato GO nella fase decisionale."
                : noGo
                  ? "La gara è stata fermata con NO-GO. Le attività previste restano consultabili, ma non possono essere lavorate finché la decisione non cambia."
                  : "Completa documenti, firme, allegati e verifiche finali necessari per presentare correttamente l'offerta. Assegna i responsabili e aggiorna lo stato man mano che il lavoro procede."}
            </p>
          </div>
          <FDButton
            type="button"
            variant="outline"
            color="neutral"
            radius="xl"
            size="small"
            onClick={() => props.onLoadSubmissionWorkspace?.()}
            disabled={loading}
            loading={loadingKey === "submission-workspace"}
            icon={<FiRefreshCw />}
          >
            Aggiorna
          </FDButton>
        </div>

        {pendingGo ? (
          <div className="mt-5 rounded-2xl nex-op-panel-info-bg px-4 py-3 text-sm nex-op-info">
            <strong>{workspace.counts.total} {workspace.counts.total === 1 ? "attività prevista" : "attività previste"}</strong>
            {workspace.counts.total > 0 ? (
              <span> · {workspace.counts.open} da preparare · {workspace.counts.toVerify} da verificare</span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <InfoMini label="Totale" value={String(workspace.counts.total)} />
          <InfoMini label="Completati" value={String(workspace.counts.done)} />
          <InfoMini label="In corso" value={String(workspace.counts.inProgress)} />
          <InfoMini label="Da preparare" value={String(workspace.counts.open)} />
          <InfoMini label="Da verificare" value={String(workspace.counts.toVerify)} />
          <InfoMini label="Bloccati" value={String(workspace.counts.blocked)} />
          <InfoMini label="N/A" value={String(workspace.counts.notApplicable)} />
        </div>
      </section>

      {workspace.access !== "OPEN" ? (
        <section className="rounded-[1.6rem] border nex-op-panel-warning-border nex-op-panel-warning-bg p-5">
          <div className="flex items-start gap-3">
            <FiShield className="mt-0.5 h-5 w-5 shrink-0 nex-op-warning" />
            <div>
              <h4 className="font-black nex-op-warning">
                {noGo ? "La gara è stata fermata con NO-GO" : "Decidi prima se partecipare"}
              </h4>
              <p className="mt-1 text-sm leading-6 nex-op-warning">
                {noGo
                  ? "La preparazione dell'offerta resta sospesa. Puoi consultare le attività previste, ma non modificarle."
                  : "Questa fase si sblocca solo dopo una decisione GO. Prima completa le verifiche necessarie e conferma formalmente se partecipare alla gara."}
              </p>
              <div className="mt-4">
                <FDButton
                  type="button"
                  variant="solid"
                  color="warning"
                  radius="xl"
                  size="small"
                  onClick={() => props.setActiveTab?.("decision")}
                >
                  {noGo ? "Rivedi decisione GO/NO-GO" : "Vai alla decisione GO/NO-GO"}
                </FDButton>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {!workspace.consumerSafe ? (
        <section className="rounded-[1.6rem] border nex-op-panel-danger-border nex-op-panel-danger-bg p-5">
          <div className="flex items-start gap-3">
            <FiAlertTriangle className="mt-0.5 h-5 w-5 nex-op-danger" />
            <div>
              <h4 className="font-black nex-op-danger">Le attività sono in aggiornamento</h4>
              <p className="mt-1 text-sm nex-op-danger">
                I dati della gara stanno cambiando. Attendi il riallineamento prima di aggiornare le attività di preparazione dell'offerta.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {items.length ? (
        <section className="space-y-4">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.14em] nex-op-secondary">
              {locked ? "Anteprima attività" : "Attività per la presentazione"}
            </div>
            <h3 className="mt-1 text-lg font-black nex-op-text">
              {locked ? "Cosa servirà se decidi di partecipare" : "Completa ciò che serve prima dell'invio"}
            </h3>
            <p className="mt-1 text-sm nex-op-secondary">
              {locked
                ? "Queste attività sono visibili in anticipo per aiutarti a stimare il lavoro. Diventeranno operative dopo il GO."
                : "Aggiorna stato, responsabile e note fino a chiudere tutte le attività richieste."}
            </p>
          </div>
          {items.map((item) => locked ? (
            <SubmissionItemPreviewCard key={item.workItemId} item={item} />
          ) : (
            <SubmissionItemCard
              key={item.workItemId}
              item={item}
              loading={loadingKey === "submission-workspace-item"}
              onSave={props.onUpdateSubmissionWorkspaceItem}
            />
          ))}
        </section>
      ) : (
        <div className="space-y-3">
          <EmptyState
            text="Non risultano ancora attività specifiche per la preparazione dell'offerta. Verifica che la Checklist gara sia aggiornata prima di procedere."
          />
          <FDButton
            type="button"
            variant="outline"
            color="neutral"
            radius="xl"
            size="small"
            onClick={() => props.setActiveTab?.("adminDossier")}
          >
            Apri Checklist gara
          </FDButton>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border nex-op-border nex-op-panel-surface px-4 py-3 text-xs nex-op-secondary">
        <span className="inline-flex items-center gap-1.5"><FiClock /> Aggiornamento in tempo reale</span>
        <span className="inline-flex items-center gap-1.5"><FiUser /> Decisione: {workspace.decisionGate.formalDecision ?? "ancora da prendere"}</span>
      </div>
    </div>
  );
}

export function SubmissionWorkspaceTab(props: any) {
  return (
    <div className="mb-10 grid grid-cols-1 gap-5 xl:grid-cols-12">
      <div className="xl:col-span-12">
        <Panel
          title="Preparazione offerta"
          onHoverTitle="Dopo il GO, qui prepari documenti, firme, allegati e verifiche finali necessari per presentare l'offerta."
          icon={<FiSend className="nex-op-info" />}
        >
          <SubmissionWorkspaceContent {...props} />
        </Panel>
      </div>
    </div>
  );
}

export default SubmissionWorkspaceTab;
