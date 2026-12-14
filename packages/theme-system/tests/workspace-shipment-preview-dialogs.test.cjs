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
const colorTokens=new Set(["border-neutral-200", "nex-op-border", "bg-white", "nex-op-panel-surface", "dark:border-neutral-700", "dark:bg-neutral-900/70", "bg-neutral-100", "nex-op-panel-subtle", "text-neutral-600", "nex-op-secondary", "dark:bg-neutral-800", "dark:text-neutral-300", "text-neutral-900", "nex-op-text", "dark:text-neutral-100", "border-emerald-200", "nex-op-product-success-border", "bg-emerald-50/70", "nex-op-product-success-bg", "dark:border-emerald-500/25", "dark:bg-emerald-950/20", "bg-emerald-500", "nex-op-product-success-fill", "text-white", "text-emerald-700", "nex-op-product-success-text", "dark:text-emerald-300", "border-emerald-300", "bg-emerald-100", "dark:border-emerald-500/30", "dark:bg-emerald-500/10", "border-rose-200", "nex-op-product-danger-border", "bg-rose-50/70", "nex-op-product-danger-bg", "dark:border-rose-500/25", "dark:bg-rose-950/20", "bg-rose-500", "nex-op-product-danger-fill", "text-rose-700", "nex-op-product-danger-text", "dark:text-rose-300", "border-rose-300", "bg-rose-100", "dark:border-rose-500/30", "dark:bg-rose-500/10", "border-amber-200", "nex-op-product-warning-border", "bg-amber-50/70", "nex-op-product-warning-bg", "dark:border-amber-500/25", "dark:bg-amber-950/20", "bg-amber-500", "nex-op-product-warning-fill", "text-amber-700", "nex-op-product-warning-text", "dark:text-amber-300", "border-amber-300", "bg-amber-100", "text-amber-800", "dark:border-amber-500/30", "dark:bg-amber-500/10", "border-sky-200", "nex-op-product-info-border", "bg-sky-50/70", "nex-op-product-info-bg", "dark:border-sky-500/25", "dark:bg-sky-950/20", "bg-sky-500", "nex-op-product-info-fill", "text-sky-700", "nex-op-product-info-text", "dark:text-sky-300", "border-sky-300", "bg-sky-100", "dark:border-sky-500/30", "dark:bg-sky-500/10", "text-neutral-500", "nex-op-muted", "dark:text-neutral-400", "text-neutral-950", "dark:text-neutral-50", "bg-neutral-950", "nex-op-neg-submit", "dark:bg-white", "dark:text-neutral-950", "hover:bg-white", "nex-op-hover", "hover:text-neutral-900", "nex-op-hover-text", "dark:hover:bg-neutral-800", "dark:hover:text-neutral-100", "bg-white/80", "bg-emerald-50", "text-neutral-800", "text-emerald-600", "bg-black/45", "nex-op-portfolio-backdrop", "dark:bg-black/60", "bg-gradient-to-br", "nex-op-ship-preview-gradient-success", "from-white", "via-slate-50", "to-emerald-50/60", "dark:from-neutral-900", "dark:via-neutral-900", "dark:to-emerald-950/20", "bg-neutral-50/80", "text-neutral-700", "dark:text-neutral-200", "bg-neutral-400", "nex-op-status-bar-neutral", "bg-blue-50", "text-blue-700", "dark:bg-blue-500/15", "dark:text-blue-300", "bg-blue-500", "nex-op-status-bar-info", "text-blue-800", "dark:text-blue-200", "border-blue-100", "bg-blue-50/70", "dark:border-blue-500/20", "dark:bg-blue-500/10", "dark:bg-emerald-500/15", "nex-op-status-bar-success", "text-emerald-800", "dark:text-emerald-200", "border-emerald-100", "dark:border-emerald-500/20", "bg-rose-50", "dark:bg-rose-500/15", "nex-op-status-bar-danger", "text-rose-800", "dark:text-rose-200", "border-rose-100", "dark:border-rose-500/20", "bg-amber-50", "dark:bg-amber-500/15", "nex-op-status-bar-warning", "dark:text-amber-200", "border-amber-100", "dark:border-amber-500/20", "border-neutral-300", "nex-op-panel-border-strong", "dark:bg-neutral-900/60", "border-neutral-200/80", "bg-white/90", "dark:border-neutral-800", "dark:bg-neutral-900/80", "dark:hover:bg-neutral-900", "text-blue-500", "hover:bg-rose-500", "nex-op-ship-close-hover", "hover:text-white", "nex-op-ship-preview-gradient-info", "to-blue-50/70", "dark:to-blue-950/20", "dark:bg-neutral-950/50", "text-neutral-400", "focus:border-blue-400", "nex-op-neg-field-focus", "focus:ring-blue-500/10", "dark:bg-neutral-900", "dark:text-neutral-500", "text-sky-600", "focus-visible:ring-sky-500", "nex-op-ship-focus", "dark:text-sky-400", "dark:focus-visible:ring-offset-neutral-900", "to-sky-50/60", "dark:to-sky-950/20", "bg-white/75", "dark:bg-neutral-800/80", "text-emerald-900", "dark:text-emerald-100", "bg-sky-50", "text-sky-950", "dark:text-sky-100", "bg-white/70", "dark:bg-neutral-950/40", "bg-sky-600", "bg-neutral-200", "opacity-60", "opacity-70", "bg-sky-50/80", "bg-amber-50/90", "text-amber-950", "dark:text-amber-100", "opacity-75", "bg-slate-950/45", "dark:bg-black/65", "dark:text-white", "dark:bg-neutral-950", "bg-slate-50/80", "nex-op-ship-dialog-footer", "bg-white/95", "dark:bg-neutral-950/95", "text-emerald-500", "bg-slate-900", "nex-op-quote-delegation-step", "dark:text-slate-950", "bg-neutral-50", "focus:ring-sky-500/50", "border-sky-400", "dark:border-sky-500", "focus:ring-violet-500/50", "border-violet-400", "nex-op-product-evolution-border", "bg-violet-50", "nex-op-product-evolution-bg", "dark:border-violet-500", "dark:bg-violet-500/10", "bg-violet-600", "nex-op-product-evolution-fill", "opacity-80", "text-rose-600"]);
const contracts={
  "apps/nex-legacy/src/layouts/shipmentCosts/components/sections/PreviewSection.tsx": "a39b453d4d62f51594bf2398686b358b3c8539a72d31cdea339e6fa83d02933d",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/dialogs/AgentCommercialsDialog.tsx": "6a4d1abbbf1efc3d4fc218ad06b74637db18240237991e202a227de69fe97a78",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/dialogs/OrderDetailsPanel.tsx": "fa268b0ac64ec71c06e6b958a25524ee78921bc039c7837ab5ed1b3ca42bb0ff",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/menus/TableOptionsMenu.tsx": "c52b2a9cef37930dcb6d78aaf5c3926103a97ed53010b6a0d764998900813f4f"
};
const {undoInline}=require('./inline-presentation-contract.cjs');
function fingerprint(file,body) {
 body=undoInline(file,body);
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) {
   const raw=n.getText(source),inner=raw.slice(1,-1),tokens=inner.split(/\s+/).filter(Boolean);
   if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-1)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.reverse()) body=body.slice(0,a)+v+body.slice(b);
 return crypto.createHash('sha256').update(body).digest('hex');
}

for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`shipment preview and dialogs ${mode}/${accent}: status, controls and readable notices`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
 const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const bg of ['surface','surface-subtle','info-soft','success-soft','warning-soft','danger-soft']) for(const fg of ['text-primary','text-muted']) assert.ok(contrast(v(fg),v(bg))>=4.5,fg+'/'+bg);
 for(const role of ['info','success','warning','danger']) {
   const fill=styles['.nex-op-product-'+role+'-fill'];
   assert.ok(contrast(resolve(fill.color),resolve(fill.backgroundColor))>=4.5,role+' fill');
   assert.ok(contrast(v(role),v(role+'-soft'))>=4.5,role+' soft');
 }
 assert.ok(contrast(v('evolution-ink'),v('surface-subtle'))>=4.5);
 assert.ok(contrast(v('evolution-contrast'),v('evolution-ink'))>=4.5);
 assert.ok(contrast(v('accent-contrast'),v('accent'))>=4.5);
 assert.ok(contrast(v('focus-ring'),v('surface'))>=3);
 assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-ship-dialog-footer'].borderColor),v('border'));
 assert.equal(resolve(styles['.nex-op-ship-close-hover:hover'].color),v('danger-contrast'));
});
test('four shipment preview and dialog sources retain non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|ring-offset|from|via|to)-(?:neutral|slate|white|black|emerald|amber|sky|rose|violet|blue)(?:-\d+)?\b/,f);}
});
test('preview, status, sorting and manual association contracts remain intact',()=>{
 const [preview,agent,details,menu]=Object.keys(contracts);const p=read(preview),a=read(agent),d=read(details),m=read(menu);
 assert.match(p,/onClick=\{onClose\}/);assert.match(p,/shipment-association-preview-details/);
 assert.match(a,/if \(value > 0\) return "emerald";/);assert.match(a,/if \(value < 0\) return "rose";/);assert.match(a,/setSortKey\("DIFFERENZA"\)/);
 assert.match(d,/if \(status === "MATCHED"\) return "success";/);assert.match(d,/if \(status === "PARTIAL"\) return "warning";/);
 assert.match(m,/onClick=\{handleAssociate\}/);assert.match(m,/disabled=\{!canAssociate\}/);assert.match(m,/setAssociationMode\("ROW_ASSOCIATION"\)/);assert.match(m,/setAssociationMode\("MONETARY_COMPLETION"\)/);
 assert.match(m,/nex-op-product-info-border nex-op-product-info-bg/);assert.match(m,/nex-op-product-evolution-border nex-op-product-evolution-bg/);
 assert.doesNotMatch(m,/opacity-(?:60|70|75|80)\b/);
 assert.throws(()=>fingerprint(menu,m.replace('onClick={handleAssociate}','onClick={closeAssociation}')),/inline (?:delta|preimage) drift/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shipment preview gradients and explicit dialog footer',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-op-ship-preview-gradient-info','.nex-op-ship-preview-gradient-success','.nex-fd-box.nex-op-ship-dialog-footer','.nex-op-ship-close-hover'])assert.ok(markup.includes(key),key);});
