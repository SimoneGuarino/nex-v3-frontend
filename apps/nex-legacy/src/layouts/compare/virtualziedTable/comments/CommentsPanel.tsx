import React, { useContext, useMemo, useRef, useState } from "react";

import { UserContext } from "context/UserContext";
import { AddNote } from "../fetchData/actions/addNote";
import { RemoveNote } from "../fetchData/actions/removeNote";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { Notifications } from "utils/index";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { getAuthToken } from "utils/auth/authToken";
import { enqueueSnackbar } from "components/MessageBox";
import { BodyNotificationsProps } from "utils/notifications/notifications";
import { ContextMenu } from "@nex/fd-ui";

//icons
import { IoIosSend } from "react-icons/io";
import { IoTrashOutline } from "react-icons/io5";
import { IoIosMore } from "react-icons/io";
import { UserAvatar } from "examples/Navbars/components/userInfo";

const SendIcon = IoIosSend as React.FC<{ size?: number; className?: string }>;
const IoTrashOutlineIcon = IoTrashOutline as React.FC<{ size?: number; className?: string }>;
const IoIosMoreIcon = IoIosMore as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type CommentEntry = {
    _id?: string;
    tempId?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    userImage?: string;
    text: string;
    datePublish?: string | number | Date;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * genera una stringa unica della lunghezza di caratteri passata
 * @param length 
 * @returns 
 */
function generateUniqueString(length: number) {
    let result = "";
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    for (let i = 0; i < length; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
    return result;
};

/**
 * normalizza la struttura dei commenti in modo da avere sempre un array di oggetti
 * @param input 
 * @returns 
 */
function normalizeComments(input: any): CommentEntry[] {
    if (!Array.isArray(input)) return [];
    const out: any[] = [];
    const stack = [...input];
    while (stack.length) {
        const cur = stack.shift();
        if (Array.isArray(cur)) stack.unshift(...cur);
        else if (cur) out.push(cur);
    }
    return out.filter((c) => typeof c?.text === "string");
};

/**
 * calcola il tempo in secondi | minuti | ore | giorni
 * @param d 
 * @returns 
 */
function timeAgo(d?: string | number | Date) {
    if (!d) return "";
    const ms = new Date(d).getTime();
    if (!Number.isFinite(ms)) return "";
    const diff = Date.now() - ms;

    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec}s fa`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m fa`;
    const h = Math.floor(min / 60);
    if (h < 24) return `${h}h fa`;
    const days = Math.floor(h / 24);
    return `${days}g fa`;
};

/**
 * recupera buyer code assegnato al prodotto
 * @param r 
 * @returns 
 */
const getBuyerCode = (r: any) => {
    const base = r?.dati ?? r;
    const code = base?.AssegnatoBuyer;
    return typeof code === "string" && code.trim() ? code.trim() : undefined;
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * restituisce la lista di commenti per la row passata, da la possibilita di aggiungere e rimuovere i commenti
 * inviando una notifica dopo ciascuna operazione
 * @param param0 
 * @returns 
 */
export function CommentsPanel({
    row,
    abortController,
}: {
    row: any;
    abortController?: React.MutableRefObject<AbortController | undefined>;
}) {
    const [userContext] = useContext<any>(UserContext);
    const { hasCap } = useAuthz();
    const hasView = hasCap(CAPS.COMPARATORE_VIEW);
    const ownMode = hasCap(CAPS.COMPARATORE_BUYER_MODE);
    const generalMode = hasCap(CAPS.COMPARATORE_ADMIN_FILTERS_VIEW);
    const canPost = row?.commentAccess !== false && hasView && (ownMode || generalMode) && Boolean(userContext?.details?.authz?.activeGroupId);
    const moderate = !ownMode && hasCap(CAPS.COMPARATORE_COMMENTS_MODERATE);
    const pending = useRef(false);
    const [busy, setBusy] = useState(false);
    const [text, setText] = useState(""); //stato per settare il testo da aggiungere come commento
    const [comments, setComments] = useState<CommentEntry[]>(() => normalizeComments(row?.Comments)); //stato per passare la lista di commenti
    const [moreSettings, setMoreSettings] = useState<CommentEntry | null>(null); // commento selezionato, non posizione nella lista

    const settingsPosRef = useRef<HTMLElement | null>(null); //ref per posizionare il menu contestuale
    const taRef = useRef<HTMLTextAreaElement | null>(null);

    /**
     * memo per ordinare i commenti secondo la data
     */
    const sorted = useMemo(() => {
        return [...comments].sort((a, b) => {
            const da = new Date(a.datePublish ?? 0).getTime();
            const db = new Date(b.datePublish ?? 0).getTime();
            return db - da;
        });
    }, [comments]);

    /**
     * controllo su ruolo o appartenenza per autorizzazione a eliminare il commento
     * @param c 
     * @returns 
     */
    const canDelete = (c: CommentEntry) => {
        const me = userContext?.details?.username;
        return Boolean(canPost && (c._id || c.tempId) && (moderate || (me && c.username === me)));
    };

    /**
     * handler per far ingrandire automaticamente la textarea (altezza)
     * @param e 
     */
    const autoResize: React.FormEventHandler<HTMLTextAreaElement> = (e) => {
        const el = e.currentTarget;
        el.style.height = "0px";
        el.style.height = `${el.scrollHeight}px`;
    };

    /**
     * handler per il reset dell'altezza della textarea
     * @returns 
     */
    const resetTextareaHeight = () => {
        const el = taRef.current;
        if (!el) return;
        el.style.height = "0px";
        el.style.height = `${el.scrollHeight}px`;
    };

    /** costruisce il body della notifica */
    const BuilBodyNotifications = (): Omit<BodyNotificationsProps, "desc"> => {
        const buyerCode = getBuyerCode(row);
        const fromUsername = userContext?.details?.username ?? "";
        const fromNome = userContext?.details?.nome ?? "";
        const fromCognome = userContext?.details?.cognome ?? "";
        const fullName = `${fromNome} ${fromCognome}`.trim();
        return {
            user_from: fromUsername,
            user_from_details: { nome: fromNome, fullName, system: false },
            user_target: [],
            type: "Info",
            modality: "Generale",
            usersTargetStatus: "Tutti",
            timerMode: false,
            usersTargetCodiceBuyer: buyerCode,
        };
    };

    /**
     * usa la fetch Notification per inviare una notifica all'aggiunta di un commento
     * a tutti gli Admin, Dev e Buyers con lo stesso codice del prodotto selezionato
     * @param postText 
     */
    const sendCommentNotification = (postText: string) => {
        const buyerCode = getBuyerCode(row);
        const base = row?.dati ?? row;
        const codice = base?.CodiceProduttore ?? base?.Ci ?? "";
        const descr = base?.Descrizione?.Corta ?? "";

        Notifications({
            _id: userContext?.details?._id,
            userToken: userContext?.token,
            statusNotificationSend: false,
            body: {
                ...BuilBodyNotifications(),

                // HTML 
                desc: `<p>l'utente ha inserito un <strong>nuovo commento</strong> su:</p>
                <p><em>${codice}${buyerCode ? ` (Buyer ${buyerCode})` : ""}${descr ? " - " + descr : ""}</em></p>
                <p>${String(postText).replace(/\n/g, "<br/>")}</p>`,
            },
        });
    };

    /**
     * usa la fetch Notification per inviare una notifica all'eliminazione di un commento
     * a tutti gli Admin, Dev e Buyers con lo stesso codice del prodotto selezionato
     * @param deleted 
     */
    /*const sendCommentDeletedNotification = (deleted: CommentEntry) => {
        const buyerCode = getBuyerCode(row);
        const base = row?.dati ?? row;
        const fromUsername = userContext?.details?.username ?? "";

        const fromNome = userContext?.details?.nome ?? "";
        const fromCognome = userContext?.details?.cognome ?? "";
        const fullName = `${fromNome} ${fromCognome}`.trim();
        const codice = base?.CodiceProduttore ?? base?.Ci ?? "";
        const descr = base?.Descrizione?.Corta ?? "";
        const author =
            `${deleted.firstName ?? ""} ${deleted.lastName ?? ""}`.trim() ||
            deleted.username ||
            "Utente";

        Notifications({
            _id: userContext?.details?._id,
            userToken: userContext?.token,
            statusNotificationSend: false,
            body: {
                ...BuilBodyNotifications(),

                //HTML
                desc: `<p><strong>Commento eliminato</strong>${buyerCode ? ` (Buyer ${buyerCode})` : ""} su:</p>
                <p><em>${codice}${descr ? " - " + descr : ""}</em></p>
                <p><strong>Autore:</strong> ${author}</p>
                <p><strong>Eliminato da:</strong> ${fullName || fromUsername}</p>
                <p><del>${String(deleted.text).replace(/\n/g, "<br/>")}</del></p>`,
            },
        });
    };*/

    /**
     * aggiunge istantaneamente il commento appena inserito con un id temporaneo generato
     * generateUniqueString 
     * @returns 
     */
    const showError = (error: any) => {
        if (error?.name === "AbortError") return;
        enqueueSnackbar(error?.message?.msg ?? "Operazione sul commento non riuscita.", {
            title: "Ops..", type: "error",
        });
    };

    const sameNote = (a: CommentEntry, b: CommentEntry) =>
        a._id && b._id ? a._id === b._id : Boolean(a.tempId && a.tempId === b.tempId && a.username === b.username);

    const onSend = async () => {
        const postText = text.trim();
        const token = getAuthToken();
        if (!postText || !token || !canPost || pending.current) return;
        pending.current = true;
        setBusy(true);
        try {
            const result = await AddNote(generateUniqueString(10), row, postText, abortController);
            if (getAuthToken() !== token) return;
            if (result?.status !== true || !result.note) throw new Error("Risposta non valida");
            const entry: CommentEntry = result.note;
            setComments(prev => [entry, ...prev]);
            if (!Array.isArray(row.Comments)) row.Comments = [];
            row.Comments.unshift(entry);
            // Preserve the administrative notification behavior after successful persistence.
            if (generalMode && !ownMode) sendCommentNotification(postText);
            setText(prev => prev.trim() === postText ? "" : prev);
            requestAnimationFrame(resetTextareaHeight);
        } catch (error) {
            if (getAuthToken() === token) showError(error);
        } finally {
            pending.current = false;
            setBusy(false);
        }
    };

    const onRemove = async (target: CommentEntry | null) => {
        const token = getAuthToken();
        setMoreSettings(null);
        if (!target || !token || !canDelete(target) || pending.current) return;
        pending.current = true;
        setBusy(true);
        try {
            const result = await RemoveNote(target, row, abortController);
            if (getAuthToken() !== token) return;
            if (result?.status !== true) throw new Error("Risposta non valida");
            setComments(prev => prev.filter(c => !sameNote(c, target)));
            if (Array.isArray(row.Comments)) {
                const idx = row.Comments.findIndex((c: CommentEntry) => sameNote(c, target));
                if (idx >= 0) row.Comments.splice(idx, 1);
            }
        } catch (error) {
            if (getAuthToken() === token) showError(error);
        } finally {
            pending.current = false;
            setBusy(false);
        }
    };

    if (row?.commentAccess === false) {
        return <div className="p-3 text-sm nex-op-muted" role="status">Commenti non disponibili per questo prodotto.</div>;
    }

    return (
        <div className="min-w-[350px] w-auto max-w-[400px] flex flex-col max-h-[500px] overflow-y-auto p-2">
            {/* input */}
            <div className="w-full flex gap-1 items-center mb-2">
                <textarea
                    ref={taRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onInput={autoResize}
                    rows={1}
                    placeholder="Scrivi un commento…"
                    className={[
                        "w-full",
                        "min-h-[44px]",
                        "max-h-[100px]",
                        "resize-none",
                        "rounded-md",
                        "nex-fd-field nex-fd-field-ghost",
                        "border",
                        "px-3 py-2",
                        "text-sm",
                    ].join(" ")}
                />

                <FDIconButton icon={<SendIcon />} className="h-full" variant="primary"  size="medium" rounded="xs" disabled={!canPost || busy || !text.trim()} onClick={onSend} />
            </div>

            {/* lista commenti */}
            <div className="mt-3 flex flex-col gap-4">
                {sorted.length === 0 ? (
                    <div className="text-xs nex-op-muted">Nessun commento.</div>
                ) : (
                    sorted.map((c, i) => {
                        const fullName = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || c.username || "Utente";

                        return (
                            <div
                                key={c._id ?? c.tempId ?? `${c.username ?? "u"}-${i}`}
                                className="flex gap-3 items-center"
                            >
                                <UserAvatar name={c.firstName} cognome={c.lastName} size={7} textSize="xs" />

                                <div className="flex-1 items-start">
                                    <div className="flex items-center justify-between gap-2 nex-op-muted">
                                        <div className="truncate text-[11px] font-light">{fullName}</div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <div className="text-xs ">{timeAgo(c.datePublish)}</div>
                                            {canDelete(c) && (<div onClick={(e) => settingsPosRef.current = e.currentTarget}>
                                                <FDIconButton
                                                    icon={<IoIosMoreIcon className="nex-op-muted" />}
                                                    onClick={() => setMoreSettings(c)}
                                                    size="small"
                                                    variant="text"
                                                /></div>
                                            )}
                                        </div>
                                    </div>

                                    <p className="whitespace-pre-wrap break-words text-sm nex-op-text">{c.text}</p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <ContextMenu
                openFor={Boolean(moreSettings)}
                className="nex-compare-comment-actions-portal"
                pos={settingsPosRef as React.RefObject<HTMLElement | null>}
                onClose={() => setMoreSettings(null)}
                placement="bottom-start"
                stopMouseDownPropagation
                panel={
                    <FDButton variant="ghost" color="dark"
                        icon={<IoTrashOutlineIcon />} disabled={busy || !moreSettings || !canDelete(moreSettings)} onClick={() => onRemove(moreSettings)}>
                        Elimina commento
                    </FDButton>
                }
            />
        </div>
    );
}

export default CommentsPanel;
