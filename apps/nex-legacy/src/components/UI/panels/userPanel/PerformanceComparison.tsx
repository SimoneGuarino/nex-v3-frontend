import React from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import type { UserPerformanceSummary } from './types';
import { comparisonRows } from './presentation';
import { displayNumber } from './uiModel';

export function PerformanceComparison({summary,fallback}:{summary:UserPerformanceSummary;fallback:React.ReactNode}) {
    const rows=React.useMemo(()=>comparisonRows(summary),[summary]);
    if(rows===null)return <>{fallback}</>;
    if(!rows.length)return <p>Nessun andamento disponibile.</p>;
    return <section className="space-y-2" aria-label="Confronto fatturato"><h4 className="font-semibold">Andamento fatturato</h4>
        <div className="h-64 min-w-0"><ResponsiveContainer width="100%" height="100%"><LineChart data={rows}><CartesianGrid strokeDasharray="3 3" stroke="var(--nex-color-border)"/><XAxis tick={{fill:"var(--nex-color-text-muted)"}} dataKey="index" tickFormatter={(v:unknown)=>String(Number(v)+1)}/><YAxis tick={{fill:"var(--nex-color-text-muted)"}} tickFormatter={(v:unknown)=>displayNumber(Number(v),'currency')}/><Tooltip contentStyle={{backgroundColor:"var(--nex-color-surface-overlay)",borderColor:"var(--nex-color-border)",color:"var(--nex-color-text-primary)"}} labelFormatter={(v:unknown)=>{const row=rows.find(r=>r.index===Number(v));return row?`Corrente: ${row.currentDate??'—'} · Precedente: ${row.previousDate??'—'}`:String(v);}} formatter={(v:unknown)=>displayNumber(typeof v==='number'?v:null,'currency')}/><Legend/><Line type="linear" dataKey="current" name="Periodo corrente" stroke="var(--nex-color-info)" connectNulls={false} dot={{r:2}} isAnimationActive={false}/><Line type="linear" dataKey="previous" name="Periodo precedente" stroke="var(--nex-color-text-secondary)" connectNulls={false} dot={{r:2}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
        <p className="text-xs opacity-70">Posizione nel periodo ({summary.context?.granularity==='month'?'mese':'giorno'}). I punti mancanti non sono interpretati come zero.</p><details><summary>Valori e date delle serie</summary>{fallback}</details>
    </section>;
}
