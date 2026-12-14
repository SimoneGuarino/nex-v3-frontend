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
const colorTokens=new Set(["bg-amber-100","bg-amber-50","bg-blue-50","bg-emerald-50","bg-neutral-100","bg-neutral-200","bg-neutral-50","bg-neutral-50/40","bg-neutral-50/50","bg-neutral-50/60","bg-orange-50","bg-red-50","bg-rose-50","bg-sky-100","bg-sky-50","bg-sky-50/50","bg-sky-50/60","bg-sky-50/70","bg-sky-50/80","bg-sky-500","bg-sky-600","bg-sky-700","bg-slate-100","bg-violet-50","bg-white","bg-white/70","bg-white/80","border-amber-100","border-amber-200","border-emerald-200","border-neutral-100","border-neutral-200","border-neutral-200/70","border-neutral-200/80","border-neutral-300","border-red-200","border-rose-200","border-sky-100","border-sky-200","border-sky-200/80","border-sky-300","border-sky-400","border-sky-500","border-t-sky-600","dark:bg-amber-950","dark:bg-amber-950/30","dark:bg-amber-950/40","dark:bg-blue-950/40","dark:bg-emerald-950","dark:bg-emerald-950/30","dark:bg-emerald-950/40","dark:bg-neutral-800","dark:bg-neutral-800/20","dark:bg-neutral-800/50","dark:bg-neutral-900","dark:bg-neutral-900/30","dark:bg-neutral-900/40","dark:bg-neutral-900/50","dark:bg-neutral-900/60","dark:bg-neutral-950","dark:bg-neutral-950/20","dark:bg-neutral-950/50","dark:bg-orange-950/40","dark:bg-red-950/30","dark:bg-red-950/40","dark:bg-rose-950/20","dark:bg-rose-950/30","dark:bg-rose-950/40","dark:bg-sky-900","dark:bg-sky-900/30","dark:bg-sky-900/40","dark:bg-sky-900/50","dark:bg-sky-950","dark:bg-sky-950/20","dark:bg-sky-950/30","dark:bg-sky-950/40","dark:bg-sky-950/50","dark:bg-violet-950/40","dark:border-amber-800","dark:border-amber-900","dark:border-emerald-800","dark:border-emerald-900","dark:border-neutral-600","dark:border-neutral-700","dark:border-neutral-800","dark:border-neutral-800/70","dark:border-red-900","dark:border-rose-800","dark:border-rose-900","dark:border-rose-900/60","dark:border-sky-800","dark:border-sky-900","dark:border-sky-900/40","dark:border-sky-900/60","dark:border-sky-900/70","dark:disabled:bg-sky-900","dark:disabled:text-sky-300","dark:divide-neutral-800","dark:focus:ring-sky-900/40","dark:hover:bg-neutral-700","dark:hover:bg-neutral-800","dark:hover:bg-neutral-800/60","dark:hover:bg-neutral-900","dark:hover:bg-sky-900","dark:hover:bg-sky-950/30","dark:hover:border-neutral-700","dark:hover:border-sky-700","dark:hover:text-neutral-300","dark:hover:text-sky-300","dark:text-amber-200","dark:text-amber-300","dark:text-blue-300","dark:text-emerald-200","dark:text-emerald-300","dark:text-neutral-100","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-500","dark:text-orange-300","dark:text-red-200","dark:text-red-300","dark:text-rose-200","dark:text-rose-300","dark:text-sky-100","dark:text-sky-200","dark:text-sky-300","dark:text-sky-400","dark:text-violet-300","dark:text-white","disabled:bg-sky-200","disabled:text-sky-800","divide-neutral-100","focus-visible:outline-sky-500","focus-visible:outline-sky-600","focus:bg-sky-50","focus:border-sky-400","focus:ring-sky-100","focus:ring-sky-400/30","hover:bg-neutral-200","hover:bg-neutral-50","hover:bg-sky-100","hover:bg-sky-50","hover:bg-sky-700","hover:bg-sky-800","hover:border-neutral-300","hover:border-sky-300","hover:text-neutral-600","hover:text-red-600","hover:text-sky-700","placeholder:text-neutral-400","text-amber-700","text-amber-800","text-blue-700","text-emerald-700","text-emerald-800","text-neutral-400","text-neutral-500","text-neutral-600","text-neutral-700","text-neutral-800","text-neutral-900","text-orange-700","text-red-600","text-red-700","text-rose-700","text-rose-800","text-sky-100","text-sky-500","text-sky-600","text-sky-700","text-sky-800","text-sky-900","text-slate-600","text-violet-700","text-white","nex-op-border","nex-op-danger","nex-op-field-border","nex-op-hover","nex-op-hover-text","nex-op-info","nex-op-muted","nex-op-panel-danger-bg","nex-op-panel-danger-border","nex-op-panel-info-bg","nex-op-panel-info-border","nex-op-panel-subtle","nex-op-panel-success-bg","nex-op-panel-success-border","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-panel-warning-bg","nex-op-panel-warning-border","nex-op-profile-accent-border","nex-op-profile-accent-border-hover","nex-op-profile-action-disabled-bg","nex-op-profile-action-disabled-text","nex-op-profile-action-hover","nex-op-profile-action-text","nex-op-profile-border-hover","nex-op-profile-danger-hover","nex-op-profile-divider","nex-op-profile-evolution-bg","nex-op-profile-evolution-text","nex-op-profile-field-focus","nex-op-profile-link-hover","nex-op-profile-option-focus","nex-op-profile-outline","nex-op-profile-placeholder","nex-op-profile-ring-color","nex-op-profile-spinner-top","nex-op-progress-active","nex-op-secondary","nex-op-skeleton","nex-op-text","nex-op-warning"]);
const contract={
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentPreviewDialog.tsx": {
    "changedStrings": 18,
    "sha256": "0b61c5f2b12642e048a7a2bca4754e7af81b22ddee3749c2c08d65b27ba56130"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentsPanel.tsx": {
    "changedStrings": 54,
    "sha256": "503ee4fb43e061173afa7188e360edabf547663afc8ae6fdbb9fcd469fc9832e"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentsSummaryCard.tsx": {
    "changedStrings": 13,
    "sha256": "a308fa6b0044600eb31caae50adecaf989b91f3059e368f79906f068c20378dd"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/CustomerProfileHistoryPanel.tsx": {
    "changedStrings": 57,
    "sha256": "65322a58c3bfcf216c9b579027c7ddd3b35371f5a145ce1a9d3671733533f81e"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/CustomerProfileVocabularyField.tsx": {
    "changedStrings": 16,
    "sha256": "ab9424009c2c02d45f8bd06050f8cd08474e9bca859be4ade3fbfd0581aa4237"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/ExternalAssignmentManager.tsx": {
    "changedStrings": 12,
    "sha256": "5e90efd53aa3251a10b3cf3d28a53012761166d7daed0c939943d3622ab3110b"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/RegistrationPotentialInsight.tsx": {
    "changedStrings": 27,
    "sha256": "9fc9845f4af81277ba9eeca4d17b0bee56ad43f58fea34a6d30400ee5baf464f"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/RegistrationPotentialReadOnly.tsx": {
    "changedStrings": 12,
    "sha256": "c2d6bf181a9e2347311ff44f4b98febb77d03e2b6ccde3fd8a88d452b9bc8254"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/interview/DistributorRowsEditor.tsx": {
    "changedStrings": 6,
    "sha256": "37aeaf7a29531de293fcb75e6d081b88a6548b1b5becb2fbf2e3bedd8e0fa24b"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/interview/ExistingCustomerAddresses.tsx": {
    "changedStrings": 10,
    "sha256": "59a9999883abbf2f4e2800f6af55c03f06a364ce5bf747ab664f1d1a6160cee7"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/interview/InterviewActionFooter.tsx": {
    "changedStrings": 1,
    "sha256": "0a869367bb8c6843cf995001a20f1eaf631815415be3ca8efba3e5b632e7f256"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/interview/InterviewRegistrationPotential.tsx": {
    "changedStrings": 15,
    "sha256": "8e887af720a4493dc8be61ffdbd512117d9cd67cc22177b01a73f04c3155e9a9"
  }
};
function fingerprint(file, body) {
    body=body.replace(/\r\n/g,'\n');
    const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.equal(source.parseDiagnostics.length,0,file);
    const edits=[];
    function visit(n) {
        if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail) {
            const raw=n.getText(source), end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
            const tokens=raw.slice(1,-end).split(/\s+/).filter(Boolean);
            if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
        } else ts.forEachChild(n,visit);
    }
    visit(source);
    for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
    return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`customer attachments and advanced profile ${mode}/${accent}: document categories and controls`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const [tone,fg] of [['danger','danger'],['info','info'],['success','panel-success-text'],['warning','warning']]) pair(value('.nex-op-'+fg,'color'),value('.nex-op-panel-'+tone+'-bg','backgroundColor'));
        pair(value('.nex-op-profile-evolution-text','color'),value('.nex-op-profile-evolution-bg','backgroundColor'));
        pair(value('.nex-op-profile-action-text','color'),value('.nex-op-progress-active','backgroundColor'));
        pair(value('.nex-op-profile-action-text','color'),value('.nex-op-profile-action-hover:enabled:hover','backgroundColor'));
        for(const k of ['--nex-color-surface','--nex-color-surface-subtle']) {
            for(const fg of ['text','secondary','muted','info','danger','warning','panel-success-text']) pair(value('.nex-op-'+fg,'color'),t[k]);
            pair(value('.nex-op-profile-outline:focus-visible','outlineColor'),t[k],3);
        }
        const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
        for(const file of Object.keys(contract)) for(const m of read(file).matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
    });
}
test('twelve attachment and advanced profile consumers preserve non-color source and structural utilities',()=>{
    for(const [file,expected] of Object.entries(contract)) {
        const s=read(file);assert.deepEqual(fingerprint(file,s),expected,file);
        assert.doesNotMatch(s,/(?:bg|text|border(?:-[trblxy])?|ring|outline|divide|accent)-(?:white|black|(?:neutral|slate|rose|red|sky|blue|emerald|amber|orange|violet)-\d+)(?:\/\d+)?\b/);
    }
});
test('attachment contract fingerprint detects handler and structural edits and accepts CRLF',()=>{
    const f=Object.keys(contract).find(f=>f.endsWith('/CustomerAttachmentsPanel.tsx')),s=read(f),before=fingerprint(f,s);
    assert.deepEqual(fingerprint(f,s.replace(/\n/g,'\r\n')),before);
    assert.notEqual(fingerprint(f,s.replace('rounded-xl','rounded-lg')).sha256,before.sha256);
    assert.notEqual(fingerprint(f,s.replace('onClick=','onDoubleClick=')).sha256,before.sha256);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits attachment and advanced profile focus and control styles',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['.nex-op-profile-action-text','.nex-op-profile-outline:focus-visible','.nex-op-profile-placeholder::placeholder','.nex-op-profile-divider','.nex-op-profile-spinner-top','var(--nex-color-accent-contrast)','var(--nex-color-focus-ring)']) assert.ok(markup.includes(s),s);
});
