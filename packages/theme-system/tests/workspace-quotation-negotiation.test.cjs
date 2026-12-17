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
const colorTokens=new Set(["bg-neutral-50","text-neutral-700","border-neutral-200","dark:bg-neutral-900/70","dark:text-neutral-100","dark:border-neutral-700","bg-emerald-50","text-emerald-700","border-emerald-200","dark:bg-emerald-950/60","dark:text-emerald-200","dark:border-emerald-700","bg-rose-50","text-rose-700","border-rose-200","dark:bg-rose-950/60","dark:text-rose-200","dark:border-rose-700","bg-sky-50","text-sky-700","border-sky-200","dark:bg-sky-950/60","dark:text-sky-200","dark:border-sky-700","bg-amber-50","text-amber-700","border-amber-200","dark:bg-amber-950/60","dark:text-amber-200","dark:border-amber-700","text-neutral-500","dark:text-neutral-400","hover:text-neutral-800","dark:hover:text-neutral-200","bg-neutral-100","dark:bg-neutral-900","dark:text-neutral-200","bg-emerald-500","bg-amber-400","text-sky-600","dark:text-sky-300","hover:text-sky-700","dark:hover:text-sky-200","bg-white/80","dark:bg-neutral-900/80","border-neutral-200/80","dark:border-neutral-700/80","dark:bg-sky-950/40","bg-sky-500","text-neutral-800","text-neutral-600","dark:text-neutral-300","border-sky-100","bg-sky-50/70","dark:border-sky-900/70","dark:bg-sky-950/20","border-emerald-100","bg-emerald-50/70","dark:border-emerald-900/70","dark:bg-emerald-950/20","dark:border-emerald-800","dark:border-sky-800","hover:bg-neutral-100","dark:hover:bg-neutral-800","bg-white","text-neutral-400","dark:text-neutral-500","dark:bg-amber-950/50","bg-amber-500","bg-white/70","dark:bg-neutral-900/60","border-emerald-300","ring-emerald-400/40","dark:ring-emerald-300/30","border-emerald-400","shadow-[0_8px_20px_rgba(16,185,129,0.25)]","border-neutral-300","text-white","text-neutral-900","text-emerald-600","dark:text-emerald-300","bg-red-50","dark:bg-red-950/40","border-red-200","dark:border-red-700","text-red-700","dark:text-red-200","dark:bg-emerald-950/40","hover:bg-sky-100","dark:hover:bg-sky-900/60","text-emerald-500","bg-neutral-50/80","dark:bg-neutral-950/40","focus-within:border-sky-500","focus-within:ring-sky-500/30","placeholder-neutral-400","dark:placeholder-neutral-500","dark:text-white","dark:bg-amber-950/40","text-amber-800","dark:bg-sky-950/50","text-sky-500","dark:bg-neutral-800","border-gray-200","bg-gray-50/80","dark:bg-neutral-800/40","focus:border-sky-500","focus:ring-sky-500/30","text-neutral-300","bg-neutral-200","dark:bg-neutral-700","border-white","dark:border-neutral-900","border-amber-400/80","dark:border-amber-900/70","bg-amber-50/70","dark:bg-amber-950/20","dark:text-neutral-50","text-sky-400","border-neutral-400/50","dark:border-neutral-800","hover:bg-neutral-50","bg-sky-400","focus:ring-sky-300","focus:border-sky-300","bg-white/90","dark:bg-neutral-900/95","border-neutral-200/70","shadow-[0_18px_40px_rgba(15,23,42,0.18)]","border-neutral-100/70","dark:border-neutral-800/70","bg-neutral-100/90","hover:bg-neutral-200","dark:bg-neutral-800/80","dark:hover:bg-neutral-700","dark:border-neutral-700/70","bg-neutral-500","dark:bg-neutral-300","focus-within:ring-sky-400/70","dark:focus-within:ring-sky-500/70","border-neutral-400","placeholder:text-neutral-400","dark:placeholder:text-neutral-500","hover:border-sky-300","hover:bg-sky-50/70","dark:hover:border-sky-500/60","dark:hover:bg-sky-900/40","border-sky-500","bg-sky-100","dark:border-sky-400","dark:bg-sky-900/60","border-gray-400","dark:text-sky-400","bg-amber-100","dark:bg-amber-900/40","nex-op-panel-subtle","nex-op-secondary","nex-op-border","nex-op-panel-success-bg","nex-op-panel-success-text","nex-op-panel-success-border","nex-op-panel-danger-bg","nex-op-danger","nex-op-panel-danger-border","nex-op-panel-info-bg","nex-op-info","nex-op-panel-info-border","nex-op-panel-warning-bg","nex-op-warning","nex-op-panel-warning-border","nex-op-muted","nex-op-hover-text","nex-op-status-bar-success","nex-op-status-bar-warning","nex-op-neg-info-link","nex-op-neg-translucent","nex-op-status-bar-info","nex-op-text","nex-op-neg-hover","nex-op-panel-surface","nex-op-neg-surface","nex-op-panel-translucent","nex-op-neg-selected","nex-op-neg-radio","nex-op-panel-border-strong","nex-op-neg-icon-inherit","nex-op-hover","nex-op-neg-info-hover","nex-op-neg-submit","nex-op-neg-focus","nex-op-neg-placeholder","nex-op-neg-subtle","nex-op-neg-field-focus","nex-op-neg-timeline-line","nex-op-neg-timeline-border","nex-op-neg-search-shadow","nex-op-neg-neutral-dot","nex-op-neg-result-hover","nex-op-neg-accent-text","nex-op-skeleton"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/sidePanel/productsDetails.tsx": "d9957541224a826fcd3625af2f0feab28ab2e5106194f0530afb2274f0074514",
  "apps/nex-legacy/src/layouts/quotazioni/sidePanel/ProductSubstitutionSearch.tsx": "6511ae95c956adb379722cec7edd27d9fa7a7bc90e5dcbda5e4c05c2b8dd70d7"
};
function fingerprint(file,body) {
 body=require('./quotation-detail-access-contract.cjs').undoQuotationDetailAccess(file,body.replace(/\r\n/g,'\n'));
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail){
   const raw=n.getText(source),end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
   const inner=raw.slice(1,-end),tokens=inner.split(/\s+/).filter(Boolean);
   if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation negotiation and substitution ${mode}/${accent}: selection and action contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const k of ['.nex-op-neg-submit','.nex-op-neg-radio']){const r=styles[k];assert.ok(contrast(resolve(r.color),resolve(r.backgroundColor))>=4.5,k);}
 for(const tone of ['info','success','warning','danger'])assert.ok(contrast(t['--nex-color-'+tone],t['--nex-color-'+tone+'-soft'])>=4.5,tone);
 assert.ok(contrast(t['--nex-color-accent-ink'],t['--nex-color-accent-soft'])>=4.5);
 const selected=styles['.nex-op-neg-selected.nex-op-neg-selected'];assert.equal(resolve(selected.backgroundColor),t['--nex-color-accent-soft']);assert.equal(styles['.nex-op-neg-selected:hover'].backgroundColor,selected.backgroundColor);
 for(const k of ['.nex-fd-box.nex-op-neg-surface','.nex-fd-box.nex-op-neg-translucent','.nex-fd-box.nex-op-neg-subtle'])assert.equal(operationalSharedStyles[k].backgroundImage,'none');
});
test('negotiation and substitution preserve complete non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const body=read(f);assert.equal(fingerprint(f,body).sha256,h,f);for(const m of body.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);}
});
test('proposal selection, price and search contracts are portable and reject functional edits',()=>{
 const f=Object.keys(contracts).find(f=>f.endsWith('/productsDetails.tsx')),s=read(f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,contracts[f]);
 for(const [a,b] of [['onClick={onSubmitPrice}','onClick={undefined}'],['onClick={onSubmitProposal}','onClick={undefined}'],['max-h-[320px]','max-h-[300px]']]){assert.ok(s.includes(a),a);let got;try{got=fingerprint(f,s.replace(a,b)).sha256;}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,contracts[f]);}
 assert.match(s,/"group relative flex gap-2 rounded-xl p-2 border transition" \+\s*" nex-op-panel-translucent\s*"/);
 const g=Object.keys(contracts).find(f=>f.endsWith('/ProductSubstitutionSearch.tsx')),q=read(g);assert.ok(q.includes('!_loading && onSelectProduct(item)'));assert.ok(q.includes('relative '+String.fromCharCode(36)+'{isSelected'), 'selection interpolation retains class separator');assert.notEqual(fingerprint(g,q.replace('!_loading && onSelectProduct(item)','onSelectProduct(item)')).sha256,contracts[g]);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits negotiation selection, focus and explicit FD surface overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-fd-box.nex-op-neg-surface','.nex-fd-box.nex-op-neg-translucent','.nex-op-neg-focus:focus-within','.nex-op-neg-field-focus:focus','.nex-op-neg-selected.nex-op-neg-selected','.nex-op-neg-radio'])assert.ok(markup.includes(key),key);});
