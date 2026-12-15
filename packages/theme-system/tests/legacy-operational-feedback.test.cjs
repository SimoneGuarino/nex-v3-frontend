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
  "apps/nex-legacy/src/components/Load/index.tsx": {
    "count": 5,
    "sha256": "ae5578284d4aaf71d42695a712078218a2430b7c358469eb84deba08a76ffc21"
  },
  "apps/nex-legacy/src/components/MessageBox/ReportComplete.tsx": {
    "count": 10,
    "sha256": "8f14ee523f5fd3d1fb3c56de5a5c34b73775809055455afb9375a6dcd431b287"
  },
  "apps/nex-legacy/src/components/PopupInfo/index.tsx": {
    "count": 7,
    "sha256": "7bff7da3e9a180b6028be07b992d9e41ca0a8c330d499174065c2bf9dd125d4f"
  },
  "apps/nex-legacy/src/components/SendEmail/index.tsx": {
    "count": 39,
    "sha256": "43eac3a3f244cd10cccdda10fe93811a764fae63a986eacd0aecd41db0fc7d00"
  },
  "apps/nex-legacy/src/components/SendEmail/main.tsx": {
    "count": 39,
    "sha256": "84a77221aaf42c96fe582a0102f1ecc4778a7fbfc70cde8246555cef6b1b8552"
  },
  "apps/nex-legacy/src/examples/infoPoupUpMenu/index.tsx": {
    "count": 4,
    "sha256": "a4d9ba6ae161a48834b7a102f6f134dd620a48914777d56349fe5e8228b44f92"
  },
  "apps/nex-legacy/src/examples/Navbars/components/chat/index.tsx": {
    "count": 145,
    "sha256": "9dd86b8dc56745246b400aba0c01d9737aa225fe56b30051687374568fc5be69"
  },
  "apps/nex-legacy/src/examples/Navbars/components/chat/components/message.tsx": {
    "count": 59,
    "sha256": "04fb9aefac2b412e61630183da07b4f416cbccb0432489907de8ff53a025ebb7"
  }
};
function operational(src){
    const presentation = n => ts.isJsxAttribute(n) && /^(className|style|sx|color|PaperProps)$/.test(n.name.getText(src));
    // Compare source tokens, not TypeScript printer output (which varies by compiler version).
    function tokens(n, out) {
        if (presentation(n)) return;
        const children = n.getChildren(src);
        if (children.length) {
            for (const child of children) tokens(child,out);
        } else {
            const text = n.getText(src);
            if (text) out.push(text);
        }
    }
    const attrs = [];
    function visit(n) {
        if (presentation(n)) return;
        if (ts.isJsxAttribute(n)) {
            const values = [];
            tokens(n,values);
            attrs.push(values);
        }
        ts.forEachChild(n,visit);
    }
    visit(src);
    return {count:attrs.length,sha256:crypto.createHash('sha256').update(JSON.stringify(attrs)).digest('hex')};
}

for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`shared operational feedback ${mode}/${accent}: readable message and action colors`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const pair=(a,b)=>assert.ok(contrast(t['--nex-color-'+a],t['--nex-color-'+b])>=4.5,a+'/'+b);
        for(const bg of ['surface','surface-overlay','surface-subtle','hover']) {
            pair('text-primary',bg);pair('text-secondary',bg);pair('text-muted',bg);
        }
        pair('info','info-soft');pair('warning','warning-soft');pair('accent-ink','accent-soft');pair('accent','accent-contrast');pair('brand-evolution','evolution-contrast');
        for(const f of Object.keys(contract)) for(const match of read(f).matchAll(/var\((--nex-[\w-]+)\)/g)) assert.ok(t[match[1]],f+': '+match[1]);
        assert.equal(styles['.nex-op-chat-drop'].color,'var(--nex-color-text-primary)');
    });
}
test('eight feedback, mail and chat consumers drop MainTheme and retain portable non-presentation JSX contracts',()=>{
    for(const [f,expected] of Object.entries(contract)) {
        const current=read(f);
        const s=require('./fluid-notification-contract.cjs').undoFluid(f,current,false),source=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(source.parseDiagnostics.length,0,f);
        assert.deepEqual(operational(source),expected,f);
        assert.doesNotMatch(s,/assets\/settingsTheme|\bMainTheme\s*\(|\bdarkMode\b|\bpalette\.|#[0-9a-f]{3,8}\b|(?:bg|text|border)-(?:white|black|gray-\d+|neutral-\d+)/i,f);
    }
});
test('legacy PopupInfo appearance semantics and mail callback dependencies remain explicit',()=>{
    const source=read('apps/nex-legacy/src/components/PopupInfo/index.tsx');
    const sf=ts.createSourceFile('popup.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const choose=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='ChooseColor');
    assert.ok(choose);
    const js=ts.transpileModule(choose.getText(sf),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
    const f=vm.runInNewContext(js+';ChooseColor');
    assert.equal(f('INFO').bg,'var(--nex-color-warning-soft)');
    assert.equal(f(null).text,'var(--nex-color-info)');
    assert.equal(f('other').bg,'var(--nex-color-info-soft)');
    const mail=read('apps/nex-legacy/src/components/SendEmail/index.tsx');
    assert.match(mail,/\[attachments, dataAttachments, settings, smallIcon\]/);
    assert.match(mail,/\[toEmail, setToEmail, closeMailPanel, elabAttachments\]/);
    assert.match(mail,/onClick=\{\(\) => sendMail__\(\)\}/);
    const menu=read('apps/nex-legacy/src/examples/infoPoupUpMenu/index.tsx');
    assert.match(menu,/bgcolor: "inherit"/);
    assert.match(menu,/\.\.\.\(Array\.isArray\(sx\) \? sx : sx \? \[sx\] : \[\]\)/);
});
