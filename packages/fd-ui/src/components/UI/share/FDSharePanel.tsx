import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React, { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import FDBox from "../box/FDBox";
import FDBackdrop from "../box/FDBackdrop";
import FDIconButton from "../buttons/FDIconButton";
import FDButton from "../buttons/FDButton";
import { MdClose, MdFilePresent } from "react-icons/md";
import RichTextEditor from "../input/RichTextEditor";
import { UserAvatar } from "./userInfo";
import FDUserSearchPicker from './FDUserSearchPicker';
import { toggleShareTarget, canSubmitShare } from './shareSelection';

const MdCloseIcon = MdClose as React.FC<{ size?: number; className?: string }>;
const MdFilePresentIcon = MdFilePresent as React.FC<{ size?: number; className?: string }>;

/** Tipi base */
export type Company = "FOCELDA" | "IOT";
export type ShareDoc = { fileName: string; company: Company; displayName?: string };
export type ShareTarget = {
    _id: string;
    idBlock?: null | string;
    username: string;
    nome: string;
    cognome: string;
    email: string;
    stato: {
        codice: "Online" | "Offline" | "Assente"
    },
    biografia?: string;
    immagini?: {
        avatar?: string;
        cover?: string;
    };
};

export type ShareResult = {
    targets: ShareTarget[];
    message?: string;
    attachments: ShareDoc[]; // resource-based attachments
};

export type FetchUsersFn = (q: string, page: number, controller?: AbortController) => Promise<{ users: ShareTarget[]; hasMore: boolean }>;

export interface FDSharePanelProps {
    open: boolean;
    onClose: () => void;

    /** Documenti che vuoi condividere (resource-based) */
    docs: ShareDoc[];
    args: {
        API_USERS: string;
    };

    /** Funzione di ricerca utenti (server-side) */
    fetchUsers: FetchUsersFn;

    /** Callback finale: qui colleghi shareToChat (emissione socket + azioni blocco) */
    onShare: (payload: ShareResult) => Promise<void> | void;

    /** Opzioni UI */
    title?: string;
    /** Opt-in for resource references that are not PDF documents. */
    allowEmptyDocs?: boolean;
    summaryText?: string;
    placeholderSearch?: string;
    allowMulti?: boolean; // default true
    scopeKey?: string;
    minQueryLength?: number;
    maxRecipients?: number;
    defaultMessageHtml?: string;
    /**
     * Avatar di default da usare se l'utente non ha avatar (es. immagine generica)
     */
    defaultAvatar?: string;

    //tour
    isActive?: boolean;
}

/** Chip utente selezionato */
function UserChip({ u, defaultAvatar, onRemove, args, disabled }: { u: ShareTarget; defaultAvatar?: string; onRemove: () => void; disabled: boolean; args: { API_USERS: string } }) {
    return (
        <div className="flex items-center gap-2 rounded-full nex-fd-overlay-subtle px-2 py-1 text-xs">
            <UserAvatar src={u.immagini?.avatar} defaultAvatarSrc={defaultAvatar} name={u.nome} 
                cognome={u.cognome} size={8} cover={{ src: u.immagini?.cover, active: true }} bio={u.biografia} args={args} />
            <span className="max-w-[160px] truncate">{u.nome} {u.cognome}</span>
            <button type="button" disabled={disabled} aria-label={`Rimuovi ${u.nome} ${u.cognome}`} onClick={onRemove} className="rounded-full nex-fd-overlay-item p-1">
                <MdCloseIcon />
            </button>
        </div>
    );
}

/** Pannello di condivisione */
export default function FDSharePanel(props: FDSharePanelProps) {
    // Unmount on close or scope change; never retain recipients from the previous share.
    if (!props.open) return null;
    return <ShareSession key={props.scopeKey ?? props.args.API_USERS} {...props} />;
}
function ShareSession({
    open,
    onClose,
    docs,
    fetchUsers,
    onShare,
    title = "Condividi con…",
    allowEmptyDocs = false,
    summaryText,
    placeholderSearch = "Cerca persone",
    allowMulti = true,
    defaultMessageHtml = "",
    defaultAvatar,
    isActive = true,
    scopeKey, minQueryLength = 0, maxRecipients = 2000,
    args
}: FDSharePanelProps) {
    const reducedMotion = useReducedMotion();
    const [selected, setSelected] = useState<ShareTarget[]>([]);
    const [message, setMessage] = useState(defaultMessageHtml);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false), live = useRef(false);
    const latestClose = useRef(onClose);
    useLayoutEffect(() => { latestClose.current = onClose; }, [onClose]);
    useLayoutEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
    const interactive = isActive && !submitting;
    const toggle = (u: ShareTarget) => {
        if (!isActive || busy.current) return;
        setSelected(prev => toggleShareTarget(prev, u, allowMulti, maxRecipients));
    };
    const close = () => { if (isActive && !busy.current) onClose(); };
    const canShare = (docs.length > 0 || allowEmptyDocs) && canSubmitShare(selected, allowMulti, maxRecipients) && !loading && !submitting && isActive;
    const submit = async () => {
        if (!canShare || busy.current || !live.current) return;
        busy.current = true; setSubmitting(true); setError('');
        try {
            await onShare({ targets: [...selected], message, attachments: [...docs] });
            if (live.current) latestClose.current();
        } catch {
            if (live.current) setError('Condivisione non confermata. Verifica gli esiti prima di riprovare.');
        } finally {
            busy.current = false;
            if (live.current) setSubmitting(false);
        }
    };

    /** recap allegati */
    const docsText = docs && docs.length > 0 ? docs.slice(0, 2).map(d => d?.displayName ?? d?.fileName).join(", ") : "";
    const docsMore = Math.max(0, docs.length - 2);


    return (
        <AnimatePresence>
            {open && (
                <>
                    <FDBackdrop onClick={close} />
                    <motion.div
                        className="fixed inset-x-0 bottom-0 md:inset-0 z-[1100] grid place-items-end md:place-items-center p-0 md:p-6"
                        initial={reducedMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={getFunctionalTransition("overlay", reducedMotion)}
                        onKeyDown={(e) => {
                            if (!interactive) { e.preventDefault(); e.stopPropagation(); return; }
                            if (e.key === "Escape") { e.preventDefault(); close(); }
                        }}
                    >
                        <FDBox
                            data-tour="docs-filters-share-panel"
                            asMotion
                            radius="2xl"
                            shadow="2xl"
                            color="light"
                            className="w-full md:w-[min(880px,92vw)] nex-fd-overlay-surface nex-fd-overlay-shadow border nex-fd-overlay-divider"
                            initial={reducedMotion ? false : { y: 12, opacity: 0 }}
                            animate={{ y: 0, opacity: 1, transition: getFunctionalTransition("overlay", reducedMotion) }}
                            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: 12, opacity: 0, transition: getFunctionalTransition("dismiss", false, "exit") }}
                        >
                            {!interactive && (
                                <div className="absolute inset-0 z-[5] nex-fd-overlay-lock pointer-events-auto" aria-hidden="true" />
                            )}
                            <div className={interactive ? "" : "pointer-events-none select-none opacity-60"} aria-disabled={!interactive}>
                                {/* Header */}
                                <div className="flex items-center gap-3 nex-fd-evo-dialog-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider">
                                    <div className="h-9 w-9 grid place-items-center rounded-full nex-fd-overlay-accent-icon"><MdFilePresentIcon /></div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-semibold truncate">{title}</div>
                                        <div className="text-xs nex-fd-overlay-muted truncate">
                                            {summaryText ?? `${docs.length} allegato${docs.length > 1 ? "i" : ""}${docsText ? `: ${docsText}` : ""}${docsMore ? ` (+${docsMore})` : ""}`}
                                        </div>
                                    </div>
                                    <span data-tour="docs-share-close">
                                        <FDIconButton icon={<MdCloseIcon />} variant="text" onClick={close} disabled={!interactive} ariaLabel="Chiudi" /></span>
                                </div>

                                {/* Body: 2 colonne (selected + list) */}
                                <div className="grid md:grid-cols-[1fr_1.2fr] gap-0 md:gap-6">
                                    {/* Colonna sinistra: selezionati + messaggio */}
                                    <div className="p-3 md:p-4" data-tour="docs-filters-share-recip">
                                        <div className="mb-2 text-xs nex-fd-overlay-muted">Destinatari ({selected.length}/{allowMulti ? maxRecipients : 1})</div>
                                        <div className="flex flex-wrap gap-2 min-h-[42px]">
                                            {selected.map((u) => (
                                                <UserChip key={u._id} u={u} defaultAvatar={defaultAvatar} disabled={!interactive} onRemove={() => toggle(u)} args={args} />
                                            ))}
                                            {selected.length === 0 && <div className="text-xs nex-fd-overlay-muted">Nessuno selezionato</div>}
                                        </div>

                                        <div className="mt-4">
                                            <div className="mb-2 text-xs nex-fd-overlay-muted">Messaggio (opzionale)</div>
                                            {/* Puoi sostituire con un textarea leggero se preferisci */}
                                            <RichTextEditor value={message} onChange={value => { if (isActive && !busy.current) setMessage(value); }} maxHeight={180} disabled={!interactive} debounceMs={0} />
                                        </div>
                                    </div>

                                    {/* Colonna destra: search + list */}
                                    <div className="p-3 md:p-4 border-t md:border-t-0 md:border-l nex-fd-overlay-divider">
                                        <div data-tour="docs-filters-share-search">
                                            <FDUserSearchPicker<ShareTarget> scopeKey={scopeKey || args.API_USERS || 'share'}
                                                fetchUsers={fetchUsers} autoSearch windowed minQueryLength={minQueryLength}
                                                selectedIds={selected.map(u => u._id)} onToggle={toggle}
                                                placeholder={placeholderSearch} disabled={!interactive}
                                                onLoadingChange={setLoading}
                                                renderAvatar={u => <UserAvatar src={u.immagini?.avatar} defaultAvatarSrc={defaultAvatar} name={u.nome} cognome={u.cognome} size={8} args={args} />}/>
                                        </div>
                                    </div>
                                </div>

                                {error && <p role="alert" className="p-3 text-sm nex-fd-field-message-error">{error}</p>}
                                {/* Footer */}
                                <div className="flex items-center justify-end gap-2 nex-fd-evo-dialog-actions border-t nex-fd-overlay-divider">
                                    <span data-tour="docs-filters-share-send">
                                        <FDButton variant="soft" color="neutral" disabled={!interactive} onClick={close}>Annulla</FDButton>
                                        <FDButton
                                            variant="solid"
                                            color={canShare ? "primary" : "neutral"}
                                            disabled={!canShare}
                                            onClick={submit}
                                        >
                                            Invia
                                        </FDButton>
                                    </span>
                                </div>
                            </div>
                        </FDBox>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}