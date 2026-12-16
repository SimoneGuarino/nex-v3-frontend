import { useMemo, useState } from "react";
import { FDBox, FDButton, FDCheckbox, FDIconButton, FDInput, FDSelect } from "@nex/fd-ui";
import { MdAdd, MdAccountTree, MdChevronRight, MdExpandMore, MdSearch, MdPersonOutline, MdPersonAdd } from "react-icons/md";
import type { AccessGroup, GroupEdge, GroupKind, ObjectIdString, UserSummary } from "../model/types";

interface Props {
    groups: AccessGroup[];
    users: UserSummary[];
    selectedUserId: string | null;
    onOpenUserProfile: (id: string) => void;
    onCreateUser: () => void;
    edges: GroupEdge[];
    selectedGroupId: ObjectIdString | null;
    onSelectGroup: (id: ObjectIdString) => void;
    onCreateGroup: (name: string, kind: GroupKind, parentGroupId?: ObjectIdString | null) => void;
}

const kindOptions = [
    { value: "ORG_UNIT", label: "Org Unit" },
    { value: "TEAM", label: "Team" },
    { value: "ROLE_GROUP", label: "Role Group" },
    { value: "CAPABILITY_GROUP", label: "Capability Group" },
] satisfies Array<{ value: GroupKind; label: string }>;

// A group may have multiple parents. Keep every legitimate path, stop cycles,
// and keep disconnected groups reachable. Search returns each matching group once.
export function groupExplorerRows(groups: AccessGroup[], edges: GroupEdge[], collapsed: ReadonlySet<string>, query: string) {
    const byId = new Map(groups.map(group => [group._id, group]));
    const children = new Map<string, Set<string>>();
    const childIds = new Set<string>();
    for (const edge of edges) {
        if (!byId.has(edge.parentGroupId) || !byId.has(edge.childGroupId)) continue;
        const ids = children.get(edge.parentGroupId) ?? new Set<string>();
        ids.add(edge.childGroupId);
        children.set(edge.parentGroupId, ids);
        childIds.add(edge.childGroupId);
    }
    const normalized = query.trim().toLowerCase();
    const rows: Array<{ group: AccessGroup; depth: number; path: string; hasChildren: boolean }> = [];
    if (normalized) return groups.filter(group => `${group.name} ${group.key} ${group.kind}`.toLowerCase().includes(normalized))
        .map(group => ({ group, depth: 0, path: group._id, hasChildren: false }));
    const reached = new Set<string>();
    const mark = (id: string) => {
        if (reached.has(id)) return;
        reached.add(id);
        children.get(id)?.forEach(mark);
    };
    const visit = (id: string, depth: number, ancestors: string[]) => {
        if (ancestors.includes(id)) return;
        const group = byId.get(id);
        if (!group) return;
        const next = [...ancestors, id];
        const path = JSON.stringify(next);
        const descendants = [...(children.get(id) ?? [])].filter(child => !next.includes(child));
        rows.push({ group, depth, path, hasChildren: descendants.length > 0 });
        if (!collapsed.has(path)) descendants.forEach(child => visit(child, depth + 1, next));
    };
    for (const group of groups.filter(group => !childIds.has(group._id))) {
        mark(group._id);
        visit(group._id, 0, []);
    }
    for (const group of groups) if (!reached.has(group._id)) {
        mark(group._id);
        visit(group._id, 0, []);
    }
    return rows;
}

export function GroupTreePanel({ groups, edges, selectedGroupId, onSelectGroup, onCreateGroup, users, selectedUserId, onOpenUserProfile, onCreateUser }: Props) {
    const [directory, setDirectory] = useState<"groups" | "users">("groups");
    const [userQuery, setUserQuery] = useState("");
    const [query, setQuery] = useState("");
    const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
    const [isCreating, setIsCreating] = useState(false);
    const [name, setName] = useState("");
    const [kind, setKind] = useState<GroupKind>("TEAM");
    const [createUnderSelected, setCreateUnderSelected] = useState(true);
    const rows = useMemo(() => groupExplorerRows(groups, edges, collapsed, query), [groups, edges, collapsed, query]);
    const visibleUsers = useMemo(() => users.filter(user => `${user.nome ?? ""} ${user.cognome ?? ""} ${user.username ?? ""}`.toLowerCase().includes(userQuery.trim().toLowerCase())), [users, userQuery]);
    const visibleCount = new Set(rows.map(({ group }) => group._id)).size;
    const selectedGroup = groups.find(group => group._id === selectedGroupId);
    const submitCreate = () => {
        const trimmed = name.trim();
        if (!trimmed) return;
        onCreateGroup(trimmed, kind, createUnderSelected ? selectedGroup?._id ?? null : null);
        setName("");
        setIsCreating(false);
    };
    return (
        <div className="ab-resource-explorer">
            <div className="ab-properties-sections" role="group" aria-label="Esplora accessi">
                <FDButton asMotion={false} size="small" variant={directory === "groups" ? "soft" : "ghost"} color={directory === "groups" ? "primary" : "neutral"} aria-pressed={directory === "groups"} onClick={() => setDirectory("groups")}>Gruppi</FDButton>
                <FDButton asMotion={false} size="small" variant={directory === "users" ? "soft" : "ghost"} color={directory === "users" ? "primary" : "neutral"} aria-pressed={directory === "users"} onClick={() => setDirectory("users")}>Utenti</FDButton>
            </div>
            {directory === "users" ? <>
                <FDButton asMotion={false} size="small" variant="soft" color="primary" icon={<MdPersonAdd />} onClick={onCreateUser}>Nuovo utente</FDButton>
                <FDInput aria-label="Cerca utente" variant="filled" color="neutral" size="sm" fullWidth leftIcon={<MdSearch />} className="ab-graph-search" value={userQuery} onChange={event => setUserQuery(event.target.value)} placeholder="Nome, cognome, email…" />
                <div className="ab-graph-count">{visibleUsers.length} / {users.length} utenti</div>
                <div className="ab-resource-tree" aria-label="Elenco utenti">
                    {visibleUsers.map(user => <div key={user._id} className="ab-tree-row">
                        <button type="button" className="ab-tree-resource" aria-pressed={selectedUserId === user._id} onClick={() => onOpenUserProfile(user._id)}>
                            <span className="ab-tree-icon"><MdPersonOutline /></span>
                            <span className="ab-tree-name flex-1">{[user.nome, user.cognome].filter(Boolean).join(" ") || user.username}<small>{user.username}{user.disabilitato ? " · Disabilitato" : ""}</small></span>
                        </button>
                    </div>)}
                    {!visibleUsers.length && <div className="ab-graph-count">Nessun utente trovato</div>}
                </div>
            </> : <>

            <FDButton asMotion={false} size="small" variant="soft" color="primary" icon={<MdAdd />} aria-expanded={isCreating} onClick={() => setIsCreating(value => !value)}>Nuovo gruppo</FDButton>
            <FDInput aria-label="Cerca gruppo" variant="filled" color="neutral" size="sm" fullWidth leftIcon={<MdSearch />} className="ab-graph-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nome, key, tipo gruppo…" />
            <div className="ab-graph-count">{visibleCount} / {groups.length} gruppi</div>
            <div className="ab-resource-tree" aria-label="Gerarchia gruppi">
                {isCreating ? (
                    <FDBox radius="xl" pad="sm" className="grid shrink-0 gap-3 nex-access-subtle">
                        <FDInput label="Nome gruppo" animatedLabel={false} variant="filled" size="sm" value={name} onChange={event => setName(event.target.value)} placeholder="Es. Buyer Notebook" fullWidth />
                        <FDSelect label="Tipo gruppo" animatedLabel={false} variant="filled" size="sm" value={kind} options={kindOptions} onChange={value => setKind((value as GroupKind | null) ?? "TEAM")} clearable={false} fullWidth />
                        <FDCheckbox checked={createUnderSelected && !!selectedGroup} disabled={!selectedGroup} onChange={setCreateUnderSelected} label={selectedGroup ? `Crea sotto ${selectedGroup.name}` : "Nessun gruppo padre selezionato"} />
                        <div className="flex flex-wrap justify-end gap-2">
                            <FDButton size="small" variant="ghost" onClick={() => setIsCreating(false)}>Annulla</FDButton>
                            <FDButton size="small" color="primary" variant="solid" disabled={!name.trim()} onClick={submitCreate}>Crea gruppo</FDButton>
                        </div>
                    </FDBox>
                ) : null}
                {rows.map(({ group, depth, path, hasChildren }) => (
                    <div key={path} className="ab-tree-row" style={{ paddingInlineStart: Math.min(depth, 8) * 12 }}>
                        {hasChildren ? <FDIconButton asMotion={false} variant="text" style={{ width: 26, height: 28 }} ariaLabel={`${collapsed.has(path) ? "Espandi" : "Comprimi"} ${group.name}`} aria-expanded={!collapsed.has(path)} icon={collapsed.has(path) ? <MdChevronRight /> : <MdExpandMore />} onClick={() => setCollapsed(old => { const next = new Set(old); if (next.has(path)) next.delete(path); else next.add(path); return next; })} /> : <span className="ab-tree-spacer" />}
                        <button type="button" className="ab-tree-resource" aria-pressed={selectedGroupId === group._id} onClick={() => onSelectGroup(group._id)} title={`${group.name} · ${group.key} · ${group.status}`}>
                            <span className="ab-tree-icon"><MdAccountTree /></span>
                            <span className="ab-tree-name flex-1">{group.name}<small>{group.key}{group.status === "DISABLED" ? " · Disabilitato" : ""}</small></span>
                            <span className="ab-group-count" aria-label={`${group.membersCount ?? 0} membri`}>{group.membersCount ?? 0}</span>
                        </button>
                    </div>
                ))}
                {!rows.length && <div className="ab-graph-count">Nessun gruppo trovato</div>}
            </div>
            </>}
        </div>
    );
}
