import { AllowedFidoRequestStatus } from "../gestioneRichieste/types/fidoRequestTypes";

export interface StatusStyle {
  color: string;
  backgroundColor: string;
}

export function generateFidoRequestStatusColor(
  requestStatusNumber: AllowedFidoRequestStatus,
  darkMode: boolean
): StatusStyle {
  switch (requestStatusNumber) {
    case 0: // in attesa
      return { color: "#9a9a9a", backgroundColor: darkMode ? "#cccccc26" : "#ccc" };
    case 1: // in lavorazione
      return { color: "#b9981f", backgroundColor: darkMode ? "#fdd85140" : "#fdd851" };
    case 2: // approvata
      return { color: "#689503", backgroundColor: darkMode ? "#9eff001c" : "#8de30045" };
    case 3: // rifiutata
      return { color: "#b94d1f", backgroundColor: darkMode ? "#ff280026" : "#ffbfb3" };
    default:
      return { color: "#9a9a9a", backgroundColor: darkMode ? "#cccccc26" : "#ccc" };
  }
}
