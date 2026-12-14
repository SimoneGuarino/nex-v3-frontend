import React, { useCallback, useMemo, useState } from "react";
import {
    FiAlertCircle,
    FiCheck,
    FiClock,
    FiMail,
    FiPlus,
    FiRefreshCcw,
    FiSend,
    FiShield,
    FiUser,
    FiUsers,
    FiX,
} from "react-icons/fi";
import {
    FDBox,
    FDButton,
    FDDate,
    FDDialog,
    FDIconButton,
    FDInput,
    FDSelect,
    RichTextEditor,
} from "@nex/fd-ui";
import { createNotification } from "@nex/shared-platform";
import { useRealtimeSession } from "@nex/realtime-store";
import NotificationComposerSummary from "./NotificationComposerSummary";
import {
    API_USERS,
    MODALITY_OPTIONS,
    ROLES_ENV,
    TYPE_OPTIONS,
    USER_STATUS_OPTIONS,
    createDefaultDraft,
    cx,
    formatLocalDateTimeInput,
    getSenderOptions,
    safeParseRoles,
    type NotificationDraft,
    type NotificationModality,
    type NotificationType,
    type SenderOption,
    type UsersTargetStatus,
} from "./shared";

const CloseIcon = FiX as React.FC<{ size?: number; className?: string }>;
const AddIcon = FiPlus as React.FC<{ size?: number; className?: string }>;
const ResetIcon = FiRefreshCcw as React.FC<{ size?: number; className?: string }>;
const MailIcon = FiMail as React.FC<{ size?: number; className?: string }>;
const UserIcon = FiUser as React.FC<{ size?: number; className?: string }>;
const UsersIcon = FiUsers as React.FC<{ size?: number; className?: string }>;
const ShieldIcon = FiShield as React.FC<{ size?: number; className?: string }>;
const ClockIcon = FiClock as React.FC<{ size?: number; className?: string }>;
const SendIcon = FiSend as React.FC<{ size?: number; className?: string }>;
const CheckIcon = FiCheck as React.FC<{ size?: number; className?: string }>;
const AlertCircleIcon = FiAlertCircle as React.FC<{ size?: number; className?: string }>;

type SelectOption = { value: string; label: string };

function toOptions(values: string[]): SelectOption[] {
    return values.map((value) => ({ value, label: value }));
}

function toSingleValue(value: string | string[] | null | undefined) {
    return Array.isArray(value) ? value[0] : value ?? "";
}

function getAudienceLabel(draft: NotificationDraft) {
    if (draft.modality === "Singola") {
        return draft.user_target.length
            ? `${draft.user_target.length} destinatario${draft.user_target.length > 1 ? "i" : ""} selezionato${draft.user_target.length > 1 ? "i" : ""}`
            : "Nessun destinatario selezionato";
    }

    if (draft.modality === "Ruolo") {
        return draft.targetRole ? `Ruolo ${draft.targetRole}` : "Ruolo non selezionato";
    }

    return `Invio generale · ${draft.usersTargetStatus}`;
}

function ComposerHeader({
    onReset,
    onClose,
    sending,
}: {
    onReset: () => void;
    onClose: () => void;
    sending: boolean;
}) {
    return (
        <div className="flex flex-col gap-4 border-b nex-workspace-border px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border nex-workspace-notification-info-border nex-workspace-notification-info px-3 py-1
                text-xs font-semibold uppercase tracking-[0.18em]">
                    Composer
                </div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight nex-workspace-text">
                    Nuova notifica
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 nex-workspace-muted">
                    Componi un invio professionale verso utenti specifici, un ruolo o l&apos;intera piattaforma,
                    mantenendo una revisione chiara prima della consegna.
                </p>
            </div>

            <div className="flex items-center gap-2 self-end self-start">
                <FDIconButton
                    icon={<ResetIcon size={16} />}
                    variant="outline"
                    ariaLabel="Reset composizione"
                    onClick={onReset}
                    disabled={sending}
                />
                <FDIconButton
                    icon={<CloseIcon size={16} />}
                    variant="outline"
                    ariaLabel="Chiudi composer"
                    onClick={onClose}
                    disabled={sending}
                />
            </div>
        </div>
    );
}

function ComposerRow({
    label,
    icon,
    children,
    helper,
}: {
    label: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    helper?: React.ReactNode;
}) {
    return (
        <div className="grid grid-cols-1 gap-3 px-6 py-4 lg:grid-cols-[88px,minmax(0,1fr)] lg:gap-5">
            <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-sm font-medium nex-workspace-muted">
                    {icon}
                    <span>{label}</span>
                </div>
                {helper ? <div className="text-xs nex-workspace-muted">{helper}</div> : null}
            </div>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

function SenderPill({
    option,
    selected,
    onSelect,
}: {
    option: SenderOption;
    selected: boolean;
    onSelect: () => void;
}) {
    const initial = option.label.slice(0, 1).toUpperCase();

    return (
        <FDButton
            variant={selected ? "soft" : "ghost"}
            color={selected ? "primary" : "neutral"}
            size="small"
            radius="full"
            onClick={onSelect}
            className={cx(
                "!h-11 !justify-start !gap-3 !px-3.5",
                selected ? "nex-workspace-notification-selected" : "border border-transparent nex-workspace-notification-border-hover"
            )}
        >
            <span className={cx(
                "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                selected
                    ? "nex-workspace-accent-soft"
                    : "nex-workspace-neutral"
            )}>
                {initial}
            </span>
            <span className="flex min-w-0 flex-col items-start">
                <span className="max-w-[180px] truncate text-sm font-medium">{option.label}</span>
                <span className="text-[11px] nex-workspace-secondary">
                    {option.system ? "Sistema" : "Utente"}
                </span>
            </span>
        </FDButton>
    );
}

function RecipientChip({ value, onRemove }: { value: string; onRemove: () => void }) {
    return (
        <span className="inline-flex items-center gap-2 rounded-full border nex-workspace-border nex-workspace-neutral px-3 py-1.5 text-sm font-medium">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full nex-workspace-success text-[10px] font-semibold">
                {value.slice(0, 1).toUpperCase()}
            </span>
            <span>{value}</span>
            <button
                type="button"
                onClick={onRemove}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full transition nex-workspace-nav nex-workspace-notification-focus"
                aria-label={`Rimuovi ${value}`}
            >
                <CloseIcon size={12} />
            </button>
        </span>
    );
}

function PlanningToggle({
    checked,
    onToggle,
}: {
    checked: boolean;
    onToggle: () => void;
}) {
    return (
        <FDButton
            type="button"
            variant={checked ? "soft" : "ghost"}
            color={checked ? "primary" : "neutral"}
            radius="full"
            size="small"
            onClick={onToggle}
            className="!h-11 !justify-start !gap-3 !px-3.5"
        >
            <span
                className={cx(
                    "relative h-5 w-9 rounded-full transition mr-1",
                    checked ? "nex-workspace-notification-track-on" : "nex-workspace-notification-track-off"
                )}
            >
                <span
                    className={cx(
                        "absolute top-0.5 h-4 w-4 rounded-full nex-workspace-notification-thumb shadow-sm transition-all",
                        checked ? "left-4" : "left-0.5"
                    )}
                />
            </span>
            <span className="text-sm font-medium">Pianifica invio</span>
        </FDButton>
    );
}

function AudienceHint({ draft }: { draft: NotificationDraft }) {
    const icon = draft.modality === "Singola"
        ? <UserIcon size={15} className="nex-workspace-notification-info-text" />
        : draft.modality === "Ruolo"
            ? <ShieldIcon size={15} className="nex-workspace-notification-evolution-text" />
            : <UsersIcon size={15} className="nex-workspace-notification-success-text" />;

    return (
        <div className="inline-flex items-center gap-2 rounded-full border nex-workspace-border nex-workspace-surface px-3 py-1.5 text-sm">
            {icon}
            <span>{getAudienceLabel(draft)}</span>
        </div>
    );
}

export default function NotificationComposerDialog({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const session = useRealtimeSession();
    const canSend = session?.details?.ruolo === "Dev" || session?.details?.ruolo === "Admin";
    const senderOptions = useMemo(() => getSenderOptions(session), [session]);
    const roleOptions = useMemo(() => safeParseRoles(ROLES_ENV), []);
    const [draft, setDraft] = useState<NotificationDraft>(() => createDefaultDraft());
    const [emailInput, setEmailInput] = useState("");
    const [sending, setSending] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const selectedSender = senderOptions.find((option) => option.key === draft.senderKey) ?? senderOptions[0];

    const updateDraft = useCallback(<K extends keyof NotificationDraft>(key: K, value: NotificationDraft[K]) => {
        setDraft((prev) => ({ ...prev, [key]: value }));
    }, []);

    const addEmailTag = useCallback(() => {
        const normalized = emailInput.trim().toLowerCase();
        if (!normalized) {
            setErrorMessage("Inserisci una email valida prima di aggiungerla.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(normalized)) {
            setErrorMessage("L'indirizzo email inserito non è valido.");
            return;
        }

        setDraft((prev) => {
            if (prev.user_target.includes(normalized)) return prev;
            return { ...prev, user_target: [...prev.user_target, normalized] };
        });
        setEmailInput("");
        setErrorMessage(null);
    }, [emailInput]);

    const resetComposer = useCallback(() => {
        setDraft(createDefaultDraft());
        setEmailInput("");
        setErrorMessage(null);
    }, []);

    const closeComposer = useCallback(() => {
        if (sending) return;
        resetComposer();
        onClose();
    }, [onClose, resetComposer, sending]);

    const validateDraft = useCallback(() => {
        if (!draft.desc || draft.desc.replace(/<[^>]+>/g, "").trim() === "") {
            return "Il corpo della notifica è obbligatorio.";
        }
        if (draft.modality === "Singola" && draft.user_target.length === 0) {
            return "In modalità Singola devi indicare almeno un destinatario.";
        }
        if (draft.modality === "Ruolo" && !draft.targetRole.trim()) {
            return "In modalità Ruolo devi selezionare il ruolo di destinazione.";
        }
        if (draft.timerMode && !draft.timer) {
            return "Se attivi il timer devi indicare data e ora di invio.";
        }
        return null;
    }, [draft]);

    const submit = useCallback(async () => {
        if (!session?.details?._id) {
            setErrorMessage("Sessione utente non disponibile.");
            return;
        }

        const validationError = validateDraft();
        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setSending(true);
        setErrorMessage(null);

        try {
            await createNotification({
                apiUsersEndpoint: API_USERS,
                token: session.token ?? undefined,
                body: {
                    user_from: String(session.details.username),
                    user_from_details: {
                        nome: selectedSender.nome,
                        fullName: selectedSender.fullName,
                        system: selectedSender.system,
                    },
                    user_target: draft.modality === "Singola" ? draft.user_target : [],
                    type: draft.type,
                    modality: draft.modality,
                    usersTargetStatus: draft.usersTargetStatus,
                    desc: draft.desc,
                    timerMode: draft.timerMode,
                    timer: draft.timerMode ? draft.timer : undefined,
                    targetRole: draft.modality === "Ruolo" ? draft.targetRole : undefined,
                },
            });

            resetComposer();
            onClose();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Creazione notifica non riuscita.";
            setErrorMessage(message);
        } finally {
            setSending(false);
        }
    }, [draft, onClose, resetComposer, selectedSender.fullName, selectedSender.nome, selectedSender.system, session, validateDraft]);

    if (!canSend || !open) return null;

    return (
        <FDDialog
            open={open}
            onClose={closeComposer}
            hideActions
            disableBackdropClose={sending}
            size="full"
            className="max-w-[1180px] overflow-hidden border nex-workspace-border shadow-sm"
        >
                <ComposerHeader onReset={resetComposer} onClose={closeComposer} sending={sending} />

                <div className="grid min-h-0 xl:grid-cols-[minmax(0,1fr),320px]">
                    <div className="min-w-0 border-b nex-workspace-border xl:border-b-0 xl:border-r">
                        <div className="divide-y nex-workspace-notification-divide">
                            <ComposerRow label="Da" icon={<MailIcon size={15} />} helper="Seleziona il mittente visibile nella notifica.">
                                <div className="flex flex-wrap gap-2">
                                    {senderOptions.map((option) => (
                                        <SenderPill
                                            key={option.key}
                                            option={option}
                                            selected={draft.senderKey === option.key}
                                            onSelect={() => updateDraft("senderKey", option.key)}
                                        />
                                    ))}
                                </div>
                            </ComposerRow>

                            <ComposerRow
                                label="A"
                                icon={<UsersIcon size={15} />}
                                helper="Definisci destinatari specifici oppure l'audience in base alla modalità di invio."
                            >
                                <div className="space-y-3">
                                    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr),220px,220px]">
                                        <FDSelect
                                            options={toOptions(MODALITY_OPTIONS)}
                                            value={draft.modality}
                                            onChange={(value: any) => updateDraft("modality", toSingleValue(value) as NotificationModality)}
                                            label="Modalità"
                                            color="light"
                                            variant="outline"
                                            fullWidth
                                        />
                                        <FDSelect
                                            options={toOptions(USER_STATUS_OPTIONS)}
                                            value={draft.usersTargetStatus}
                                            onChange={(value: any) => updateDraft("usersTargetStatus", toSingleValue(value) as UsersTargetStatus)}
                                            label="Stato utenti"
                                            color="light"
                                            variant="outline"
                                            fullWidth
                                        />
                                        {draft.modality === "Ruolo" ? (
                                            <FDSelect
                                                options={toOptions(roleOptions)}
                                                value={draft.targetRole}
                                                onChange={(value: any) => updateDraft("targetRole", toSingleValue(value))}
                                                label="Ruolo"
                                                color="light"
                                                variant="outline"
                                                fullWidth
                                            />
                                        ) : (
                                            <div className="flex items-end">
                                                <AudienceHint draft={draft} />
                                            </div>
                                        )}
                                    </div>

                                    {draft.modality === "Singola" ? (
                                        <div className="space-y-3 rounded-2xl border border-dashed nex-workspace-border nex-workspace-neutral p-3">
                                            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr),auto]">
                                                <FDInput
                                                    value={emailInput}
                                                    onChange={(event) => setEmailInput(event.target.value)}
                                                    onKeyDown={(event) => {
                                                        if (event.key === "Enter") {
                                                            event.preventDefault();
                                                            addEmailTag();
                                                        }
                                                    }}
                                                    label="Email target"
                                                    placeholder="nome@azienda.it"
                                                    color="light"
                                                    variant="outline"
                                                    fullWidth
                                                />
                                                <div className="flex items-end">
                                                    <FDButton
                                                        variant="outline"
                                                        color="neutral"
                                                        onClick={addEmailTag}
                                                        icon={<AddIcon size={16} />}
                                                        className="!h-11"
                                                    >
                                                        Aggiungi
                                                    </FDButton>
                                                </div>
                                            </div>

                                            {draft.user_target.length ? (
                                                <div className="flex flex-wrap gap-2">
                                                    {draft.user_target.map((value) => (
                                                        <RecipientChip
                                                            key={value}
                                                            value={value}
                                                            onRemove={() => updateDraft("user_target", draft.user_target.filter((entry) => entry !== value))}
                                                        />
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-sm nex-workspace-muted">
                                                    Nessun destinatario inserito. Aggiungi almeno una email per l&apos;invio singolo.
                                                </div>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                            </ComposerRow>

                            <ComposerRow
                                label="Config"
                                icon={<ShieldIcon size={15} />}
                                helper="Scegli la tipologia della notifica e se desideri pianificare l'invio."
                            >
                                <div className="grid gap-3 xl:grid-cols-[220px,minmax(0,1fr)]">
                                    <FDSelect
                                        options={toOptions(TYPE_OPTIONS)}
                                        value={draft.type}
                                        onChange={(value: any) => updateDraft("type", toSingleValue(value) as NotificationType)}
                                        label="Tipologia"
                                        color="light"
                                        variant="outline"
                                        fullWidth
                                    />

                                    <div className="space-y-3 rounded-2xl border nex-workspace-border nex-workspace-surface p-3">
                                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                            <div>
                                                <div className="text-sm font-medium nex-workspace-text">Pianificazione invio</div>
                                                <div className="mt-1 text-sm nex-workspace-muted">
                                                    Programma la notifica per una data e ora specifica, oppure inviala subito.
                                                </div>
                                            </div>
                                            <PlanningToggle
                                                checked={draft.timerMode}
                                                onToggle={() => {
                                                    const checked = !draft.timerMode;
                                                    setDraft((prev) => ({
                                                        ...prev,
                                                        timerMode: checked,
                                                        timer: checked ? prev.timer ?? formatLocalDateTimeInput(new Date()) : undefined,
                                                    }));
                                                }}
                                            />
                                        </div>

                                        {draft.timerMode ? (
                                            <FDDate
                                                type="datetime-local"
                                                value={draft.timer}
                                                onChange={(value) => updateDraft("timer", value)}
                                                label="Invia il"
                                                color="neutral"
                                                variant="outline"
                                                fullWidth
                                            />
                                        ) : null}
                                    </div>
                                </div>
                            </ComposerRow>
                        </div>

                        <div className="px-6 py-5">
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <div>
                                    <div className="text-xs font-semibold uppercase tracking-[0.18em] nex-workspace-muted">
                                        Messaggio
                                    </div>
                                    <div className="mt-1 text-sm nex-workspace-muted">
                                        Il contenuto è il cuore della notifica: mantieni tono, chiarezza e contesto operativo.
                                    </div>
                                </div>
                                <AudienceHint draft={draft} />
                            </div>

                            <FDBox
                                variant="solid"
                                color="light"
                                radius="2xl"
                                pad="none"
                                className="min-h-[360px] overflow-hidden border nex-workspace-border"
                            >
                                <div className="border-b nex-workspace-border px-4 py-3">
                                    <div className="text-sm font-medium nex-workspace-text">Editor contenuto</div>
                                    <div className="mt-1 text-xs nex-workspace-muted">
                                        Supporta formattazione base, elenchi, citazioni, link e pulizia rapida del testo.
                                    </div>
                                </div>
                                <div className="px-4 py-4">
                                    <RichTextEditor
                                        value={draft.desc || ""}
                                        onChange={(html) => updateDraft("desc", html)}
                                        placeholder="Scrivi il messaggio della notifica…"
                                        className="w-full"
                                        debounceMs={120}
                                        actions={["bold", "italic", "underline", "strike", "h1", "h2", "ul", "ol", "quote", "code", "link", "clear"]}
                                        maxHeight={420}
                                    />
                                </div>
                            </FDBox>
                        </div>
                    </div>

                    <aside className="min-w-0 p-5">
                        <div className="sticky top-0 space-y-4">
                            <FDBox
                                variant="ghost"
                                radius="2xl"
                                pad="md"
                                className="border nex-workspace-notification-info-border"
                            >
                                <div className="flex items-start gap-3">
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl nex-workspace-notification-info shadow-sm">
                                        <SendIcon size={18} />
                                    </span>
                                    <div>
                                        <div className="text-sm font-semibold nex-workspace-text">Stato composer</div>
                                        <div className="mt-1 text-sm nex-workspace-secondary">
                                            {draft.timerMode ? "Invio pianificato" : "Invio immediato"} · {getAudienceLabel(draft)}
                                        </div>
                                    </div>
                                </div>
                            </FDBox>

                            <NotificationComposerSummary draft={draft} selectedSender={selectedSender} />
                        </div>
                    </aside>
                </div>

                <div className="flex flex-col gap-3 border-t nex-workspace-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div
                        className={cx(
                            "flex min-h-[20px] items-center gap-2 text-sm",
                            errorMessage ? "nex-workspace-danger-text" : "nex-workspace-muted"
                        )}
                    >
                        {errorMessage ? <AlertCircleIcon size={16} /> : <CheckIcon size={16} />}
                        <span>
                            {errorMessage ?? "Composer pronto. Verifica contenuto, audience e pianificazione prima dell'invio."}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <FDButton variant="ghost" color="neutral" onClick={resetComposer} disabled={sending}>
                            Reset
                        </FDButton>
                        <FDButton variant="ghost" color="neutral" onClick={closeComposer} disabled={sending}>
                            Chiudi
                        </FDButton>
                        <FDButton
                            variant="solid"
                            color="primary"
                            onClick={submit}
                            loading={sending}
                            icon={<SendIcon size={16} />}
                            className="shadow-sm"
                        >
                            Invia notifica
                        </FDButton>
                    </div>
                </div>
        </FDDialog>
    );
};