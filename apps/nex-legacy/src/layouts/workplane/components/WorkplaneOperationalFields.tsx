import { FDBox } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FiTruck } from "react-icons/fi";
import type { OperationalTaskDraft } from "../operationalDraft";
import type { WorkplaneCustomerOption } from "../types";
import WorkplaneCustomerPicker from "./WorkplaneCustomerPicker";
import WorkplaneProductLines from "./WorkplaneProductLines";

type Props = {
    draft: OperationalTaskDraft;
    onChange: (changes: Partial<OperationalTaskDraft>) => void;
    disabled?: boolean;
    initialCustomer?: WorkplaneCustomerOption | null;
};

/** Identical operational data UI in create and edit; Logistics resolves IDs again on save. */
export default function WorkplaneOperationalFields({ draft, onChange, disabled = false, initialCustomer = null }: Props) {
    return (
        <>
            <FDBox variant="solid" color="light" radius="xl" border shadow="sm" className="min-w-0 border-slate-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
                <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-neutral-700 sm:px-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><FiTruck aria-hidden="true" size={21} /></span>
                    <div className="min-w-0"><h3 className="text-sm font-bold text-slate-900 dark:text-white">{draft.partyType === "SUPPLIER" ? "Fornitore e spedizione" : "Cliente e spedizione"}</h3><p className="text-xs text-slate-500 dark:text-slate-400">Dati separati dal titolo per filtri e statistiche future</p></div>
                </header>
                <div className="grid min-w-0 grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
                    <div className="sm:col-span-2">
                        <WorkplaneCustomerPicker key={draft.partyType} partyType={draft.partyType} value={draft.customerId} initialSelection={initialCustomer} disabled={disabled}
                            onChange={(customerId) => onChange({ customerId })} />
                    </div>
                    <FDInput label="Numero spedizione" value={draft.shipmentNumber} maxLength={180} required fullWidth disabled={disabled}
                        onChange={(event) => onChange({ shipmentNumber: event.target.value })} />
                    <FDSelect label="Corriere" fullWidth menuPortal disabled={disabled} value={draft.carrier ?? "unknown"}
                        options={[{ value: "unknown", label: "Da definire" }, { value: "BRT", label: "Brt" },
                            { value: "GLS", label: "Gls" }, { value: "TNT", label: "Tnt" },
                            { value: "ALTO", label: "Alto" }, { value: "SUPPLIER_COURIER", label: "Coriere Fornitore" }]}
                        onChange={(value) => onChange({ carrier: value === "BRT" || value === "GLS" || value === "TNT" || value === "ALTO" || value === "SUPPLIER_COURIER" ? value : null })} />
                    <FDInput label="Numero pratica" value={draft.practiceReference ?? ""} maxLength={160} fullWidth disabled={disabled}
                        onChange={(event) => onChange({ practiceReference: event.target.value || null })} />
                    <div className="sm:col-span-2">
                        <FDSelect label="Assicurazione" fullWidth menuPortal disabled={disabled} value={draft.insured === null ? "unknown" : draft.insured ? "yes" : "no"}
                            options={[{ value: "unknown", label: "Da definire" }, { value: "yes", label: "Sì" }, { value: "no", label: "No" }]}
                            onChange={(value) => onChange({ insured: value === "yes" ? true : value === "no" ? false : null })} />
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">L'assicurazione si riferisce all'intera spedizione.</p>
                    </div>
                </div>
            </FDBox>
            <FDBox variant="solid" color="light" radius="xl" border shadow="sm" className="min-w-0 border-slate-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
                <WorkplaneProductLines value={draft.products} disabled={disabled} onChange={(products) => onChange({ products })} />
            </FDBox>
        </>
    );
}
