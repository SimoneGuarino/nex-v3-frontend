import React, { useEffect, useRef, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import { restartMepaComponents, type MepaComponentRestartPlan } from "../../fetchData/mepaAi";
import type { MepaWorkspaceExecution } from "../../domain/workspace.types";
import { workspaceExecutionComponentLabel } from "../../utils/tender";

import { getRestartOptions, defaultRestartComponent } from "./componentRestartOptions";

export function ComponentRestartPanel({ tenderId, execution, onAccepted }: { tenderId: string; execution: MepaWorkspaceExecution; onAccepted: () => void }) {
    const options = getRestartOptions(execution.components);
    const [component, setComponent] = useState(() => defaultRestartComponent(options));
    const [mode, setMode] = useState<"SINGLE" | "CASCADE">("CASCADE");
    const [plan, setPlan] = useState<MepaComponentRestartPlan | null>(null);
    const [busy, setBusy] = useState(false);
    const [accepted, setAccepted] = useState(false);
    const [error, setError] = useState("");
    const controller = useRef<AbortController | null>(null);
    const inFlight = useRef(false);
    const mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort(); }; }, []);
    const runnable = execution.terminal && execution.executionOwner === "COMPONENT_DAG" && Boolean(execution.executionId) && Boolean(component) && !busy && !accepted;
    const submit = async (confirm: boolean) => {
        if (!runnable || inFlight.current || (confirm && !plan)) return;
        inFlight.current = true;
        setBusy(true); setError("");
        controller.current = new AbortController();
        try {
            const result = await restartMepaComponents({ abortController: controller, tenderId, executionId: execution.executionId!, component, mode, ...(confirm && plan ? { confirmationToken: plan.confirmationToken } : {}) });
            if (!mounted.current) return;
            if (!result.success || !result.data) throw new Error("Risposta del backend non valida.");
            if (confirm) {
                if (!result.data.accepted) throw new Error("Riavvio non confermato dal backend.");
                setPlan(null); setAccepted(true); onAccepted();
            } else setPlan(result.data);
        } catch (e: any) {
            if (!mounted.current) return;
            setError(String(e?.payload?.error ?? e?.message ?? "Operazione non riuscita. Aggiorna lo stato prima di riprovare."));
            setPlan(null);
        } finally { inFlight.current = false; if (mounted.current) setBusy(false); }
    };
    if (!options.length || execution.executionOwner !== "COMPONENT_DAG") return null;
    const inputClass = "w-full rounded-xl border border-slate-200 bg-white p-2 text-sm dark:border-neutral-700 dark:bg-neutral-900";
    return <section className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900" aria-label="Riavvio selettivo pipeline">
        <div className="flex items-center gap-2 text-sm font-bold"><FiRefreshCw /> Riavvio selettivo</div>
        <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Riprendi dal componente scelto e rigenera solo le fasi che ne dipendono. Documenti e componenti a monte non vengono rielaborati.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">Componente di partenza<select className={inputClass} value={component} disabled={!runnable} onChange={e => { setComponent(e.target.value); setPlan(null); setError(""); }}>
                {options.map(c => <option key={c.component} value={c.component}>{workspaceExecutionComponentLabel(c.component)}</option>)}
            </select></label>
            <label className="text-xs font-medium">Modalità<select className={inputClass} value={mode} disabled={!runnable} onChange={e => { setMode(e.target.value as "SINGLE" | "CASCADE"); setPlan(null); setError(""); }}>
                <option value="CASCADE">Riparti da qui e prosegui</option><option value="SINGLE">Solo questo componente (se indipendente)</option>
            </select></label>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">I risultati a valle devono essere rigenerati se dipendono dal componente selezionato. Il backend verifica il DAG prima del riavvio.</p>
        {plan && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            <p className="font-semibold">{plan.components.length} componenti da rielaborare</p>
            <p className="mt-1">{plan.components.map(workspaceExecutionComponentLabel).join(" → ")}</p>
            <p className="mt-2">Preservati: {plan.preserved.map(workspaceExecutionComponentLabel).join(", ") || "nessuno"}.</p>
            {plan.components.includes("PRODUCT_EXTRACTION") && <p className="mt-2 font-medium">Verranno riestratti anche i prodotti: le nuove righe richiederanno una nuova verifica. Il backend protegge le righe già revisionate o inserite manualmente.</p>}
            <p className="mt-2">I risultati precedenti coinvolti non saranno considerati correnti fino alla rigenerazione. La valutazione può consumare risorse AI.</p>
        </div>}
        {error && <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-300">{error}</p>}
        {accepted && <p role="status" className="mt-3 text-xs text-emerald-700 dark:text-emerald-300">Riavvio accettato. Il worker elaborerà i componenti in coda.</p>}
        {!execution.terminal && <p className="mt-3 text-xs text-slate-500">Attendi la conclusione dell'elaborazione corrente.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={!runnable} onClick={() => void submit(Boolean(plan))} className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? "Verifica in corso…" : plan ? "Conferma riavvio" : "Verifica riavvio"}</button>
            {plan && <button type="button" disabled={busy} onClick={() => setPlan(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700">Annulla</button>}
        </div>
    </section>;
}
