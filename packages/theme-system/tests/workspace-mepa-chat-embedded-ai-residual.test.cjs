const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read(f.startsWith('apps/') ? f : 'packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function literals(f,body){
 const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(src.parseDiagnostics.length,0,f);
 // SyntaxKind numeric values are compiler-version dependent; use stable predicate labels.
 const found=[];
 function visit(n){
  const kind=ts.isStringLiteral(n)?'StringLiteral':ts.isNoSubstitutionTemplateLiteral(n)?'NoSubstitutionTemplateLiteral':ts.isTemplateHead(n)?'TemplateHead':ts.isTemplateMiddle(n)?'TemplateMiddle':ts.isTemplateTail(n)?'TemplateTail':null;
  if(kind)found.push({start:n.getStart(src),end:n.end,raw:body.slice(n.getStart(src),n.end),kind});
  ts.forEachChild(n,visit);
 }
 visit(src);return found;
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex')}
function fingerprint(f,body,changes,side,comments=[]){body=body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/chat/ChatTab.tsx": {
    "sha256": "84dcadd1af1f029f1f64c0e7de9998d70f26db99d2944bc4fd907f8c639c9638",
    "changes": [
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"ml-auto border-blue-100 bg-blue-600 text-white dark:border-blue-700 dark:bg-blue-600\"",
        "after": "\"ml-auto nex-op-check-active\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"mr-auto border-slate-200 bg-white text-slate-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100\"",
        "after": "\"mr-auto nex-op-border nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 24,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap items-center gap-2 text-[11px] opacity-80\"",
        "after": "\"mt-3 flex flex-wrap items-center gap-2 text-[11px]\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"border-emerald-100 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"border-amber-100 bg-amber-50/70 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-white text-slate-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-80\"",
        "after": "\"flex items-center gap-2 text-xs font-semibold uppercase tracking-wide\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-product-evolution-text\""
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 dark:border-blue-900/40 dark:from-blue-950/30 dark:to-neutral-900\"",
        "after": "\"rounded-3xl border nex-op-profile-evolution-border nex-op-panel-subtle nex-op-text p-5\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-blue-100 bg-white px-3 py-2 text-left text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-900/40 dark:bg-neutral-950 dark:text-blue-200 dark:hover:bg-blue-950/30\"",
        "after": "\"rounded-2xl border nex-op-panel-border-strong nex-op-panel-surface px-3 py-2 text-left text-xs font-semibold nex-op-accent transition nex-op-collab-option-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-60\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-4 rounded-2xl border nex-op-status-warning px-3 py-2 text-xs leading-5\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-3 rounded-2xl border nex-op-status-warning px-3 py-2 text-xs leading-5\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-product-evolution-text\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"flex h-[calc(100vh-260px)] min-h-[620px] flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-slate-50/70 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"flex h-[calc(100vh-260px)] min-h-[620px] flex-col overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-subtle nex-op-text\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"border-b border-slate-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900 sm:px-5\"",
        "after": "\"border-b nex-op-border nex-op-panel-surface px-4 py-3 sm:px-5\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"truncate text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"truncate text-sm font-bold nex-op-text\""
      },
      {
        "i": 89,
        "kind": "StringLiteral",
        "before": "\"truncate text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"truncate text-xs nex-op-secondary\""
      },
      {
        "i": 98,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-status-neutral px-2 py-1 font-semibold\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-status-neutral px-2 py-1 font-semibold\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-status-neutral px-2 py-1 font-semibold\""
      },
      {
        "i": 108,
        "kind": "StringLiteral",
        "before": "\"max-w-md rounded-3xl border border-dashed border-slate-300 bg-white p-6 dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"max-w-md rounded-3xl border border-dashed nex-op-panel-border-strong nex-op-panel-surface p-6\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"mx-auto text-3xl text-blue-500\"",
        "after": "\"mx-auto text-3xl nex-op-product-evolution-text\""
      },
      {
        "i": 111,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"border-t border-slate-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 sm:p-4\"",
        "after": "\"border-t nex-op-border nex-op-panel-surface p-3 sm:p-4\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950 sm:flex-row sm:items-end\"",
        "after": "\"flex flex-col gap-3 rounded-3xl border nex-op-panel-border-strong nex-op-panel-subtle nex-op-collab-focus-within p-3 sm:flex-row sm:items-end\""
      },
      {
        "i": 115,
        "kind": "StringLiteral",
        "before": "\"min-h-[52px] flex-1 resize-none bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-neutral-100\"",
        "after": "\"min-h-[52px] flex-1 resize-none bg-transparent text-sm nex-op-text nex-op-focus nex-op-collab-placeholder\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-2xl nex-op-portfolio-action px-4 py-3 text-sm font-bold nex-op-portfolio-action-text shadow-lg nex-op-status-action-shadow transition nex-op-portfolio-action-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-60\""
      },
      {
        "i": 121,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 124,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 126,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs leading-5 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3 text-xs leading-5\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"flex items-start gap-2 font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"flex items-start gap-2 font-bold nex-op-text\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 shrink-0 text-blue-500\"",
        "after": "\"mt-0.5 shrink-0 nex-op-info\""
      },
      {
        "i": 131,
        "kind": "StringLiteral",
        "before": "\"mt-2 line-clamp-3 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 line-clamp-3 nex-op-secondary\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[11px] font-semibold text-slate-400\"",
        "after": "\"mt-2 text-[11px] font-semibold nex-op-secondary\""
      },
      {
        "i": 134,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"text-slate-500\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"text-slate-500\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"text-slate-500\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 144,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-4 rounded-2xl nex-op-status-warning p-3 text-xs leading-5\""
      },
      {
        "i": 155,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-blue-100 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50 dark:border-blue-900/50 dark:text-blue-200 dark:hover:bg-blue-950/30\"",
        "after": "\"rounded-full border nex-op-panel-border-strong px-3 py-1 text-xs font-bold nex-op-accent nex-op-collab-option-hover nex-op-focus\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/MepaEmbeddedAiHost.tsx": {
    "sha256": "99b2ec3ea892b3e0d8671ddb593b04deb372432d5b2d7f676e50bed9a501f3a7",
    "changes": [
      {
        "i": 10,
        "kind": "StringLiteral",
        "before": "\"flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-[28px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"h-16 w-16 animate-pulse rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-16 w-16 animate-pulse rounded-full nex-op-skeleton\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"mt-5 h-3 w-40 animate-pulse rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"mt-5 h-3 w-40 animate-pulse rounded-full nex-op-skeleton\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"mt-3 h-8 w-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"mt-3 h-8 w-64 animate-pulse rounded-2xl nex-op-skeleton\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"mt-8 h-11 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"mt-8 h-11 animate-pulse rounded-2xl nex-op-skeleton\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"ring-4 ring-violet-400/55 shadow-[0_0_0_8px_rgba(139,92,246,0.12),0_24px_70px_rgba(139,92,246,0.28)]\"",
        "after": "\"ring-4 nex-op-mepa-ai-attention\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"ring-0 ring-transparent\"",
        "after": "\"ring-0 nex-op-mepa-ai-idle\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"flex h-full min-h-[320px] items-center justify-center rounded-[28px] border border-slate-100 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"flex h-full min-h-[320px] items-center justify-center rounded-[28px] border nex-op-border nex-op-panel-surface p-5\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/mepaEmbeddedAi.adapters.ts": "52c90b3631bfcee38222e13048452713a95c1351b9e08a865e80f4c029b1125a",
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/mepaEmbeddedAi.types.ts": "15ae3e4546b29bc660aa9389f325fb6835f58d319cc9f816fdb3ca476d2a7f2f",
  "apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaEmbeddedAiSession.tsx": "7a8f0f718f3ac421c3ff6c5f1e765cb8efeb03664d9a3210d9020eeab43cb002",
  "apps/nex-legacy/src/layouts/mepaTools/utils/workspaceInteractionLock.ts": "060175b35b5255447918cb8e853fe8afbec2a00af5ed07fb32991b5db7a16c73"
};

const [chat,host]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA chat and embedded AI ${mode}/${accent}: message, diagnostics, composer, focus and AI identity contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover']){for(const r of ['text-primary','text-secondary','text-muted','accent-ink','evolution-ink'])pair(get(r),get(bg));pair(get('focus-ring'),get(bg),3);pair(get('border-strong'),get(bg),3);}
 const user=styles['.nex-op-check-active'];pair(resolve(user.color),resolve(user.backgroundColor));
 for(const role of ['neutral','success','warning']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));
 assert.equal(resolve(styles['.nex-op-product-evolution-text'].color),get('evolution-ink'));
 assert.equal(resolve(styles['.nex-op-mepa-ai-attention']['--tw-ring-color']),`color-mix(in srgb, ${get('evolution-ink')} 55%, transparent)`);
 assert.match(resolve(styles['.nex-op-mepa-ai-attention']['--tw-shadow']),/0 0 0 8px.*12%.*0 24px 70px.*28%/);
 assert.ok(resolve(styles['.nex-op-mepa-ai-attention']['--tw-shadow']).includes(get('evolution-ink')));assert.equal(styles['.nex-op-mepa-ai-idle']['--tw-shadow'],'0 0 transparent');
 assert.equal(resolve(styles['.nex-op-collab-placeholder::placeholder'].color),get('text-muted'));assert.equal(resolve(styles['.nex-op-skeleton'].backgroundColor),get('disabled-bg'));
});
test('MEPA chat and embedded AI preserve exact non-presentation source, geometry and approved literals',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring(?:-offset)?|shadow|outline|from|via|to|placeholder)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|purple|fuchsia|sky|rose|orange|cyan|teal|white|black)(?:-\d+)?\b/);
 assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('MEPA chat and embedded AI fingerprints reject changes to prompts, sources, lifecycle, capabilities and geometry',()=>{
 const mutations=[[chat,[['(override ?? question).trim()','question.trim()'],['!value || isLoading','!value && isLoading'],['event.key === "Enter" && !event.shiftKey','event.key === "Enter"'],['props.onLoadChatMessages?.()','props.onAskAi?.()'],['latestChunks.slice(0, 4)','latestChunks.slice(0, 2)'],['props.vespaScopedHits ?? "n.d."','props.vespaHitsBeforeScope ?? "n.d."'],['disabled={isLoading || !question.trim()}','disabled={false}'],['min-h-[620px]','min-h-[520px]']]], [host,[['canRenameConversation: false','canRenameConversation: true'],['canDeleteConversation: false','canDeleteConversation: true'],['setShouldMount(!lazyMount)','setShouldMount(true)'],['!shouldMount || interactionLock?.locked','!shouldMount'],['void ensureHydrated();','void resetConversation();'],['1200','2000'],['onAbort: abortActiveMessage','onAbort: resetConversation'],['key={`mepa-embedded-ai-${tenderId}`}','key="fixed"'],['interactionLock?.locked ? (','false ? ('],['min-h-[320px]','min-h-[420px]']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA chat provider status and fixed-thread session contracts remain explicit',()=>{
 const s=read(chat),h=read(host);
 for(const x of ['provider === "VESPA" ? "success" : hasFallback ? "warning" : "neutral"','props.fallbackUsed || provider === "MONGO_FALLBACK"','props.onAskAi?.(value)','event.key === "Enter" && !event.shiftKey','latestChunks.slice(0, 4)','props.onLoadChatMessages?.()','providerBadgeClass(message.retrievalProvider)','if (role === "user") return "ml-auto nex-op-check-active"'])assert.ok(s.includes(x),x);
 for(const x of ['canCreateConversation: true','canRenameConversation: false','canDeleteConversation: false','React.lazy(async () =>','await import("../../../AI")','observer.disconnect()','if (!shouldMount || interactionLock?.locked) return;','void ensureHydrated();','source: retry ? "retry" : "input"','onAbort: abortActiveMessage','void resetConversation();','key={`mepa-embedded-ai-${tenderId}`}','interactionLock?.locked ? (','1200','ring-4 nex-op-mepa-ai-attention','ring-0 nex-op-mepa-ai-idle'])assert.ok(h.includes(x),x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared MEPA chat message, composer, focus and AI attention selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-mepa-ai-attention','.nex-op-mepa-ai-idle','.nex-op-check-active','.nex-op-collab-focus-within:focus-within','.nex-op-collab-placeholder::placeholder','.nex-op-portfolio-action-hover:enabled:hover','.nex-op-product-evolution-text','.nex-op-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
