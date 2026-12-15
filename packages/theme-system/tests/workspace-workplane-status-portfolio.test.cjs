const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const workplane = 'apps/nex-legacy/src/layouts/workplane/';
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
const {priorityBadgeClass,formatOperationalBoolean,productDispositionLabel,productAnomalyLabel,operationalDataMissing,formatOperationalText}=load(workplane+'presentation.ts');
const {workplaneProgressVisual}=load(workplane+'workplaneProgress.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
// Exact, audited color tokens only; preserve all structural tokens, expressions and whitespace at interpolation boundaries.
const colors=new Set(["bg-amber-100", "bg-amber-50", "bg-amber-500", "bg-emerald-100", "bg-emerald-50", "bg-emerald-500", "bg-red-50", "bg-rose-100", "bg-sky-100", "bg-sky-500", "bg-slate-100", "bg-slate-200", "bg-slate-50", "bg-slate-50/70", "bg-white", "border-amber-200", "border-emerald-200", "border-slate-100", "border-slate-200", "border-white", "dark:bg-amber-900/40", "dark:bg-amber-900/50", "dark:bg-amber-950/30", "dark:bg-emerald-900/40", "dark:bg-emerald-950/30", "dark:bg-neutral-700", "dark:bg-neutral-800", "dark:bg-neutral-800/80", "dark:bg-neutral-900", "dark:bg-red-950/30", "dark:bg-rose-900/50", "dark:bg-sky-900/40", "dark:bg-sky-900/50", "dark:border-emerald-900", "dark:border-neutral-700", "dark:border-neutral-700/80", "dark:border-neutral-900", "dark:divide-neutral-700", "dark:hover:bg-neutral-800", "dark:text-amber-200", "dark:text-amber-300", "dark:text-emerald-100", "dark:text-emerald-200", "dark:text-neutral-100", "dark:text-neutral-200", "dark:text-neutral-500", "dark:text-red-300", "dark:text-rose-200", "dark:text-sky-200", "dark:text-sky-300", "dark:text-slate-100", "dark:text-slate-300", "dark:text-slate-400", "dark:text-white", "divide-slate-100", "hover:bg-slate-50", "nex-op-border", "nex-op-danger", "nex-op-hover", "nex-op-info", "nex-op-muted", "nex-op-panel-subtle", "nex-op-panel-surface", "nex-op-progress-track", "nex-op-secondary", "nex-op-status-bar-info", "nex-op-status-bar-success", "nex-op-status-bar-warning", "nex-op-status-danger", "nex-op-status-info", "nex-op-status-neutral", "nex-op-status-success", "nex-op-status-warning", "nex-op-text", "nex-op-warning", "nex-op-workplane-avatar-separator", "nex-op-workplane-divider", "text-amber-700", "text-amber-800", "text-amber-900", "text-emerald-800", "text-emerald-900", "text-red-700", "text-rose-800", "text-sky-500", "text-sky-700", "text-sky-800", "text-slate-400", "text-slate-500", "text-slate-600", "text-slate-700", "text-slate-800", "text-slate-900"]);
const contracts={
  "apps/nex-legacy/src/layouts/workplane/presentation.ts": "5f6a271d561892dd0a217b3785453ea25e4448bc3370b25748621c172de7d63e",
  "apps/nex-legacy/src/layouts/workplane/workplaneProgress.ts": "ad91272b86d6126b39a41332a9d46a17229ffab59152a0001150b6f0d8e9b522",
  "apps/nex-legacy/src/layouts/workplane/components/WorkplaneRowVisuals.tsx": "09a139bae46e03f06c85ebaf7803a860cbf5c000ba19399539656d9f772147ac",
  "apps/nex-legacy/src/layouts/workplane/components/WorkplanePerson.tsx": "071ca4b2c65c4cf3b09c94b28cefc17822249588229415630b869a3fb61a24ce",
  "apps/nex-legacy/src/layouts/workplane/index.tsx": "611b40f4a1eb777b7fa8b04753ae0ff33dd68aff6a89e1736e06976bb5810a6b"
};
function fingerprint(file,body) {
 body=require('./fd-rollout-contract.cjs').undoRollout(file,body);
    body=body.replace(/\r\n/g,'\n');
    const src=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
    assert.equal(src.parseDiagnostics.length,0,file);
    const edits=[];
    function visit(n) {
        if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail) {
            const raw=n.getText(src),suffix=n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle?2:1;
            const inner=raw.slice(1,-suffix),parts=inner.split(/\s+/).filter(Boolean);
            if(parts.some(t=>colors.has(t))) {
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`workplane status and portfolio ${mode}/${accent}: accessible priority, progress and feedback`,()=>{
    const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
    const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
    const rule=(cls,prop)=>resolve(styles['.'+cls][prop]);
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)} < ${min}`);
    for(const priority of ['URGENT','HIGH','MEDIUM','NORMAL','UNKNOWN']) {
        const cls=priorityBadgeClass(priority); pair(rule(cls,'color'),rule(cls,'backgroundColor'));
    }
    for(const value of [0,50,100]) {
        const visual=workplaneProgressVisual(value);
        pair(rule(visual.badge,'color'),rule(visual.badge,'backgroundColor'));
        pair(rule(visual.bar,'backgroundColor'),rule('nex-op-progress-track','backgroundColor'),3);
    }
    for(const tone of ['success','warning','danger']) pair(rule('nex-op-status-'+tone,'color'),rule('nex-op-status-'+tone,'backgroundColor'));
    for(const bg of ['bg-app','surface','surface-subtle','surface-elevated','surface-overlay','hover']) {
        for(const fg of ['text','muted','secondary','info','danger','warning']) pair(rule('nex-op-'+fg,'color'),v(bg));
    }
    pair(rule('nex-op-info','color'),v('pressed'));
    assert.equal(rule('nex-op-workplane-avatar-separator','borderColor'),v('surface'));
    assert.equal(resolve(styles['.nex-op-workplane-divider > :not(:last-child)'].borderColor),v('border'));
    pair(v('focus-ring'),v('surface'),3);
});
test('priority, progress and operational meaning remain exact',()=>{
    for(const [value,tone] of Object.entries({URGENT:'danger',HIGH:'danger',MEDIUM:'warning',NORMAL:'info',unknown:'neutral'})) assert.equal(priorityBadgeClass(value),'nex-op-status-'+tone);
    for(const [raw,value,label,tone] of [[NaN,0,'Da iniziare','warning'],[Infinity,0,'Da iniziare','warning'],[-Infinity,0,'Da iniziare','warning'],[-1,0,'Da iniziare','warning'],[0,0,'Da iniziare','warning'],[0.5,0.5,'In corso','info'],[50,50,'In corso','info'],[99.9,99.9,'In corso','info'],[100,100,'Completato','success'],[101,100,'Completato','success']]) {
        assert.deepEqual({...workplaneProgressVisual(raw)},{value,label,bar:'nex-op-status-bar-'+tone,badge:'nex-op-status-'+tone});
    }
    for(const [value,label] of [[true,'Sì'],[false,'No'],[null,'Da definire'],[undefined,'Da definire']]) assert.equal(formatOperationalBoolean(value),label);
    for(const [value,label] of [[null,'Da definire'],['RESALE','Rivendita come integro'],['REL','REL · Da ricondizionare'],['SCRAP','Rottamazione'],['RETURN_TO_SUPPLIER','Reso a fornitore'],['THEFT_WAREHOUSE','Magazzino furti']]) assert.equal(productDispositionLabel(value),label);
    for(const [value,legacy,label] of [[null,null,'Da definire'],[null,true,'Danneggiato'],[null,false,'Da definire'],['DAMAGED',false,'Danneggiato'],['MISSING',true,'Mancanza'],['EXCESS',false,'Eccedenza']]) assert.equal(productAnomalyLabel(value,legacy),label);
    assert.equal(operationalDataMissing({dataVersion:2}),false);assert.equal(operationalDataMissing({}),true);assert.equal(formatOperationalText(0),'0');
});
test('five workplane sources preserve portable non-color fingerprints and resolve semantic selectors',()=>{
    const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,h] of Object.entries(contracts)) {
        const s=read(f);assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);
        for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
        assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring|ring-offset|from|via|to)-(?:slate|rose|amber|sky|red|emerald|neutral|white|black|blue)(?:-\d+)?\b|\bdark:/,f);
    }
    const index=workplane+'index.tsx',person=workplane+'components/WorkplanePerson.tsx',row=workplane+'components/WorkplaneRowVisuals.tsx';
    assert.notEqual(fingerprint(index,read(index).replace('setDetailId(task.id)','setDetailId(null)')),contracts[index]);
    assert.notEqual(fingerprint(index,read(index).replace('CAPS.WORKPLANE_VIEW','CAPS.WORKPLANE_CREATE')),contracts[index]);
    assert.notEqual(fingerprint(person,read(person).replace('rounded-full nex-op-panel-subtle','rounded-lg nex-op-panel-subtle')),contracts[person]);
    assert.notEqual(fingerprint(person,read(person).replace('compact || avatarOnly','compact && avatarOnly')),contracts[person]);
    assert.notEqual(fingerprint(row,read(row).replace('visual.value}%','visual.value+1}%')),contracts[row]);
});
test('desktop, mobile, shared detail and participants retain operational integration',()=>{
    const p=read(workplane+'index.tsx'),d=read(workplane+'components/TaskDetailDialog.tsx'),r=read(workplane+'components/WorkplaneRowVisuals.tsx'),u=read(workplane+'components/WorkplanePerson.tsx');
    assert.equal((p.match(/<WorkplaneProgressCell progress=\{task.progress\}/g)||[]).length,2);
    assert.equal((p.match(/<WorkplanePriorityBadge priority=\{task.priority\}/g)||[]).length,2);
    assert.match(p,/divide-y nex-op-workplane-divider/);assert.match(p,/panelPresentation="adaptive"/);
    assert.match(r,/\$\{visual.badge\}/);assert.match(r,/\$\{visual.bar\}/);assert.match(r,/aria-valuenow=\{visual.value\}/);
    assert.match(d,/workplaneProgressVisual\(task\?\.progress \?\? 0\)/);assert.match(d,/priorityBadgeClass\(task.priority\)/);assert.match(d,/\$\{progressVisual.bar\}/);assert.match(d,/\$\{progressVisual.badge\}/);
    assert.match(u,/onClick=\{onToggle\}/);assert.match(u,/aria-controls="workplane-participants-full"/);assert.match(u,/userId=\{user.id\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared Workplane status, progress and divider selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:operationalSharedStyles}),React.createElement(GlobalStyles,{styles:fdPresentationStyles})));
    for(const key of ['@layer components','.nex-op-workplane-divider','.nex-op-workplane-avatar-separator','.nex-op-status-danger','.nex-op-status-bar-info','.nex-op-progress-track','var(--nex-color-info)']) assert.ok(markup.includes(key),key);
});
