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
      return { color: "var(--nex-color-text-muted)", backgroundColor: "var(--nex-color-surface-subtle)" };
    case 1: // in lavorazione
      return { color: "var(--nex-color-warning)", backgroundColor: "var(--nex-color-warning-soft)" };
    case 2: // approvata
      return { color: "var(--nex-color-success)", backgroundColor: "var(--nex-color-success-soft)" };
    case 3: // rifiutata
      return { color: "var(--nex-color-danger)", backgroundColor: "var(--nex-color-danger-soft)" };
    default:
      return { color: "var(--nex-color-text-muted)", backgroundColor: "var(--nex-color-surface-subtle)" };
  }
}
