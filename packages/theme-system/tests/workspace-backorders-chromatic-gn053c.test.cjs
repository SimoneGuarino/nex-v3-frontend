'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const src='apps/nex-legacy/src/';
const panel=src+'components/UI/panels/customersPanel/';
const clienti=src+'layouts/clienti/';
const theme='packages/theme-system/src/';
const fd='packages/fd-ui/src/components/UI/box/FDSkeleton.tsx';
const section=read(panel+'sections/Backorders.tsx');
const skeleton=read(panel+'components/CustomersPanelSectionSkeleton.tsx');
const filters=read(clienti+'components/FiltersMenu.tsx');
const top=read(clienti+'components/TopBar.tsx');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function load(s,names){
 const strip=require('node:module').stripTypeScriptTypes || (s=>require('typescript').transpileModule(s,{compilerOptions:{target:7}}).outputText);
 const code=s.replace(/^import type .*;$/gm,'').replace(/^export /gm,'');
 return new Function(strip(code)+'\nreturn ('+names+');')();
}
const {getSemanticThemeTokens}=load(read(theme+'tokens.ts'),'({getSemanticThemeTokens})');
const {operationalSharedStyles}=load(read(theme+'operationalSharedPresentation.ts'),'({operationalSharedStyles})');
const styles=operationalSharedStyles['@layer components'];
const {fdTones,fdPresentationStyles}=load(read(theme+'fdPresentation.ts'),'({fdTones,fdPresentationStyles})');
const quantityTone=load(section.slice(section.indexOf('function quantityTone'),section.indexOf('type Group =')),'quantityTone');
test('quantity presentation is neutral for absent, zero, invalid and negative quantities; positive residual and delivery use different semantic tones',()=>{
 for(const bad of [null,undefined,'',0,'0',-1,NaN,Infinity,'bad'])for(const tone of ['warn','info'])assert.equal(quantityTone(bad,tone),'neutral');
 for(const good of [1,'2',3.5]){assert.equal(quantityTone(good,'warn'),'warn');assert.equal(quantityTone(good,'info'),'info');}
 assert.equal((section.match(/quantityTone\(residuoAgg, "warn"\)/g)||[]).length,2);
 assert.equal((section.match(/quantityTone\(consegnaAgg, "info"\)/g)||[]).length,2);
 assert.match(section,/quantityTone\(g.qtyResidua, "warn"\)/);
 assert.match(section,/Quantita residua/);assert.match(section,/In consegna/);
});
test('summary, detail and filters reuse theme-owned FD skeleton with accessible loading, failure and empty states',()=>{
 assert.match(section,/<CustomersPanelSectionSkeleton \/>/);
 assert.match(section,/aria-busy=\{loading\}/);assert.match(section,/role="alert"/);assert.match(section,/role="status"[^>]+>\s*<p[^>]+>Nessun backorder/);
 assert.equal((skeleton.match(/<FDSkeleton /g)||[]).length,3);
 assert.match(skeleton,/role="status" aria-label="Caricamento sezione cliente"/);
 assert.match(filters,/role="alert" className="text-xs nex-op-danger">Commerciali non disponibili/);
 assert.match(filters,/aria-label="Caricamento filtri commerciali"/);assert.match(filters,/<FDSkeleton /);
 assert.match(read(fd),/nex-fd-overlay-skeleton/);assert.match(read(fd),/nex-fd-evo-skeleton-pulse/);
 assert.match(read(theme+'fdEvolutionPresentation.ts'),/prefers-reduced-motion: reduce/);
 for(const s of [section,skeleton,filters])assert.doesNotMatch(s,/animate-pulse|nex-op-skeleton/);
});
test('active list and dialog keep shared virtual table; tabs, filter menu and CSV action already use canonical FD presentation',()=>{
 for(const p of ['views/BackordersView.tsx','components/BackordersDetailsPanel.tsx'])assert.match(read(clienti+p),/<TableVirtualized/);
 assert.match(read(clienti+'components/BackordersDetailsPanel.tsx'),/<FDDialog/);
 assert.match(top,/variant=\{view === t.id \? "solid" : "outline"\}/);
 assert.match(top,/color=\{view === t.id \? "primary" : "neutral"\}/);
 assert.match(top,/loading=\{loadStatus.export_data\}/);
 assert.match(top,/disabled=\{loadStatus.export_data \|\| loadStatus.search\}/);
 assert.match(filters,/<FDSelect/);assert.match(filters,/panelPresentation="adaptive"/);
 assert.match(read(panel+'components/sectionUi/SectionActionButton.tsx'),/<FDButton/);
 for(const f of ['CustomersPanelSummaryContent.tsx','CustomersPanelDetailsContent.tsx'])assert.match(read(panel+'components/'+f),/from "..\/sections\/Backorders"/);
});
test('GN-05.3B request lifecycle and aggregation stay byte-for-byte identical; click and tour bindings remain',()=>{
 assert.equal(sha(section.slice(section.indexOf('export const Backorders:'),section.indexOf('    if (isSummary) {'))),'f173ec2be7e07deee3b080e9c4b63bdb13ce2931bd03a12c9b7a07c4ff243447');
 assert.equal(sha(section.slice(section.indexOf('function buildGroups('))),'b71da4c7f01a8682e35989644d4bf82d2a2713fedc7cd93543289155b19c5d0d');
 assert.match(section,/dataTour="scheda-cliente-backorders"/);
 assert.match(section,/onClick=\{\(\) => loadPage\(0\)\}/);
 assert.match(section,/disabled=\{loading \|\| !details\?\.requestBody \|\| ofs >= total\}/);
 assert.match(section,/onClick=\{\(\) => loadPage\(ofs\)\}/);
 assert.match(section,/setSelectedKey\(g.key\);\s*setView\("item"\)/);
});
test('no local chrome palette or independent theme branch in the Backorders UI',()=>{
 for(const s of [section,skeleton,filters,top,read(clienti+'views/BackordersView.tsx'),read(clienti+'components/BackordersDetailsPanel.tsx')]){
 assert.doesNotMatch(s,/\b(?:MainTheme|MainColors|darkMode|settingsTheme)\b|\bdark:|#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/i);
 assert.doesNotMatch(s,/\b(?:bg|text|border|ring|fill|stroke)-(?:white|black|(?:gray|slate|red|green|blue|amber|orange|purple|violet|emerald|zinc|neutral)-\d{2,3})\b/);
 for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(styles['.'+m[0]]||Object.keys(styles).some(k=>k.startsWith('.'+m[0]+':')),m[0]);
 }
});
test('historical DS-01 contract uses exact prior source, not a rewritten expected fingerprint',()=>{
 const h=require('./backorders-ds01-history.json');
 const p=panel+'sections/Backorders.tsx';
 assert.deepEqual(Object.keys(h),[p]);
 assert.equal(sha(h[p]),'33e6815d31e8cb6510d2e7c74de8bc460422e6d423ebaba1e1eea23b04947118');
 assert.match(read('packages/theme-system/tests/workspace-customer-profile-sections.test.cjs'),/fingerprint\(file,historical\),expected/);
 assert.match(read('packages/theme-system/tests/workspace-customer-profile-sections.test.cjs'),/eac39c5116ba229c37b67c78099b855defac31fd39121af2f91aff48d3804735/);
 assert.notEqual(sha(section),sha(h[p]));
});
const lum=h=>{assert.match(h,/^#[0-9a-f]{6}$/i);const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test('resolved Backorders semantic text contrast '+mode+'/'+accent,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const val=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const check=(a,b)=>{a=val(a);b=val(b);assert.ok(contrast(a,b)>=4.5,a+' / '+b);};
 for(const tone of ['warn','info','neutral']){const p=styles['.nex-op-pill-'+tone];check(p.color,p.backgroundColor);}
 check(styles['.nex-op-danger'].color,styles['.nex-op-panel-danger-bg'].backgroundColor);
 check(styles['.nex-op-danger'].color,t['--nex-color-surface-overlay']);
 check(styles['.nex-op-muted'].color,t['--nex-color-surface']);
 check(fdTones.primary.on,fdTones.primary.fill);
 assert.match(JSON.stringify(fdPresentationStyles),/nex-fd-overlay-skeleton/);
});
