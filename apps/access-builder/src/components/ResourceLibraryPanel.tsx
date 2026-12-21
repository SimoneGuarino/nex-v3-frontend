import { useMemo, useState } from "react";
import { FDBox, FDButton, FDInput, FDSelect } from "@nex/fd-ui";
import { MdAccountTree, MdBolt, MdRoute, MdStorage } from "react-icons/md";
import type { GrantEffect, NavigationResource, PendingChange, PermissionGrant } from "../model/types";

interface Props {
    resources: NavigationResource[];
    directGrants: PermissionGrant[];
    groupId: string;
    pendingChanges: PendingChange[];
    busy: boolean;
    onRemoveGrant: (grantId: string) => void;
    onGrantChange: (permission: string, effect: GrantEffect | null) => void;
}

type ResourceFilter = "ALL" | "GROUP" | "PANEL" | "ACTION" | "DATA_SCOPE";
type GrantAssignmentState = "NONE" | GrantEffect | "CONFLICT";

const typeOptions = [
    { value: "ALL", label: "Tutto" },
    { value: "GROUP", label: "Gruppi menu" },
    { value: "PANEL", label: "Visibilità pannelli" },
    { value: "ACTION", label: "PEX / Azioni" },
    { value: "DATA_SCOPE", label: "Ambiti dati" },
] satisfies Array<{ value: ResourceFilter; label: string }>;

const resourceTone: Record<string, string> = {
    GROUP: "nex-access-subtle nex-access-text",
    PANEL: "nex-access-info-soft nex-access-info-text",
    ACTION: "nex-access-warning-soft nex-access-warning-text",
    DATA_SCOPE: "nex-access-evolution-soft nex-access-evolution-text",
};

function getGrantState(grants: PermissionGrant[], permission: string): GrantAssignmentState {
    const matching = grants.filter((grant) => grant.permission === permission);
    const hasAllow = matching.some((grant) => grant.effect === "ALLOW");
    const hasDeny = matching.some((grant) => grant.effect === "DENY");

    if (hasAllow && hasDeny) return "CONFLICT";
    if (hasAllow) return "ALLOW";
    if (hasDeny) return "DENY";
    return "NONE";
}

function stateLabel(state: GrantAssignmentState): string {
    if (state === "ALLOW") return "Consentito (ALLOW)";
    if (state === "DENY") return "Negato (DENY)";
    if (state === "CONFLICT") return "Conflitto ALLOW/DENY";
    return "Non assegnato";
}

function stateTone(state: GrantAssignmentState): string {
    if (state === "ALLOW") return "nex-access-success-soft nex-access-success-text";
    if (state === "DENY") return "nex-access-danger-soft nex-access-danger-text";
    if (state === "CONFLICT") return "nex-access-warning-soft nex-access-warning-text";
    return "nex-access-subtle nex-access-secondary";
}

interface PermissionRow {
    id: string;
    permission: string;
    resources: NavigationResource[];
    grants: PermissionGrant[];
}

// A grant targets a permission, not an individual navigation resource. Keep aliases
// together and preserve permissions that do not have a navigation catalog entry.
export function permissionRows(resources: NavigationResource[], grants: PermissionGrant[], registeredOnly = false): PermissionRow[] {
    const rows = new Map<string, PermissionRow>();
    const ensure = (id: string, permission: string) => {
        let row = rows.get(id);
        if (!row) { row = { id, permission, resources: [], grants: [] }; rows.set(id, row); }
        return row;
    };
    for (const resource of resources) {
        const id = resource.permission ? `permission:${resource.permission}` : `resource:${resource._id}`;
        ensure(id, resource.permission).resources.push(resource);
    }
    for (const grant of grants) {
        const id = `permission:${grant.permission}`;
        // Unregistered historical grants are manageable in Assigned, not catalog resources.
        if (registeredOnly && !rows.has(id)) continue;
        ensure(id, grant.permission).grants.push(grant);
    }
    // Prefer the active, visible menu resource as the label of a shared permission.
    // The complete alias set remains in the same row, with one grant control.
    for (const row of rows.values()) {
        row.resources.sort((a, b) => {
            const priority = (resource: NavigationResource) =>
                (resource.status === "ACTIVE" ? 0 : 2) +
                ((resource.context?.hidden ?? resource.meta?.hidden) ? 1 : 0);
            return priority(a) - priority(b)
                || String(a.name ?? "").localeCompare(String(b.name ?? ""), "it")
                || a._id.localeCompare(b._id);
        });
    }
    return [...rows.values()];
}

function resourceLabel(type: NavigationResource["type"]) {
    if (type === "PANEL") return "Visibilità pannello";
    if (type === "GROUP") return "Visibilità menu";
    if (type === "ACTION") return "PEX / Azione";
    return "Ambito dati";
}

function resourceIcon(type?: NavigationResource["type"]) {
    if (type === "PANEL") return <MdRoute />;
    if (type === "GROUP") return <MdAccountTree />;
    if (type === "DATA_SCOPE") return <MdStorage />;
    return <MdBolt />;
}

// Do not recompact a permission already changed in the draft: the existing
// mutation hook can otherwise lose the original persisted GRANT_REMOVE.
export function pendingGrantPermissions(changes: PendingChange[], groupId: string): Set<string> {
    const permissions = new Set<string>();
    for (const change of changes) {
        if (change.type !== "GRANT_ADD" && change.type !== "GRANT_REMOVE") continue;
        const payload = change.payload as { principalType?: string; principalId?: string; permission?: string } | null;
        if (payload?.principalType === "GROUP" && payload.principalId === groupId && payload.permission) permissions.add(payload.permission);
    }
    return permissions;
}

export function ResourceLibraryPanel({ resources, directGrants, groupId, pendingChanges, busy, onGrantChange, onRemoveGrant }: Props) {
    const [query, setQuery] = useState("");
    const [type, setType] = useState<ResourceFilter>("ALL");
    const [showAll, setShowAll] = useState(false);
    const normalizedQuery = query.trim().toLowerCase();
    const pendingPermissions = useMemo(() => pendingGrantPermissions(pendingChanges, groupId), [pendingChanges, groupId]);
    const rows = useMemo(() => permissionRows(resources, directGrants), [resources, directGrants]);
    const catalogRows = useMemo(() => permissionRows(resources, directGrants, true), [resources, directGrants]);
    const filtered = useMemo(() => (showAll ? catalogRows : rows).filter((row) => {
        if (!showAll && !row.grants.length && !pendingPermissions.has(row.permission)) return false;
        if (type !== "ALL" && !row.resources.some((resource) => resource.type === type)) return false;
        if (!normalizedQuery) return true;
        return [row.permission, ...row.resources.map(resource => `${resource.name} ${resource.key} ${resource.context?.route ?? resource.route ?? ""}`)].join(" ").toLowerCase().includes(normalizedQuery);
    }), [normalizedQuery, rows, catalogRows, type, showAll, pendingPermissions]);
    const assigned = rows.filter(row => row.grants.length > 0);
    const visibleAssigned = rows.filter(row => row.grants.length > 0 || pendingPermissions.has(row.permission));
    const allowed = assigned.filter(row => getGrantState(row.grants, row.permission) === "ALLOW").length;
    const denied = assigned.filter(row => getGrantState(row.grants, row.permission) === "DENY").length;
    const conflicts = assigned.length - allowed - denied;

    return (
        <section className="ab-permission-library grid min-w-0 gap-3" aria-label="Permessi diretti del gruppo">
            <div className="min-w-0">
                <h3 className="text-sm font-semibold nex-access-secondary">Accessi diretti</h3>
                <p className="mt-1 text-xs leading-5 nex-access-muted">Configura la visibilità dei pannelli e le azioni PEX del gruppo. Non assegnato non esclude un accesso ereditato: verifica gli accessi effettivi in Preview.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                <div className="rounded-lg nex-access-success-soft nex-access-success-text px-3 py-2">{allowed} consentiti</div>
                <div className="rounded-lg nex-access-danger-soft nex-access-danger-text px-3 py-2">{denied} negati</div>
                {conflicts > 0 ? <div className="col-span-2 rounded-lg nex-access-warning-soft nex-access-warning-text px-3 py-2">{conflicts} con ALLOW e DENY</div> : null}
            </div>
            <div className="ab-properties-sections" role="group" aria-label="Vista permessi">
                <FDButton asMotion={false} color={!showAll ? "primary" : "neutral"} variant={!showAll ? "soft" : "ghost"} size="small" aria-pressed={!showAll} onClick={() => setShowAll(false)}>Assegnati ({visibleAssigned.length})</FDButton>
                <FDButton asMotion={false} color={showAll ? "primary" : "neutral"} variant={showAll ? "soft" : "ghost"} size="small" aria-pressed={showAll} onClick={() => setShowAll(true)}>Catalogo</FDButton>
            </div>
            <FDInput aria-label="Cerca permesso" variant="filled" size="sm" radius="xl" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca pannello, PEX, permission…" clearable fullWidth />
            <FDSelect label="Tipo risorsa" animatedLabel={false} variant="filled" size="sm" radius="xl" value={type} options={typeOptions} onChange={(value) => setType((value as ResourceFilter | null) ?? "ALL")} clearable={false} fullWidth />
            <p className="text-xs nex-access-muted" aria-live="polite">{filtered.length} / {showAll ? catalogRows.length : visibleAssigned.length} voci · Le modifiche confluiscono nel draft.</p>
            <div className="grid min-w-0 gap-2">
                {filtered.length === 0 ? <p className="rounded-xl nex-access-subtle p-3 text-xs nex-access-muted">{showAll ? "Nessuna risorsa nel catalogo corrisponde ai filtri." : "Nessun permesso trovato. Apri Catalogo per assegnare una risorsa."}</p> : filtered.map(row => {
                    const state = getGrantState(row.grants, row.permission);
                    const main = row.resources[0];
                    const assignable = Boolean(row.permission && main);
                    const pending = pendingPermissions.has(row.permission);
                    const conditional = row.grants.some(grant => grant.scope?.kind !== "GLOBAL" || Boolean(grant.context?.actorRoles?.length) || Boolean(grant.expiresAt));
                    return (
                        <FDBox key={row.id} radius="xl" pad="sm" border className="min-w-0">
                            <div className="flex min-w-0 items-start gap-2">
                                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg ${main ? resourceTone[main.type] : "nex-access-subtle nex-access-secondary"}`}>{resourceIcon(main?.type)}</span>
                                <div className="min-w-0 flex-1">
                                    <h4 className="break-words text-sm font-semibold">{main?.name ?? row.permission}</h4>
                                    <div className="mt-1 text-xs nex-access-muted">{main ? resourceLabel(main.type) : "Permesso fuori catalogo"}{main?.status === "DISABLED" ? " · Risorsa disabilitata" : ""}{(main?.context?.hidden ?? main?.meta?.hidden) ? " · Nascosta dal menu" : ""}</div>
                                    {row.permission ? <code className="mt-1 block break-all text-xs nex-access-secondary">{row.permission}</code> : <p className="mt-1 text-xs nex-access-muted">Nessuna permission: non assegnabile.</p>}
                                </div>
                            </div>
                            {row.resources.length > 1 ? <div className="mt-2 text-xs nex-access-muted">
                                <p>Condiviso da {row.resources.length} risorse · Stesso permesso anche per:</p>
                                <ul className="mt-1 grid gap-1">
                                    {row.resources.slice(1).map(resource => <li className="break-words" key={resource._id}>{resource.name} · {resourceLabel(resource.type)}{(resource.context?.hidden ?? resource.meta?.hidden) ? " · Nascosta dal menu" : ""}{resource.status === "DISABLED" ? " · Disabilitata" : ""}</li>)}
                                </ul>
                            </div> : null}
                            {row.permission ? <div className="mt-2 flex flex-wrap items-center gap-1"><span className={`rounded-md px-2 py-1 text-xs font-medium ${stateTone(state)}`}>{stateLabel(state)}</span>{conditional ? <span className="text-xs nex-access-muted">Con condizioni</span> : null}</div> : null}
                            {assignable ? <div className="ab-permission-actions" role="group" aria-label={`Assegnazione diretta: ${row.permission}`}>
                                {([{ label: "Non assegnato", effect: null, target: "NONE", color: "neutral" }, { label: "Consenti", effect: "ALLOW", target: "ALLOW", color: "success" }, { label: "Nega", effect: "DENY", target: "DENY", color: "error" }] as const).map(option => <FDButton key={option.target} asMotion={false} size="xs" radius="lg" color={option.color} variant={state === option.target ? "soft" : "ghost"} aria-pressed={state === option.target} disabled={busy || conditional || pending || state === option.target} onClick={() => onGrantChange(row.permission, option.effect)}>{option.label}</FDButton>)}
                            </div> : null}
                            {pending ? <p className="mt-2 text-xs leading-5 nex-access-muted">Modifica in draft. Ulteriori modifiche a questo permesso sono sospese fino al consolidamento o allo scarto del draft.</p> : null}
                            {conditional ? <p className="mt-2 text-xs leading-5 nex-access-muted">Il grant ha condizioni, ambito o scadenza. La modifica globale è bloccata per non sovrascriverli: consulta i dettagli.</p> : null}
                            {row.grants.length ? <details className="mt-2 min-w-0 text-xs nex-access-muted">
                                <summary>{row.grants.length} grant · Dettagli tecnici</summary>
                                <div className="mt-2 grid gap-2">{row.grants.map(grant => <div key={grant._id} className="min-w-0 rounded-lg nex-access-subtle p-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2"><span className={`font-semibold ${grant.effect === "ALLOW" ? "nex-access-success-text" : "nex-access-danger-text"}`}>{grant.effect}</span><FDButton asMotion={false} size="xs" color="error" variant="ghost" disabled={busy || pending} onClick={() => onRemoveGrant(grant._id)}>Rimuovi grant</FDButton></div>
                                    <div className="break-all">Ambito: {grant.scope?.kind ?? "Non specificato"}{grant.scope?.value ? ` · ${grant.scope.value}` : ""}</div>
                                    {grant.context?.actorRoles?.length ? <div>Legacy actorRole: {grant.context.actorRoles.join(", ")}</div> : null}
                                    {grant.expiresAt ? <div className="break-all">Scadenza: {grant.expiresAt}</div> : null}
                                </div>)}</div>
                            </details> : null}
                        </FDBox>
                    );
                })}
            </div>
        </section>
    );
}
