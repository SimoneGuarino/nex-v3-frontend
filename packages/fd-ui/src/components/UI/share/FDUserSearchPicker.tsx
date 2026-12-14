import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { directoryId, mergeDirectoryPage, type DirectoryFetch, type DirectoryUser } from './userSearchPage';

export type FDUserSearchPickerProps<T extends DirectoryUser> = {
    /** Must change when actor, tenant, group or authorization session changes. */
    scopeKey: string;
    fetchUsers: DirectoryFetch<T>;
    selectedIds: readonly string[];
    onToggle: (user: T) => void;
    excludedIds?: readonly string[];
    placeholder?: string;
    minQueryLength?: number;
    maxHeight?: number;
    disabled?: boolean;
    /** Opt-in to the production sharing workflow; other consumers keep explicit search. */
    autoSearch?: boolean;
    /** Window and paginate the sharing directory; explicit picker stays unchanged. */
    windowed?: boolean;
    onLoadingChange?: (loading: boolean) => void;
    renderAvatar?: (user: T) => React.ReactNode;
};

/** Controlled selection and injected transport. Automatic search is opt-in. */
export default function FDUserSearchPicker<T extends DirectoryUser>(props: FDUserSearchPickerProps<T>) {
    if (!props.scopeKey) return null;
    return <ScopedPicker key={props.scopeKey} {...props} />;
}
function ScopedPicker<T extends DirectoryUser>({fetchUsers, selectedIds, onToggle, excludedIds = [], placeholder = 'Cerca persone', minQueryLength = 2, maxHeight = 360, disabled = false, autoSearch = false, windowed = false, onLoadingChange, renderAvatar}: FDUserSearchPickerProps<T>) {
    const [query, setQuery] = useState('');
    const [applied, setApplied] = useState<string | null>(null);
    const [items, setItems] = useState<T[]>([]);
    const [page, setPage] = useState(0);
    const committedPage = useRef(0);
    const [more, setMore] = useState(false);
    const [loading, setLoading] = useState(false);
    const [scrollTop, setScrollTop] = useState(0);
    const listRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState('');
    const active = useRef<AbortController | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const clearTimer = () => { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; };
    const cancel = () => { clearTimer(); active.current?.abort(); active.current = null; };
    useLayoutEffect(() => () => cancel(), []);
    useLayoutEffect(() => { if (disabled) { cancel(); setItems([]); setMore(false); setApplied(null); committedPage.current = 0; setPage(0); setLoading(false); setError(''); } }, [disabled]);
    const term = query.trim();
    const valid = term.length >= Math.max(0, minQueryLength) && term.length <= 120;
    const resetScroll = () => { setScrollTop(0); if (listRef.current) listRef.current.scrollTop = 0; };
    const reset = (value: string) => { cancel(); resetScroll(); setQuery(value); setApplied(null); setItems([]); setMore(false); committedPage.current = 0; setPage(0); setError(''); setLoading(false); };
    const load = async (append: boolean) => {
        clearTimer();
        if (disabled || active.current || !valid || (append && (!more || term !== applied || page !== committedPage.current || page >= 99))) return;
        const ctrl = new AbortController(); active.current = ctrl;
        const nextPage = append ? page + 1 : 0;
        if (!append) { resetScroll(); committedPage.current = 0; setPage(0); setItems([]); setMore(false); setApplied(term); }
        setLoading(true); setError('');
        try {
            const result = await fetchUsers(term, nextPage, ctrl);
            if (ctrl.signal.aborted || active.current !== ctrl) return;
            const merged = mergeDirectoryPage(append ? items : [], result);
            committedPage.current = nextPage; setItems(merged.users); setMore(merged.hasMore && nextPage < 99); setPage(nextPage);
        } catch {
            if (active.current === ctrl && !ctrl.signal.aborted) { setMore(false); setError('Impossibile caricare gli utenti. Ripetere la ricerca.'); }
        } finally {
            if (active.current === ctrl) { active.current = null; setLoading(false); }
        }
    };
    const loadRef = useRef(load);
    useLayoutEffect(() => { loadRef.current = load; });
    useLayoutEffect(() => { onLoadingChange?.(loading); }, [loading, onLoadingChange]);
    useEffect(() => {
        if (!autoSearch || disabled || !valid) return;
        timer.current = setTimeout(() => { timer.current = null; void loadRef.current(false); }, 300);
        return clearTimer;
    }, [autoSearch, disabled, valid, query]);
    const excluded = new Set(excludedIds.map(directoryId));
    const selected = new Set(selectedIds.map(directoryId));
    const visible = items.filter(u => !excluded.has(directoryId(u._id)));
    const rowHeight = 56;
    const start = windowed ? Math.min(visible.length, Math.max(0, Math.floor(scrollTop / rowHeight) - 8)) : 0;
    const end = windowed ? Math.min(visible.length, Math.ceil((scrollTop + maxHeight) / rowHeight) + 8) : visible.length;
    return <section className="min-w-0" aria-label="Ricerca utenti" onKeyDown={event => { if (event.key === 'Enter') event.stopPropagation(); }}>
        <div className="flex gap-2">
            <input aria-label={placeholder} placeholder={placeholder} value={query} maxLength={120} disabled={disabled} onChange={event => reset(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); void load(false); } }} className="min-w-0 flex-1 rounded border p-2 nex-fd-field" />
            <button type="button" className="nex-fd-overlay-item nex-fd-overlay-action" disabled={disabled || loading || !valid} onClick={() => void load(false)}>Cerca</button>
        </div>
        {loading && <p role="status">Ricerca in corso…</p>}
        {error && <p role="alert" className="nex-fd-field-message-error">{error}</p>}
        {!disabled && term === applied && <div ref={listRef} role="group" aria-label="Risultati ricerca persone"
            className="mt-3 rounded-lg border nex-fd-overlay-divider"
            style={{maxHeight, height: windowed ? maxHeight : undefined, overflowY:'auto'}}
            onScroll={windowed ? event => { const el=event.currentTarget; setScrollTop(el.scrollTop); if (el.scrollTop + el.clientHeight + 120 >= el.scrollHeight) void load(true); } : undefined}>
            {windowed && <div aria-hidden="true" style={{height:start*rowHeight}}/>}
            {visible.slice(start,end).map(user => <button key={directoryId(user._id)!} type="button" aria-pressed={selected.has(directoryId(user._id))} disabled={loading} className="flex w-full items-center gap-2 p-2 text-left nex-fd-overlay-item" style={windowed ? {height:rowHeight} : undefined} onClick={() => { if (!disabled && !active.current && term === applied && !excluded.has(directoryId(user._id))) onToggle(user); }}>
                {renderAvatar?.(user)} <span className="min-w-0 truncate">{user.nome} {user.cognome}{user.username ? ` (${user.username})` : ''}</span>
            </button>)}
            {windowed && <div aria-hidden="true" style={{height:Math.max(0,visible.length-end)*rowHeight}}/>}
            {!loading && !error && !visible.length && applied !== null && <p>Nessun risultato.</p>}
        </div>}
        {!disabled && more && term === applied && <button type="button" className="nex-fd-overlay-item nex-fd-overlay-action" disabled={loading} onClick={() => void load(true)}>Carica altri utenti</button>}
    </section>;
}
