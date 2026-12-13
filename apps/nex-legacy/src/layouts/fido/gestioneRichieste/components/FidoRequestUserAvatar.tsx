/**
 * Adattatore fra il DTO delle richieste fido e il componente UserAvatar condiviso.
 * Il componente globale resta l'unica autorità per iniziali, anteprima e apertura della scheda.
 */
import { UserAvatar } from "examples/Navbars/components/userInfo";
import { FidoUserDetailsDTO } from "../types/fidoRequestTypes";

/** Proprietà minime richieste dal renderer condiviso del pannello laterale. */
type FidoRequestUserAvatarProps = {
    actor?: FidoUserDetailsDTO;
    sourceLabel: string;
};

/** Verifica l'ObjectId prima di renderlo come ingresso alla scheda globale. */
export function normalizeFidoUserId(value: unknown): string | null {
    // La normalizzazione elimina spazi accidentali provenienti da documenti storici.
    const normalized = String(value ?? "").trim();
    // Solo i 24 caratteri esadecimali di un ObjectId MongoDB attivano il collegamento.
    return /^[a-f\d]{24}$/i.test(normalized) ? normalized : null;
}

/** Divide il nome storico soltanto quando l'anagrafica corrente non è disponibile. */
export function splitHistoricalFullName(value: unknown): { nome: string; cognome: string } {
    // Gli spazi ripetuti vengono rimossi per ottenere un fallback visuale stabile.
    const parts = String(value ?? "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    // Il primo elemento alimenta `name`, preservando il comportamento globale basato sul nome.
    const nome = parts.shift() ?? "Utente";
    // Gli elementi restanti vengono mostrati come cognome senza influire sulle iniziali correnti.
    return { nome, cognome: parts.join(" ") };
}

/** Renderizza foto o iniziale e abilita l'anteprima quando l'attore possiede un ID valido. */
export const FidoRequestUserAvatar: React.FC<FidoRequestUserAvatarProps> = ({
    actor,
    sourceLabel,
}) => {
    // Il profilo aggregato ha priorità sui dati denormalizzati salvati al momento della richiesta.
    const profile = actor?.Utente;
    // L'ID aggregato e quello storico rappresentano la stessa identità canonica.
    const userId = normalizeFidoUserId(profile?._id ?? actor?.ID);
    // Il fallback garantisce una rappresentazione leggibile anche per richieste molto vecchie.
    const historicalName = splitHistoricalFullName(actor?.NomeCompleto);
    // Il nome viene passato separatamente dal cognome, senza comporre nuove iniziali nel modulo fido.
    const nome = String(profile?.nome ?? historicalName.nome);
    // Il cognome serve al tooltip e all'anteprima, lasciando invariata la logica interna di UserAvatar.
    const cognome = String(profile?.cognome ?? historicalName.cognome);

    return (
        <UserAvatar
            src={profile?.immagini?.avatar ?? null}
            name={nome}
            cognome={cognome}
            size={8}
            textSize="xs"
            cover={{ src: profile?.immagini?.cover ?? null, active: Boolean(userId) }}
            bio={profile?.biografia ?? undefined}
            userId={userId}
            profileSourceLabel={sourceLabel}
        />
    );
};
