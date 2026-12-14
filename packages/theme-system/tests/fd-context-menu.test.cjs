const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const src = path.resolve(__dirname, '../src');
const cache = new Map();
function load(name) {
    if (cache.has(name)) return cache.get(name);
    const source = fs.readFileSync(path.join(src, name+'.ts'), 'utf8');
    const out = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,name);
    const exports={};
    cache.set(name,exports);
    vm.runInNewContext(out.outputText,{exports,require:(id)=>{assert.match(id,/^\.\//);return load(id.slice(2));}});
    return exports;
}
const {getSemanticThemeTokens}=load('tokens');
const {fdPresentationStyles:styles}=load('fdPresentation');
const {getFdMenuScopedStyles}=load('fdMenuScopedStyles');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
const pair=(a,b,min=4.5)=>{const x=luminance(a),y=luminance(b);assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=min,`${a}/${b}`);};
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`FD menu ${mode}/${accent}: scoped tokens, contrast and focus`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const scoped=getFdMenuScopedStyles({mode,accent});
        const dark=getSemanticThemeTokens({mode:'dark',accent});
        assert.deepEqual({...scoped['.nex-fd-menu-legacy-dark']},{...dark,colorScheme:'dark'});
        assert.equal(scoped['.nex-fd-menu-mode-swatch-light'].backgroundColor,getSemanticThemeTokens({mode:'light',accent})['--nex-color-bg-app']);
        assert.equal(scoped['.nex-fd-menu-mode-swatch-dark'].backgroundColor,dark['--nex-color-bg-app']);
        for(const tokens of [t,dark]) {
            for(const [selector,rule] of Object.entries(styles)) if(/nex-fd-(menu|avatar)-/.test(selector)) for(const val of Object.values(rule)) if(typeof val==='string') {
                assert.doesNotMatch(val,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector);
                val.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(tokens[key],key);return tokens[key];});
            }
            const color=key=>tokens['--nex-color-'+key];
            for(const bg of ['surface-elevated','hover']) for(const ink of ['text-primary','text-muted','danger','success','accent-ink']) pair(color(ink),color(bg));
            pair(color('accent-ink'),color('accent-soft'));
            pair(color('accent-contrast'),color('accent'));
            pair(color('focus-ring'),color('surface-elevated'),3);
        }
    });
}
const menuPath='packages/fd-ui/src/components/UI/menu/ContextMenu.tsx';
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('ContextMenu defaults to adaptive and confines compatibility to explicit panel or submenu',()=>{
    const s=read(menuPath);
    assert.match(s,/panelPresentation = "adaptive"/);
    assert.match(s,/submenuPresentation = "adaptive"/);
    assert.match(s,/panel && panelPresentation === "legacy-dark" \? "nex-fd-menu-legacy-dark"/);
    assert.match(s,/submenuPresentation === "legacy-dark" \? "nex-fd-menu-legacy-dark"/);
    assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:bg|text|border)-(?:white|black|neutral|gray|slate)(?:-\d+)?\b/i);
    assert.match(s,/return portal \? createPortal\(menuNode, document.body\) : menuNode/);
    assert.match(s,/onCloseEvent\(undefined, "itemClick"\)/);
    assert.match(s,/onCloseEvent\(undefined, "escapeKeyDown"\)/);
    assert.match(s,/onCloseEvent\(undefined, "clickAway"\)/);
    assert.match(s,/setActiveChildIndex\(\(prev\)/);
    assert.match(s,/ignoreOutsideClickSelectors/);
    assert.ok(styles['.nex-fd-menu-item:focus-visible'].outline);
    const provider=read('packages/theme-system/src/provider.tsx');
    assert.match(provider,/<GlobalStyles styles=\{menuScopedStyles\} \/>/);
    assert.deepEqual(Object.keys(getFdMenuScopedStyles({mode:'light',accent:'core'})),['.nex-fd-menu-legacy-dark','.nex-fd-menu-mode-swatch-light','.nex-fd-menu-mode-swatch-dark']);
});
test('avatar previews and group/theme controls use semantic styles without changing their callbacks',()=>{
    for(const f of ['packages/fd-ui/src/components/UI/share/userInfo.tsx','apps/shell/src/panels/components/userInfo.tsx','apps/nex-legacy/src/examples/Navbars/components/userInfo.tsx']) {
        const s=read(f);
        assert.match(s,/nex-fd-avatar-cover/);
        assert.match(s,/nex-fd-avatar-fallback/);
        assert.match(s,/nex-fd-overlay-muted/);
        assert.doesNotMatch(s,/radial-gradient\(|ring-white\/70|from-indigo-500 to-blue-500/);
        assert.match(s,/onClose=\{\(\) => setUserMenu\(false\)\}/);
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
    }
    const nav=read('apps/nex-legacy/src/examples/Navbars/index.tsx');
    assert.match(nav,/ChangeSessionGroupContext\(\{ userContext, setUserContext, abortController, groupId: group._id/);
    assert.match(nav,/variant=\{active \? "soft" : "textHover"\}/);
    assert.match(nav,/toggleMode\("light"\)/);
    assert.match(nav,/toggleMode\("dark"\)/);
    assert.match(nav,/aria-pressed=\{!darkMode\}/);
    assert.match(nav,/aria-pressed=\{darkMode\}/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits menu and avatar selectors, with scoped dark CSS variables', {skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles}),React.createElement(GlobalStyles,{styles:getFdMenuScopedStyles({mode:'light',accent:'core'})})));
    for(const selector of ['.nex-fd-menu-surface','.nex-fd-menu-item:focus-visible','.nex-fd-menu-selected','.nex-fd-avatar-cover','.nex-fd-menu-legacy-dark'])assert.ok(markup.includes(selector),selector);
    assert.match(markup,/\.nex-fd-menu-legacy-dark\{[^}]*--nex-color-surface-elevated:#252330/);
    assert.match(markup,/background-color:var\(--nex-color-surface-elevated\)/);
});
