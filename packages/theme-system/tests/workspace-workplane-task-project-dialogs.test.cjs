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
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const colors=new Set(["accent-sky-600", "bg-amber-50", "bg-black/35", "bg-emerald-100", "bg-emerald-50", "bg-gradient-to-br", "bg-red-50", "bg-rose-100", "bg-rose-50", "bg-sky-100", "bg-sky-50", "bg-slate-200", "bg-slate-50", "bg-slate-50/70", "bg-slate-950/55", "bg-white", "bg-white/95", "border-amber-200", "border-amber-300", "border-emerald-200", "border-red-200", "border-red-300", "border-rose-300", "border-sky-100", "border-sky-600", "border-slate-100", "border-slate-200", "border-slate-200/90", "border-transparent", "dark:bg-amber-950/30", "dark:bg-black/55", "dark:bg-emerald-900/40", "dark:bg-emerald-950/30", "dark:bg-neutral-700", "dark:bg-neutral-800", "dark:bg-neutral-800/60", "dark:bg-neutral-800/70", "dark:bg-neutral-900", "dark:bg-neutral-900/90", "dark:bg-neutral-900/95", "dark:bg-red-950", "dark:bg-red-950/30", "dark:bg-red-950/40", "dark:bg-rose-950/30", "dark:bg-rose-950/40", "dark:bg-rose-950/50", "dark:bg-rose-950/60", "dark:bg-rose-950/70", "dark:bg-sky-900/70", "dark:bg-sky-950/50", "dark:bg-sky-950/60", "dark:border-amber-800", "dark:border-amber-900", "dark:border-emerald-900", "dark:border-neutral-700", "dark:border-neutral-700/80", "dark:border-neutral-800", "dark:border-red-800", "dark:border-red-900", "dark:border-rose-800", "dark:border-sky-400", "dark:border-sky-900/50", "dark:border-sky-900/60", "dark:border-slate-700", "dark:divide-neutral-700", "dark:from-sky-950/40", "dark:hover:bg-neutral-800", "dark:hover:bg-red-900", "dark:hover:bg-sky-950", "dark:hover:bg-sky-950/40", "dark:hover:text-white", "dark:text-amber-100", "dark:text-amber-200", "dark:text-amber-300", "dark:text-emerald-100", "dark:text-emerald-200", "dark:text-neutral-100", "dark:text-red-100", "dark:text-red-200", "dark:text-red-300", "dark:text-red-400", "dark:text-rose-200", "dark:text-rose-300", "dark:text-rose-400", "dark:text-sky-200", "dark:text-sky-300", "dark:text-slate-100", "dark:text-slate-200", "dark:text-slate-300", "dark:text-slate-400", "dark:text-white", "dark:to-neutral-900", "divide-slate-100", "focus-visible:ring-red-500", "focus-visible:ring-sky-500", "from-sky-50", "from-sky-50/90", "hover:bg-red-100", "hover:bg-sky-100", "hover:bg-sky-50", "hover:bg-slate-100", "hover:border-slate-300", "hover:text-slate-800", "md:dark:divide-neutral-700", "md:divide-slate-200", "nex-op-border", "nex-op-danger", "nex-op-document-info-hover", "nex-op-hover", "nex-op-hover-text", "nex-op-info", "nex-op-muted", "nex-op-native-choice", "nex-op-panel-danger-bg", "nex-op-panel-info-border", "nex-op-panel-subtle", "nex-op-panel-surface", "nex-op-portfolio-backdrop", "nex-op-progress-track", "nex-op-secondary", "nex-op-status-danger", "nex-op-status-info", "nex-op-status-neutral", "nex-op-status-success", "nex-op-status-warning", "nex-op-text", "nex-op-warning", "nex-op-workplane-card", "nex-op-workplane-card-translucent", "nex-op-workplane-danger-hover", "nex-op-workplane-divider", "nex-op-workplane-focus", "nex-op-workplane-footer", "nex-op-workplane-hero", "nex-op-workplane-tab-active", "nex-op-workplane-tab-idle", "text-amber-700", "text-amber-900", "text-emerald-800", "text-emerald-900", "text-red-600", "text-red-700", "text-red-800", "text-red-900", "text-rose-600", "text-rose-700", "text-rose-800", "text-rose-900", "text-sky-700", "text-slate-500", "text-slate-600", "text-slate-700", "text-slate-800", "text-slate-900", "to-white"]);
function fingerprint(file,body) {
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

const contracts={
  "apps/nex-legacy/src/layouts/workplane/components/TaskDetailDialog.tsx": "7701f088a63e73c0bc4c635c1c81d366468c0324a01590d7e5211fcdce5d53f7",
  "apps/nex-legacy/src/layouts/workplane/components/TaskCreateDialog.tsx": "571433d43c49cf1d5f063f782416d4d9dc4b0cdb1dd5edcc38ca1968d0d86fc9",
  "apps/nex-legacy/src/layouts/workplane/components/TaskEditPanel.tsx": "f989b40f3bdd54930457a67286ded497e0d6fe3be3e65fae9c8c0f739b100f2c",
  "apps/nex-legacy/src/layouts/workplane/components/TaskDeleteConfirmationDialog.tsx": "e6cd3c7ba57af305bbbcf7204cab6256b7cf9eeb115a7492fd74a4f041880d0f",
  "apps/nex-legacy/src/layouts/workplane/components/ProjectManageDialog.tsx": "064779941ef7596d313827f13a81aa0326eeaad58f8b6db9bbba96b903b18373",
  "apps/nex-legacy/src/layouts/workplane/components/ProjectCreateDialog.tsx": "1863027009c660ef5e77a05b80c75136f96a6f043e603ab7147c9b90ce5455fb",
  "apps/nex-legacy/src/layouts/workplane/components/ProjectAudienceEditor.tsx": "418ca64df8bf568641c08964690e2a9a075662d82332436e072987830db9c80e",
  "apps/nex-legacy/src/layouts/workplane/components/WorkplaneOperationalFields.tsx": "b10dc317e8e0a1b2fef07609448a98d31b87c8a319fa033ddb4c7358d19daeb1"
};
function mix(a,b,weight) {
    const c=[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*weight+parseInt(b.slice(i,i+2),16)*(1-weight)).toString(16).padStart(2,'0'));
    return '#'+c.join('');
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`workplane dialogs ${mode}/${accent}: accessible status, surfaces, focus and selection`,()=>{
    const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
    const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
    const rule=(cls,prop)=>resolve(styles['.'+cls][prop]);
    const top=(cls,prop)=>resolve(operationalSharedStyles[cls][prop]);
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent} ${a}/${b}: ${contrast(a,b)} < ${min}`);
    for(const tone of ['danger','warning','success','info','neutral']) pair(rule('nex-op-status-'+tone,'color'),rule('nex-op-status-'+tone,'backgroundColor'));
    // Check both gradient endpoints, the translucent surface over the underlying app/surface,
    // and the error dismiss hover composited in sRGB. Browser paint is a separate gate.
    for(const bg of [v('surface'),v('info-soft'),v('surface-subtle'),mix(v('surface'),v('bg-app'),.95),mix(v('surface'),v('surface-elevated'),.95)]) {
        for(const fg of ['text-primary','text-muted','text-secondary']) pair(v(fg),bg);
        pair(v('focus-ring'),bg,3);
    }
    pair(v('danger'),mix(v('danger-soft'),v('danger'),.92));
    pair(v('info'),v('info-soft'));
    for(const bg of ['surface','surface-subtle','surface-elevated']) {
        pair(rule('nex-op-workplane-tab-active','color'),v(bg));
        pair(rule('nex-op-workplane-tab-idle','color'),v(bg));
        pair(rule('nex-op-workplane-tab-active','borderColor'),v(bg),3);
        pair(rule('nex-op-native-choice','accentColor'),v(bg),3);
    }
    assert.equal(rule('nex-op-workplane-tab-idle','borderColor'),'transparent');
    assert.equal(top('.nex-fd-box.nex-op-workplane-card','backgroundColor'),v('surface'));
    assert.equal(top('.nex-fd-box.nex-op-workplane-hero','backgroundImage'),`linear-gradient(to bottom right, ${v('info-soft')}, ${v('surface')})`);
    assert.equal(top('.nex-op-workplane-focus:focus-visible','--tw-ring-color'),v('focus-ring'));
    assert.equal(rule('nex-op-portfolio-backdrop','backgroundColor'),t['--nex-overlay-backdrop']);
});
test('eight task/project dialog consumers preserve exact non-color source and structural tokens across LF/CRLF',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,h] of Object.entries(contracts)) {
        const s=read(f);assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);
        for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
        assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring|ring-offset|accent|from|via|to)-(?:slate|rose|amber|sky|red|emerald|neutral|white|black|blue)(?:-\d+)?\b|\bdark:/,f);
    }
});
test('workplane dialog fingerprints detect behavior, accessibility, geometry and native choice edits',()=>{
    const mutations=[
        ['TaskCreateDialog','buildOperationalTaskCreateInput(operational.draft, canAssign)','buildOperationalTaskCreateInput(operational.draft, true)'],
        ['TaskEditPanel','buildOperationalTaskPatch(operational, initialTask)','buildOperationalTaskPatch(operational, task)'],
        ['ProjectManageDialog','expectedVersion: editing.version','expectedVersion: 0'],
        ['ProjectCreateDialog','onClose','onDismiss'],
        ['ProjectAudienceEditor','onChange(item.value, [])','onChange(item.value, userIds)'],
        ['TaskDeleteConfirmationDialog','event.stopImmediatePropagation()','event.stopPropagation()'],
        ['TaskDetailDialog','max-w-3xl','max-w-2xl'],
        ['WorkplaneOperationalFields','value === "no" ? false : null','value === "no" ? false : false'],
    ];
    for(const [name,old,replacement] of mutations) {
        const f=workplane+'components/'+name+'.tsx',s=read(f);assert.ok(s.includes(old),name);assert.notEqual(fingerprint(f,s.replace(old,replacement)),contracts[f],name);
    }
});
test('dialog state presentation, FD overrides, focus and native audience controls retain explicit contracts',()=>{
    const get=n=>read(workplane+'components/'+n+'.tsx');
    const detail=get('TaskDetailDialog'),del=get('TaskDeleteConfirmationDialog'),create=get('TaskCreateDialog');
    assert.match(detail,/task.status === "OPEN"\s*\? "[^"]*nex-op-status-success[^"\n]*"\s*:\s*"[^"]*nex-op-status-neutral/);
    assert.match(detail,/activeTab === tab \? "nex-op-workplane-tab-active" : "nex-op-workplane-tab-idle"/);
    assert.match(detail,/\$\{progressVisual.bar\}/);assert.match(detail,/\$\{progressVisual.badge\}/);
    assert.match(del,/role="alertdialog"/);assert.match(del,/cancelRef.current\?\.focus\(\)/);assert.match(del,/document.addEventListener\("keydown", handleKeyDown, true\)/);
    assert.match(create,/role="alert" className="[^"]*nex-op-status-danger/);
    for(const n of ['ProjectManageDialog','ProjectCreateDialog','ProjectAudienceEditor']) assert.match(get(n),/nex-op-native-choice/);
    for(const n of ['TaskDetailDialog','TaskCreateDialog','TaskEditPanel','WorkplaneOperationalFields']) {
        const boxes=[...get(n).matchAll(/<FDBox\b[^>]*?className="([^"\n]*)"/gs)];assert.ok(boxes.length,n);
        for(const [,classes] of boxes) assert.match(classes,/\bnex-op-workplane-(?:card(?:-translucent)?|hero)\b/,n);
    }
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits Workplane dialog FD overrides, native choice, tab and focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:fdPresentationStyles}),React.createElement(GlobalStyles,{styles:operationalSharedStyles})));
    for(const key of ['@layer components','.nex-fd-box.nex-op-workplane-card','.nex-fd-box.nex-op-workplane-card-translucent','.nex-fd-box.nex-op-workplane-hero','.nex-op-workplane-focus:focus-visible','.nex-op-native-choice','.nex-op-workplane-tab-active','.nex-op-workplane-tab-idle:hover','var(--nex-color-focus-ring)','var(--nex-color-info-soft)']) assert.ok(markup.includes(key),key);
});
