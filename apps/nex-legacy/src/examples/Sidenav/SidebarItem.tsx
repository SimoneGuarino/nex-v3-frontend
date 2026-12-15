import React, { createElement } from "react";
import Icon from "@mui/material/Icon";
import { Link } from "react-router-dom";
import { MdOutlineFiberNew } from "react-icons/md";
const NewIcon = MdOutlineFiberNew as React.FC<{ size?: number }>;
export const NavigationIcon = ({ icon }: {icon?: React.ReactNode | string}) => <span className="nex-adaptive-icon" aria-hidden="true">{typeof icon === 'string' ? <Icon>{icon}</Icon> : React.isValidElement(icon) ? icon : icon ? createElement(icon as React.ElementType) : <Icon>chevron_right</Icon>}</span>;
export default function SidebarItem({ node, active, compact, favorite, passageKey, onFavorite, onNavigate }: {node: RouteElement; active: boolean; compact: boolean; favorite?: boolean; passageKey?: string; onFavorite?: () => void; onNavigate: () => void}) {
    const content = <><NavigationIcon icon={node.icon}/><span className="nex-adaptive-label">{node.name}</span>{node.isNew && <span className="nex-adaptive-new" title="Novità"><NewIcon size={20}/></span>}{active && passageKey && <span key={passageKey} className="nex-adaptive-passage" aria-hidden="true"/>}</>;
    const cls = `nex-adaptive-link${active ? ' is-active' : ''}`;
    return <div className={`nex-adaptive-row${compact ? ' is-compact' : ''}`}>
        {node.redirect ? <a href={node.redirect} className={cls} title={node.name} aria-label={node.name} aria-current={active ? 'page' : undefined} onClick={onNavigate}>{content}</a> : node.route ? <Link to={node.route} className={cls} title={node.name} aria-label={node.name} aria-current={active ? 'page' : undefined} onClick={onNavigate}>{content}</Link> : <span className={cls}>{content}</span>}
        {onFavorite && !compact && <button type="button" className="nex-adaptive-star" aria-label={`${favorite ? 'Rimuovi dai' : 'Aggiungi ai'} preferiti: ${node.name}`} aria-pressed={!!favorite} onClick={onFavorite}>{favorite ? '★' : '☆'}</button>}
    </div>;
}
