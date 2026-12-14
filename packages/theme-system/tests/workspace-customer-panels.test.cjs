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
const contract={
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/CustomerNotesGroups.tsx": {
    "attrs": 15,
    "changedStrings": 9,
    "sha256": "3c27732a3e0433780f5e298f0c35511b9263e4c6373fc1c71edebfe51883a4b2"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/CustomerNotesHeader.tsx": {
    "attrs": 29,
    "changedStrings": 16,
    "sha256": "ef2410f896239b6bab1c06d5b29edd131f2f1642cb0bb98b1747cdc11e27c254"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/CustomerNotesPanelContent.tsx": {
    "attrs": 3,
    "changedStrings": 1,
    "sha256": "616546354d97e52744316f085ad8ce96d79a22f74c64cae7f8ac9126fe7bee0d"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/CustomerNotesPanelFooter.tsx": {
    "attrs": 4,
    "changedStrings": 3,
    "sha256": "61d114b8eaff904b657caf07b2a17743a78a3e7027a46c94a95a49bac227e2e2"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/CustomerNotesPanelTitle.tsx": {
    "attrs": 3,
    "changedStrings": 2,
    "sha256": "9dd23efb4eceecf354228fff834bc39f0f5fb91315d1154e770e6bd9584e8776"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/dialogs/CustomerNotesCreateDialog.tsx": {
    "attrs": 4,
    "changedStrings": 2,
    "sha256": "eb98b03e7ed687095af6ee19398c803ce20399ad712301ecba88f55c7c1fc468"
  },
  "apps/nex-legacy/src/components/UI/panels/customerNotes/components/dialogs/CustomerNotesDiscussionDialog.tsx": {
    "attrs": 39,
    "changedStrings": 22,
    "sha256": "57fa80c5e119db9471611affd447457bcd06d6b7bb57e7d11e7fbb54f1e5a1f0"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelDetailsContent.tsx": {
    "attrs": 3,
    "changedStrings": 3,
    "sha256": "13021df7a92f06ef544cc0b014ed862c388ea5d3603e8be1adf66df5850d407e"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelPaymentsFooter.tsx": {
    "attrs": 11,
    "changedStrings": 10,
    "sha256": "b2c1968163c5559420e8ba9c5c3f37c347a4558528269dc9724bc0eddc0ead3b"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelSummaryContent.tsx": {
    "attrs": 7,
    "changedStrings": 6,
    "sha256": "252e42e3e4b7529088c665a92ecf5ed125c3edd1dd1c6c4377a6e542eeae2898"
  }
};
function fingerprint(file, body) {
    body=body.replace(/\r\n/g,'\n');
    const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.equal(source.parseDiagnostics.length,0,file);
    const color=/^(?:(?:dark:)?(?:hover:)?(?:bg|text|border|from|via|to)-(?:white|black|(?:neutral|rose|sky|emerald|amber|slate)-\d+)(?:\/\d+)?|bg-gradient-to-b|nex-op-(?:panel-[\w-]+|border|text|secondary|muted|hover-text|danger|info|warning))$/;
    const edits=[];
    let attrs=0;
    function strings(node) {
        if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)) {
            const raw=node.getText(source),tokens=raw.slice(1,-1).split(/\s+/).filter(Boolean);
            if(tokens.some(t=>color.test(t))) edits.push([node.getStart(source),node.end,raw[0]+tokens.filter(t=>!color.test(t)).join(' ')+raw.slice(-1)]);
        } else ts.forEachChild(node,strings);
    }
    function visit(n){
        if(ts.isJsxAttribute(n)&&n.name.getText(source)==='className') {attrs++;if(n.initializer) strings(n.initializer);}
        else ts.forEachChild(n,visit);
    }
    visit(source);
    for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
    return {attrs,changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`shared customer panels ${mode}/${accent}: category, selection and fallback contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b)=>assert.ok(contrast(a,b)>=4.5,a+'/'+b);
        for(const bg of ['surface','subtle']) for(const fg of ['text','secondary','muted']) pair(value('.nex-op-'+fg,'color'),value('.nex-op-panel-'+bg,'backgroundColor'));
        for(const [tone,fg] of [['danger','danger'],['info','info'],['success','panel-success-text'],['warning','warning']]) pair(value('.nex-op-'+fg,'color'),value('.nex-op-panel-'+tone+'-bg','backgroundColor'));
        pair(value('.nex-op-panel-selected','color'),value('.nex-op-panel-selected','backgroundColor'));
        for(const file of Object.keys(contract)) for(const m of read(file).matchAll(/\bnex-op-[\w-]+/g)) assert.ok(styles['.'+m[0]]||Object.keys(styles).some(k=>k.startsWith('.'+m[0]+':')),m[0]);
    });
}
test('ten customer panels preserve complete source and structural class tokens after removal of color utilities',()=>{
    for(const [file,expected] of Object.entries(contract)) {
        const s=read(file);assert.deepEqual(fingerprint(file,s),expected,file);
        assert.doesNotMatch(s.replace(/\/\*[\s\S]*?\*\//g,''),/(?:bg|text|border|from|via|to)-(?:white|black|(?:neutral|rose|sky|emerald|amber|slate)-\d+)(?:\/\d+)?\b/);
    }
});
test('panel fingerprint detects structural and functional changes but is newline-portable',()=>{
    const f=Object.keys(contract)[0],s=read(f),before=fingerprint(f,s);
    assert.deepEqual(fingerprint(f,s.replace(/\n/g,'\r\n')),before);
    assert.notEqual(fingerprint(f,s.replace('py-10','py-11')).sha256,before.sha256);
    assert.notEqual(fingerprint(f,s.replace('groupedNotes.length === 0','groupedNotes.length === 1')).sha256,before.sha256);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits shared customer panel and category styles',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['.nex-op-panel-surface','.nex-op-panel-selected','.nex-op-panel-info-bg','.nex-op-panel-danger-bg','var(--nex-color-accent-soft)','var(--nex-color-surface-subtle)']) assert.ok(markup.includes(s),s);
});
