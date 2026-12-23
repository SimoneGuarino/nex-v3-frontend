const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const coface = 'apps/nex-legacy/src/layouts/sinistriCoface/';
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const {operationalSharedStyles}=load('packages/theme-system/src/operationalSharedPresentation.ts');
const {fdPresentationStyles}=load('packages/theme-system/src/fdPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const colors=new Set(["bg-amber-50", "bg-amber-500", "bg-blue-500/20", "bg-cyan-500", "bg-emerald-500", "bg-indigo-500", "bg-lime-500", "bg-neutral-100", "bg-neutral-100/80", "bg-neutral-200", "bg-neutral-50/70", "bg-neutral-50/80", "bg-rose-500", "bg-sky-50", "bg-sky-500", "bg-violet-500", "bg-white", "bg-yellow-500/80", "border-amber-200", "border-neutral-200", "border-neutral-200/80", "border-neutral-200/90", "border-neutral-300", "border-sky-200", "border-sky-500/20", "dark:bg-amber-950/40", "dark:bg-neutral-800", "dark:bg-neutral-900", "dark:bg-neutral-900/40", "dark:bg-neutral-900/60", "dark:bg-neutral-900/70", "dark:bg-neutral-950", "dark:bg-neutral-950/70", "dark:bg-sky-950/50", "dark:border-amber-900/50", "dark:border-neutral-700", "dark:border-neutral-800", "dark:border-neutral-800/80", "dark:border-neutral-800/90", "dark:border-sky-900/70", "dark:text-amber-200", "dark:text-gray-400", "dark:text-neutral-100", "dark:text-neutral-200", "dark:text-neutral-300", "dark:text-neutral-400", "dark:text-sky-200", "dark:text-sky-300", "nex-op-border", "nex-op-coface-kpi-count", "nex-op-coface-series-gross", "nex-op-coface-series-recoveries", "nex-op-coface-tab-active", "nex-op-info", "nex-op-muted", "nex-op-panel-border-strong", "nex-op-panel-subtle", "nex-op-panel-surface", "nex-op-progress-active", "nex-op-secondary", "nex-op-skeleton", "nex-op-status-bar-danger", "nex-op-status-bar-info", "nex-op-status-bar-neutral", "nex-op-status-bar-success", "nex-op-status-bar-warning", "nex-op-status-info", "nex-op-status-warning", "nex-op-text", "text-amber-800", "text-blue-200", "text-gray-500", "text-neutral-500", "text-neutral-600", "text-neutral-700", "text-neutral-900", "text-sky-700"]);
const seriesColors=new Set(["#f59e0b", "#06b6d4", "#8b5cf6", "#10b981", "#ef4444", "#84cc16", "var(--nex-color-warning)", "var(--nex-color-info)", "var(--nex-color-evolution-ink)", "var(--nex-color-success)", "var(--nex-color-danger)", "var(--nex-color-core-ink)"]);
function fingerprint(file,body) {
    body=body.replace(/\r\n/g,'\n');
    const src=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
    assert.equal(src.parseDiagnostics.length,0,file);
    const edits=[];
    function visit(n) {
        if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail) {
            const raw=n.getText(src),suffix=n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle?2:1;
            const inner=raw.slice(1,-suffix),parts=inner.split(/\s+/).filter(Boolean);
            if(file===coface+'utils.ts' && ts.isStringLiteral(n) && ts.isPropertyAssignment(n.parent) && n.parent.name.getText(src)==='color' && seriesColors.has(n.text)) {
                edits.push([n.getStart(src),n.end,'"__series_color__"']);
            } else if(parts.some(t=>colors.has(t))) {
                const remaining=parts.filter(t=>!colors.has(t)).join(' ');
                const leading=/^\s/.test(inner)?' ':'';
                const trailing=/\s$/.test(inner)?' ':'';
                edits.push([n.getStart(src),n.end,raw[0]+leading+remaining+trailing+raw.slice(-suffix)]);
            }
        } else ts.forEachChild(n,visit);
    }
    visit(src);
    for(const [a,b,v] of edits.reverse()) body=body.slice(0,a)+v+body.slice(b);
    return crypto.createHash('sha256').update(body).digest('hex');
}



const transition = require("./coface-gn063b-r02-history.json");
const followup = require("./coface-gn063b-r03-history.json")[transition.path];
const gn063c = require("./coface-gn063c-history.json");
const sha256 = s => crypto.createHash("sha256").update(s.replace(/\r\n/g,"\n")).digest("hex");
const contracts={
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceClaimsBoard.tsx": "98792b87d94459a347783f11dc649d3caee5d32cb56a1c613af34e897fb5ccb3",
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceStatsPanels.tsx": "7249896033c82a6dfdcec7e97ad2c6b855a699a3e6ab317767d9fb0da15e70ea",
  "apps/nex-legacy/src/layouts/sinistriCoface/index.tsx": "a435967934944ad9edc5cbfcb6ede88756eb842edadcdd943cd5573a3ac07640",
  "apps/nex-legacy/src/layouts/sinistriCoface/selectHelpers.tsx": "912851f4f2dcffad89a3501859dbe50067d971db0791b5376b98ebacfbdf68ea",
  "apps/nex-legacy/src/layouts/sinistriCoface/utils.ts": "5c3aef5c8d911216010e84bd8e239270e2ec5078f63fd8c6e51ddf03e3dd0bf2"
};
const metrics=[
    ['unpaidCredit','Insoluti','warning','nex-op-status-bar-warning'],
    ['insuredCredit','Insoluti assicurati','info','nex-op-status-bar-info'],
    ['grossCompensationExpected','Indennizzi lordi','evolution-ink','nex-op-coface-series-gross'],
    ['netCompensationReceived','Indennizzi netti','success','nex-op-status-bar-success'],
    ['losses','Perdite','danger','nex-op-status-bar-danger'],
    ['recoveries','Recuperi','core-ink','nex-op-coface-series-recoveries'],
];
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`Coface board and stats ${mode}/${accent}: surfaces, warning, selection and economic series contrast`,()=>{
    const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
    const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
    const rule=(cls,prop)=>resolve(styles[cls][prop]);
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)} < ${min}`);
    for(const bg of ['surface','surface-subtle','surface-elevated','hover']) {
        for(const fg of ['text-primary','text-muted','text-secondary','info']) pair(v(fg),v(bg));
        pair(v('focus-ring'),v(bg),3);
        pair(rule('.nex-op-progress-active','backgroundColor'),v(bg),3);
        for(const [, , token, cls] of metrics) {assert.equal(rule('.'+cls,'backgroundColor'),v(token));pair(v(token),v(bg),3);}
        pair(rule('.nex-op-coface-kpi-count','backgroundColor'),v(bg),3);
        pair(rule('.nex-op-status-bar-neutral','backgroundColor'),v(bg),3);
    }
    for(const tone of ['warning','info']) pair(rule('.nex-op-status-'+tone,'color'),rule('.nex-op-status-'+tone,'backgroundColor'));
    pair(v('accent-contrast'),v('accent'));
    assert.equal(resolve(operationalSharedStyles['.nex-fd-button.nex-op-coface-tab-active:enabled'].borderColor),v('accent'));
    const markers=[v('text-primary'),v('text-muted'),...metrics.map(m=>v(m[2]))];assert.equal(new Set(markers).size,8);
    const core=getSemanticThemeTokens({mode,accent:'core'});for(const [, , token] of metrics)assert.equal(v(token),core['--nex-color-'+token]);
});
test('five Coface sources preserve complete non-color fingerprints and resolve semantic selectors',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,h] of Object.entries(contracts)) {
        const live=read(f), entry=gn063c[f];
        if(entry){
            const approved = f === transition.path ? live.replace('className="isolate shrink-0 pb-6"', 'className="pb-6"') : live;
            if(f === transition.path) assert.equal(live.split('className="isolate shrink-0 pb-6"').length,2,f);
            assert.equal(sha256(approved),entry.approvedLiveSha256,f);assert.equal(sha256(entry.historicalSource),entry.historicalSha256,f);
        }
        const s=entry ? entry.historicalSource : live;
        if(f===transition.path){
            assert.equal(transition.checkpoint,'GN-06.3B-R02');
            assert.equal(sha256(transition.historicalSource),transition.historicalSha256,f);
            assert.equal(sha256(followup.historicalSource),transition.approvedLiveSha256,f);
            assert.equal(followup.historicalSha256,transition.approvedLiveSha256,f);
            assert.equal(sha256(s),followup.approvedLiveSha256,f);
            assert.equal(fingerprint(f,transition.historicalSource),h,f);
            assert.equal(fingerprint(f,transition.historicalSource.replace(/\n/g,'\r\n')),h,f);
            assert.equal(fingerprint(f,s),fingerprint(f,s.replace(/\n/g,'\r\n')),f);
        }else{
            assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);
        }
        for(const m of live.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
        assert.doesNotMatch(live,/(?<![\w-])(?:bg|text|border)-(?:neutral|gray|sky|blue|yellow|amber|indigo|cyan|violet|emerald|rose|lime|white)(?:-\d+)?\b|\bdark:/,f);
        assert.doesNotMatch(live,/#[0-9a-f]{6}\b/i,f);
    }
});
test('Coface fingerprints reject data, keyboard, authorization and selection edits',()=>{
    const mutations=[
        ['components/CofaceClaimsBoard.tsx','onClick={() => activateTab(tab.key)}','onClick={() => activateTab("summary")}'],
        ['components/CofaceStatsPanels.tsx','formatNumber(totals?.totalClaims)','formatNumber(totals?.totalAttachments)'],
        ['index.tsx','onConfirm={handleConfirmDelete}','onConfirm={handleConfirmImport}'],
        ['selectHelpers.tsx','selected ? "nex-op-progress-active"','!selected ? "nex-op-progress-active"'],
        ['utils.ts','safeNumber(totals?.unpaidCredit)','safeNumber(totals?.insuredCredit)'],
    ];
    for(const [name,old,replacement] of mutations){const f=coface+name,s=read(f);assert.ok(s.includes(old),name);assert.notEqual(fingerprint(f,s.replace(old,replacement)),fingerprint(f,s),name);}
});
test('Coface portfolio snapshot retains exact keys, labels, numeric conversions and KPI role mapping',()=>{
    const {buildCofacePortfolioSnapshotRows}=load(coface+'utils.ts');
    const totals=Object.fromEntries(metrics.map(([key],i)=>[key,i===0?'10.005,15':i===1?-42:i+0.25]));
    const rows=JSON.parse(JSON.stringify(buildCofacePortfolioSnapshotRows(totals)));
    assert.deepEqual(rows,metrics.map(([key,label,token],i)=>({key,label,value:i===0?10005.15:i===1?-42:i+0.25,color:`var(--nex-color-${token})`})));
    assert.ok(buildCofacePortfolioSnapshotRows(null).every(row=>row.value===0));
    const stats=read(coface+'components/CofaceStatsPanels.tsx');
    for(const [key,label,,cls] of metrics) assert.ok(stats.includes(`label: "${label}",\n            value: formatCurrency(totals?.${key}),\n            accentClassName: "${cls}"`),key);
    const board=read(coface+'components/CofaceClaimsBoard.tsx');
    assert.match(board,/isActive \? "nex-op-coface-tab-active shadow-sm" : "border-transparent"/);
    assert.match(board,/aria-selected=\{isActive\}/);
    assert.match(board,/metric.tone === "primary"\s*\? "nex-op-info"/);
    const selects=read(coface+'selectHelpers.tsx');assert.equal((selects.match(/selected \? "nex-op-progress-active"/g)||[]).length,2);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits Coface tab border, warning, selection and data series selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:fdPresentationStyles}),React.createElement(GlobalStyles,{styles:operationalSharedStyles})));
    for(const key of ['@layer components','.nex-fd-button.nex-op-coface-tab-active:enabled','.nex-op-coface-kpi-count','.nex-op-coface-series-gross','.nex-op-coface-series-recoveries','.nex-op-status-warning','.nex-op-progress-active','var(--nex-color-core-ink)']) assert.ok(markup.includes(key),key);
});
