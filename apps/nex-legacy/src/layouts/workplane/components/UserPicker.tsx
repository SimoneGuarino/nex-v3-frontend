import { useEffect, useMemo, useState } from "react";
import { FiCheckCircle, FiSearch, FiUser, FiX } from "react-icons/fi";
import { UserAvatar } from "examples/Navbars/components/userInfo";
import { useUserContext } from "context/UserContext";
import { SearchUsersAPI } from "examples/Navbars/components/chat/fetchData/search";
import { normalizeUserOptions, type UserOption } from "../uiModel";

type CommonProps = {
    label: string;
    disabled?: boolean;
    excluded?: string[];
    extraClass?: string;
    selectedLabels?: Record<string, string>;
};
type Props = CommonProps & (
    | { mode?: "single"; value: string; onChange: (id: string) => void }
    | { mode: "multiple"; value: string[]; onChange: (ids: string[]) => void }
);

/** One directory search supports both existing single-choice and additive participant selection. */
export default function UserPicker(props: Props) {
    const { label, disabled = false, excluded = [], extraClass, selectedLabels = {} } = props;
    const multiple = props.mode === "multiple";
    const value = props.mode === "multiple" ? "" : props.value;
    const selectedIds = props.mode === "multiple" ? props.value : [];
    const [userContext] = useUserContext();
    const [search, setSearch] = useState("");
    const [results, setResults] = useState<UserOption[]>([]);
    const [selected, setSelected] = useState<UserOption | null>(null);
    const [selectedUsers, setSelectedUsers] = useState<UserOption[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const excludedIds = excluded.join("|");

    useEffect(() => {
        const token = userContext?.token;
        if (disabled || search.trim().length < 2 || !token) {
            setResults([]); setLoading(false); return;
        }
        const controller = new AbortController();
        let active = true;
        const timer = window.setTimeout(() => {
            setLoading(true); setError("");
            SearchUsersAPI({ userContext: { token, details: userContext?.details }, abortController: controller, sstr: search.trim() })
                .then((data) => {
                    if (active && !controller.signal.aborted) setResults(normalizeUserOptions(data, true));
                })
                .catch(() => {
                    if (active && !controller.signal.aborted) setError("Ricerca utenti temporaneamente non disponibile.");
                })
                .finally(() => { if (active && !controller.signal.aborted) setLoading(false); });
        }, 300);
        return () => { active = false; window.clearTimeout(timer); controller.abort(); };
    }, [search, disabled, userContext]);

    const choices = useMemo(() => {
        const hidden = new Set(excludedIds.split("|"));
        const visible = results.filter((user) => !hidden.has(user.value));
        if (multiple) return visible;
        // Keep the selected option reachable when the query changes or is cleared.
        if (selected?.value === value && !visible.some((user) => user.value === value)) return [selected, ...visible];
        if (value && !visible.some((user) => user.value === value)) return [{ value, label: "Utente selezionato" }, ...visible];
        return visible;
    }, [results, excludedIds, selected, value, multiple]);

    const toggleUser = (user: UserOption) => {
        if (disabled) return;
        if (props.mode === "multiple") {
            const included = props.value.includes(user.value);
            setSelectedUsers((current) => included
                ? current.filter((option) => option.value !== user.value)
                : [...current.filter((option) => option.value !== user.value), user]);
            props.onChange(included ? props.value.filter((id) => id !== user.value) : [...props.value, user.value]);
        } else {
            setSelected(user);
            props.onChange(user.value);
        }
    };

    const removeUser = (id: string) => {
        if (disabled || props.mode !== "multiple") return;
        setSelectedUsers((current) => current.filter((user) => user.value !== id));
        props.onChange(props.value.filter((value) => value !== id));
    };

    return (
        <div className={`min-w-0 space-y-3 ${extraClass ?? ""}`}>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300" htmlFor="workplane-user-search">
                Cerca {label.toLowerCase()}
            </label>
            <div className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition-colors focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-200 dark:border-neutral-700 dark:bg-neutral-900 dark:focus-within:ring-sky-900/70">
                <FiSearch className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                <input id="workplane-user-search" type="search" autoComplete="off" maxLength={100} value={search} disabled={disabled}
                    aria-label={`Cerca ${label.toLowerCase()}`} aria-controls="workplane-user-results"
                    placeholder="Cerca per nome, cognome o email..."
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                    onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Risultati della ricerca</p>
                {loading && <p role="status" className="text-xs text-sky-700 dark:text-sky-300">Ricerca in corso...</p>}
            </div>
            {multiple && selectedIds.length > 0 && (
                <div aria-label="Partecipanti selezionati" className="flex flex-wrap gap-2 rounded-xl border border-sky-100 bg-sky-50/60 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30">
                    {selectedIds.map((id) => {
                        const option = selectedUsers.find((user) => user.value === id) ?? results.find((user) => user.value === id);
                        const name = selectedLabels[id] || (option ? [option.nome, option.cognome].filter(Boolean).join(" ") || option.label : "Utente selezionato");
                        return <button key={id} type="button" disabled={disabled} onClick={() => removeUser(id)}
                            aria-label={`Rimuovi ${name}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 dark:border-sky-700 dark:bg-neutral-900 dark:text-sky-200">
                            <span className="max-w-44 truncate">{name}</span><FiX aria-hidden="true" />
                        </button>;
                    })}
                </div>
            )}
            {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            <div id="workplane-user-results" role={multiple ? "group" : "radiogroup"} aria-label={`Seleziona ${label.toLowerCase()}`} className="max-h-72 space-y-2 overflow-y-auto overscroll-contain pr-1">
                {!choices.length && !loading && (
                    <p role="status" className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500 dark:border-neutral-700 dark:text-slate-400">
                        {search.trim().length < 2 ? "Inserisci almeno 2 caratteri per cercare un utente." : "Nessun utente disponibile per questa ricerca."}
                    </p>
                )}
                {choices.map((user) => (
                    <button key={user.value} type="button" role={multiple ? "checkbox" : "radio"} aria-checked={multiple ? selectedIds.includes(user.value) : value === user.value} disabled={disabled}
                        className={`flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 ${(multiple ? selectedIds.includes(user.value) : value === user.value)
                            ? "border-sky-500 bg-sky-50 dark:border-sky-400 dark:bg-sky-950/40"
                            : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"}`}
                        onClick={() => toggleUser(user)}>
                        <span aria-hidden="true" className="shrink-0">
                            {user.nome || user.avatar ? (
                                <UserAvatar size={12} src={user.avatar ?? null} name={user.nome} cognome={user.cognome}
                                    cover={{ src: user.cover ?? null, active: Boolean(user.cover) }} bio={user.biografia ?? undefined}
                                    className="!h-11 !w-11 rounded-full [&>img]:!h-11 [&>img]:!w-11 [&>img]:rounded-full" />
                            ) : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"><FiUser aria-hidden="true" /></span>}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{user.nome || user.cognome ? [user.nome, user.cognome].filter(Boolean).join(" ") : user.label}</span>
                            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{user.email ?? "Email non disponibile"}</span>
                        </span>
                        {(multiple ? selectedIds.includes(user.value) : value === user.value) && <FiCheckCircle className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-300" aria-hidden="true" />}
                    </button>
                ))}
            </div>
        </div>
    );
}
