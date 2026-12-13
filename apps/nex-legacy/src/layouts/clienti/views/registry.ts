// src/layouts/clienti/views/registry.ts
import { ViewDefinition } from "../types/view";
import { FidoView, FidoFilters } from "./FidoView";
import { AnagraficaView } from "./AnagraficaView";
import { BackordersView } from "./BackordersView";
import { CustomerNotesManagerView } from "components/UI/panels/customerNotes/CustomerNotesManagerView";

export const viewsRegistry: ViewDefinition<any>[] = [
    { id: "anagrafica", label: "Anagrafica", Component: AnagraficaView },
    { id: "fido", label: "Fido", Component: FidoView, FiltersExtra: FidoFilters as ViewDefinition<any>["FiltersExtra"] },
    { id: "backorders", label: "Back orders", Component: BackordersView },
    { id: "reportNoteClienti", label: "Note clienti", Component: CustomerNotesManagerView },
];
