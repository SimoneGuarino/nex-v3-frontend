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
const colorTokens=new Set(["border-neutral-200", "nex-op-border", "bg-white", "nex-op-panel-surface", "dark:border-neutral-800", "dark:bg-neutral-950", "bg-sky-50", "nex-op-product-info-bg", "text-sky-600", "nex-op-product-info-text", "dark:bg-sky-500/10", "dark:text-sky-300", "text-neutral-950", "nex-op-text", "dark:text-white", "border-neutral-300", "nex-op-panel-border-strong", "bg-neutral-50", "nex-op-panel-subtle", "text-neutral-500", "nex-op-muted", "dark:bg-neutral-900/40", "dark:text-neutral-400", "bg-gradient-to-r", "nex-op-ship-reconcile-gradient", "from-neutral-50", "to-white", "dark:from-neutral-900", "dark:to-neutral-950", "bg-sky-600", "nex-op-product-info-fill", "text-white", "border-sky-200", "nex-op-product-info-border", "text-sky-700", "dark:border-sky-500/30", "bg-white/80", "dark:bg-neutral-950/60", "text-neutral-900", "dark:text-neutral-100", "bg-neutral-50/60", "dark:bg-neutral-900/20", "bg-emerald-50", "nex-op-product-success-bg", "text-emerald-700", "nex-op-product-success-text", "dark:bg-emerald-500/10", "dark:text-emerald-300", "border-sky-300", "nex-op-neg-selected", "ring-sky-200/60", "dark:border-sky-500/50", "dark:ring-sky-500/20", "hover:border-neutral-300", "nex-op-profile-border-hover", "hover:bg-neutral-50", "nex-op-hover", "dark:hover:border-neutral-700", "dark:hover:bg-neutral-900", "border-sky-600", "nex-op-check-active", "dark:border-neutral-700", "text-neutral-400", "bg-neutral-100", "dark:bg-neutral-900", "border-rose-200", "nex-op-product-danger-border", "bg-rose-50", "nex-op-product-danger-bg", "text-rose-700", "nex-op-product-danger-text", "dark:border-rose-500/25", "dark:bg-rose-500/10", "dark:text-rose-300", "dark:border-sky-500/25", "border-amber-200", "nex-op-product-warning-border", "bg-amber-50", "nex-op-product-warning-bg", "dark:border-amber-500/25", "dark:bg-amber-500/10", "from-slate-50", "bg-slate-950", "nex-op-quote-delegation-step", "dark:bg-white", "dark:text-slate-950", "text-blue-500", "nex-op-ship-reconcile-border", "border-violet-200", "nex-op-product-evolution-border", "bg-violet-50", "nex-op-product-evolution-bg", "text-violet-950", "nex-op-product-evolution-text", "dark:border-violet-500/30", "dark:bg-violet-500/10", "dark:text-violet-100", "bg-violet-600", "nex-op-product-evolution-fill", "bg-white/95", "nex-op-ship-reconcile-footer", "dark:bg-neutral-950/95", "text-emerald-500", "dark:bg-neutral-900/60", "opacity-80", "nex-op-ship-focus"]);
const contracts={
  "apps/nex-legacy/src/layouts/shipmentCosts/components/sections/FindMatchSection.tsx": "7fabc3b0f859fbd2fae8ea855d4ee00d18329267d100aee9a79f0230f3566091",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/sections/OrderDetailsSection.tsx": "e4ac0721ccf846088cbb98860bfa94f9709873c598a13b4aeb211fe0873710dd",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/sections/ManualMonetaryCompletionForm.tsx": "7dfff435d01e3ebe6432387647e66048e81c0e3dfd3fe2e671c92161da8d696b"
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`shipment reconciliation ${mode}/${accent}: selection, status and monetary preview contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
 const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const [fg,bg] of [['text-primary','surface'],['text-muted','surface'],['text-muted','surface-subtle'],['text-muted','info-soft'],['text-muted','warning-soft'],['text-primary','accent-soft'],['text-muted','accent-soft'],['evolution-ink','surface-subtle'],['text-primary','surface-subtle'],['evolution-contrast','evolution-ink'],['info-contrast','info'],['accent-contrast','accent'],['success','success-soft'],['danger','danger-soft'],['text-primary','info-soft'],['text-primary','warning-soft'],['surface','text-primary']]) assert.ok(contrast(v(fg),v(bg))>=4.5,fg+'/'+bg);
 assert.equal(resolve(styles['.nex-op-neg-selected.nex-op-neg-selected'].backgroundColor),v('accent-soft'));
 assert.equal(resolve(styles['.nex-op-check-active'].backgroundColor),v('accent'));
 assert.ok(contrast(v('focus-ring'),v('surface'))>=3);
 assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-ship-reconcile-border'].borderColor),v('border'));
});
test('three reconciliation sources preserve non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|from|to)-(?:neutral|slate|white|black|emerald|amber|sky|rose|violet|blue)(?:-\d+)?\b/,f);}
});
test('candidate selection, monetary preview and submit contract remain intact',()=>{
 const [a,b,c]=Object.keys(contracts);const source=read(a),details=read(b),form=read(c);
 assert.match(source,/const isSelected = selectedRowKey === rowKey;/);assert.match(source,/onClick=\{\(\) => setSelectedRowKey\(rowKey\)\}/);
 assert.match(source,/nex-op-neg-selected shadow-sm ring-2/);assert.match(source,/nex-op-ship-focus/);
 assert.match(details,/tone === "amber" && "nex-op-product-warning-border nex-op-product-warning-bg"/);
 assert.match(form,/TTRAS − REAL/);assert.match(form,/onClick=\{handleSubmit\}/);assert.match(form,/loading=\{submitting\} disabled=\{submitting\}/);
 assert.notEqual(fingerprint(a,source.replace('setSelectedRowKey(rowKey)','setSelectedRowKey(null)')),contracts[a]);
 assert.throws(()=>fingerprint(c,form.replace('onClick={handleSubmit}','onClick={handleCancel}')),/inline (?:delta|preimage) drift/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shipment reconciliation header, footer and FD border',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-op-ship-reconcile-gradient','.nex-op-ship-reconcile-footer','.nex-fd-box.nex-op-ship-reconcile-border','.nex-op-ship-focus'])assert.ok(markup.includes(key),key);});
