import React from 'react';
import { useNavigationPassage } from '../../useNavigationPassage';
import { UserContext } from "context/UserContext";
import { IoDiamondSharp } from "react-icons/io5";
const DiamondIcon = IoDiamondSharp as React.FC<{ size?: number }>;
export const UserMultiRoles = ({ compact }: {compact: boolean}) => {
    const [userContext] = React.useContext<any>(UserContext);
    const groupContexts = Array.isArray(userContext?.details?.authz?.groupContexts) ? userContext.details.authz.groupContexts : [];
    const activeGroupId = userContext?.details?.authz?.activeGroupId ?? null;
    const projected = userContext?.details?.authz?.activeGroup;
    const activeGroup = activeGroupId ? (groupContexts.find((group: any) => group?._id === activeGroupId) ?? (projected?._id === activeGroupId ? projected : null)) : null;
    const label = activeGroup?.name || activeGroup?.key || 'Nessun team';
    const passage = useNavigationPassage(typeof activeGroupId === 'string' && activeGroup ? activeGroupId : null);
    return <div className="nex-adaptive-team" translate="no" title={`Team operativo attivo: ${label}`}>
        <span className="nex-adaptive-team-icon"><DiamondIcon size={18}/></span>
        {!compact && <span key={passage ?? 'team'} className={`nex-adaptive-team-text${passage ? ' is-changing' : ''}`}><small>Team operativo</small><strong>{label}</strong></span>}
    </div>;
};
