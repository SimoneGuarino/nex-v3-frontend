import { MdAccountTree, MdLock } from "react-icons/md";
import { IdentityAvatar } from "./IdentityAvatar";
import type { buildIdentityGraph } from "../engine/identityGraph";
import type { SemanticZoom } from "../engine/canvas/semanticGraph";
import type { IdentityPresence } from "../engine/identityPresence";
import type { UserSummary } from "../model/types";

export const identityPresenceLabels = { online: "Online", offline: "Offline", unknown: "Presenza non disponibile", disabled: "Disabilitato" };
export function identityName(user: UserSummary) {
    return [user.nome, user.cognome].filter(Boolean).join(" ") || user.username;
}

export function IdentityGraphWorld({ graph, user, presence, tier, selected, busy, onOpenUser, onOpenGroup }: {
    graph: ReturnType<typeof buildIdentityGraph>;
    user: UserSummary;
    presence: IdentityPresence;
    tier: SemanticZoom;
    selected: ReadonlySet<string>;
    busy: boolean;
    onOpenUser: (user: UserSummary) => void;
    onOpenGroup: (id: string, user: UserSummary) => void;
}) {
    const routes = new Map(graph.routes.map(route => [route.id, route.d]));
    return <>
        <svg className="ab-identity-graph-links" aria-hidden="true">
            {graph.links.map(link => <path key={link.id} data-relation={link.kind} data-invalid={link.invalid}
                data-focused={selected.has(link.from) || selected.has(link.to)}
                d={routes.get(link.id)} />)}
        </svg>
        {graph.nodes.map(node => {
            const group = node.group;
            return <button key={node.id} type="button" className="ab-identity-node ab-identity-graph-node nex-access-focus"
                data-tone={group ? "group" : presence} data-presence={group ? undefined : presence}
                data-tier={tier} data-selected={selected.has(node.id)} data-direct={node.direct}
                data-disabled={group?.status === "DISABLED"}
                style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                disabled={busy} onClick={() => group ? onOpenGroup(group._id, user) : onOpenUser(user)}
                aria-label={group ? `Proprietà ${group.name} · ${node.direct ? "Gruppo diretto" : "Gruppo antenato"}` : `Profilo ${identityName(user)}`}>
                {group ? <>
                    <span className="ab-directory-avatar ab-semantic-icon ab-identity-group-icon"><MdAccountTree/></span>
                    <span className="ab-identity-copy">
                        <strong title={group.name}>{group.name}</strong>
                        <small className="ab-identity-detail">{group.key}</small>
                        <small className="ab-semantic-text">{node.direct ? "Gruppo diretto" : "Gruppo antenato"}</small>
                        <small>{group.status === "DISABLED" ? "Disabilitato" : "Attivo"}</small>
                    </span>
                    {group.systemProtected && <MdLock className="ab-identity-graph-lock" aria-label="Gruppo protetto"/>}
                </> : <>
                    <IdentityAvatar user={user} presenceLabel={identityPresenceLabels[presence]}/>
                    <span className="ab-identity-copy">
                        <strong title={identityName(user)}>{identityName(user)}</strong>
                        <small className="ab-identity-detail">{user.username}</small>
                        <small>{identityPresenceLabels[presence]}</small>
                        <small>{graph.directCount} gruppi diretti</small>
                    </span>
                </>}
            </button>;
        })}
    </>;
}
