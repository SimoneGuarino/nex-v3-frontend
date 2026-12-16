import { useRef, useState } from "react";
import { FDBox, FDButton, FDDialog, FDInput, FDSelect, FDSwitch, FDTextArea } from "@nex/fd-ui";
import { MdPersonAdd } from "react-icons/md";
import type { RoleOption, UserCreatePayload, UserProfile } from "../model/types";
import { canCreateAccount, createPayloadFromForm, newUserForm, type CreateUserFormState } from "../model/userForm";

interface Props {
    roles: RoleOption[];
    defaultRole: number;
    onCreate: (payload: UserCreatePayload) => Promise<UserProfile>;
    onCreated: (profile: UserProfile) => void;
    onClose: () => void;
}

const steps = ["Account", "Organizzazione", "Profilo"];

export function CreateUserDialog({ roles, defaultRole, onCreate, onCreated, onClose }: Props) {
    const [step, setStep] = useState(0);
    const [form, setForm] = useState(() => newUserForm(defaultRole, roles));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const submitting = useRef(false);
    const roleOptions = roles.map(role => ({ value: role.id, label: role.name }));
    const valid = canCreateAccount(form, roles);
    const set = <K extends keyof CreateUserFormState>(key: K, value: CreateUserFormState[K]) => setForm(old => ({ ...old, [key]: value }));
    const close = () => { if (!submitting.current) onClose(); };
    const submit = async () => {
        if (submitting.current || !valid || step !== 2) return;
        submitting.current = true;
        setSaving(true);
        setError(null);
        try {
            const profile = await onCreate(createPayloadFromForm(form));
            setForm(newUserForm(defaultRole, roles));
            onCreated(profile);
        } catch (reason) {
            setError(String((reason as Error)?.message ?? reason));
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    };
    const field = (key: keyof Pick<CreateUserFormState, "nome" | "cognome" | "username" | "password" | "agente" | "buyer" | "ulterioriAgente" | "magazzino" | "cellulare" | "interno" | "fissoSede" | "sede" | "divisione" | "bu" | "funzione" | "divGeo" | "avatar" | "cover">, label: string, type = "text", helperText?: string) => (
        <FDInput key={key} label={label} animatedLabel={false} variant="filled" radius="xl" size="md" fullWidth type={type} value={form[key]} onChange={event => set(key, event.target.value)} disabled={saving} helperText={helperText} autoComplete={key === "password" ? "new-password" : undefined} />
    );
    return (
        <FDDialog open onClose={close} title="Crea utente" titleIcon={<MdPersonAdd />} size="3xl" disableBackdropClose className="ab-create-user-dialog" customActions={
            <div className="ab-create-user-footer">
                <FDButton variant="ghost" color="neutral" disabled={saving} onClick={close}>Annulla</FDButton>
                {step > 0 && <FDButton variant="soft" color="neutral" disabled={saving} onClick={() => setStep(old => old - 1)}>Indietro</FDButton>}
                {step < 2 ? <FDButton color="primary" variant="solid" disabled={saving || !valid} onClick={() => setStep(old => old + 1)}>Continua</FDButton> :
                    <FDButton color="primary" variant="solid" disabled={!valid || saving} loading={saving} onClick={() => void submit()}>Crea utente</FDButton>}
            </div>
        }>
            <div className="grid min-w-0 gap-4" onKeyDown={event => { if (event.key === "Escape" && event.defaultPrevented) event.stopPropagation(); }}>
                <div className="ab-create-user-steps" aria-label="Avanzamento creazione utente">
                    {steps.map((label, index) => <div key={label} className="ab-create-user-step" aria-current={step === index ? "step" : undefined}>{index + 1}. {label}</div>)}
                </div>
                <p className="text-sm nex-access-secondary">{step === 0 ? "Configura identità, credenziali e ruoli. Tutti i campi di questa sezione sono necessari, tranne i flag operativi e i ruoli aggiuntivi." : step === 1 ? "Configura i dati organizzativi e i codici operativi. Puoi lasciarli vuoti e completarli in seguito." : "Completa il profilo e i recapiti, oppure crea subito l’utente. L’assegnazione ai gruppi avviene separatamente."}</p>
                {error && <FDBox radius="xl" pad="sm" className="nex-access-danger-soft nex-access-danger-text" role="alert">{error}</FDBox>}
                {step === 0 && <>
                    <div className="ab-create-user-fields">
                        {field("nome", "Nome *")}{field("cognome", "Cognome *")}{field("username", "Email / username *", "text")}{field("password", "Password temporanea *", "password", "Minimo 8 caratteri")}
                        <FDSelect label="Ruolo attivo default *" animatedLabel={false} variant="filled" size="md" radius="xl" clearable={false} fullWidth options={roleOptions} value={form.ruolo} disabled={saving} onChange={value => typeof value === "number" && set("ruolo", value)} />
                        <FDSelect label="Multi ruolo" animatedLabel={false} variant="filled" size="md" radius="xl" multiple searchable fullWidth options={roleOptions} value={form.multiRuolo} disabled={saving} onChange={value => Array.isArray(value) && set("multiRuolo", value.map(Number).filter(Number.isFinite))} />
                    </div>
                    <div className="ab-create-user-fields">
                        <FDBox radius="xl" pad="sm" className="nex-access-subtle"><div className="flex items-center justify-between gap-3"><span className="text-sm">Utente disabilitato</span><FDSwitch checked={form.disabilitato} onChange={value => set("disabilitato", value)} ariaLabel="Utente disabilitato" disabled={saving}/></div><p className="mt-1 text-xs nex-access-muted">Blocca login e operatività utente.</p></FDBox>
                        <FDBox radius="xl" pad="sm" className="nex-access-subtle"><div className="flex items-center justify-between gap-3"><span className="text-sm">Abilitato MEPA</span><FDSwitch checked={form.isMEPA} onChange={value => set("isMEPA", value)} ariaLabel="Abilitato MEPA" disabled={saving}/></div><p className="mt-1 text-xs nex-access-muted">Flag operativo per processi MEPA.</p></FDBox>
                    </div>
                </>}
                {step === 1 && <>
                    <h3 className="text-sm font-semibold nex-access-secondary">Codici operativi</h3>
                    <div className="ab-create-user-fields">{field("agente", "Codice agente")}{field("buyer", "Codice buyer")}{field("ulterioriAgente", "Ulteriori agenti", "text", "Separati da virgola")}{field("magazzino", "Magazzino")}</div>
                    <h3 className="text-sm font-semibold nex-access-secondary">Organizzazione</h3>
                    <div className="ab-create-user-fields">{field("sede", "Sede")}{field("divisione", "Divisione")}{field("bu", "BU")}{field("funzione", "Funzione")}{field("divGeo", "Divisione geografica")}</div>
                </>}
                {step === 2 && <>
                    <h3 className="text-sm font-semibold nex-access-secondary">Recapiti</h3>
                    <div className="ab-create-user-fields">{field("cellulare", "Cellulare")}{field("interno", "Interno")}{field("fissoSede", "Fisso sede")}</div>
                    <h3 className="text-sm font-semibold nex-access-secondary">Personalizzazione</h3>
                    <div className="ab-create-user-fields">{field("avatar", "Avatar URL")}{field("cover", "Cover URL")}</div>
                    <FDTextArea label="Biografia" value={form.biografia} rows={3} autoResize={false} onChange={event => set("biografia", event.target.value)} fullWidth disabled={saving} />
                    <FDBox radius="xl" pad="sm" className="nex-access-subtle"><p className="text-sm font-semibold break-words">{form.nome} {form.cognome}</p><p className="text-xs nex-access-muted break-all">{form.username}</p><p className="mt-2 text-xs nex-access-muted">La creazione è immediata e non passa dal draft. Nessun gruppo viene assegnato automaticamente.</p></FDBox>
                </>}
            </div>
        </FDDialog>
    );
}
