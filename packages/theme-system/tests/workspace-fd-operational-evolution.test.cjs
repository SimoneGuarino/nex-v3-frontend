const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoOperational}=require('./fd-operational-evolution-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const theme='packages/theme-system/src/';
const fd='packages/fd-ui/src/components/UI/';
const app='apps/nex-legacy/src/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f,modules={}){
    const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true,fileName:f});
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
    vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.prototype.hasOwnProperty.call(modules,n),n);return modules[n];}});
    return exports;
}
const geometry=load(theme+'fdEvolutionTokens.ts');
const {fdEvolutionStyles:styles}=load(theme+'fdEvolutionPresentation.ts',{'./fdEvolutionTokens':geometry});
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
const ast=(f,s)=>ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
function exportedTypes(f,s){return ast(f,s).statements.filter(n=>ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n)).map(n=>n.getText());}
function attrs(f,s,pattern){const a=[];function visit(n){if(ts.isJsxAttribute(n)&&pattern.test(n.name.getText()))a.push(n.getText());ts.forEachChild(n,visit);}visit(ast(f,s));return a;}
test('FD operational evolution is exactly reversible and rejects non-approved source edits',()=>{
    for(const f of Object.keys(contracts)){
        const s=read(f),before=undoOperational(f,s);
        assert.equal(ast(f,s).parseDiagnostics.length,0,f);
        assert.deepEqual(exportedTypes(f,s),exportedTypes(f,before),f);
        assert.equal(undoOperational(f,s.replace(/\n/g,'\r\n')),before,f);
        assert.throws(()=>undoOperational(f,s+'\n// drift'),f);
    }
});
test('The live shared table retains its virtualizer, header sizing, row/cell data, scroll and callback contracts',()=>{
    const f=app+'components/Virtualized/table/index.tsx',s=read(f),o=undoOperational(f,s);
    assert.match(s,/<TableVirtuoso/);assert.match(s,/nex-fd-evo-table-header/);assert.match(s,/nex-fd-evo-table/);
    assert.equal(s.replace('nex-fd-evo-table-header ','').replace("clsx('nex-fd-evo-table', className)",'className'),o);
    const footer=app+'components/Virtualized/table/footerTable/index.tsx';assert.match(read(footer),/nex-fd-evo-table-footer/);
    for(const [selector,rule] of Object.entries(styles).filter(([k])=>k.includes('nex-fd-evo-table'))){
        for(const property of Object.keys(rule))assert.ok(!/^(height|minHeight|maxHeight|width|minWidth|maxWidth|display|position|overflow|padding|margin|borderWidth|fontSize|lineHeight)$/.test(property)||selector==='.nex-fd-evo-table-footer'&&property==='minWidth',selector+' '+property);
    }
    assert.ok(styles['.nex-fd-evo-table .nex-table-row.nex-table-row-selected'].boxShadow);
    assert.ok(styles['.nex-fd-evo-table .nex-table-row:not(.nex-table-row-selected):hover'].boxShadow);
});
test('Actual FD overlays retain their dismissal, gesture, portal, tour and caller override handlers',()=>{
    for(const name of ['box/FDDialog','box/FDBackdrop','panels/SidePanelShell','menu/ContextMenu','search/FDSearchPanel','share/FDSharePanel']){
        const f=fd+name+'.tsx',s=read(f),o=undoOperational(f,s);
        assert.match(s,/useReducedMotion\(\)/);
        // Presentation motion props may change, all existing operational callbacks and data attributes remain exact.
        assert.deepEqual(attrs(f,s,/^(on(?:Click|PointerDownCapture|PointerUpCapture|PointerCancelCapture|MouseDownCapture|KeyDown)|data-tour|role|disabled|aria-hidden)$/),attrs(f,o,/^(on(?:Click|PointerDownCapture|PointerUpCapture|PointerCancelCapture|MouseDownCapture|KeyDown)|data-tour|role|disabled|aria-hidden)$/),name);
    }
    const d=read(fd+'box/FDDialog.tsx');for(const text of ['createPortal(content, document.body)','shouldDismissBackdropGesture(','onDismissReason?.("escape")','onDismissReason?.("backdrop")','exit="exit"','variants={reducedMotion ? instant : dialogVariants}'])assert.ok(d.includes(text),text);
    const m=read(fd+'menu/ContextMenu.tsx');assert.match(m,/const instantMotion = disableOpenAnimation \|\| reducedMotion/);assert.match(m,/whileTap=\{instantMotion \? undefined/);assert.match(m,/return portal \? createPortal\(menuNode, document.body\) : menuNode/);
    const p=read(fd+'panels/SidePanelShell.tsx');assert.match(p,/variants=\{panelVariants\}/);assert.match(p,/variants=\{bodyVariants\}/);assert.match(p,/lockBodyInteractions && "pointer-events-none"/);assert.match(p,/\{\.\.\.rest\}/);
});
test('FD native and motion icon buttons share the same badge rendering and loading guard',()=>{
    const f=fd+'buttons/FDIconButton.tsx',s=read(f),o=undoOperational(f,s);
    assert.equal(require('./functional-motion-contract.cjs').undoFunctionalMotion(f,s).replace('<button {...commonDomProps} {...nativeRest}>\n                    {content}\n                    {badgeRander}\n                </button>','<button {...commonDomProps} {...nativeRest}>\n                    {content}\n                </button>'),o);
    assert.equal((s.match(/\{badgeRander\}/g)||[]).length,2);
    assert.match(s,/badge && !loading/);assert.match(s,/badge.showZero \|\| badge.count/);assert.match(s,/disabled: isDisabled/);
});
test('Skeleton and shared spinner retain size and shape overrides with explicit reduced-motion behavior',()=>{
    const s=read(fd+'box/FDSkeleton.tsx');assert.match(s,/pulse: "nex-fd-evo-skeleton-pulse"/);assert.match(s,/none: ""/);assert.match(s,/circle: "rounded-full"/);assert.match(s,/style=\{style\}/);
    const p=read('packages/ui-feedback/src/spinner.tsx');assert.match(p,/rotate: reducedMotion \? 0 : 360/);assert.match(p,/repeat: reducedMotion \? 0 : Infinity/);assert.match(p,/stroke=\{color\}/);assert.match(p,/width=\{size\}/);
    const reduced=styles['@media (prefers-reduced-motion: reduce)'];assert.ok(Object.entries(reduced).some(([k,r])=>k.includes('nex-fd-evo-skeleton-pulse')&&r.animation==='none !important'));
});
test('Materials and geometry derive from the canonical projection, not an independent palette',()=>{
    const t=geometry.getFDEvolutionTokens();
    for(const name of ['solid','satin','glass-fallback','glass','glass-blur'])assert.equal(styles[':root'][`--nex-fd-material-${name}`],t[`--nex-material-${name}`]);
    assert.equal(styles[':root']['--nex-fd-overlay-radius'],'18px');
    assert.equal(styles['.nex-fd-evo-material-glass:not(.nex-fd-menu-legacy-dark)'].backgroundColor,'var(--nex-fd-material-glass-fallback)');
    assert.ok(Object.keys(styles).some(k=>k.startsWith('@supports')));
    for(const selector of Object.keys(styles))assert.doesNotMatch(JSON.stringify(styles[selector]),/#[0-9a-f]{3,8}\b|rgba?\(/i);
});
test('Actual operational tabs use existing selected predicates and shared transition styling',()=>{
    assert.match(read(app+'layouts/quotazioni/components/analytics/AnalyticsWorkspaceTabs.tsx'),/aria-selected=\{selected\}/);
    assert.match(read(app+'layouts/workplane/components/TaskDetailDialog.tsx'),/aria-selected=\{activeTab === tab\}/);
    assert.ok(styles['.nex-fd-button.nex-op-analytics-tab-active[aria-selected=true]']);
    assert.ok(styles['.nex-op-workplane-tab-active[aria-selected=true]']);
});
function rgb(hex){assert.match(hex,/^#[a-f0-9]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function lum(rgb){return rgb.map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`Operational Evolution ${mode}/${accent}: material and selected contrast, 52 canonical colors`,()=>{
    const t=getSemanticThemeTokens({mode,accent});assert.equal(Object.keys(t).length,52);
    const color=name=>rgb(t['--nex-color-'+name]);
    for(const k of ['surface','surface-overlay','surface-elevated','surface-subtle','accent-soft'])assert.ok(ratio(color('text-primary'),color(k))>=4.5,k);
    for(const b of [0,255]){const blended=color('surface-overlay').map(v=>v*.92+b*.08);assert.ok(ratio(color('text-primary'),blended)>=4.5,'glass worst-case background');}
    for(const token of JSON.stringify(styles).match(/--nex-color-[\w-]+/g)||[])assert.ok(t[token],token);
});
let mui;try{mui=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('Real MUI serializes operational table, overlay and reduced-motion selectors',{skip:!mui&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(mui).default,{styles}));
    for(const text of ['nex-fd-evo-table-header','nex-fd-evo-dialog-header','nex-fd-evo-material-glass','nexFdSkeletonPulse','@supports','prefers-reduced-motion: reduce','--nex-fd-overlay-radius:18px'])assert.ok(markup.includes(text),text);
});
