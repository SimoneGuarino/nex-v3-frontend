import type {PortfolioFilters} from '../../collaboration/contracts';
export const portfolioFilterCount=(filters:PortfolioFilters)=>Object.values(filters).filter(Boolean).length;
export function normalizePortfolioFilters(filters:PortfolioFilters):PortfolioFilters{
    const result={...filters};
    for(const k of ['minValue','maxValue'] as const){const v=result[k]?.trim().replace(',','.');if(v)result[k]=v;else delete result[k];}
    for(const k of Object.keys(result) as (keyof PortfolioFilters)[])if(!result[k])delete result[k];
    return result;
}
export function validatePortfolioFilters(input:PortfolioFilters):string|null{
    const f=normalizePortfolioFilters(input);
    for(const v of [f.minValue,f.maxValue])if(v!==undefined&&(!/^\d{1,13}(\.\d{1,2})?$/.test(v)||Number(v)>1e12))return 'Inserisci importi positivi o zero, con massimo due decimali (senza separatore delle migliaia).';
    if(f.minValue!==undefined&&f.maxValue!==undefined&&Number(f.minValue)>Number(f.maxValue))return 'Il valore minimo deve essere minore o uguale al massimo.';
    for(const v of [f.deadlineFrom,f.deadlineTo])if(v){const d=new Date(v+'T00:00:00Z');if(!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v)return 'Inserisci una data valida.';}
    if(f.deadlineFrom&&f.deadlineTo&&f.deadlineFrom>f.deadlineTo)return 'La scadenza iniziale deve precedere quella finale.';
    if(f.valuePresence==='UNKNOWN'&&(f.minValue||f.maxValue)||f.deadlinePresence==='UNKNOWN'&&(f.deadlineFrom||f.deadlineTo)||f.participants==='WITHOUT'&&f.participantId)return 'Le opzioni selezionate sono incompatibili.';
    return null;
}
