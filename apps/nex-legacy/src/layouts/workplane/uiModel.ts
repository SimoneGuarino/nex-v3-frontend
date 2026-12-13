import type { WorkplaneTaskCreate } from "./types";

/** Additive operational DTOs for the v2 form; keep the legacy builder until cutover. */
export type { OperationalTaskDraft, WorkplaneProductDraft, OperationalDraftState } from "./operationalDraft";

export type UserOption = {
  value: string; label: string;
  nome?: string; cognome?: string; email?: string | null;
  avatar?: string | null; cover?: string | null; biografia?: string | null;
};
/** Chat's existing directory search returns heterogeneous users; expose only valid IDs to the picker. */
export function normalizeUserOptions(input: unknown, includeProfile = false): UserOption[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: UserOption[] = [];
  for (const candidate of input) {
    if (!candidate || typeof candidate !== "object") continue;
    const user = candidate as Record<string, unknown>;
    const id = typeof user._id === "string" ? user._id.toLowerCase() : "";
    if (!/^[a-f\d]{24}$/.test(id) || seen.has(id)) continue;
    const name = [user.nome, user.cognome].filter((value) => typeof value === "string" && value.trim()).join(" ").trim();
    const username = typeof user.username === "string" ? user.username.trim() : "";
    const label = name && username ? `${name} (${username})` : name || username || "Utente senza nome";
    const image = user.immagini && typeof user.immagini === 'object' ? user.immagini as Record<string, unknown> : {};
    const contact = typeof user.email === 'string' && user.email.includes('@')
      ? user.email.trim() : username.includes('@') ? username : null;
    result.push({ value: id, label: label.slice(0, 160), ...(includeProfile ? {
      nome: typeof user.nome === 'string' ? user.nome : '',
      cognome: typeof user.cognome === 'string' ? user.cognome : '',
      email: contact,
      avatar: typeof image.avatar === 'string' ? image.avatar : null,
      cover: typeof image.cover === 'string' ? image.cover : null,
      biografia: typeof user.biografia === 'string' ? user.biografia : null,
    } : {}) });
    seen.add(id);
  }
  return result;
}

export interface TaskCreateDraft {
  projectId: string;
  title: string;
  description: string;
  priority: string;
  context: string;
  visibility: "INTERNAL" | "PRIVATE";
  dueLocal: string;
  ownerId: string;
}

/** Client-side UX guard only: Logistics validates every field and capability again on the server. */
export function buildTaskCreateInput(draft: TaskCreateDraft, canAssign: boolean): WorkplaneTaskCreate {
  if (!draft.projectId || !draft.title.trim()) throw new Error("Seleziona un progetto e inserisci il titolo.");
  if (draft.visibility === "PRIVATE" && !canAssign) throw new Error("La visibilità privata richiede autorizzazione di assegnazione.");
  if (draft.visibility === "PRIVATE" && !draft.ownerId) throw new Error("Seleziona un responsabile per la pratica privata.");
  const due = draft.dueLocal ? new Date(draft.dueLocal) : null;
  if (due && Number.isNaN(due.getTime())) throw new Error("Scadenza non valida.");
  return {
    projectId: draft.projectId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    priority: draft.priority,
    context: draft.context,
    visibility: canAssign ? draft.visibility : "INTERNAL",
    dueAt: due ? due.toISOString() : null,
    ...(canAssign && draft.ownerId ? { ownerId: draft.ownerId } : {}),
  };
}

export interface TaskEditDraft {
  projectId: string;
  title: string;
  description: string;
  priority: string;
  context: string;
  visibility: "INTERNAL" | "PRIVATE";
  dueLocal: string;
  progress: number;
}

export function toLocalDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  // datetime-local has no timezone; render the same instant in browser-local time.
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Avoid accidental updates and overwrites: compare against the loaded server version. */
export function buildTaskPatch(
  draft: TaskEditDraft,
  task: Pick<import("./types").WorkplaneTaskDetail,
    "projectId" | "title" | "description" | "priority" | "context" | "visibility" | "dueAt" | "progress" | "ownerId" | "version" | "status">,
): import("./types").WorkplaneTaskPatch {
  if (task.status !== "OPEN") throw new Error("Pratica chiusa: sola lettura.");
  if (draft.visibility === "PRIVATE" && !task.ownerId) throw new Error("Assegna prima un responsabile per la visibilità privata.");
  if (!draft.projectId || !draft.title.trim()) throw new Error("Progetto e titolo sono obbligatori.");
  if (!Number.isInteger(draft.progress) || draft.progress < 0 || draft.progress > 100) throw new Error("Avanzamento: inserire un intero da 0 a 100.");
  const patch: import("./types").WorkplaneTaskPatch = { expectedVersion: task.version };
  for (const field of ["projectId", "title", "description", "priority", "context", "visibility"] as const) {
    const next = field === "title" || field === "description" ? draft[field].trim() : draft[field];
    if (next !== task[field]) patch[field] = next as never;
  }
  if (draft.progress !== task.progress) patch.progress = draft.progress;
  if (draft.dueLocal !== toLocalDateTime(task.dueAt)) {
    const date = draft.dueLocal ? new Date(draft.dueLocal) : null;
    if (date && Number.isNaN(date.getTime())) throw new Error("Scadenza non valida.");
    patch.dueAt = date ? date.toISOString() : null;
  }
  if (Object.keys(patch).length === 1) throw new Error("Nessuna modifica da salvare.");
  return patch;
}
