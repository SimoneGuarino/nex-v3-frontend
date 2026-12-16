import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FDBox, FDButton, FDCheckbox, FDConfirmationDialog, FDInput, FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { MdAdd, MdBolt, MdFolder, MdRoute } from "react-icons/md";
import type { NavigationResource, NavigationResourceCreatePayload, NavigationResourcePatch, ResourceType, NavigationResourceIconSpec, NavigationResourceContext } from "../model/types";
import { semanticTone } from "../engine/canvas/semanticGraph";
import { isProtectedResource } from "../engine/canvas/graphInteraction";
import { NAVIGATION_ICON_CATALOG, normalizeNavigationIconSpec, renderNavigationIcon } from "../engine/icons/navigationIconCatalog";

interface Props {
    resources: NavigationResource[];
    selectedResource: NavigationResource | null;
    onSelectRelated: (id: string) => void;
    createOnly: boolean;
    busy: boolean;
    onCreateResource: (payload: NavigationResourceCreatePayload) => void;
    onUpdateResource: (resourceId: string, patch: NavigationResourcePatch) => void;
    onClearParent: (resourceId: string) => void;
    onDisableResource: (resourceId: string) => void;
}

const resourceTypes: ResourceType[] = ["GROUP", "PANEL", "ACTION", "DATA_SCOPE"];

function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

function slugify(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9.]+/g, "_")
        .replace(/^_+|_+$/g, "") || `resource_${Date.now()}`;
}

function defaultPermission(type: ResourceType, key: string): string {
    const safeKey = slugify(key);
    if (type === "GROUP") return `ui.nav_group.${safeKey}.view`;
    if (type === "PANEL") return `ui.panel.${safeKey}.view`;
    if (type === "DATA_SCOPE") return `data_scope.${safeKey}`;
    return safeKey.includes(".") ? safeKey : `action.${safeKey}`;
}

function buildRuntimeContext(resource: NavigationResource | null, fallbackType: ResourceType = "PANEL"): NavigationResourceContext {
    const context: NavigationResourceContext = resource?.context && typeof resource.context === "object" ? resource.context : {};
    const meta: any = resource?.meta && typeof resource.meta === "object" ? resource.meta : {};

    return {
        ...context,
        route: context.route ?? resource?.route ?? (fallbackType === "PANEL" ? "/legacy/" : ""),
        presentation: {
            ...(context.presentation || {}),
            icon: context.presentation?.icon ?? meta.icon ?? null,
        },
        legacy: {
            ...(context.legacy || {}),
            componentKey: context.legacy?.componentKey ?? meta.legacyRouteKey ?? resource?.key,
            routeKey: context.legacy?.routeKey ?? meta.legacyRouteKey,
        },
        hidden: context.hidden ?? meta.hidden ?? false,
        isNew: context.isNew ?? meta.isNew ?? false,
        redirect: context.redirect ?? meta.redirect ?? "",
        system: context.system ?? meta.system ?? false,
        showWhenEmpty: context.showWhenEmpty ?? meta.showWhenEmpty ?? false,
    };
}

function createDraftFrom(resource: NavigationResource | null): NavigationResourcePatch {
    return {
        appId: resource?.appId ?? "legacy",
        key: resource?.key ?? "",
        type: resource?.type ?? "PANEL",
        name: resource?.name ?? "",
        route: "",
        parentKey: resource?.parentKey ?? null,
        permission: resource?.permission ?? "",
        order: resource?.order ?? 0,
        status: resource?.status ?? "ACTIVE",
        meta: resource?.meta ?? {},
        context: buildRuntimeContext(resource, resource?.type ?? "PANEL"),
    };
}

function createEmptyDraft(type: ResourceType, resourcesCount: number, parentKey: string | null = null): NavigationResourceCreatePayload {
    return {
        appId: "legacy",
        key: "",
        type,
        name: "",
        route: "",
        parentKey,
        permission: "",
        order: resourcesCount * 10 + 10,
        status: "ACTIVE",
        meta: {},
        context: {
            route: type === "PANEL" ? "/legacy/" : "",
            hidden: false,
            isNew: false,
            system: false,
            showWhenEmpty: false,
            presentation: { icon: null },
            legacy: { componentKey: "" },
        },
    };
}

function canBeParent(resource: NavigationResource) {
    return resource.type === "GROUP" || resource.type === "PANEL";
}

function typeLabel(type: ResourceType | undefined) {
    if (type === "GROUP") return "Gruppo contenitore";
    if (type === "PANEL") return "Pannello / Route";
    if (type === "ACTION") return "Azione";
    if (type === "DATA_SCOPE") return "Data scope";
    return "Resource";
}

function mergeContext(context: NavigationResourcePatch["context"], patch: Partial<NavigationResourceContext>): NavigationResourceContext {
    return {
        ...(context || {}),
        ...patch,
        presentation: {
            ...((context || {}).presentation || {}),
            ...(patch.presentation || {}),
        },
        legacy: {
            ...((context || {}).legacy || {}),
            ...(patch.legacy || {}),
        },
    };
}

function mergeContextIcon(context: NavigationResourcePatch["context"], icon: NavigationResourceIconSpec | null): NavigationResourceContext {
    const next = mergeContext(context, { presentation: { ...((context || {}).presentation || {}) } });
    next.presentation = { ...(next.presentation || {}) };
    if (icon) next.presentation.icon = icon;
    else delete next.presentation.icon;
    return next;
}

function normalizedCreateDraft(draft: NavigationResourceCreatePayload): NavigationResourceCreatePayload {
    const key = slugify(draft.key || draft.name);
    const type = draft.type || "PANEL";
    const context = mergeContext(draft.context, {
        route: type === "PANEL" ? (draft.context?.route || "/legacy/") : (draft.context?.route || ""),
        legacy: {
            componentKey: draft.context?.legacy?.componentKey || key,
        },
    });

    return {
        ...draft,
        key,
        type,
        route: "",
        context,
        permission: draft.permission?.trim() || defaultPermission(type, key),
    };
}

export function NavigationResourceInspectorPanel({
    resources,
    selectedResource,
    onSelectRelated,
    createOnly,
    busy,
    onCreateResource,
    onUpdateResource,
    onClearParent,
    onDisableResource,
}: Props) {
    const [section, setSection] = useState<"general" | "menu" | "technical">("general");
    const [draft, setDraft] = useState<NavigationResourcePatch>(() => createDraftFrom(selectedResource));
    const [createOpen, setCreateOpen] = useState(false);
    const [confirm, setConfirm] = useState<{ kind: "detach" | "disable"; id: string; key: string; parentKey: string | null } | null>(null);
    const [createDraft, setCreateDraft] = useState<NavigationResourceCreatePayload>(() => createEmptyDraft("GROUP", resources.length));

    useEffect(() => { setSection("general"); }, [selectedResource?._id, createOnly]);
    useEffect(() => {
        setDraft(createDraftFrom(selectedResource));
    }, [selectedResource]);
    useEffect(() => { if (!createOnly) setCreateOpen(false); }, [createOnly]);

    const selectedAppId = draft.appId ?? selectedResource?.appId ?? "legacy";
    const parentOptions = useMemo(() => resources.filter((resource) => (
        resource._id !== selectedResource?._id
        && resource.appId === selectedAppId
        && canBeParent(resource)
    )), [resources, selectedAppId, selectedResource?._id]);

    const createParentOptions = useMemo(() => resources.filter((resource) => (
        resource.appId === createDraft.appId
        && canBeParent(resource)
    )), [createDraft.appId, resources]);

    const canCreate = Boolean(createDraft.name?.trim() && (createDraft.key?.trim() || createDraft.name?.trim()));
    const canSave = Boolean(selectedResource && draft.name?.trim() && draft.key?.trim());
    const canMutateRelation = Boolean(selectedResource && selectedResource.status === "ACTIVE" && !isProtectedResource(selectedResource));
    const request = (kind: "detach" | "disable") => {
        if (!selectedResource || busy || !canMutateRelation) return;
        setConfirm({ kind, id: selectedResource._id, key: selectedResource.key, parentKey: selectedResource.parentKey ?? null });
    };
    const confirmChange = () => {
        if (!confirm || busy) return;
        if (selectedResource?._id === confirm.id && selectedResource.key === confirm.key && (selectedResource.parentKey ?? null) === confirm.parentKey && canMutateRelation) {
            if (confirm.kind === "detach") onClearParent(confirm.id);
            else onDisableResource(confirm.id);
        }
        setConfirm(null);
    };

    const openCreate = (type: ResourceType) => {
        setSection("general");
        setCreateDraft(createEmptyDraft(type, resources.length, selectedResource && canBeParent(selectedResource) ? selectedResource.key : null));
        setCreateOpen(true);
    };

    return (
        <div className="ab-inspector-content">
            {createOnly && <FDBox radius="xl" border pad="sm">
                <div className="flex min-w-0 flex-col gap-3">
                    <div className="min-w-0">
                        <div className="text-xs font-semibold nex-access-muted">Crea risorsa</div>
                        <div className="mt-1 text-sm font-bold nex-access-secondary">
                            Aggiungi una risorsa al draft.
                        </div>
                    </div>
                    <div className="flex min-w-0 flex-wrap gap-2">
                        <FDButton size="small" radius="xl" variant="outline" color={createOpen && createDraft.type === "GROUP" ? "primary" : "neutral"} icon={<MdFolder />} onClick={() => openCreate("GROUP")}>
                            Gruppo
                        </FDButton>
                        <FDButton size="small" radius="xl" variant="outline" color={createOpen && createDraft.type === "PANEL" ? "primary" : "neutral"}
                        icon={<MdRoute />} onClick={() => openCreate("PANEL")}>
                            Pannello
                        </FDButton>
                        <FDButton size="small" radius="xl" variant="outline" color={createOpen && createDraft.type === "ACTION" ? "primary" : "neutral"} icon={<MdBolt />} onClick={() => openCreate("ACTION")}>
                            Azione
                        </FDButton>
                        <FDButton size="small" variant="outline" color="neutral" onClick={() => openCreate("DATA_SCOPE")}>Data scope</FDButton>
                    </div>
                </div>
            </FDBox>}

            {createOnly && createOpen ? (
                <FDBox variant="gradient-simple" radius="2xl" border pad="md" shadow="lg" className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-black">
                        <MdAdd /> Crea {typeLabel(createDraft.type)}
                    </div>
                    <InspectorTabs section={section} onChange={setSection}/>
                    <ResourceForm
                        section={section}
                        value={createDraft}
                        parentOptions={createParentOptions}
                        onChange={(patch) => setCreateDraft((current) => {
                            const next = { ...current, ...patch };
                            if ((patch.key !== undefined || patch.name !== undefined || patch.type !== undefined) && !current.permission?.trim()) {
                                const nextKey = slugify(next.key || next.name || "");
                                if (nextKey) next.permission = defaultPermission(next.type || "PANEL", nextKey);
                            }
                            return next;
                        })}
                    />
                    {section === "menu" && <MenuDraftPreview draft={createDraft} resources={resources} currentId="preview"/>}
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                        <FDButton size="small" radius="xl" variant="ghost" onClick={() => setCreateOpen(false)}>Annulla</FDButton>
                        <FDButton
                            size="small"
                            radius="xl"
                            color="primary"
                            variant="solid"
                            disabled={busy || !canCreate}
                            onClick={() => {
                                onCreateResource(normalizedCreateDraft(createDraft));
                                setCreateOpen(false);
                                setCreateDraft(createEmptyDraft("GROUP", resources.length + 1));
                            }}
                        >
                            Crea
                        </FDButton>
                    </div>
                </FDBox>
            ) : null}

            {!createOnly && (
                selectedResource ? (
                    <div className="grid min-w-0 gap-3">
                        <FDBox variant="gradient-simple" radius="2xl" border pad="md" className="min-w-0">
                            <div className="flex items-start gap-3">
                                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ab-semantic-icon text-lg" data-tone={semanticTone(selectedResource.type)}>
                                    {renderNavigationIcon(selectedResource.context?.presentation?.icon ?? draft.context?.presentation?.icon ?? null) || (selectedResource.type === "GROUP" ? <MdFolder /> : selectedResource.type === "ACTION" ? <MdBolt /> : <MdRoute />)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full px-2 py-1 text-[0.65rem] font-black uppercase tracking-[0.12em] nex-access-subtle nex-access-secondary">{typeLabel(selectedResource.type)}</span>
                                        <span className={`rounded-full px-2 py-1 text-[0.65rem] font-black uppercase tracking-[0.12em] ${selectedResource.status === "ACTIVE" ? "nex-access-success-soft nex-access-success-text" : "nex-access-subtle nex-access-muted"}`}>{selectedResource.status}</span>
                                    </div>
                                    <div className="mt-2 break-words text-lg font-semibold leading-6">{selectedResource.name}</div>
                                    <div className="mt-1 break-all text-xs font-bold nex-access-muted">{selectedResource.appId} · {selectedResource.key}</div>
                                    <div className="mt-2 break-all text-xs font-medium nex-access-secondary">{draft.context?.route || "Nessuna route runtime configurata"}</div>
                                </div>
                            </div>
                        </FDBox>
                        <InspectorTabs section={section} onChange={setSection}/>
                        <ResourceForm section={section} value={draft} parentOptions={parentOptions} onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))} />
                        {section === "general" && <FDBox radius="xl" border pad="sm">
                            <div className="text-sm font-semibold">Risorse collegate</div>
                            {resources.filter(r => r.appId === selectedResource.appId && (r.key === selectedResource.parentKey || r.parentKey === selectedResource.key)).map(r => <FDButton key={r._id} asMotion={false} color="neutral" size="small" variant="ghost" onClick={() => onSelectRelated(r._id)}>{r.name} · {typeLabel(r.type)}</FDButton>)}
                            {!resources.some(r => r.appId === selectedResource.appId && (r.key === selectedResource.parentKey || r.parentKey === selectedResource.key)) && <p className="text-xs nex-access-muted">Nessun collegamento diretto.</p>}
                        </FDBox>}
                        {section === "menu" && <MenuDraftPreview draft={draft} resources={resources} currentId={selectedResource._id}/>}
                        <FDBox radius="2xl" border pad="sm" className="min-w-0">
                            <div className="flex flex-wrap justify-end gap-2">
                                {selectedResource.parentKey ? (
                                    <FDButton size="small" radius="xl" variant="ghost" disabled={busy || !canMutateRelation} onClick={() => request("detach")}>
                                        Rimuovi parent
                                    </FDButton>
                                ) : null}
                                <FDButton size="small" radius="xl" variant="ghost" disabled={busy || !canMutateRelation} onClick={() => request("disable")}>
                                    Disabilita
                                </FDButton>
                                <FDButton
                                    size="small"
                                    radius="xl"
                                    color="primary"
                                    variant="solid"
                                    disabled={busy || !canSave}
                                    onClick={() => onUpdateResource(selectedResource._id, draft)}
                                >
                                    Salva draft
                                </FDButton>
                            </div>
                        </FDBox>
                    </div>
                ) : (
                    <FDBox radius="2xl" border pad="lg" className="grid min-h-[220px] place-items-center text-center text-sm font-semibold nex-access-muted">
                        Seleziona un nodo route dal canvas o dalla lista.
                    </FDBox>
                )
            )}
            <FDConfirmationDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={confirmChange} confirmDisabled={busy} tone="warning"
                title={confirm?.kind === "detach" ? "Scollega risorsa" : "Disabilita risorsa"} confirmText="Aggiungi al draft"
                description={`${selectedResource?.name ?? "Risorsa"}: la modifica sarà applicata soltanto alla pubblicazione. Nessuna risorsa o grant verrà eliminato.`}/>
        </div>
    );
}

function ResourceForm({ value, parentOptions, onChange, section }: { section: InspectorSection; value: NavigationResourcePatch; parentOptions: NavigationResource[]; onChange: (patch: NavigationResourcePatch) => void }) {
    const typeOptions: FDSelectOption<ResourceType>[] = resourceTypes.map((type) => ({ value: type, label: typeLabel(type) }));
    const statusOptions: FDSelectOption<"ACTIVE" | "DISABLED">[] = [
        { value: "ACTIVE", label: "ACTIVE" },
        { value: "DISABLED", label: "DISABLED" },
    ];
    const parentSelectOptions: FDSelectOption<string>[] = [
        { value: "", label: "Nessun parent" },
        ...parentOptions.map((resource) => ({
            value: resource.key,
            label: `${typeLabel(resource.type)} · ${resource.name} · ${resource.key}`,
        })),
    ];

    return (
        <div className="grid min-w-0 gap-3">
            {section === "general" && <FormSection title="Identità e gerarchia" description="Destinazione e posizione della risorsa nel grafo.">
                <div className="grid min-w-0 gap-3">
                    <FDInput
                        label="Nome"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.name ?? ""}
                        onChange={(event) => onChange({ name: event.target.value })}
                    />
                    <FDSelect
                        label="Tipo"
                        animatedLabel={false}
                        options={typeOptions}
                        value={value.type ?? "PANEL"}
                        onChange={(next) => onChange({ type: (next as ResourceType | null) ?? "PANEL" })}
                        size="sm"
                        radius="xl"
                        fullWidth
                    />
                    <FDInput
                        label="App"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.appId ?? "legacy"}
                        onChange={(event) => onChange({ appId: event.target.value })}
                    />
                    <FDSelect
                        label="Parent"
                        animatedLabel={false}
                        options={parentSelectOptions}
                        value={value.parentKey ?? ""}
                        onChange={(next) => onChange({ parentKey: typeof next === "string" && next ? next : null })}
                        size="sm"
                        radius="xl"
                        fullWidth
                        searchable
                    />
                    <FDInput
                        label="Runtime route"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.context?.route ?? ""}
                        onChange={(event) => onChange({ context: mergeContext(value.context, { route: event.target.value }) })}
                        placeholder={value.type === "GROUP" ? "Vuoto per gruppi contenitore" : "/legacy/..."}
                    />
                    <FDSelect
                        label="Stato"
                        animatedLabel={false}
                        options={statusOptions}
                        value={value.status ?? "ACTIVE"}
                        onChange={(next) => onChange({ status: (next as "ACTIVE" | "DISABLED" | null) ?? "ACTIVE" })}
                        size="sm"
                        radius="xl"
                        fullWidth
                    />
                </div>
            </FormSection>}
            {section === "menu" && <>
                <FormSection title="Presentazione menu" description="Ordine, visibilità e badge.">
                    <div className="grid gap-3">
                    <FDInput
                        label="Ordine"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        type="number"
                        fullWidth
                        value={String(value.order ?? 0)}
                        onChange={(event) => onChange({ order: Number(event.target.value) })}
                    />
                    <BooleanOption
                        label="Nascosto dalla side-nav"
                        description="La risorsa resta disponibile ma non compare nel menu principale."
                        checked={value.context?.hidden === true}
                        onChange={(checked) => onChange({ context: mergeContext(value.context, { hidden: checked }) })}
                    />
                    <BooleanOption
                        label="Badge Nuovo"
                        description="Evidenzia la risorsa come novità."
                        checked={value.context?.isNew === true}
                        onChange={(checked) => onChange({ context: mergeContext(value.context, { isNew: checked }) })}
                    />
                    <BooleanOption
                        label="Mostra anche se vuoto"
                        description="Mantiene visibile il nodo anche senza contenuti figli."
                        checked={value.context?.showWhenEmpty === true}
                        onChange={(checked) => onChange({ context: mergeContext(value.context, { showWhenEmpty: checked }) })}
                    />
                    </div>
                </FormSection>
                <FormSection title="Icona" description="Icona assegnata alla risorsa.">
                    <IconPicker value={value.context?.presentation?.icon ?? null} onChange={(icon) => onChange({ context: mergeContextIcon(value.context, icon) })}/>
                </FormSection>
            </>}
            {section === "technical" && <FormSection title="Contratto tecnico" description="Identificativi, capability e runtime.">
                <div className="grid min-w-0 gap-3">
                    <FDInput
                        label="Key"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.key ?? ""}
                        onChange={(event) => onChange({ key: event.target.value })}
                    />
                    <FDInput
                        label="Permission"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.permission ?? ""}
                        onChange={(event) => onChange({ permission: event.target.value })}
                    />
                    <FDInput
                        label="Component key"
                        animatedLabel={false}
                        variant="filled"
                        radius="xl"
                        size="sm"
                        fullWidth
                        value={value.context?.legacy?.componentKey ?? ""}
                        onChange={(event) => onChange({ context: mergeContext(value.context, { legacy: { componentKey: event.target.value } }) })}
                        placeholder="Es. quotazioni"
                    />
                    <FDInput
                            label="Redirect"
                            animatedLabel={false}
                            variant="filled"
                            radius="xl"
                            size="sm"
                            fullWidth
                            value={value.context?.redirect ?? ""}
                            onChange={(event) => onChange({ context: mergeContext(value.context, { redirect: event.target.value }) })}
                            placeholder="https://... oppure vuoto"
                        />
                    <BooleanOption
                        label="Route di sistema"
                        description="Segna la risorsa come parte della navigazione di sistema."
                        checked={value.context?.system === true}
                        onChange={(checked) => onChange({ context: mergeContext(value.context, { system: checked }) })}
                    />
                </div>
            </FormSection>}
        </div>
    );
}

type InspectorSection = "general" | "menu" | "technical";
function InspectorTabs({ section, onChange }: { section: InspectorSection; onChange: (section: InspectorSection) => void }) {
    const sections: { id: InspectorSection; name: string }[] = [{ id: "general", name: "Generale" }, { id: "menu", name: "Menu" }, { id: "technical", name: "Tecnico" }];
    return <div className="ab-inspector-tabs" role="group" aria-label="Sezioni della risorsa">
        {sections.map(item => <FDButton key={item.id} asMotion={false} size="small" color={item.id === section ? "primary" : "neutral"} variant={item.id === section ? "soft" : "ghost"} aria-pressed={item.id === section} onClick={() => onChange(item.id)}>{item.name}</FDButton>)}
    </div>;
}

function MenuDraftPreview({ draft, resources, currentId }: { draft: NavigationResourcePatch; resources: NavigationResource[]; currentId: string }) {
    const parent = resources.find(r => r.appId === draft.appId && r.key === draft.parentKey);
    const siblings = resources.filter(r => r._id !== currentId && r.appId === draft.appId && (r.parentKey ?? null) === (draft.parentKey ?? null) && r.status === "ACTIVE" && (r.type === "PANEL" || r.type === "GROUP") && !(r.context?.hidden ?? r.meta?.hidden));
    const visible = (draft.type === "PANEL" || draft.type === "GROUP") && draft.status === "ACTIVE" && !draft.context?.hidden;
    const rows = [...siblings.map(r => ({ id: r._id, name: r.name, order: r.order ?? 0, icon: r.context?.presentation?.icon ?? r.meta?.icon, isNew: r.context?.isNew ?? r.meta?.isNew })), ...(visible ? [{ id: currentId, name: draft.name || "Nuova risorsa", order: draft.order ?? 0, icon: draft.context?.presentation?.icon, isNew: draft.context?.isNew }] : [])].sort((a,b) => a.order - b.order || a.name.localeCompare(b.name));
    return <FDBox radius="xl" border pad="sm" className="min-w-0">
        <h3 className="text-sm font-semibold">Anteprima menu</h3>
        <p className="text-xs nex-access-muted">Proiezione locale del draft, non una verifica dei permessi o del runtime Shell.</p>
        <div className="ab-menu-preview">
            {parent && <div className="text-xs font-semibold nex-access-muted">{parent.name}</div>}
            {rows.map(row => <div key={row.id} className="ab-menu-preview-row" data-current={row.id === currentId}>
                <span>{renderNavigationIcon(row.icon) || <MdRoute/>}</span><span className="min-w-0 flex-1 truncate">{row.name}</span>
                {row.isNew && <span className="nex-access-info-text text-xs">Nuovo</span>}
            </div>)}
        </div>
        {!visible && <p className="text-xs nex-access-muted">La risorsa non compare come voce del menu.</p>}
    </FDBox>;
}

function IconPicker({ value, onChange }: { value: unknown; onChange: (icon: NavigationResourceIconSpec | null) => void }) {
    const [query, setQuery] = useState("");
    const selected = normalizeNavigationIconSpec(value);
    const selectedKey = selected ? `${selected.pack}:${selected.name}` : "";
    const normalizedQuery = query.trim().toLowerCase();

    const options = useMemo(() => {
        return NAVIGATION_ICON_CATALOG
            .filter((icon) => {
                if (!normalizedQuery) return true;
                return `${icon.pack} ${icon.name} ${icon.label} ${icon.keywords.join(" ")}`.toLowerCase().includes(normalizedQuery);
            })
            .slice(0, 72);
    }, [normalizedQuery]);

    return (
        <div className="grid min-w-0 gap-3">
            <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0 text-xs font-semibold nex-access-muted">
                    Cerca e assegna l'icona della risorsa mantenendo coerenza con il catalogo condiviso.
                </div>
                {selected ? (
                    <button
                        type="button"
                        className="rounded-xl px-2 py-1 text-xs font-black nex-access-danger-text nex-access-danger-hover nex-access-focus"
                        onClick={() => onChange(null)}
                    >
                        Rimuovi
                    </button>
                ) : null}
            </div>
            <FDInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cerca icona react-icons..."
                variant="filled"
                radius="xl"
                size="sm"
                fullWidth
            />
            <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-auto pr-1">
                {options.map((icon) => {
                    const key = `${icon.pack}:${icon.name}`;
                    const active = key === selectedKey;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onChange({ pack: icon.pack, name: icon.name })}
                            className={cx(
                                "flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-bold transition nex-access-focus",
                                active
                                    ? "nex-access-active"
                                    : "nex-access-border nex-access-surface nex-access-hover",
                            )}
                        >
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl nex-access-subtle text-lg">
                                {renderNavigationIcon({ pack: icon.pack, name: icon.name })}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate">{icon.label}</span>
                                <span className="block truncate text-[0.63rem] uppercase tracking-[0.12em] nex-access-muted">{key}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function BooleanOption({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <FDCheckbox
            checked={checked}
            onChange={onChange}
            className="rounded-2xl"
            label={(
                <div className="min-w-0">
                    <div className="text-sm font-semibold nex-access-secondary">{label}</div>
                    <div className="mt-1 text-xs font-medium leading-5 nex-access-muted">{description}</div>
                </div>
            )}
        />
    );
}

function FormSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <FDBox radius="2xl" border pad="md" className="min-w-0">
            <div className="mb-3 min-w-0">
                <div className="text-sm font-semibold nex-access-secondary">{title}</div>
                <div className="mt-1 text-xs font-medium leading-5 nex-access-muted">{description}</div>
            </div>
            {children}
        </FDBox>
    );
}
