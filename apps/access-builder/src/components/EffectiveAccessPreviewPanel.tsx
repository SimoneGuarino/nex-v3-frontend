import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FDBox, FDButton, FDInput, FDSelect, FDSkeleton, FDSwitch, FDTextArea } from "@nex/fd-ui";
import { MdAccountTree, MdRefresh, MdSave } from "react-icons/md";
import type { AccessGroup, EffectiveAccessPreview, RoleOption, UserProfile, UserProfilePatch, UserSummary } from "../model/types";

import { formFromProfile, patchFromForm, type UserFormState } from "../model/userForm";

interface Props {
    identityLocked?: boolean;
    directGroups: readonly AccessGroup[];
    initialSection?: "profile" | "effective" | "groups";
    hasDraft?: boolean;
    users: UserSummary[];
    roles: RoleOption[];
    selectedUserId: string | null;
    selectedActorRole: number;
    selectedUserProfile: UserProfile | null;
    preview: EffectiveAccessPreview | null;
    isLoading: boolean;
    isUserProfileLoading: boolean;
    isUserProfileSaving: boolean;
    onSelectUser: (id: string) => void;
    onSelectActorRole: (role: number) => void;
    onSaveUserProfile: (patch: UserProfilePatch) => Promise<UserProfile | null>;
    onRefreshUserProfile: () => Promise<UserProfile | null>;
    selectedGroupName?: string | null;
    onAddSelectedUserToSelectedGroup: () => void;
}

export function EffectiveAccessPreviewPanel({
    identityLocked = false,
    directGroups,
    initialSection = "profile",
    hasDraft = false,
    users,
    roles,
    selectedUserId,
    selectedActorRole,
    selectedUserProfile,
    preview,
    isLoading,
    isUserProfileLoading,
    isUserProfileSaving,
    onSelectUser,
    onSelectActorRole,
    onSaveUserProfile,
    onRefreshUserProfile,
    selectedGroupName,
    onAddSelectedUserToSelectedGroup,
}: Props) {
    const [section, setSection] = useState<"profile" | "effective" | "groups">(initialSection);
    const [form, setForm] = useState<UserFormState>(() => formFromProfile(selectedUserProfile, selectedActorRole));
    const [localError, setLocalError] = useState<string | null>(null);

    useEffect(() => {
        setForm(formFromProfile(selectedUserProfile, selectedActorRole));
    }, [selectedUserProfile]);

    const userOptions = users.map((user) => ({
        value: user._id,
        label: [user.nome, user.cognome].filter(Boolean).join(" ") || user.username,
    }));

    const roleOptions = roles.map((role) => ({ value: role.id, label: role.name }));

    const selectedUserLabel = useMemo(() => {
        if (!selectedUserProfile) return "Utente non caricato";
        return [selectedUserProfile.nome, selectedUserProfile.cognome].filter(Boolean).join(" ") || selectedUserProfile.username;
    }, [selectedUserProfile]);

    const canSave = selectedUserProfile?._id === selectedUserId && !!selectedUserProfile && !isUserProfileLoading && !isUserProfileSaving && Boolean(form.username.trim()) && Number.isFinite(Number(form.ruolo));

    const handleSave = async () => {
        if (!canSave) return;
        setLocalError(null);
        try {
            await onSaveUserProfile(patchFromForm(form));
        } catch (error) {
            setLocalError(String((error as Error)?.message ?? error));
        }
    };

    return (
        <div className="ab-inspector-content ab-user-properties">
            {!identityLocked && <FDSelect label="Utente" animatedLabel={false} searchable clearable={false} variant="filled" size="sm" radius="xl" value={selectedUserId ?? null} options={userOptions} onChange={(value) => typeof value === "string" && onSelectUser(value)} fullWidth />}

            <UserHero
                profile={selectedUserProfile}
                title={selectedUserLabel}
                loading={isUserProfileLoading}
                selectedGroupName={selectedGroupName}
                onAddToSelectedGroup={onAddSelectedUserToSelectedGroup}
                onRefresh={() => { setLocalError(null); void onRefreshUserProfile().catch(error => setLocalError(String((error as Error)?.message ?? error))); }}
            />

            <div className="ab-properties-sections" role="group" aria-label="Sezioni proprietà utente">
                <FDButton asMotion={false} color={section === "profile" ? "primary" : "neutral"} variant={section === "profile" ? "soft" : "ghost"} size="small" aria-pressed={section === "profile"} onClick={() => setSection("profile")}>Profilo</FDButton>
                <FDButton asMotion={false} color={section === "effective" ? "primary" : "neutral"} variant={section === "effective" ? "soft" : "ghost"} size="small" aria-pressed={section === "effective"} onClick={() => setSection("effective")}>Accessi effettivi</FDButton>
                <FDButton asMotion={false} color={section === "groups" ? "primary" : "neutral"} variant={section === "groups" ? "soft" : "ghost"} size="small" aria-pressed={section === "groups"} onClick={() => setSection("groups")}>Gruppi diretti</FDButton>
            </div>

            {localError ? (
                <FDBox radius="xl" pad="sm" border className="nex-access-danger-soft text-sm font-bold nex-access-danger-text">
                    {localError}
                </FDBox>
            ) : null}

            {section === "profile" ? <FDBox radius="2xl" pad="md" border>
                <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold nex-access-secondary">Dettagli utente</h3>
                        <p className="mt-1 text-xs font-semibold nex-access-muted">Modifica identità e profilo. Il salvataggio del profilo è diretto, non passa dal draft.</p>
                    </div>
                    <FDButton size="small" radius="xl" color="primary" variant="solid" icon={<MdSave />} loading={isUserProfileSaving} disabled={!canSave || isUserProfileLoading} onClick={handleSave}>
                        Salva
                    </FDButton>
                </div>

                {isUserProfileLoading || !selectedUserProfile ? <UserProfileSkeleton /> : (
                    <UserProfileForm
                        form={form}
                        roles={roles}
                        onChange={setForm}
                    />
                )}
            </FDBox> : section === "groups" ? <DirectGroupsPanel groups={directGroups} /> : <div className="grid min-w-0 gap-3">
                <FDSelect label="Ruolo della simulazione (actorRole)" animatedLabel={false} variant="filled" size="sm" radius="xl" clearable={false} value={selectedActorRole} options={roleOptions} onChange={(value) => typeof value === "number" && onSelectActorRole(value)} fullWidth />
                {hasDraft ? <p className="text-xs nex-access-muted">Simulazione locale con le modifiche in draft. Non rappresenta ancora gli accessi pubblicati.</p> : null}
            {isLoading ? (
                <FDBox variant="gradient-simple" radius="2xl" pad="md" border>
                    <div className="grid gap-2">
                        <FDSkeleton shape="text" className="h-4 w-4/5" />
                        <FDSkeleton shape="text" className="h-4 w-3/5" />
                        <FDSkeleton shape="text" className="h-4 w-full" />
                        <FDSkeleton shape="text" className="h-4 w-2/3" />
                    </div>
                </FDBox>
            ) : preview ? (
                <div className="grid gap-3">
                    <PreviewBucket title="Gruppi effettivi" count={preview.groups.length}>
                        {preview.groups.map((group) => (
                            <Chip key={group._id} tone="blue">{group.name}{group.inherited ? " · inherited" : ""}</Chip>
                        ))}
                    </PreviewBucket>

                    <PreviewBucket title="Pannelli visibili" count={preview.panels.length}>
                        {preview.panels.map((panel) => <Chip key={panel._id} tone="green">{panel.name}</Chip>)}
                    </PreviewBucket>

                    <PreviewBucket title="Caps" count={preview.caps.length}>
                        {preview.caps.map((cap) => <CodeItem key={cap}>{cap}</CodeItem>)}
                    </PreviewBucket>

                    <PreviewBucket title="DENY applicati" count={preview.denied.length}>
                        {preview.denied.length === 0 ? <p className="text-sm font-semibold nex-access-muted">Nessun deny applicato.</p> : preview.denied.map((deny) => <CodeItem danger key={deny.permission}>{deny.permission}</CodeItem>)}
                    </PreviewBucket>
                </div>
            ) : (
                <FDBox variant="gradient-simple" radius="2xl" pad="md" border className="text-sm font-semibold nex-access-muted">
                    Preview non ancora disponibile per questo utente e ruolo.
                </FDBox>
            )}
            </div>}
        </div>
    );
}

function DirectGroupsPanel({ groups }: { groups: readonly AccessGroup[] }) {
    return (
        <FDBox radius="2xl" pad="md" border>
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold nex-access-secondary">Gruppi diretti</h3>
                <span className="rounded-full nex-access-subtle px-2 py-1 text-xs font-semibold nex-access-secondary">{groups.length}</span>
            </div>
            <p className="mt-1 text-xs nex-access-muted">Appartenenze dirette nel draft corrente, senza gruppi ereditati.</p>
            {groups.length === 0 ? <p className="mt-3 text-sm nex-access-muted">Nessun gruppo diretto.</p> : (
                <ul className="mt-3 grid min-w-0 gap-2">
                    {groups.map(group => (
                        <li key={group._id}>
                            <FDBox radius="xl" pad="sm" border className="flex min-w-0 items-center gap-3">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg nex-access-subtle nex-access-secondary" aria-hidden="true"><MdAccountTree /></span>
                                <div className="min-w-0 flex-1">
                                    <div className="break-words text-sm font-semibold">{group.name}</div>
                                    <div className="break-all text-xs nex-access-muted">{group.key}</div>
                                </div>
                                {group.status === "DISABLED" && <StatusBadge danger>Disabilitato</StatusBadge>}
                            </FDBox>
                        </li>
                    ))}
                </ul>
            )}
        </FDBox>
    );
}

function UserHero({ profile, title, loading, selectedGroupName, onAddToSelectedGroup, onRefresh }: { profile: UserProfile | null; title: string; loading: boolean; selectedGroupName?: string | null; onAddToSelectedGroup: () => void; onRefresh: () => void }) {
    const cover = profile?.details?.immagini?.cover ? import.meta.env.VITE_API_USERS + profile.details.immagini.cover : null;
    const avatar = profile?.details?.immagini?.avatar ? import.meta.env.VITE_API_USERS + profile.details.immagini.avatar : null;
    const initials = title.split(" ").map((part) => part[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "U";

    return (
        <FDBox variant="gradient-simple" radius="2xl" border className="min-w-0 overflow-hidden">
            <div className="relative h-32 nex-fd-avatar-cover">
                {cover ? <img src={cover} alt="Cover utente" className="h-full w-full object-cover" /> : null}
                <button type="button" onClick={onRefresh} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border nex-access-surface nex-access-border nex-access-text backdrop-blur transition nex-access-hover nex-access-focus" aria-label="Ricarica profilo utente">
                    <MdRefresh />
                </button>
                <div className="absolute left-1/2 top-full grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden rounded-full border-4 nex-access-avatar-border nex-access-surface text-2xl font-black nex-access-info-text shadow-xl">
                    {avatar ? <img src={avatar} alt={title} className="h-full w-full object-cover" /> : initials}
                </div>
            </div>
            <div className="px-4 pb-4 pt-14 text-center">
                <h2 className="break-words text-lg font-semibold">{loading ? "Caricamento…" : title}</h2>
                <p className="mt-1 break-all text-xs font-medium nex-access-muted">{profile?.username ?? "Seleziona un utente"}</p>
                {profile && !loading ? <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <StatusBadge danger={Boolean(profile?.disabilitato)}>{profile?.disabilitato ? "Disabilitato" : "Attivo"}</StatusBadge>
                    <StatusBadge>{String(profile?.stato?.codice ?? "Offline")}</StatusBadge>
                </div> : null}
                {profile && !loading && selectedGroupName ? (
                    <FDButton size="small" radius="xl" color="primary" variant="outline" className="mt-4" onClick={onAddToSelectedGroup}>
                        Inserisci in {selectedGroupName}
                    </FDButton>
                ) : null}
            </div>
        </FDBox>
    );
}

function UserProfileSkeleton() {
    return (
        <div className="grid gap-3">
            <FDSkeleton shape="text" className="h-10 w-full" />
            <FDSkeleton shape="text" className="h-10 w-full" />
            <FDSkeleton shape="text" className="h-10 w-full" />
        </div>
    );
}

function UserProfileForm({ form, roles, onChange }: { form: UserFormState; roles: RoleOption[]; onChange: (next: UserFormState) => void }) {
    const roleOptions = roles.map((role) => ({ value: role.id, label: role.name }));
    const set = <K extends keyof UserFormState>(key: K, value: UserFormState[K]) => onChange({ ...form, [key]: value });

    return (
        <div className="grid gap-4">
            <div className="ab-user-form-grid grid min-w-0 gap-3">
                <FDInput variant="filled" size="sm" radius="xl" label="Nome" animatedLabel={false} value={form.nome} onChange={(e) => set("nome", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Cognome" animatedLabel={false} value={form.cognome} onChange={(e) => set("cognome", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Email / username" animatedLabel={false} type="email" value={form.username} onChange={(e) => set("username", e.target.value)} fullWidth />

                <FDSelect variant="filled" size="sm" radius="xl" label="Ruolo attivo default" animatedLabel={false} value={form.ruolo} options={roleOptions} onChange={(value) => typeof value === "number" && set("ruolo", value)} fullWidth />
                <FDSelect variant="filled" size="sm" radius="xl" label="Multi ruolo" animatedLabel={false} multiple searchable value={form.multiRuolo} options={roleOptions} onChange={(value) => Array.isArray(value) && set("multiRuolo", value.map(Number).filter(Number.isFinite))} fullWidth />
            </div>

            <div className="ab-user-form-grid grid min-w-0 gap-3">
                <ToggleCard checked={form.disabilitato} label="Utente disabilitato" description="Blocca login e operatività utente." onChange={(checked) => set("disabilitato", checked)} />
                <ToggleCard checked={form.isMEPA} label="Abilitato MEPA" description="Flag operativo per processi MEPA." onChange={(checked) => set("isMEPA", checked)} />
            </div>

            <div className="ab-user-form-grid grid min-w-0 gap-3">
                <FDInput variant="filled" size="sm" radius="xl" label="Codice agente" animatedLabel={false} value={form.agente} onChange={(e) => set("agente", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Codice buyer" animatedLabel={false} value={form.buyer} onChange={(e) => set("buyer", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Ulteriori agenti" animatedLabel={false} value={form.ulterioriAgente} onChange={(e) => set("ulterioriAgente", e.target.value)} helperText="Separati da virgola" fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Magazzino" animatedLabel={false} value={form.magazzino} onChange={(e) => set("magazzino", e.target.value)} fullWidth />
            </div>

            <div className="ab-user-form-grid grid min-w-0 gap-3">
                <FDInput variant="filled" size="sm" radius="xl" label="Cellulare" animatedLabel={false} value={form.cellulare} onChange={(e) => set("cellulare", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Interno" animatedLabel={false} value={form.interno} onChange={(e) => set("interno", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Fisso sede" animatedLabel={false} value={form.fissoSede} onChange={(e) => set("fissoSede", e.target.value)} fullWidth />
            </div>

            <div className="ab-user-form-grid grid min-w-0 gap-3">
                <FDInput variant="filled" size="sm" radius="xl" label="Sede" animatedLabel={false} value={form.sede} onChange={(e) => set("sede", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Divisione" animatedLabel={false} value={form.divisione} onChange={(e) => set("divisione", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="BU" animatedLabel={false} value={form.bu} onChange={(e) => set("bu", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Funzione" animatedLabel={false} value={form.funzione} onChange={(e) => set("funzione", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Divisione geografica" animatedLabel={false} value={form.divGeo} onChange={(e) => set("divGeo", e.target.value)} fullWidth />
            </div>

            <div className="grid gap-3">
                <FDInput variant="filled" size="sm" radius="xl" label="Avatar URL" animatedLabel={false} value={form.avatar} onChange={(e) => set("avatar", e.target.value)} fullWidth />
                <FDInput variant="filled" size="sm" radius="xl" label="Cover URL" animatedLabel={false} value={form.cover} onChange={(e) => set("cover", e.target.value)} fullWidth />
                <FDTextArea label="Biografia" value={form.biografia} rows={4} autoResize={false} onChange={(e) => set("biografia", e.target.value)} fullWidth />
            </div>
        </div>
    );
}

function ToggleCard({ checked, label, description, onChange }: { checked: boolean; label: string; description: string; onChange: (checked: boolean) => void }) {
    return (
        <FDBox pad="sm" radius="xl">
            <div>
                <div className="text-sm font-black">{label}</div>
                <p className="mt-1 text-xs font-semibold opacity-70">{description}</p>
            </div>
            <FDSwitch
                checked={checked}
                onChange={onChange}
                ariaLabel={label}
                className="mt-3"
            />
        </FDBox>

    );
}

function PreviewBucket({ title, count, children }: { title: string; count: number; children: ReactNode }) {
    return (
        <FDBox radius="2xl" pad="sm" border>
            <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold nex-access-secondary">{title}</h3>
                <span className="rounded-full nex-access-subtle px-2 py-1 text-xs font-black nex-access-secondary">{count}</span>
            </div>
            <div className="max-h-44 overflow-auto">{children}</div>
        </FDBox>
    );
}

function Chip({ children, tone }: { children: ReactNode; tone: "blue" | "green" }) {
    return (
        <span className={`mb-2 mr-2 inline-flex rounded-full px-3 py-1.5 text-xs font-black ${tone === "blue" ? "nex-access-info-soft nex-access-info-text" : "nex-access-success-soft nex-access-success-text"}`}>
            {children}
        </span>
    );
}

function StatusBadge({ children, danger }: { children: ReactNode; danger?: boolean }) {
    return (
        <span className={`rounded-full px-3 py-1 text-xs font-black ${danger ? "nex-access-danger-soft nex-access-danger-text" : "nex-access-subtle nex-access-secondary"}`}>
            {children}
        </span>
    );
}

function CodeItem({ children, danger }: { children: ReactNode; danger?: boolean }) {
    return (
        <code className={`mb-2 block break-all rounded-xl px-3 py-2 text-xs font-bold ${danger ? "nex-access-danger-soft nex-access-danger-text" : "nex-access-subtle nex-access-secondary"}`}>{children}</code>
    );
}
