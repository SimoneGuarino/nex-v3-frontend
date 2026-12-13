/**
 * Questo file presenta e invia il form di compilazione monetaria manuale previsto dalla Fase 2.
 * Mostra i dati identificativi, consente di modificare TTRAS e REAL, raccoglie una motivazione facoltativa e visualizza una preview informativa.
 * Il componente protegge retry e doppio submit; il calcolo definitivo, l'identità dell'operatore e l'autorizzazione restano responsabilità del backend.
 * Dipende dal design system FD, dal client HTTP dedicato e dalle regole di validazione condivise della sezione Costi spedizione.
 */

// useCallback mantiene stabili gli handler, mentre useRef conserva chiave idempotente e richiesta attiva.
import { useCallback, useMemo, useRef, useState } from "react";
// uuid genera una chiave conforme al contratto backend per ogni tentativo logico.
import { v4 as uuidv4 } from "uuid";
// FDBox mantiene il contenitore coerente con le altre card del pannello.
import { FDBox } from "@nex/fd-ui";
// FDButton fornisce azioni accessibili e coerenti con il design system.
import { FDButton } from "@nex/fd-ui";
// FDInput gestisce entrambi i valori monetari modificabili.
import { FDInput } from "@nex/fd-ui";
// FDTextArea raccoglie la motivazione auditabile quando l'utente desidera aggiungerla.
import { FDTextArea } from "@nex/fd-ui";
// enqueueSnackbar comunica esito ed errori con lo stesso sistema del flusso esistente.
import { enqueueSnackbar } from "components/MessageBox";
// Il client dedicato invia i due importi e i metadata ammessi dal requisito.
import {
    manualMonetaryCompletion,
    type ManualMonetaryCompletionResponse,
} from "../../fetchdata/manualMonetaryCompletion";
// La validazione condivisa garantisce le stesse regole nei test e nel form.
import { normalizeOptionalManualReason, validateManualRealInput, validateManualTtrasInput } from "../../helpers/manualCompletion";
// L'icona rende evidente che la preview non sostituisce il calcolo server.
import { IoCalculatorOutline, IoShieldCheckmarkOutline } from "react-icons/io5";

// Le proprietà contengono soltanto dati già presenti nella riconciliazione selezionata.
interface ManualMonetaryCompletionFormProps {
    // reconciliationId identifica il documento aggiornato atomicamente.
    reconciliationId: string;
    // orderNumber permette all'utente di verificare l'ordine prima della conferma.
    orderNumber: string;
    // carrier mostra il vettore anche quando non è configurato.
    carrier?: string | null;
    // competenceMonth espone il periodo senza renderlo modificabile.
    competenceMonth?: string | null;
    // nolo resta un valore AS400 in sola lettura.
    nolo?: number | null;
    // ttras precompila il nuovo campo editabile con il valore già presente nella riconciliazione.
    ttras?: number | null;
    // real precompila il costo corrente quando il form viene riusato per correggere un Matched.
    real?: number | null;
    // initialReason precompila il testo con l'ultima motivazione salvata nell'audit.
    initialReason?: string | null;
    // isEditing distingue i testi della correzione dalla prima chiusura proveniente da Unmatched.
    isEditing?: boolean;
    // expectedVersion abilita il controllo di concorrenza ottimistico.
    expectedVersion: number;
    // onCompleted permette al contenitore di aggiornare KPI e tabelle dopo il commit.
    onCompleted: (response: ManualMonetaryCompletionResponse) => void;
    // onCancel chiude il pannello senza modificare dati.
    onCancel: () => void;
}

// formatMoney rende leggibili anche valori null senza inventare importi.
function formatMoney(value?: number | null): string {
    // I valori mancanti vengono dichiarati esplicitamente come non disponibili.
    if (typeof value !== "number" || !Number.isFinite(value)) return "N.D.";
    // Intl applica valuta e separatori italiani senza style inline.
    return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}

// formatEditableMoneyInput prepara un valore numerico per un campo testuale con separatore italiano.
function formatEditableMoneyInput(value?: number | null): string {
    // Un dato mancante produce un campo vuoto che l'utente deve compilare consapevolmente.
    if (typeof value !== "number" || !Number.isFinite(value)) return "";
    // La virgola rende immediatamente naturale la modifica senza aggiungere decimali artificiali.
    return String(value).replace(".", ",");
}

// extractErrorMessage normalizza le diverse forme di errore prodotte da FetchData.
function extractErrorMessage(error: unknown): string {
    // Il cast è limitato alla lettura difensiva dei messaggi restituiti dal client.
    const candidate = error as { message?: string | { msg?: string }; msg?: string };
    // Un messaggio annidato ha priorità perché contiene normalmente la spiegazione backend.
    if (typeof candidate?.message === "object" && typeof candidate.message?.msg === "string") return candidate.message.msg;
    // Un normale Error mantiene il proprio messaggio.
    if (typeof candidate?.message === "string") return candidate.message;
    // Alcune risposte applicative espongono direttamente msg.
    if (typeof candidate?.msg === "string") return candidate.msg;
    // Il fallback evita dettagli tecnici non comprensibili.
    return "Impossibile completare la chiusura monetaria. Riprova o contatta un tecnico.";
}

// Il componente isola l'intero ciclo di vita della richiesta monetaria.
export function ManualMonetaryCompletionForm({
    reconciliationId,
    orderNumber,
    carrier,
    competenceMonth,
    nolo,
    ttras,
    real,
    initialReason,
    isEditing = false,
    expectedVersion,
    onCompleted,
    onCancel,
}: ManualMonetaryCompletionFormProps) {
    // ttrasInput parte dal valore della riconciliazione e conserva il formato digitato dall'utente.
    const [ttrasInput, setTtrasInput] = useState(() => formatEditableMoneyInput(ttras));
    // realInput parte dal valore corrente in modifica e resta vuoto soltanto nella prima compilazione.
    const [realInput, setRealInput] = useState(() => formatEditableMoneyInput(real));
    // reason parte dall'ultimo audit disponibile e resta liberamente modificabile dall'utente.
    const [reason, setReason] = useState(() => String(initialReason ?? ""));
    // attempted abilita i messaggi di errore dopo la prima conferma.
    const [attempted, setAttempted] = useState(false);
    // submitting impedisce il doppio click durante la richiesta.
    const [submitting, setSubmitting] = useState(false);
    // idempotencyKeyRef mantiene la stessa chiave durante eventuali retry della stessa operazione.
    const idempotencyKeyRef = useRef(uuidv4());
    // abortControllerRef consente di interrompere in sicurezza una richiesta ancora attiva.
    const abortControllerRef = useRef<AbortController | null>(null);
    // parsedReal applica la regola zero, finito e massimo due decimali.
    const parsedReal = useMemo(() => validateManualRealInput(realInput), [realInput]);
    // parsedTtras applica al nuovo campo le stesse regole monetarie usate per REAL.
    const parsedTtras = useMemo(() => validateManualTtrasInput(ttrasInput), [ttrasInput]);
    // realIsValid converte il risultato della funzione condivisa in una condizione esplicita.
    const realIsValid = parsedReal.error === null && parsedReal.value !== null;
    // ttrasIsValid impedisce l'invio di un trasporto vuoto o non conforme dal nuovo frontend.
    const ttrasIsValid = parsedTtras.error === null && parsedTtras.value !== null;
    // normalizedReason contiene il testo pulito oppure undefined quando la motivazione viene omessa.
    const normalizedReason = normalizeOptionalManualReason(reason);
    // realError spiega il vincolo funzionale nel punto di inserimento.
    const realError = attempted && !realIsValid
        ? "Inserisci un importo maggiore o uguale a zero con massimo due decimali."
        : undefined;
    // ttrasError rende visibile la stessa regola direttamente sotto il campo Trasporto.
    const ttrasError = attempted && !ttrasIsValid
        ? "Inserisci un importo maggiore o uguale a zero con massimo due decimali."
        : undefined;
    // previewDiff è soltanto un supporto visivo e non viene inviato al server.
    const previewDiff = realIsValid && ttrasIsValid
        ? Math.round((Number(parsedTtras.value) - Number(parsedReal.value)) * 100) / 100
        : null;

    // handleSubmit valida il riepilogo e invia una sola richiesta logica.
    const handleSubmit = useCallback(async () => {
        // La UI mostra gli errori anche quando la conferma viene tentata subito.
        setAttempted(true);
        // Un form incompleto non produce traffico né modifiche.
        if (!realIsValid || !ttrasIsValid || parsedReal.value === null || parsedTtras.value === null || submitting) return;
        // Il lock viene attivato prima della chiamata per bloccare doppi submit ravvicinati.
        setSubmitting(true);
        // Un controller nuovo appartiene esclusivamente a questa richiesta.
        const controller = new AbortController();
        // Il riferimento permette la cancellazione dal pulsante Annulla.
        abortControllerRef.current = controller;
        try {
            // Il backend riceve entrambi gli importi validati, l'eventuale motivazione e i metadata di sicurezza.
            const response = await manualMonetaryCompletion({
                // L'id resta nel path e non viene duplicato nel body.
                reconciliationId,
                // Il payload rispetta il contratto esatto della Fase 2.
                payload: {
                    // parsedReal.value è già un numero valido secondo le regole UI.
                    real: parsedReal.value,
                    // parsedTtras.value contiene il valore precompilato o modificato e validato dall'utente.
                    ttras: parsedTtras.value,
                    // La motivazione viene inviata soltanto quando contiene testo dopo la normalizzazione.
                    ...(normalizedReason ? { reason: normalizedReason } : {}),
                    // La stessa chiave rende sicuro un retry dopo una risposta persa.
                    idempotencyKey: idempotencyKeyRef.current,
                    // La versione impedisce di sovrascrivere modifiche concorrenti.
                    expectedVersion,
                },
                // La chiusura del pannello può interrompere la richiesta.
                abortController: controller,
            });
            // Il messaggio conferma che il commit backend è terminato.
            enqueueSnackbar(response.msg || "Compilazione monetaria completata.", {
                // Il titolo distingue chiaramente un esito positivo.
                title: "Operazione completata",
                // Il tipo applica la semantica visuale accessibile già usata nel progetto.
                type: "success",
            });
            // Il contenitore aggiorna tutte le viste soltanto dopo il successo.
            onCompleted(response);
        } catch (error: unknown) {
            // Una cancellazione volontaria non deve essere mostrata come errore.
            if (controller.signal.aborted) return;
            // Gli errori di validazione, concorrenza e feature flag restano leggibili.
            enqueueSnackbar(extractErrorMessage(error), {
                // Il titolo identifica un'operazione non conclusa.
                title: "Compilazione non completata",
                // Il tipo error rende il feedback coerente con gli altri flussi.
                type: "error",
            });
        } finally {
            // Il riferimento viene pulito soltanto se appartiene alla richiesta appena conclusa.
            if (abortControllerRef.current === controller) abortControllerRef.current = null;
            // Il bottone torna disponibile per un retry idempotente.
            setSubmitting(false);
        }
    }, [expectedVersion, normalizedReason, onCompleted, parsedReal, parsedTtras, realIsValid, reconciliationId, submitting, ttrasIsValid]);

    // handleCancel interrompe la rete prima di chiudere il pannello.
    const handleCancel = useCallback(() => {
        // La richiesta attiva viene annullata senza lasciare callback pendenti.
        abortControllerRef.current?.abort();
        // Il contenitore gestisce la chiusura e la pulizia del pannello.
        onCancel();
    }, [onCancel]);

    // Il layout passa da una colonna mobile a griglie tablet/desktop senza style inline.
    return (
        <div
            className="mx-auto flex w-full max-w-[900px] flex-col gap-4 px-4 py-4 sm:px-5"
            data-tour="shipment-monetary-form"
        >
            {/* La prima card permette di controllare l'identità della riconciliazione. */}
            <FDBox pad="md" radius="xl" fullWidth className="border border-neutral-200 dark:border-neutral-800">
                {/* I dati identificativi si impilano su mobile e si affiancano da tablet. */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* L'ordine non è modificabile perché appartiene al documento sorgente. */}
                    <ReadOnlyValue label="Ordine" value={orderNumber || "N.D."} />
                    {/* Il vettore rimane visibile anche quando non configurato. */}
                    <ReadOnlyValue label="Vettore" value={carrier || "N.D."} />
                    {/* Il mese aiuta a prevenire una chiusura sul periodo errato. */}
                    <ReadOnlyValue label="Mese" value={competenceMonth || "N.D."} />
                </div>
            </FDBox>

            {/* La seconda card separa NOLO in sola lettura dai due importi modificabili. */}
            <FDBox pad="md" radius="xl" fullWidth className="border border-neutral-200 dark:border-neutral-800">
                {/* Il titolo identifica il gruppo dei valori usati nella chiusura. */}
                <h3 className="text-sm font-black text-neutral-950 dark:text-white">Valori monetari</h3>
                {/* Il testo chiarisce quali dati possono essere corretti dall'operatore. */}
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    NOLO resta in sola lettura; verifica o modifica TTRAS e inserisci il costo REAL.
                </p>
                {/* La griglia usa una colonna su mobile e tre da tablet. */}
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    {/* NOLO conserva il valore originario. */}
                    <ReadOnlyValue label="NOLO" value={formatMoney(nolo)} />
                    {/* TTRAS parte dal valore esistente ma consente la correzione manuale richiesta. */}
                    <FDInput
                        // La label mantiene il nome tecnico già mostrato nelle tabelle Costi.
                        label="TTRAS"
                        // text permette di accettare sia il punto sia la virgola durante la digitazione.
                        type="text"
                        // inputMode apre la tastiera decimale sui dispositivi mobili.
                        inputMode="decimal"
                        // Il placeholder comunica il formato monetario atteso.
                        placeholder="0,00"
                        // Il valore controllato conserva la modifica senza conversioni premature.
                        value={ttrasInput}
                        // Ogni modifica aggiorna soltanto lo stato locale del trasporto.
                        onChange={(event) => setTtrasInput(event.target.value)}
                        // L'errore viene mostrato accanto al campo che deve essere corretto.
                        error={ttrasError}
                        // L'helper riassume precisione e limite inferiore.
                        helperText="Importo ≥ 0, massimo due decimali."
                        // fullWidth mantiene allineato il campo nella griglia responsive.
                        fullWidth
                        // Il campo non può cambiare mentre il backend completa la transazione.
                        disabled={submitting}
                    />
                    {/* REAL raccoglie il costo effettivo verificato dall'operatore. */}
                    <FDInput
                        // La label descrive il significato del valore inserito.
                        label="REAL"
                        // text permette anche la virgola senza conversioni premature.
                        type="text"
                        // inputMode apre la tastiera numerica decimale sui dispositivi mobili.
                        inputMode="decimal"
                        // Il placeholder usa il formato italiano atteso.
                        placeholder="0,00"
                        // Il valore controllato preserva l'input dell'utente.
                        value={realInput}
                        // Ogni modifica aggiorna soltanto lo stato locale.
                        onChange={(event) => setRealInput(event.target.value)}
                        // L'errore compare accanto al campo interessato.
                        error={realError}
                        // L'helper riassume i vincoli principali.
                        helperText="Importo ≥ 0, massimo due decimali."
                        // fullWidth rende il campo coerente nella griglia responsive.
                        fullWidth
                        // Il campo resta bloccato durante il commit.
                        disabled={submitting}
                    />
                </div>
            </FDBox>

            {/* La motivazione facoltativa è separata perché, quando presente, verrà mostrata nell'audit Matched. */}
            <FDBox pad="md" radius="xl" fullWidth className="border border-neutral-200 dark:border-neutral-800">
                {/* Il textarea permette di aggiungere contesto senza bloccare la conferma quando resta vuoto. */}
                <FDTextArea
                    // La label segnala esplicitamente che il campo può essere lasciato vuoto.
                    label="Motivazione facoltativa"
                    // Il valore resta controllato dal form.
                    value={reason}
                    // Ogni modifica aggiorna la motivazione locale.
                    onChange={(event) => setReason(event.target.value)}
                    // Nessun limite arbitrario viene aggiunto al testo facoltativo.
                    maxLength={undefined}
                    // Il contatore non è necessario perché il requisito non definisce una lunghezza massima.
                    showCount={false}
                    // Quattro righe mantengono il form compatto ma leggibile.
                    rows={4}
                    // L'helper chiarisce sia la facoltatività sia la destinazione del testo eventualmente inserito.
                    helperText="Facoltativa: se inserita, sarà visibile nei dettagli della riconciliazione."
                    // fullWidth evita restringimenti su mobile.
                    fullWidth
                    // La motivazione non cambia durante il salvataggio.
                    disabled={submitting}
                />
            </FDBox>

            {/* La preview mostra lo scostamento atteso senza sostituire il backend. */}
            <div className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-violet-950 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-100">
                {/* Icona e testo restano affiancati e leggibili. */}
                <div className="flex items-start gap-3">
                    {/* L'icona identifica il contenuto come calcolo. */}
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                        {/* La chiamata funzione segue la convenzione icone compatibile con il progetto. */}
                        {IoCalculatorOutline({ size: 19, "aria-hidden": true })}
                    </span>
                    {/* Il testo include valore e responsabilità server-side. */}
                    <div className="min-w-0">
                        {/* Il risultato compare solo quando REAL è valido. */}
                        <p className="text-sm font-black">Scostamento previsto: {formatMoney(previewDiff)}</p>
                        {/* L'avviso impedisce di confondere la preview con il valore persistito. */}
                        <p className="mt-1 text-xs leading-relaxed opacity-80">
                            Anteprima calcolata come TTRAS − REAL. Arrotondamento e valore definitivo saranno calcolati dal server.
                        </p>
                    </div>
                </div>
            </div>

            {/* Le azioni restano raggiungibili anche nella disposizione mobile. */}
            <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 sm:-mx-5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                {/* Il riepilogo ricorda che l'azione cambia lo stato a MATCHED. */}
                <div className="flex min-w-0 items-start gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    {/* Lo scudo segnala la protezione transazionale e idempotente. */}
                    {/* La chiamata funzione evita incompatibilità JSX delle tipizzazioni react-icons installate. */}
                    {IoShieldCheckmarkOutline({ size: 18, className: "mt-0.5 shrink-0 text-emerald-500", "aria-hidden": true })}
                    {/* Il testo esplicita l'effetto osservabile dopo la conferma. */}
                    <span>
                        {isEditing
                            ? "La conferma aggiornerà i valori del Matched conservando l'origine del match."
                            : "La conferma sposterà immediatamente l'ordine da Unmatched a Matched."}
                    </span>
                </div>
                {/* I pulsanti occupano tutta la larghezza su mobile e restano compatti da tablet. */}
                <div className="flex w-full gap-2 sm:w-auto">
                    {/* Annulla non invia alcuna modifica. */}
                    <FDButton variant="outline" color="light" radius="md" fullWidth disabled={submitting} onClick={handleCancel}>
                        Annulla
                    </FDButton>
                    {/* Conferma è protetto dallo stato submitting. */}
                    <FDButton color="purple" radius="md" fullWidth loading={submitting} disabled={submitting} onClick={handleSubmit}>
                        {submitting ? "Salvataggio..." : isEditing ? "Salva modifiche" : "Conferma compilazione"}
                    </FDButton>
                </div>
            </div>
        </div>
    );
}

// ReadOnlyValue presenta in modo uniforme i dati non modificabili.
function ReadOnlyValue({ label, value }: { label: string; value: string }) {
    // Il contenitore usa contrasto compatibile con tema chiaro e scuro.
    return (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/60">
            {/* La label distingue il significato del valore. */}
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-neutral-400">{label}</p>
            {/* Il valore usa cifre tabulari per facilitare il confronto monetario. */}
            <p className="mt-1 truncate text-sm font-bold tabular-nums text-neutral-900 dark:text-neutral-100">{value}</p>
        </div>
    );
}

// Il default export semplifica l'integrazione nel pannello esistente.
export default ManualMonetaryCompletionForm;
