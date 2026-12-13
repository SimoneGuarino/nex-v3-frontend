import { AllowedFidoRequestStatus } from "layouts/fido/gestioneRichieste/types/fidoRequestTypes";
export function useFidoRequestStatusList(): Record<AllowedFidoRequestStatus, string> {
  return {
    0: "In attesa",
    1: "In lavorazione",
    2: "Approvata",
    3: "Rifiutata",
  };
}
