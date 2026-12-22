'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const src='apps/nex-legacy/src/';
const ord=src+'layouts/ordini/', client=src+'layouts/clienti/', panel=src+'components/UI/panels/customersPanel/';
const theme='packages/theme-system/src/';
const days=ord+'ordiniFB/filter/FBFiltersVI.tsx', cnr=ord+'ordiniFBCNR/filter/index.js';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function revert(s,from,to){assert.equal(s.split(from).length,2);return s.replace(from,to);}
function load(source,names,deps={}) {
 const s=source.replace(/^import .*;$/gm,'').replace(/^export /gm,'');
 const strip=require('node:module').stripTypeScriptTypes;
 const code=strip?strip(s,{mode:'transform'}):require('typescript').transpileModule(s,{compilerOptions:{target:7}}).outputText;
 return new Function(...Object.keys(deps),code+'\nreturn ('+names+');')(...Object.values(deps));
}
const {getSemanticThemeTokens}=load(read(theme+'tokens.ts'),'({getSemanticThemeTokens})');
const {operationalSharedStyles}=load(read(theme+'operationalSharedPresentation.ts'),'({operationalSharedStyles})');
const {getNexMuiPalette}=load(read(theme+'muiPalette.ts'),'({getNexMuiPalette})',{getSemanticThemeTokens});
test('GN-05.5 changes only native field presentation and the CNR MUI adapter variant',()=>{
 const d=read(days),c=read(cnr);
 assert.equal(hash(revert(d,'border nex-op-finance-field nex-op-field-border rounded','border nex-op-field-border rounded')),'14d94661ee236f9fae358e91542675c39393a348c333966c1ca97a1e57feb77e');
 assert.equal(hash(revert(c,'variant="contained"\n                    color="primary"','variant="filled"')),'b3eb9ec0f5dbb32f27c55a2ce378c4017f274cd3048fab638f93c7fa9f0b5c8b');
 assert.match(d,/value=\{String\(fbDays\(value\)\)\}/);
 assert.match(c,/<LoadingButton\s+onClick=\{UpdateTablePrice\}\s+loading=\{loadingSendFilter\}\s+variant="contained"\s+color="primary"/);
});
test('registered orders panels and both Backorders entry points consume their active source',()=>{
 const registry=read(src+'runtime/navigation/legacyRouteRegistry.ts');
 for(const [key,name] of [['fb','OrdiniFB'],['fb_cnr','OrdiniFBCNR'],['sblocco_ordini','SbloccoOrdini'],['ins_of_fb','InserimentoFBOF'],['clienti','CustomersSituation']])
  assert.ok(registry.includes('{ key: "'+key+'", component: '+name+' }'),key);
 assert.match(read(client+'views/registry.ts'),/id: "backorders"[^\n]*Component: BackordersView/);
 for(const f of ['CustomersPanelSummaryContent.tsx','CustomersPanelDetailsContent.tsx']){
  assert.match(read(panel+'components/'+f),/from "..\/sections\/Backorders"/);
  assert.doesNotMatch(read(panel+'components/'+f),/from ".*components\/Backorders"/);
 }
 for(const f of [ord+'ordiniFB/index.tsx',ord+'ordiniFBCNR/index.js',client+'views/BackordersView.tsx',client+'components/BackordersDetailsPanel.tsx'])assert.match(read(f),/<TableVirtualized/);
});
function walk(rel){
 return fs.readdirSync(path.join(root,rel),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(rel+'/'+e.name):/\.(?:tsx?|jsx?|css)$/.test(e.name)?[rel+'/'+e.name]:[]);
}
test('active order sources and shared virtual table have no fixed presentation palette',()=>{
 const files=[...walk(ord.slice(0,-1)),...walk(src+'components/Virtualized/table'),client+'views/BackordersView.tsx',client+'components/BackordersDetailsPanel.tsx',client+'components/FiltersMenu.tsx',client+'components/TopBar.tsx',panel+'sections/Backorders.tsx',panel+'components/CustomersPanelSectionSkeleton.tsx'];
 assert.ok(files.length>=50);
 for(const f of files){
  const s=read(f);
  assert.doesNotMatch(s,/\b(?:MainTheme|MainColors|settingsTheme|darkMode)\b|\bdark:|#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/i,f);
  assert.doesNotMatch(s,/\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:white|black|(?:gray|grey|slate|red|green|blue|amber|orange|purple|violet|emerald|zinc|neutral|cyan|sky|pink|rose|teal|indigo|yellow|lime)-\d{2,3})\b/,f);
 }
});
const lum=h=>{assert.match(h,/^#[0-9a-f]{6}$/i);const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test('FB field and CNR primary action use semantic contrast '+mode+'/'+accent,()=>{
 const t=getSemanticThemeTokens({mode,accent}),styles=operationalSharedStyles['@layer components'];
 const field=styles['.nex-op-finance-field'],border=styles['.nex-op-field-border'],focus=styles['.nex-op-finance-focus:focus-visible'];
 assert.equal(field.backgroundColor,'var(--nex-color-surface)');
 assert.equal(field.color,'var(--nex-color-text-primary)');
 assert.equal(border.borderColor,'var(--nex-color-border-strong)');
 assert.equal(focus['--tw-ring-color'],'var(--nex-color-focus-ring)');
 assert.ok(contrast(t['--nex-color-text-primary'],t['--nex-color-surface'])>=4.5);
 const palette=getNexMuiPalette({mode,accent});
 assert.equal(palette.primary.main,t['--nex-color-accent']);
 assert.equal(palette.primary.contrastText,t['--nex-color-accent-contrast']);
 assert.ok(contrast(palette.primary.main,palette.primary.contrastText)>=4.5);
});
