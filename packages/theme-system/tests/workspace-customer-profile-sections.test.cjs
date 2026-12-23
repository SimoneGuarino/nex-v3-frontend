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
const colorTokens=new Set(["bg-amber-50","bg-amber-50/70","bg-amber-500","bg-emerald-50","bg-emerald-500","bg-neutral-100","bg-neutral-200/60","bg-neutral-200/70","bg-neutral-400","bg-neutral-50","bg-neutral-900","bg-rose-50","bg-sky-50","bg-sky-50/40","bg-sky-50/80","bg-sky-600","bg-violet-50","bg-white","bg-white/60","bg-white/70","bg-white/80","border-amber-200","border-amber-200/80","border-amber-300","border-emerald-200","border-neutral-100","border-neutral-200","border-neutral-200/60","border-neutral-200/70","border-neutral-200/80","border-rose-200","border-sky-200","border-violet-200","dark:bg-amber-950/20","dark:bg-amber-950/25","dark:bg-amber-950/35","dark:bg-emerald-950/40","dark:bg-neutral-700","dark:bg-neutral-800","dark:bg-neutral-800/60","dark:bg-neutral-800/70","dark:bg-neutral-900","dark:bg-neutral-900/40","dark:bg-neutral-900/50","dark:bg-neutral-900/60","dark:bg-neutral-950/40","dark:bg-rose-950/30","dark:bg-sky-950/10","dark:bg-sky-950/20","dark:bg-sky-950/30","dark:bg-sky-950/40","dark:bg-violet-950/40","dark:border-amber-800","dark:border-amber-800/60","dark:border-amber-800/70","dark:border-amber-900/50","dark:border-emerald-800","dark:border-neutral-700","dark:border-neutral-800","dark:border-neutral-800/50","dark:border-neutral-800/60","dark:border-neutral-800/70","dark:border-neutral-800/80","dark:border-rose-900","dark:border-sky-900","dark:border-sky-900/50","dark:border-sky-900/60","dark:border-violet-800/70","dark:hover:bg-neutral-700","dark:hover:bg-neutral-900/40","dark:hover:text-sky-200","dark:text-amber-200","dark:text-amber-300","dark:text-emerald-300","dark:text-emerald-400","dark:text-neutral-100","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-500","dark:text-red-400","dark:text-rose-200","dark:text-rose-200/80","dark:text-sky-100","dark:text-sky-200","dark:text-sky-200/80","dark:text-sky-300","dark:text-sky-400","dark:text-violet-300","hover:bg-emerald-100","hover:bg-neutral-200","hover:bg-neutral-50","hover:text-sky-800","text-amber-500","text-amber-700","text-amber-800","text-amber-900","text-emerald-600","text-emerald-700","text-neutral-400","text-neutral-500","text-neutral-600","text-neutral-700","text-neutral-800","text-neutral-900","text-red-600","text-rose-700/80","text-rose-800","text-sky-600","text-sky-700","text-sky-800","text-sky-800/80","text-sky-900","text-violet-700","text-white","nex-op-border","nex-op-danger","nex-op-hover","nex-op-info","nex-op-muted","nex-op-panel-danger-bg","nex-op-panel-danger-border","nex-op-panel-info-bg","nex-op-panel-info-border","nex-op-panel-subtle","nex-op-panel-success-bg","nex-op-panel-success-border","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-panel-warning-bg","nex-op-panel-warning-border","nex-op-profile-evolution-bg","nex-op-profile-evolution-border","nex-op-profile-evolution-text","nex-op-profile-link-hover","nex-op-profile-neutral-dot","nex-op-profile-success-dot","nex-op-profile-success-hover","nex-op-profile-tab-active","nex-op-profile-tooltip","nex-op-profile-tooltip-text","nex-op-profile-warning-dot","nex-op-secondary","nex-op-skeleton","nex-op-text","nex-op-warning"]);
// GN-05.3B/C intentionally change live Backorders; retain the exact historical DS-01 source for this original fingerprint.
// The live behavior and presentation are covered by workspace-backorders-frontend-gn053b and workspace-backorders-chromatic-gn053c.
const backordersHistory=require("./backorders-ds01-history.json");
const {historicalAccounting}=require("./accounting-gn072a-contract.cjs");
const contract={
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/ProfilazioneEsterna.tsx": {
    "changedStrings": 8,
    "sha256": "42cfdbf1accf73486d9f1ddd4098e4bbc31c408bb1695be8f97b0502c11b5992"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/CustomerQuotesSummary.tsx": {
    "changedStrings": 5,
    "sha256": "c3aad9bf39cb10f71a338abc3b6291d2cc2e5faef19a60e04b4221ff05324e2b"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/CustomerPurchasesSummary.tsx": {
    "changedStrings": 5,
    "sha256": "8d05170938d2297f3355114d8a9e3e90b10fcf27cc19f74d4cff76bbd8285b19"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Anagrafica.tsx": {
    "changedStrings": 4,
    "sha256": "4d2561601e9eb6ab4adf1984a7bc52a4a9a7166201f8cf3048eb66fe97d55a9e"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Trackings.tsx": {
    "changedStrings": 7,
    "sha256": "c7aa785702202e487d53a1955d4c5163ec106898e4ee010caff84b2186d96b28"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Payments.tsx": {
    "changedStrings": 14,
    "sha256": "ea46a1c133630a1bae81f204145287f98f2b675c97c267e4120eecda76f03b82"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Credit.tsx": {
    "changedStrings": 22,
    "sha256": "96aefb9f91a703dc6d25e85376e9f2ba097bce98252a4efe1055e4d5461d4906"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Backorders.tsx": {
    "changedStrings": 18,
    "sha256": "eac39c5116ba229c37b67c78099b855defac31fd39121af2f91aff48d3804735"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Fido.tsx": {
    "changedStrings": 18,
    "sha256": "a57eb41ebb8fb62aec785d6cd5f622041a8de41bc1940aa3a4c9bcae144c672e"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/ProfileReadOnlyField.tsx": {
    "changedStrings": 4,
    "sha256": "02d78e5cce1f03bfef3abf040475872db81fd527732466aa57ab6ade0074efd4"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/InternalProfileReadOnlyView.tsx": {
    "changedStrings": 1,
    "sha256": "248e4757d14a52ddc7de40809dc264ca4f9236d0c0eacb352ba45bdcadf53018"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/PartnershipVerificationBadges.tsx": {
    "changedStrings": 7,
    "sha256": "3326f500044acd7ae529f8cd9137fc09b7cd7228f7d86e113016cc0cd92419b5"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/ExternalVisitsPanel.tsx": {
    "changedStrings": 22,
    "sha256": "0a64222da366fe29616123349d3c5cff4ea4edcc8f4bbffb8bbc9fd9ac4eb994"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/CustomerProfileWorkspace.tsx": {
    "changedStrings": 8,
    "sha256": "d4b2797aa0b21cc8f4349db872e7269338da4c431b39ae650d0ad2604fcec2c9"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/MultiSelectFieldMeta.tsx": {
    "changedStrings": 4,
    "sha256": "6cc3e98dfe8dc5dc6e9a011f41f387a1c146a0ebf8c31da0bac7d598c8f084de"
  }
};
function fingerprint(file, body) {
    body=body.replace(/\r\n/g,'\n');
    const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.equal(source.parseDiagnostics.length,0,file);
    const edits=[];
    function visit(n) {
        if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) {
            const raw=n.getText(source),tokens=raw.slice(1,-1).split(/\s+/).filter(Boolean);
            if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-1)]);
        } else ts.forEachChild(n,visit);
    }
    visit(source);
    for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
    return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`customer sections and profile ${mode}/${accent}: state and tab contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b)=>assert.ok(contrast(a,b)>=4.5,a+'/'+b);
        const surface=value('.nex-op-panel-surface','backgroundColor'),subtle=value('.nex-op-panel-subtle','backgroundColor');
        for(const bg of [surface,subtle]) for(const fg of ['text','secondary','muted','info','danger','warning','panel-success-text']) pair(value('.nex-op-'+fg,'color'),bg);
        for(const [tone,fg] of [['danger','danger'],['info','info'],['success','panel-success-text'],['warning','warning']]) pair(value('.nex-op-'+fg,'color'),value('.nex-op-panel-'+tone+'-bg','backgroundColor'));
        pair(value('.nex-op-profile-tab-active','color'),value('.nex-op-profile-tab-active','backgroundColor'));
        pair(value('.nex-op-profile-tab-active','color'),value('.nex-op-profile-tab-active:hover','backgroundColor'));
        pair(value('.nex-op-profile-tooltip-text','color'),value('.nex-op-profile-tooltip','backgroundColor'));
        pair(value('.nex-op-profile-evolution-text','color'),value('.nex-op-profile-evolution-bg','backgroundColor'));
        pair(value('.nex-op-panel-success-text','color'),value('.nex-op-profile-success-hover:enabled:hover','backgroundColor'));
        for(const tone of ['neutral','warning','success']) assert.ok(contrast(value('.nex-op-profile-'+tone+'-dot','backgroundColor'),surface)>=3,tone);
        for(const file of Object.keys(contract)) for(const m of read(file).matchAll(/\bnex-op-[\w-]+/g)) assert.ok(styles['.'+m[0]]||Object.keys(styles).some(k=>k.startsWith('.'+m[0]+':')),m[0]);
    });
}
test('customer sections preserve original migration fingerprints (Backorders historical source) and live color rules',()=>{
    for(const [file,expected] of Object.entries(contract)) {
        const s=read(file);
        const creditHistory=require("./credit-gn062c-history.json");
        if(file===creditHistory.path){
            assert.equal(crypto.createHash('sha256').update(s).digest('hex'),creditHistory.after,file);
            assert.equal(crypto.createHash('sha256').update(creditHistory.source).digest('hex'),creditHistory.before,file);
        }
        const historical=file===creditHistory.path?creditHistory.source:Object.prototype.hasOwnProperty.call(backordersHistory,file)?backordersHistory[file]:historicalAccounting(file,s);
        assert.deepEqual(fingerprint(file,historical),expected,file);
        assert.doesNotMatch(s,/(?:bg|text|border)-(?:white|black|(?:neutral|rose|red|sky|emerald|amber|violet)-\d+)(?:\/\d+)?\b/);
    }
});
test('profile contract fingerprint detects behavioral and structural edits and accepts CRLF',()=>{
    const f=Object.keys(contract).find(f=>f.endsWith('/ExternalVisitsPanel.tsx')),s=read(f),before=fingerprint(f,s);
    assert.deepEqual(fingerprint(f,s.replace(/\n/g,'\r\n')),before);
    assert.notEqual(fingerprint(f,s.replace('rounded-2xl','rounded-xl')).sha256,before.sha256);
    assert.notEqual(fingerprint(f,s.replace('onClick=','onDoubleClick=')).sha256,before.sha256);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits adaptive profile tabs, verification and tooltip styles',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['.nex-op-profile-tab-active','.nex-op-profile-warning-dot','.nex-op-profile-success-dot','.nex-op-profile-tooltip','var(--nex-color-accent-contrast)','var(--nex-color-evolution-ink)']) assert.ok(markup.includes(s),s);
});
