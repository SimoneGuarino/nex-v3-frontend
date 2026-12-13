import { useMemo } from "react";
import { useGeneralDataContext } from "context/GeneralDataContext";
// L'utility condivisa espone ogni codice principale o aggiuntivo come opzione autonoma.
import { buildAgentCodeOptions, type AgentCodeOption } from "utils/users/agentCodes";

// L'alias mantiene esplicito il significato delle opzioni nel dominio Costi senza duplicarne la struttura.
type ShipmentAgentOption = AgentCodeOption;

/**
 * Recupera dai dati generali tutti i codici assegnati ai commerciali.
 * @returns 
 */
export function useShipmentAgentOptions(): ShipmentAgentOption[] {
    // globalData contiene gli utenti agenti con codice principale ed eventuali codici aggiuntivi.
    const { globalData } = useGeneralDataContext();

    // useMemo ricostruisce le opzioni soltanto quando cambia la lista agenti ricevuta dal contesto.
    return useMemo(() => {
        // Ogni opzione usa il codice come value, quindi tutte le API Costi continuano a ricevere agentCode.
        return buildAgentCodeOptions(globalData?.agents);
    }, [globalData?.agents]);
}

