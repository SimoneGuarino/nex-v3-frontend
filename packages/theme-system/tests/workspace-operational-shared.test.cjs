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
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
// Resolve the real scoped-style module with the same token factory.
const scopedExports={};
const compiled=ts.transpileModule(read('packages/theme-system/src/fdMenuScopedStyles.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
vm.runInNewContext(compiled,{exports:scopedExports,require:id=>{assert.equal(id,'./tokens');return {getSemanticThemeTokens};}});
const {getOperationalScopedStyles}=scopedExports;
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`operational shared ${mode}/${accent}: section, pill, upload and emoji contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const section of ['.nex-op-section','.nex-op-section-block','.nex-op-upload','.nex-op-upload-active','.nex-op-progress-row','.nex-op-emoji']){
            pair(value(section,'color'),value(section,'backgroundColor'));
            pair(value('.nex-op-muted','color'),value(section,'backgroundColor'));
        }
        for(const tone of ['ok','warn','info','neutral']) pair(value('.nex-op-pill-'+tone,'color'),value('.nex-op-pill-'+tone,'backgroundColor'));
        pair(value('.nex-op-accent','color'),value('.nex-op-upload','backgroundColor'));
        pair(value('.nex-op-accent','color'),value('.nex-op-upload-active','backgroundColor'));
        pair(value('.nex-op-upload','borderColor'),value('.nex-op-upload','backgroundColor'),3);
        for(const state of ['active','success','danger']) pair(value('.nex-op-progress-'+state,'backgroundColor'),value('.nex-op-progress-track','backgroundColor'),3);
        for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
        const scoped=getOperationalScopedStyles({mode,accent});
        for(const override of ['light','dark']){
            const {colorScheme,...tokens}=scoped['.nex-op-pinned-'+override];
            assert.equal(colorScheme,override);
            assert.deepEqual({...tokens},{...getSemanticThemeTokens({mode:override,accent})});
        }
    });
}
const contract={
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionActionButton.tsx": {
    "count": 6,
    "sha256": "0e84fb2c6d861498713127ccedad8433bc54ab2636b61f9fd6a36b33252b3ee6"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionBlock.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionContainer.tsx": {
    "count": 5,
    "sha256": "8a8c2a72d64cc888a7c18ebff8accc6e94f0be3d39665f82cab3f74887c7f07d"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionHeader.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionKeyValue.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionPill.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/SidePanelShell.tsx": {
    "count": 17,
    "sha256": "c19f06e0c0331bcbede3eab4ca9780fcf1d8afc1ccd9b61ce05c23cefeadb9f1"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelSectionSkeleton.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelPrimaryFooter.tsx": {
    "count": 24,
    "sha256": "152073622c015453493fd323c1ef1552165e340c37758649106b79473d15c83e"
  },
  "apps/nex-legacy/src/components/Upload/fileUploadZone.tsx": {
    "count": 19,
    "sha256": "8059758eea3166c7cfa20b09141d0d65ea10135e4b2298773be7fbd885d3fa92"
  },
  "apps/nex-legacy/src/components/EmojiPicker/index.tsx": {
    "count": 9,
    "sha256": "5f6b1bf6293387062700783c1299ccfb2a123379eb907e8d132e2988aeaadfea"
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
test('eleven shared consumers parse, keep portable JSX contracts and use central color rules',()=>{
    const t=getSemanticThemeTokens({mode:'light',accent:'core'});
    const selectors=new Set([...Object.keys(styles),...Object.keys(getOperationalScopedStyles({mode:'light',accent:'core'}))].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#(?:[0-9a-f]{3,8})\b|rgba?\(/i,f);
        for(const cls of new Set(s.match(/nex-op-[\w-]+/g)||[])) assert.ok(selectors.has('.'+cls),`${f}: ${cls}`);
        for(const m of s.matchAll(/var\((--nex-[\w-]+)\)/g)) assert.ok(t[m[1]],`${f}: ${m[1]}`);
        assert.deepEqual(operational(src),expected,f);
    }
});
test('section overrides, local appearances, file validation and emoji persistence remain explicit',()=>{
    const dir='apps/nex-legacy/src/components/';
    const section=read(dir+'UI/panels/customersPanel/components/sectionUi/SectionContainer.tsx');
    for(const p of [/pinnedDarkMode \? baseClassNameDarkMode : baseClassName/,/clickableClassName/,/onActivate\?\.\(\)/,/event.key !== "Enter" && event.key !== " "/]) assert.match(section,p);
    const upload=read(dir+'Upload/fileUploadZone.tsx');
    for(const p of [/allowedExtensions.includes\(ext\)/,/maxFileSizeMB \* 1024 \* 1024/,/reader.readAsArrayBuffer\(file\)/,/processFiles\(dropped\)/,/getFileIconData/,/\$\{colorClass\}/]) assert.match(upload,p);
    const emoji=read(dir+'EmojiPicker/index.tsx');
    for(const p of [/appearance === "dark"/,/appearance === "light"/,/onEmojiClick\(\{ emoji \}\)/,/localStorage.getItem\('mostUsedEmojis'\)/,/localStorage.setItem\('mostUsedEmojis'/]) assert.match(emoji,p);
    assert.match(read('packages/theme-system/src/provider.tsx'),/<GlobalStyles styles=\{operationalSharedStyles\} \/>/);
    assert.match(read('packages/theme-system/src/provider.tsx'),/<GlobalStyles styles=\{operationalScopedStyles\} \/>/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits shared component defaults in the components layer and isolated appearance tokens',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:operationalSharedStyles}),React.createElement(GlobalStyles,{styles:getOperationalScopedStyles({mode:'light',accent:'core'})})));
    for(const s of ['@layer components','.nex-op-section','.nex-op-pill-ok','.nex-op-upload-active','.nex-op-pinned-dark','.nex-op-pinned-light']) assert.ok(markup.includes(s),s);
    assert.match(markup,/--nex-color-bg-app:#14131C/i);
});
