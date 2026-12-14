import React, { memo, useCallback } from 'react';
import type { DocumentItemMapped } from '../types';
import { MdPictureAsPdf, MdStarBorder, MdStar } from 'react-icons/md';
import { FDIconButton } from '@nex/fd-ui';

const MdPictureAsPdfIcon = MdPictureAsPdf as React.FC<{ size?: number; className?: string }>;
const MdStarBorderIcon = MdStarBorder as React.FC<{ size?: number; className?: string }>;
const MdStarIcon = MdStar as React.FC<{ size?: number; className?: string }>;

type Props = {
    item: DocumentItemMapped;
    selected: boolean;
    onSelect: (multi: boolean) => void;
    onToggleFavorite: () => void;
};

const DocumentRow: React.FC<Props> = ({ item, selected, onSelect, onToggleFavorite }) => {
    const handleClick = useCallback((e: React.MouseEvent) => onSelect(e.ctrlKey || e.metaKey), [onSelect]);

    const dateLabel = item?.date ? new Date(item.date as any).toLocaleDateString('it-IT') : 'N/A';

    return (
        <div
            className={`min-h-[64px] w-full px-3 py-2 rounded-xl flex items-center gap-3 cursor-pointer
        dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm
        ${selected ? 'ring-2 nex-op-doc-selected' : 'nex-op-doc-hover'}`}
            onClick={handleClick}
            role="row"
        >
            <div className="w-8 h-8 rounded-lg nex-op-doc-avatar flex items-center justify-center shrink-0">
                <MdPictureAsPdfIcon className="w-5 h-5 nex-op-secondary" />
            </div>

            <div className="flex-1 min-w-0">
                <div
                    className="text-sm font-medium truncate"
                    data-tooltip-id='general-documents-tooltip'
                    data-tooltip-content={`${item.type ?? ''} - ${item.ragione_sociale ?? ''} – ${item.numdoc ?? ''}`}
                >
                    {item.type} - {item.ragione_sociale} – {item.numdoc}
                </div>

                <div className="text-xs nex-op-muted truncate">
                    {item.company} • CC {item.codice_cliente}
                </div>
            </div>

            <div className="flex items-center gap-2">
                {(item.sharedWith ?? []).slice(0, 3).map(u => (
                    <span key={u.id} className="inline-flex items-center justify-center w-6 h-6 rounded-full nex-op-doc-avatar text-[10px]">
                        {u.initials}
                    </span>
                ))}

                <FDIconButton
                    ariaLabel="favorite"
                    variant="general"
                    size="small"
                    onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
                    icon={item.favorite ? <MdStarIcon className="w-4 h-4 nex-op-warning" /> : <MdStarBorderIcon className="w-4 h-4" />}
                />

                <div className="text-xs nex-op-muted w-24 text-right">{dateLabel}</div>
            </div>
        </div>
    );
};

export default memo(DocumentRow);