import { useMemo, useState } from "react";
import { FDBox, FDInput, FDSelect } from "@nex/fd-ui";
import type { GrantEffect, NavigationResource, PermissionGrant } from "../model/types";

interface Props {
    resources: NavigationResource[];
    directGrants: PermissionGrant[];
    selectedGroupName?: string;
    onGrantChange: (permission: string, effect: GrantEffect | null) => void;
}

type ResourceFilter = "ALL" | "GROUP" | "PANEL" | "ACTION" | "DATA_SCOPE";
type GrantAssignmentState = "NONE" | GrantEffect | "CONFLICT";

const typeOptions = [
    { value: "ALL", label: "Tutto" },
    { value: "GROUP", label: "Gruppi menu" },
    { value: "PANEL", label: "Pannelli" },
    { value: "ACTION", label: "Azioni" },
    { value: "DATA_SCOPE", label: "Data scope" },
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
    if (state === "ALLOW") return "Assegnato: ALLOW";
    if (state === "DENY") return "Assegnato: DENY";
    if (state === "CONFLICT") return "Conflitto ALLOW/DENY";
    return "Non assegnato";
}

function stateTone(state: GrantAssignmentState): string {
    if (state === "ALLOW") return "nex-access-success-soft nex-access-success-text";
    if (state === "DENY") return "nex-access-danger-soft nex-access-danger-text";
    if (state === "CONFLICT") return "nex-access-warning-soft nex-access-warning-text";
    return "nex-access-subtle nex-access-secondary";
}

function actionButtonClass(active: boolean, tone: "neutral" | "allow" | "deny") {
    const base = "min-h-10 rounded-xl border px-3 py-2 text-xs font-black transition-colors nex-access-focus";
    if (active && tone === "allow") return `${base} nex-access-allow-action shadow-sm`;
    if (active && tone === "deny") return `${base} nex-access-deny-action shadow-sm`;
    if (active) return `${base} nex-access-none-action`;
    return `${base} nex-access-border nex-access-surface nex-access-secondary nex-access-border-hover nex-access-text-hover`;
}

export function ResourceLibraryPanel({ resources, directGrants, selectedGroupName, onGrantChange }: Props) {
    const [query, setQuery] = useState("");
    const [type, setType] = useState<ResourceFilter>("ALL");
    const normalizedQuery = query.trim().toLowerCase();

    const grantStateByPermission = useMemo(() => {
        const map = new Map<string, GrantAssignmentState>();
        for (const resource of resources) {
            if (resource.permission) {
                map.set(resource.permission, getGrantState(directGrants, resource.permission));
            }
        }
        return map;
    }, [directGrants, resources]);

    const filtered = useMemo(() => resources.filter((resource) => {
        if (type !== "ALL" && resource.type !== type) return false;
        if (!normalizedQuery) return true;
        return `${resource.name} ${resource.permission} ${resource.key} ${resource.context?.route ?? resource.route ?? ""}`.toLowerCase().includes(normalizedQuery);
    }), [normalizedQuery, resources, type]);

    return (
        <div className="flex h-full min-h-0 flex-col gap-4">
            <FDBox variant="gradient-simple" radius="2xl" pad="sm" border className="text-xs font-semibold leading-5 nex-access-secondary">
                Gestione tri-state sul gruppo selezionato: ogni risorsa può essere non assegnata, ALLOW oppure DENY. ALLOW e DENY sono mutuamente esclusivi per evitare duplicati e stati ambigui.
            {selectedGroupName ? (
                    <span className="mt-2 block text-[0.7rem] font-black uppercase tracking-[0.14em] nex-access-muted">Gruppo: {selectedGroupName}</span>
                ) : null}
            </FDBox>

            <div className="grid gap-3">
                <FDInput
                    label="Cerca risorsa"
                    animatedLabel={false}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cerca permission, pannello, route…"
                    clearable
                    fullWidth
                />
                <FDSelect
                    label="Tipo risorsa"
                    animatedLabel={false}
                    value={type}
                    options={typeOptions}
                    onChange={(value) => setType((value as ResourceFilter | null) ?? "ALL")}
                    fullWidth
                />
            </div>

            <div className="min-h-0 flex-1 overflow-auto pr-1">
                <div className="grid gap-3">
                    {filtered.length === 0 ? (
                        <FDBox variant="gradient-simple" radius="2xl" pad="md" border className="text-sm font-semibold nex-access-muted">
                            Nessuna risorsa trovata.
                        </FDBox>
                    ) : filtered.map((resource) => {
                        const state = resource.permission ? grantStateByPermission.get(resource.permission) ?? "NONE" : "NONE";
                        const disabled = !resource.permission;

                        return (
                            <FDBox
                                variant="gradient-simple"
                                radius="2xl"
                                pad="sm"
                                border
                                key={resource._id}
                                className={state === "CONFLICT" ? "nex-access-warning-border" : undefined}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`rounded-full px-2 py-1 text-[0.65rem] font-black uppercase tracking-[0.12em] ${resourceTone[resource.type] ?? "nex-access-subtle nex-access-secondary"}`}>{resource.type}</span>
                                            <span className="truncate text-xs font-bold nex-access-muted">{resource.appId}</span>
                                            <span className={`rounded-full px-2 py-1 text-[0.65rem] font-black uppercase tracking-[0.12em] ${stateTone(state)}`}>{stateLabel(state)}</span>
                                        </div>
                                        <strong className="mt-2 block truncate text-base font-black tracking-tight">{resource.name}</strong>
                                        {resource.permission ? (
                                            <code className="mt-2 block truncate rounded-xl nex-access-subtle px-3 py-2 text-xs font-bold nex-access-secondary">{resource.permission}</code>
                                        ) : (
                                            <small className="mt-2 block rounded-xl border border-dashed nex-access-strong-border px-3 py-2 text-xs font-bold nex-access-muted">Risorsa senza permission: non assegnabile come grant.</small>
                                        )}
                                        {resource.context?.route || resource.route ? <small className="mt-2 block truncate text-xs font-semibold nex-access-muted">{resource.context?.route ?? resource.route}</small> : null}
                                    </div>
                                </div>

                                <div className="mt-3 grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        className={actionButtonClass(state === "NONE", "neutral")}
                                        onClick={() => onGrantChange(resource.permission, null)}
                                    >
                                        Non assegnato
                                    </button>
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        className={actionButtonClass(state === "ALLOW", "allow")}
                                        onClick={() => onGrantChange(resource.permission, "ALLOW")}
                                    >
                                        ALLOW
                                    </button>
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        className={actionButtonClass(state === "DENY", "deny")}
                                        onClick={() => onGrantChange(resource.permission, "DENY")}
                                    >
                                        DENY
                                    </button>
                                </div>
                            </FDBox>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
