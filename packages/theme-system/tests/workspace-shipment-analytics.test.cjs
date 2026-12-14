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
    const out = ts.transpileModule(read('packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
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
const colorTokens=new Set(["#2563eb", "var(--nex-color-info)", "bg-blue-50", "nex-op-panel-info-bg", "dark:bg-blue-500/10", "text-blue-700", "nex-op-info", "dark:text-blue-300", "ring-blue-500/25", "nex-op-product-info-ring", "from-blue-500/15", "via-sky-500/10", "to-transparent", "nex-op-ship-carrier-gradient-info", "#f59e0b", "var(--nex-color-warning)", "bg-amber-50", "nex-op-panel-warning-bg", "dark:bg-amber-500/10", "text-amber-700", "nex-op-warning", "dark:text-amber-300", "ring-amber-500/25", "nex-op-product-warning-ring", "from-amber-500/15", "via-orange-500/10", "nex-op-ship-carrier-gradient-warning", "#10b981", "var(--nex-color-success)", "bg-emerald-50", "nex-op-panel-success-bg", "dark:bg-emerald-500/10", "text-emerald-700", "nex-op-panel-success-text", "dark:text-emerald-300", "ring-emerald-500/25", "nex-op-product-success-ring", "from-emerald-500/15", "via-teal-500/10", "nex-op-ship-carrier-gradient-success", "#8b5cf6", "var(--nex-color-evolution-ink)", "bg-violet-50", "nex-op-profile-evolution-bg", "dark:bg-violet-500/10", "text-violet-700", "nex-op-profile-evolution-text", "dark:text-violet-300", "ring-violet-500/25", "nex-op-product-evolution-ring", "from-violet-500/15", "via-purple-500/10", "nex-op-ship-carrier-gradient-evolution", "focus:ring-blue-500/40", "nex-op-ship-focus", "bg-gradient-to-br", "from-slate-950", "to-slate-800", "text-white", "border-white/10", "dark:from-white/10", "dark:to-white/5", "nex-op-ship-metric-emphasis", "bg-white/80", "dark:bg-white/[0.04]", "border-black/5", "dark:border-white/10", "nex-op-ship-analytics-surface", "text-white/60", "nex-op-secondary", "text-slate-500", "nex-op-muted", "dark:text-slate-400", "nex-op-text", "text-slate-950", "dark:text-white", "text-white/55", "bg-white/10", "nex-op-ship-icon", "bg-slate-100", "text-slate-600", "dark:bg-white/10", "dark:text-slate-300", "text-white/70", "text-white/90", "text-slate-700", "dark:text-slate-200", "bg-white/95", "nex-op-analytics-tooltip", "border-slate-200", "nex-op-border", "dark:bg-slate-950/95", "bg-white/70", "nex-op-panel-surface", "hover:bg-white", "nex-op-hover", "dark:bg-white/[0.035]", "dark:hover:bg-white/[0.07]", "text-slate-800", "dark:text-slate-100", "border-violet-300", "nex-op-profile-evolution-border", "bg-violet-100", "dark:border-violet-400/30", "dark:bg-violet-500/15", "border-slate-300", "nex-op-panel-border-strong", "dark:border-white/15", "dark:bg-white/[0.06]", "bg-slate-200/80", "nex-op-panel-subtle", "border-violet-200/70", "dark:border-violet-400/15", "bg-white/65", "ring-black/5", "nex-op-status-ring-neutral", "dark:ring-white/10", "text-violet-800", "dark:text-violet-200", "text-violet-600", "bg-white/90", "dark:bg-neutral-950/80", "bg-gradient-to-b", "bg-gradient-to-r", "from-transparent", "via-transparent", "via-75%", "to-white/90", "dark:to-neutral-950/80", "nex-op-ship-carrier-fade", "bg-slate-950", "bg-slate-50/80", "nex-op-ship-analytics-subtle", "text-slate-900", "rgba(255,255,255,0.92)", "var(--nex-color-surface-subtle)", "bg-white/60", "dark:bg-white/[0.03]", "text-rose-600", "nex-op-danger", "dark:text-rose-300", "text-emerald-600", "border-rose-200", "bg-rose-50", "text-rose-700", "dark:border-rose-400/25", "dark:bg-rose-400/10", "dark:text-rose-200", "nex-op-status-danger", "border-emerald-200", "dark:border-emerald-400/25", "dark:bg-emerald-400/10", "dark:text-emerald-200", "nex-op-status-success", "bg-slate-50", "dark:bg-white/5", "nex-op-status-neutral", "#3b82f6", "#14b8a6", "var(--nex-color-core-ink)", "bg-slate-950/95", "text-slate-300", "border-rose-400/30", "bg-rose-400/10", "text-rose-200", "border-emerald-400/30", "bg-emerald-400/10", "text-emerald-200", "bg-white/5", "text-slate-200", "bg-blue-400", "nex-op-status-bar-info", "bg-slate-400", "nex-op-status-bar-neutral", "bg-rose-400", "nex-op-status-bar-danger", "bg-emerald-400", "nex-op-status-bar-success", "bg-amber-400", "nex-op-status-bar-warning", "border-slate-200/70", "bg-white/75", "ring-white/60", "dark:ring-white/5", "bg-slate-900", "bg-white/50", "dark:bg-white/[0.05]", "border-neutral-200/80", "from-white", "via-white", "to-neutral-50/80", "dark:border-neutral-800", "dark:from-neutral-950", "dark:via-neutral-950", "dark:to-neutral-900/70", "nex-op-ship-summary", "bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_32%),radial-gradient(circle_at_top_right,rgba(20,184,166,0.12),transparent_28%)]", "nex-op-ship-customer-glow", "bg-slate-50/70", "rgba(148, 163, 184, 0.32)", "var(--nex-color-border-strong)", "rgba(15, 23, 42, 0.06)", "var(--nex-color-hover)", "#94a3b8", "var(--nex-color-text-muted)", "bg-blue-500", "bg-teal-500", "nex-op-ship-core-dot"]);
const contracts={
  "apps/nex-legacy/src/layouts/shipmentCosts/components/kpis/SecondCard.tsx": "16f1326e67e47bb25a2eeca8ad0aad409511cfb66f551803d93b07b3f6f48673",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/kpis/ThirdCard.tsx": "5060d423f81678678e28d565aa69c70de916886a829468764c6577ff71c7173f"
};
function fingerprint(file,body) {
 body=body.replace(/\r\n/g,'\n');
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail){
   const raw=n.getText(source),end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
   const inner=raw.slice(1,-end),tokens=inner.split(/\s+/).filter(Boolean);
   if(colorTokens.has(inner)||!inner.trim()||inner.trim()==='pointer-events-none absolute inset-x-0 top-0 h-30') edits.push([n.getStart(source),n.end,raw[0]+(inner.trim()==='pointer-events-none absolute inset-x-0 top-0 h-30'?inner.trim():'')+raw.slice(-end)]);
   else if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}

for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`shipment analytics ${mode}/${accent}: carrier series and readable surfaces`,()=>{
 const t=getSemanticThemeTokens({mode,accent});const v=k=>t['--nex-color-'+k];
 const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const [role,ink,bg] of [['info','info','info-soft'],['warning','warning','warning-soft'],['success','success','success-soft'],['evolution','evolution-ink','surface-subtle']]){
  assert.ok(resolve(styles['.nex-op-ship-carrier-gradient-'+role].backgroundImage).includes(v(ink)));
  assert.ok(contrast(v(ink),v(bg))>=4.5,ink+'/'+bg);
  for(const key of ['surface','surface-subtle'])assert.ok(contrast(v(ink),v(key))>=3,ink+'/'+key);
  assert.ok(contrast(v('text-primary'),v(bg))>=4.5);assert.ok(contrast(v('text-muted'),v(bg))>=4.5,'muted/'+bg);
 }
 for(const key of ['info','core-ink','text-muted'])assert.ok(contrast(v(key),v('surface-subtle'))>=3,key);
 for(const bg of ['surface','surface-subtle','surface-overlay','surface-elevated'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(contrast(v(fg),v(bg))>=4.5,fg+'/'+bg);
 assert.equal(resolve(styles['.nex-op-ship-core-dot'].backgroundColor),v('core-ink'));
 assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-ship-analytics-subtle'].backgroundColor),v('surface-subtle'));
});
test('carrier and customer analytics preserve non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s).sha256,h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,h,f);for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|ring-offset|from|via|to)-(?:neutral|gray|slate|white|black|emerald|amber|sky|rose|violet|blue|teal|orange|purple)(?:-\d+)?\b/,f);assert.doesNotMatch(s,/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b|rgba\(/i,f);}
});
test('carrier identities, chart semantics and sign of customer differences remain explicit',()=>{
 const a=read(Object.keys(contracts)[0]),b=read(Object.keys(contracts)[1]);
 for(const [code,token] of [['GLS','info'],['BRT','warning'],['TNT','success'],['OTHER','evolution-ink']])assert.match(a,new RegExp(code+String.raw`: \{[\s\S]*?color: "var\(--nex-color-`+token+String.raw`\)"`));
 assert.match(b,/if \(value > 0\) return "var\(--nex-color-info\)";/);assert.match(b,/return "var\(--nex-color-core-ink\)";/);
 assert.match(b,/row\.totaleDifferenza < 0\s*\? "nex-op-status-success"\s*:\s*row\.totaleDifferenza > 0\s*\? "nex-op-status-danger"/);
 assert.match(b,/dataKey="totaleFatturato"/);assert.match(b,/fill="var\(--nex-color-text-muted\)"/);
 assert.notEqual(fingerprint(Object.keys(contracts)[1],b.replace('if (value > 0) return "var(--nex-color-info)"','if (value < 0) return "var(--nex-color-info)"')).sha256,contracts[Object.keys(contracts)[1]]);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shipment carrier gradients and FD chart surfaces',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-fd-box.nex-op-ship-analytics-surface','.nex-fd-box.nex-op-ship-analytics-subtle','.nex-fd-box.nex-op-ship-metric-emphasis','.nex-op-ship-carrier-gradient-evolution','.nex-op-ship-customer-glow','.nex-op-ship-core-dot'])assert.ok(markup.includes(key),key);});
