import { useEffect, useState } from "react";
import { FDBox, FDButton, FDSelect, FDInput, FDTextArea, FDIconButton } from "@nex/fd-ui";
import { MdAccountTree, MdLock, MdLockOpen, MdSwapHoriz, MdClose } from "react-icons/md";
import { isSystemProtectedGroup, validateGroupProperties, type GroupPropertiesPatch } from "../engine/groupLifecycle";
import { ResourceLibraryPanel } from "./ResourceLibraryPanel";
import type { AccessGroup, GrantEffect, NavigationResource, PendingChange, GroupMembership, PermissionGrant, UserSummary } from "../model/types";

interface Props {
    group: AccessGroup | null;
    allGroups: AccessGroup[];
    allGrants: PermissionGrant[];
    onUpdateGroup: (id: string, patch: GroupPropertiesPatch) => string | null;
    membersOnly?: boolean;
    initialSection?: "members" | "permissions";
    onOpenUserProfile: (id: string) => void;
    resources: NavigationResource[];
    pendingChanges: PendingChange[];
    busy: boolean;
    onGrantChange: (permission: string, effect: GrantEffect | null) => void;
    memberships: GroupMembership[];
    membershipsForUser: GroupMembership[];
    grants: PermissionGrant[];
    users: UserSummary[];
    selectedUserId: string | null;
    onSelectUser: (id: string) => void;
    onAddSelectedUser: () => void;
    onRemoveMembership: (membershipId: string) => void;
    onMoveMembership: (membershipId: string, targetGroupId: string) => void;
    onRemoveGrant: (grantId: string) => void;
}

export function GroupInspectorPanel({ group, allGroups, allGrants, onUpdateGroup, initialSection = "permissions", membersOnly = false, onOpenUserProfile, resources, pendingChanges, busy, onGrantChange, memberships, membershipsForUser, grants, users, selectedUserId, onSelectUser, onAddSelectedUser, onRemoveMembership, onMoveMembership, onRemoveGrant }: Props) {
    const [moveTargets, setMoveTargets] = useState<Record<string, string>>({});
    const [transferId, setTransferId] = useState<string | null>(null);
    const [memberSearch, setMemberSearch] = useState("");
    const [section, setSection] = useState<"members" | "permissions">(initialSection);
    const [form, setForm] = useState({ name: group?.name ?? "", key: group?.key ?? "", description: group?.description ?? "" });
    const [propertyError, setPropertyError] = useState<string | null>(null);
    useEffect(() => { setForm({ name: group?.name ?? "", key: group?.key ?? "", description: group?.description ?? "" }); setPropertyError(null); }, [group?._id, group?.name, group?.key, group?.description]);
    if (!group) {
        return (
            <FDBox radius="2xl" pad="md" border className="nex-access-subtle text-sm font-semibold nex-access-muted">
                Seleziona un gruppo nel canvas per configurarne membri e permessi.
            </FDBox>
        );
    }

    const system = isSystemProtectedGroup(group, allGrants);
    const locked = system || Boolean(group.meta?.protected);
    const patch: GroupPropertiesPatch = { name: form.name, description: form.description };
    if (form.key !== group.key) patch.key = form.key;
    const dirty = form.name !== group.name || form.key !== group.key || form.description !== (group.description ?? "");
    const validation = validateGroupProperties(group, patch, allGroups, allGrants);
    const userOptions = users.map((user) => ({
        value: user._id,
        label: [user.nome, user.cognome].filter(Boolean).join(" ") || user.username,
    }));

    const filteredMembers = memberships.filter(m => [m.user?.nome, m.user?.cognome, m.user?.username, m.userId].join(" ").toLocaleLowerCase().includes(memberSearch.trim().toLocaleLowerCase()));
    return (
        <div className="ab-inspector-content">
            {!membersOnly && <>
            <FDBox variant="gradient-simple" radius="2xl" pad="md" border className="min-w-0">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="ab-access-group-icon"><MdAccountTree aria-hidden="true" /></div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full px-2 py-1 text-[0.65rem] font-semibold nex-access-subtle nex-access-secondary">{group.kind}</span>
                            <span className={`rounded-full px-2 py-1 text-[0.65rem] font-semibold ${group.status === "ACTIVE" ? "nex-access-success-soft nex-access-success-text" : "nex-access-subtle nex-access-secondary"}`}>{group.status}</span>
                        </div>
                        <h3 className="mt-2 break-words text-lg font-semibold leading-6">{group.name}</h3>
                        <code className="mt-1 block break-all text-xs font-medium nex-access-muted">{group.key}</code>
                    </div>
                    <FDIconButton asMotion={false} variant="text" icon={locked ? <MdLock /> : <MdLockOpen />} ariaLabel={system ? "Protezione di sistema non modificabile" : locked ? "Sblocca gruppo" : "Proteggi gruppo"} title={system ? "Protezione di sistema" : locked ? "Sblocca gruppo" : "Proteggi gruppo"} disabled={busy || system} onClick={() => setPropertyError(onUpdateGroup(group._id, { protected: !locked }))} />
                </div>
                <div className="mt-3 grid gap-2">
                    <FDInput label="Nome" variant="filled" size="sm" animatedLabel={false} value={form.name} maxLength={120} disabled={busy} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} fullWidth />
                    <FDInput label="Chiave" variant="filled" size="sm" animatedLabel={false} value={form.key} maxLength={80} disabled={busy || locked} helperText={system ? "Chiave vincolata dal sistema: la rinomina e lo sblocco non sono disponibili." : locked ? "Sblocca il gruppo e pubblica prima di rinominare la chiave." : undefined} onChange={e => setForm(f => ({ ...f, key: e.target.value }))} fullWidth />
                    <FDTextArea label="Descrizione" variant="filled" size="sm" animatedLabel={false} value={form.description} rows={3} autoResize={false} maxLength={2000} disabled={busy} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} fullWidth />
                    {form.key !== group.key && <p className="text-xs nex-access-muted">Il cambio chiave può richiedere un nuovo accesso agli utenti con sessioni attive.</p>}
                    {(propertyError || (dirty && validation)) && <p className="text-xs nex-access-danger-text" role="alert">{propertyError || validation}</p>}
                    <FDButton size="small" color="primary" variant="soft" disabled={busy || !dirty || !!validation} onClick={() => setPropertyError(onUpdateGroup(group._id, patch))}>Applica al draft</FDButton>
                </div>
            </FDBox>

            <div className="grid min-w-0 grid-cols-3 gap-2">
                <Metric label="Membri" value={memberships.length} />
                <Metric label="Grant diretti" value={grants.length} />
                <Metric label="Ereditati" value={group.inheritedGrantsCount ?? 0} />
            </div>

            <div className="ab-properties-sections" role="group" aria-label="Sezioni proprietà risorsa">
                <FDButton asMotion={false} color={section === "members" ? "primary" : "neutral"} variant={section === "members" ? "soft" : "ghost"} size="small" aria-pressed={section === "members"} onClick={() => setSection("members")}>Membri</FDButton>
                <FDButton asMotion={false} color={section === "permissions" ? "primary" : "neutral"} variant={section === "permissions" ? "soft" : "ghost"} size="small" aria-pressed={section === "permissions"} onClick={() => setSection("permissions")}>Permessi</FDButton>
            </div>
            </>}
            {membersOnly || section === "members" ? <FDBox radius="2xl" pad="md" border className="min-w-0">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold nex-access-secondary">{membersOnly ? group.name : "Membri diretti"}</h3>
                        <p className="mt-1 text-xs font-medium nex-access-muted">Aggiungi, sposta o rimuovi utenti dal gruppo selezionato.</p>
                    </div>
                </div>
                <div className="mb-4 grid gap-2">
                    <FDSelect
                        label="Utente"
                        animatedLabel={false}
                        searchable
                        value={selectedUserId ?? null}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        clearable={false}
                        options={userOptions}
                        onChange={(value) => typeof value === "string" && onSelectUser(value)}
                        fullWidth
                    />
                    <FDButton size="small" radius="xl" color="primary" variant="solid" disabled={busy || !selectedUserId} onClick={onAddSelectedUser}>
                        Aggiungi utente al gruppo
                    </FDButton>
                </div>

                <FDInput aria-label="Cerca membro" placeholder="Cerca membro" variant="filled" size="sm" value={memberSearch} onChange={event => setMemberSearch(event.target.value)} fullWidth />
                <div className="mt-3 grid gap-2">
                    {memberships.length === 0 ? (
                        <p className="text-sm font-semibold nex-access-muted">Nessun membro diretto.</p>
                    ) : filteredMembers.length === 0 ? <p className="text-sm nex-access-muted">Nessun membro corrispondente.</p> : filteredMembers.map((membership) => (
                        <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl nex-access-subtle p-3" key={membership._id}>
                            <button type="button" className="ab-member-profile-link nex-access-focus flex min-w-0 flex-1 items-center gap-2 rounded-xl text-left" aria-label={`Apri profilo ${[membership.user?.nome, membership.user?.cognome].filter(Boolean).join(" ") || membership.userId}`} onClick={() => onOpenUserProfile(membership.userId)}>
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full nex-access-info-soft text-sm font-semibold nex-access-info-text">{membership.user?.nome?.[0] ?? "U"}</span>
                            <div className="min-w-0 flex-1">
                                <strong className="block break-words text-sm font-medium">{[membership.user?.nome, membership.user?.cognome].filter(Boolean).join(" ") || membership.userId}</strong>
                                <small className="block break-all text-xs font-medium nex-access-muted">{membership.user?.username}</small>
                            </div>
                            </button>
                            <FDIconButton asMotion={false} variant="text" icon={<MdSwapHoriz />} ariaLabel="Trasferisci membro" title="Trasferisci membro" disabled={busy} onClick={() => { setTransferId(current => current === membership._id ? null : membership._id); setMoveTargets({}); }} />
                            <FDButton size="small" radius="xl" color="error" variant="soft" disabled={busy} onClick={() => onRemoveMembership(membership._id)}>
                                Rimuovi
                            </FDButton>
                            {transferId === membership._id && <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                                <FDSelect label="Sposta in gruppo" animatedLabel={false} searchable variant="filled" size="sm" value={moveTargets[membership._id] ?? null} options={allGroups.filter(g => g._id !== group._id && g.status === "ACTIVE" && !membershipsForUser.some(m => m.groupId === g._id && m.userId === membership.userId)).map(g => ({ value: g._id, label: `${g.name} (${g.key})` }))} onChange={value => setMoveTargets(current => ({ ...current, [membership._id]: typeof value === "string" ? value : "" }))} fullWidth />
                                <FDButton size="small" variant="soft" color="primary" disabled={busy || !allGroups.some(g => g._id === moveTargets[membership._id] && g._id !== group._id && g.status === "ACTIVE" && !membershipsForUser.some(m => m.groupId === g._id && m.userId === membership.userId))} onClick={() => { onMoveMembership(membership._id, moveTargets[membership._id]); setTransferId(null); setMoveTargets({}); }}>Sposta nel draft</FDButton>
                                <FDIconButton asMotion={false} variant="text" icon={<MdClose />} ariaLabel="Annulla trasferimento" title="Annulla" onClick={() => setTransferId(null)} />
                            </div>}
                        </div>
                    ))}
                </div>
            </FDBox> : <ResourceLibraryPanel resources={resources} directGrants={grants} groupId={group._id} pendingChanges={pendingChanges} busy={busy} onGrantChange={onGrantChange} onRemoveGrant={onRemoveGrant} />}
        </div>
    );
}

function Metric({ label, value }: { label: string; value: number }) {
    return (
        <FDBox radius="2xl" pad="sm" border className="min-w-0 text-center nex-access-subtle">
            <strong className="block text-lg font-semibold tabular-nums">{value}</strong>
            <span className="text-xs font-medium nex-access-muted">{label}</span>
        </FDBox>
    );
}
