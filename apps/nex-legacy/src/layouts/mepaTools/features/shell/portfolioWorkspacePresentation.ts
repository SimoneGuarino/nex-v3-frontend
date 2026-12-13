import type { PortfolioExecution, PortfolioExecutionStatus } from "../../collaboration/contracts";
import type { MepaTenderEconomicSummary } from "../../types";
import { NumberToEuro } from "utils/numberToEuro";

const labels: Record<PortfolioExecutionStatus,{label:string; tooltip:string; tone:string}> = {
    PROCESSING: {label:"Elaborazione AI", tooltip:"Il Tender Assistant sta elaborando o rielaborando la gara. I risultati possono essere ancora incompleti.",tone:"blue"},
    READY: {label:"Workspace pronto", tooltip:"Il workspace è creato e la pipeline AI ha terminato. Puoi consultare i risultati; eventuali verifiche umane restano necessarie. Non indica l'esito commerciale della gara.",tone:"green"},
    NOT_STARTED: {label:"Da elaborare", tooltip:"Il workspace è creato, ma non risulta ancora completata una pipeline AI.",tone:"neutral"},
    FAILED: {label:"Elaborazione fallita", tooltip:"La pipeline AI è terminata senza completare correttamente l’elaborazione della gara (errore o annullamento). Apri il dettaglio e consulta la Diagnostica pipeline AI per individuare i componenti coinvolti e, se autorizzato, avviare una nuova elaborazione. Eventuali risultati parziali non indicano che il workspace sia pronto.",tone:"red"},
    UPDATE_REQUIRED: {label:"Da aggiornare", tooltip:"La documentazione o lo snapshot è cambiato. Il workspace necessita di aggiornamento.",tone:"amber"},
    UNKNOWN: {label:"Non disponibile", tooltip:"Lo stato di elaborazione non è verificabile al momento. Aggiorna il portfolio o consulta il dettaglio.",tone:"neutral"},
};
export function portfolioExecutionPresentation(row:{status:string;execution?:PortfolioExecution}) {
    const valid = row.execution && Object.prototype.hasOwnProperty.call(labels,row.execution.status);
    const fallback: PortfolioExecutionStatus = row.status === 'ANALYSIS_RUNNING' || row.status === 'REBUILDING_FROM_DOCUMENTS' ? 'PROCESSING'
        : row.status === 'REBUILD_FAILED' ? 'FAILED' : row.status === 'DOCUMENTS_DIRTY' ? 'UPDATE_REQUIRED'
        : ['READY_FOR_REVIEW','READY_FOR_QUOTATION','QUOTATION_CREATED'].includes(row.status) ? 'READY'
        : row.status === 'WORKSPACE_CREATED' ? 'NOT_STARTED' : 'UNKNOWN';
    const status = valid && row.execution ? row.execution.status : fallback;
    const item = labels[status];
    return {status,...item,tooltip:item.tooltip+(valid && status==='READY' && row.execution?.hasWarnings ? ' L’elaborazione contiene avvisi: consultali nel dettaglio.' : !valid ? ' Stato derivato dalla registrazione legacy del workspace.' : '')};
}
export function portfolioEconomicPresentation(summary: MepaTenderEconomicSummary | null | undefined) {
    const verified=Boolean(summary?.snapshotId&&summary?.publicationHash);
    const current=(amount:MepaTenderEconomicSummary['estimatedValue']|undefined)=>verified&&amount?.status==='CURRENT'&&amount.currency==='EUR'&&typeof amount.numericValue==='number'&&Number.isFinite(amount.numericValue)&&amount.numericValue>0 ? NumberToEuro({convert:amount.numericValue}) : null;
    const estimated=current(summary?.estimatedValue),base=current(summary?.baseAmount);
    const review=summary?.estimatedValue?.status==='REVIEW_REQUIRED'||summary?.baseAmount?.status==='REVIEW_REQUIRED';
    if(estimated)return {value:estimated,label:'Valore stimato',secondary:base?`Base d’asta: ${base}`:summary?.baseAmount?.status==='REVIEW_REQUIRED'?'Base d’asta da verificare':null};
    if(base)return {value:base,label:'Base d’asta',secondary:summary?.estimatedValue?.status==='REVIEW_REQUIRED'?'Valore stimato da verificare':null};
    return {value:review?'Da verificare':'—',label:review?'Importo non confermato':'Non disponibile',secondary:null};
}
