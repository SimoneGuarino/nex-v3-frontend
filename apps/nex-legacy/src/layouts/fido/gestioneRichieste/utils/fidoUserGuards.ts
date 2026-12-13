import type { UserDetails, UserState } from "types/UserContext";
import { enqueueSnackbar } from "components/MessageBox";

/**
 * Verifica che l'utente sia autenticato e con i dettagli caricati, mostrando
 * un messaggio d'errore uniforme in caso contrario.
 *
 * Controlla sia `undefined` (dettagli mai caricati) sia `null` (dettagli
 * invalidati a runtime da useRetrieveUserInfo dopo un errore HTTP diverso
 * da 401/500, es. durante un cambio ruolo/actAs) — il tipo UserState.details
 * dichiara solo `| undefined`, ma useRetrieveUserInfo scrive anche `null`
 * tramite un cast interno, quindi qui verifichiamo entrambi i casi.
 */
export function requireUserDetails(
    userContext: UserState | null,
): userContext is UserState & { details: UserDetails } {
    if (userContext === null || userContext.details == null) {
        enqueueSnackbar("Utente non loggato o dati utente non disponibili.", { title: "Ops..", variant: "error" });
        return false;
    }
    return true;
}
