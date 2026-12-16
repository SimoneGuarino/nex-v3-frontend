import { useMemo, useState } from "react";
import { FDButton, FDIconButton, FDInput } from "@nex/fd-ui";
import { MdAdd, MdArticle, MdBolt, MdChevronRight, MdExpandMore, MdFolder, MdDataObject, MdSearch } from "react-icons/md";
import type { NavigationResource } from "../model/types";
import { resourceTree } from "../engine/canvas/graphInteraction";
import { renderNavigationIcon } from "../engine/icons/navigationIconCatalog";

export function NavigationResourceExplorer({ resources, selectedIds, onSelect, onCreate }: {
    resources: NavigationResource[]; selectedIds: string[]; onSelect: (id: string) => void; onCreate: () => void;
}) {
    const [query, setQuery] = useState("");
    const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
    const rows = useMemo(() => resourceTree(resources, collapsed, query), [resources, collapsed, query]);
    return <div className="ab-resource-explorer">
        <FDButton asMotion={false} size="small" variant="soft" color="primary" icon={<MdAdd />} onClick={onCreate}>Nuova risorsa</FDButton>
        <FDInput aria-label="Cerca risorsa" variant="filled" color="neutral" size="sm" fullWidth leftIcon={<MdSearch />} className="ab-graph-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Nome, key, permission…" />
        <div className="ab-graph-count">{rows.length} / {resources.length} risorse</div>
        <div className="ab-resource-tree" aria-label="Gerarchia risorse">
            {rows.map(({ resource: r, depth, hasChildren }) => <div key={r._id} className="ab-tree-row" style={{ paddingInlineStart: Math.min(depth, 8) * 12 }}>
                {hasChildren ? <FDIconButton asMotion={false} variant="text" style={{ width: 26, height: 28 }} ariaLabel={`${collapsed.has(r._id) ? "Espandi" : "Comprimi"} ${r.name}`} aria-expanded={query.trim() ? true : !collapsed.has(r._id)} disabled={!!query.trim()} icon={collapsed.has(r._id) && !query.trim() ? <MdChevronRight/> : <MdExpandMore/>} onClick={() => setCollapsed(old => { const next = new Set(old); if (next.has(r._id)) next.delete(r._id); else next.add(r._id); return next; })}/> : <span className="ab-tree-spacer"/>}
                <button type="button" className="ab-tree-resource" aria-pressed={selectedIds.includes(r._id)} onClick={() => onSelect(r._id)} title={`${r.appId} · ${r.key} · ${r.status}`}>
                    <span className="ab-tree-icon">{renderNavigationIcon(r.context?.presentation?.icon ?? r.meta?.icon) ?? (r.type === "GROUP" ? <MdFolder/> : r.type === "ACTION" ? <MdBolt/> : r.type === "DATA_SCOPE" ? <MdDataObject/> : <MdArticle/>)}</span>
                    <span className="ab-tree-name">{r.name}<small>{r.appId} · {r.type === "GROUP" ? "Gruppo" : r.type === "PANEL" ? "Pannello" : r.type === "ACTION" ? "Azione" : "Data scope"}{r.status === "DISABLED" ? " · Disabilitata" : ""}</small></span>
                </button>
            </div>)}
            {!rows.length && <div className="ab-graph-count">Nessuna risorsa trovata</div>}
        </div>
    </div>;
}
