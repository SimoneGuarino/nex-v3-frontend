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
const colors=new Set(["bg-amber-100", "bg-amber-50", "bg-emerald-50", "bg-green-50", "bg-red-50", "bg-rose-50", "bg-sky-100", "bg-sky-50", "bg-sky-50/60", "bg-slate-100", "bg-slate-50", "bg-slate-50/50", "bg-white", "border-rose-200", "border-sky-100", "border-sky-200", "border-sky-500", "border-slate-100", "border-slate-200", "border-slate-300", "dark:bg-amber-900/40", "dark:bg-amber-950/40", "dark:bg-emerald-950/40", "dark:bg-green-950/40", "dark:bg-neutral-800", "dark:bg-neutral-800/30", "dark:bg-neutral-800/50", "dark:bg-neutral-900", "dark:bg-neutral-950", "dark:bg-red-950/40", "dark:bg-rose-950/40", "dark:bg-sky-950", "dark:bg-sky-950/30", "dark:bg-sky-950/40", "dark:bg-sky-950/50", "dark:border-neutral-700", "dark:border-rose-900", "dark:border-sky-400", "dark:border-sky-700", "dark:border-sky-800", "dark:border-sky-900/60", "dark:disabled:text-neutral-600", "dark:divide-neutral-700", "dark:file:bg-sky-900", "dark:focus-visible:ring-sky-900", "dark:focus-within:ring-sky-900/70", "dark:hover:bg-neutral-800", "dark:hover:bg-sky-950/40", "dark:placeholder:text-neutral-500", "dark:text-amber-200", "dark:text-amber-300", "dark:text-emerald-300", "dark:text-green-300", "dark:text-neutral-100", "dark:text-red-300", "dark:text-red-400", "dark:text-rose-300", "dark:text-sky-200", "dark:text-sky-300", "dark:text-sky-400", "dark:text-slate-100", "dark:text-slate-200", "dark:text-slate-300", "dark:text-slate-400", "dark:text-white", "disabled:text-slate-300", "divide-slate-200", "file:bg-sky-100", "focus-visible:border-sky-500", "focus-visible:outline-sky-500", "focus-visible:ring-rose-500", "focus-visible:ring-sky-200", "focus-visible:ring-sky-500", "focus-within:border-sky-500", "focus-within:ring-sky-200", "focus-within:ring-sky-500/20", "hover:bg-rose-50", "hover:bg-sky-100", "hover:bg-sky-50", "hover:bg-sky-50/50", "hover:border-sky-300", "hover:border-sky-400", "nex-op-accent", "nex-op-analytics-accent-border", "nex-op-border", "nex-op-collab-accent-border", "nex-op-collab-field-focus", "nex-op-collab-file", "nex-op-collab-focus-within", "nex-op-collab-option-hover", "nex-op-collab-placeholder", "nex-op-danger", "nex-op-field-border", "nex-op-info", "nex-op-menu-action", "nex-op-menu-danger-action", "nex-op-muted", "nex-op-panel-danger-border", "nex-op-panel-subtle", "nex-op-panel-success-text", "nex-op-panel-surface", "nex-op-profile-action-disabled-text", "nex-op-profile-outline", "nex-op-profile-placeholder", "nex-op-secondary", "nex-op-status-accent", "nex-op-status-danger", "nex-op-status-info", "nex-op-status-neutral", "nex-op-status-success", "nex-op-status-warning", "nex-op-text", "nex-op-workplane-divider", "nex-op-workplane-focus", "placeholder:text-slate-400", "text-amber-700", "text-amber-800", "text-emerald-600", "text-emerald-700", "text-green-700", "text-red-600", "text-red-700", "text-rose-700", "text-sky-600", "text-sky-700", "text-sky-800", "text-slate-400", "text-slate-500", "text-slate-600", "text-slate-700", "text-slate-800", "text-slate-900"]);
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
  "apps/nex-legacy/src/layouts/workplane/components/WorkplaneProductLines.tsx": "8d72e426ba2954786667e21774c3ecf61728d4b95ad580ad8a8ce36d36078969",
  "apps/nex-legacy/src/layouts/workplane/components/UserPicker.tsx": "091ab72d8017adf5f931d129f2d9181f52dc73d8a79dc994beb18920caab653b",
  "apps/nex-legacy/src/layouts/workplane/components/WorkplaneCustomerPicker.tsx": "526925b002cd24434b39727060e945637414755a0174a11a6d419950c8c32f70",
  "apps/nex-legacy/src/layouts/workplane/components/CommentsTab.tsx": "2e850d868228c154e207d8a67ef0fb32dcc58e674f3182450bbc50845becfed3",
  "apps/nex-legacy/src/layouts/workplane/components/AttachmentsTab.tsx": "ec3395db9ad35d72bb8a0a50f191e9d47f02afc05c2bafc4949e72b7f34d4457",
  "apps/nex-legacy/src/layouts/workplane/components/AttachmentPreviewDialog.tsx": "e0f383630a35d7f2298a4bb6920790ab6103e1635e32d9e571b1f5d9966b878d",
  "apps/nex-legacy/src/layouts/workplane/components/HistoryTab.tsx": "a6cc124c309db00651913b4bed8872a2eb899ff80ab07b997036036dc9869160"
};
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`workplane collaboration ${mode}/${accent}: file, focus, selection and feedback contrast`,()=>{
    const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
    const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
    const rule=(cls,prop)=>resolve(styles[cls][prop]);
    const top=(cls,prop)=>resolve(operationalSharedStyles[cls][prop]);
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent} ${a}/${b}: ${contrast(a,b)} < ${min}`);
    for(const tone of ['danger','warning','success','info','neutral','accent']) pair(rule('.nex-op-status-'+tone,'color'),rule('.nex-op-status-'+tone,'backgroundColor'));
    for(const bg of ['surface','surface-subtle','surface-elevated','hover','accent-soft']) {
        for(const fg of ['text-primary','text-muted','text-secondary','accent-ink']) pair(v(fg),v(bg));
        pair(v('focus-ring'),v(bg),3);
    }
    for(const bg of ['surface','surface-subtle','hover']) { pair(v('danger'),v(bg)); pair(v('info'),v(bg)); pair(v('success'),v(bg)); pair(v('accent'),v(bg),3); }
    pair(v('danger'),v('danger-soft'));
    pair(rule('.nex-op-collab-file::file-selector-button','color'),rule('.nex-op-collab-file::file-selector-button','backgroundColor'));
    assert.equal(rule('.nex-op-collab-placeholder::placeholder','color'),v('text-muted'));
    assert.equal(styles['.nex-op-collab-placeholder::placeholder'].opacity,'1');
    assert.equal(top('.nex-op-collab-focus-within:focus-within','--tw-ring-color'),v('focus-ring'));
    assert.equal(top('.nex-op-collab-field-focus:focus-visible','borderColor'),v('focus-ring'));
    assert.equal(top('.nex-op-workplane-focus:focus-visible','--tw-ring-color'),v('focus-ring'));
    assert.equal(rule('.nex-op-collab-option-hover:enabled:hover','borderColor'),v('accent'));
});
test('seven Workplane product and collaboration consumers retain full portable non-color fingerprints',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,h] of Object.entries(contracts)) {
        const s=read(f);assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);
        for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
        assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring|ring-offset|outline|accent|from|via|to)-(?:slate|rose|amber|sky|red|emerald|green|neutral|white|black|blue)(?:-\d+)?\b|\bdark:/,f);
    }
});
test('collaboration fingerprint rejects operational, authorization, accessibility and geometry edits',()=>{
    const mutations=[
        ['WorkplaneProductLines','removeProductDraft(value, row.localId)','removeProductDraft(value, row.productCode)'],
        ['UserPicker','props.value.filter((value) => value !== id)','props.value'],
        ['WorkplaneCustomerPicker','value === customer.id','value !== customer.id'],
        ['CommentsTab','body: body.trim(), parentId','body: body.trim(), parentId: null'],
        ['AttachmentsTab','workplaneApi.uploadAttachment(taskId, file, key.current, controller.signal)','workplaneApi.uploadAttachment(taskId, file, crypto.randomUUID(), controller.signal)'],
        ['AttachmentPreviewDialog','event.stopImmediatePropagation()','event.stopPropagation()'],
        ['HistoryTab','Math.ceil(result.total / 25)','Math.ceil(result.total / 50)'],
    ];
    for(const [name,old,replacement] of mutations) {
        const f=workplane+'components/'+name+'.tsx',s=read(f);assert.ok(s.includes(old),name);assert.notEqual(fingerprint(f,s.replace(old,replacement)),contracts[f],name);
    }
});
test('file taxonomy, selection and native controls use the intended semantic presentation',()=>{
    const get=n=>read(workplane+'components/'+n+'.tsx');
    const a=get('AttachmentsTab');
    for(const [kind,tone] of Object.entries({pdf:'danger',image:'success',document:'info',spreadsheet:'success',archive:'warning',other:'neutral'})) assert.match(a,new RegExp(`${kind}: \\{[^\\n]*tone: "nex-op-status-${tone}"`));
    assert.match(a,/file:mr-3 file:rounded-lg file:border-0 file:px-3 file:py-2 nex-op-collab-file/);
    assert.match(get('UserPicker'),/aria-checked=\{multiple \? selectedIds.includes\(user.value\) : value === user.value\}/);
    assert.match(get('UserPicker'),/\? "nex-op-status-accent"\s*:\s*"nex-op-border/);
    assert.match(get('WorkplaneCustomerPicker'),/value === customer.id \? "nex-op-status-accent"/);
    assert.match(get('CommentsTab'),/nex-op-collab-focus-within/);
    assert.match(get('CommentsTab'),/nex-op-profile-action-disabled-text/);
    assert.match(get('WorkplaneProductLines'),/REL è una classificazione/);
    assert.match(get('AttachmentPreviewDialog'),/src=\{preview.url\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits collaboration native upload, focus, placeholder and hover selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:fdPresentationStyles}),React.createElement(GlobalStyles,{styles:operationalSharedStyles})));
    for(const key of ['@layer components','.nex-op-collab-file::file-selector-button','.nex-op-collab-placeholder::placeholder','.nex-op-collab-focus-within:focus-within','.nex-op-collab-field-focus:focus-visible','.nex-op-collab-option-hover:enabled:hover','.nex-op-status-accent','var(--nex-color-focus-ring)','var(--nex-color-accent-ink)']) assert.ok(markup.includes(key),key);
});
