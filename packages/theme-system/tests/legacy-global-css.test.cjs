const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const ts = require('typescript');
const postcss = require('postcss');
const root = path.resolve(__dirname, '../../..');
const read = require('./fido-gn061d-retirement-contract.cjs').readWithRetirementHistory;
const app = 'apps/nex-legacy/src/App.css';
const cart = 'apps/nex-legacy/src/examples/ReqFidoStatus/index.tsx';
const fido = 'apps/nex-legacy/src/layouts/fido/customerProfile/fidoCliente.css';
const css = read(app);
const parsed = postcss.parse(css);
const rules = new Map();
parsed.walkRules(r => {const props = rules.get(r.selector) || {}; r.nodes.filter(n=>n.type==='decl').forEach(n=>{props[n.prop]=n.value;}); rules.set(r.selector,props);});
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(read('packages/theme-system/src/tokens.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:exportsObject});
const {getSemanticThemeTokens}=exportsObject;
const refs=s=>[...s.matchAll(/var\((--nex-[\w-]+)\)/g)].map(m=>m[1]);
function lum(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`global CSS ${mode}/${accent}: surface, text, action and scrollbar contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        for(const ref of refs(css+read(cart))) assert.ok(t[ref],ref);
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>t[k]);
        const pair=(a,b,min=4.5)=>{a=resolve(a);b=resolve(b);assert.ok(contrast(a,b)>=min,`${a} / ${b}: ${contrast(a,b)}`);};
        const get=(selector,prop)=>{assert.ok(rules.get(selector)?.[prop],selector+' '+prop);return rules.get(selector)[prop];};
        for(const [sel,bg] of [['.std-button','background'],['.App-header','background-color'],['.ai-text-block li code','background'],['.css-icon-psdres','background'],['.css-btn-psdres','background'],['.dropdown-menu','background'],['.css-price-less','background'],['.item-onEvidance','background-color'],['.css-community-liked','background-color'],['.css-community-createPost','background-color'],['.css-community-type-support','background-color'],['.css-1c5gwy0-MuiSlider-valueLabel','background'],['.css-1jizd5f-MuiButtonBase-root-MuiTab-root.Mui-selected','background'],['.css-addQuotationCart-btn:hover','background-color']]) pair(get(sel,'color'),get(sel,bg));
        pair(get('.std-button','color'),get('.std-button:hover','background'));
        pair(get('.css-community-type','color'),get('.css-community-type-develop','background-color'));
        pair(get('.css-community-type','color'),get('.css-community-type-develop:hover','background-color'));
        pair(get('.css-1sak41s-MuiButtonBase-root-MuiTab-root.Mui-selected h2,\n.css-1sak41s-MuiButtonBase-root-MuiTab-root.Mui-selected h4','color'),get('.css-1sak41s-MuiButtonBase-root-MuiTab-root.Mui-selected','background-color'));
        for(const bg of ['--nex-color-bg-app','--nex-color-surface','--nex-color-surface-subtle']) pair(get('::-webkit-scrollbar-thumb','background'),`var(${bg})`,3);
        assert.equal(get('.main-container','background-color'),get('.main-container-dark','background-color'));
    });
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex');}
function structure(source) {
    const ast=postcss.parse(source.replace(/^;\s*$/m,'')); const records=[];
    const context=n=>{const parts=[];for(let p=n.parent;p&&p.type!=='root';p=p.parent){parts.unshift(p.type==='rule'?p.selector:p.name+' '+p.params);}return parts;};
    ast.walk(n=>{
        if(n.type==='atrule') records.push([context(n),'@'+n.name,n.params]);
        if(n.type!=='decl') return;
        if(n.parent.selector===':root'&&n.prop.startsWith('--'))return;
        if(/^(?:color|background(?:-color)?|box-shadow|border-color)$/.test(n.prop))return;
        let value=n.value;
        if(/^border(?:-[a-z]+)?$/.test(n.prop)) value=value.replace(/(?:#[\da-f]{3,8}|rgba?\([^)]*\)|var\(--[\w-]+\))$/i,'<color>');
        records.push([context(n),n.prop,value,!!n.important]);
    });
    return {count:records.length,sha256:hash(JSON.stringify(records))};
}
test('global CSS geometry, animation and non-color declarations are preserved',()=>{
    assert.deepEqual(structure(css),{"count":558,"sha256":"033cdc0f251fc83118a06607089c3bbb441f8eca299cdeb34e0774d3eccea013"});
});
test('App.css has no independent UI colors or legacy aliases; only opaque alpha mask stops remain',()=>{
    const old=/--(?:white|even-list-white|dropDownText|errorText|titlesColor|bodyBackground|backgroundColor|titleColor|border|textColor|promoColor|skelMUILoadingColor|mandatory|dark-back|white-back)(?![\w-])/;
    assert.doesNotMatch(css,old);
    const masks=[];
    parsed.walkDecls(n=>{
        const fixed=/#(?:[\da-f]{3,8})\b|rgba?\(\s*\d|\b(?:white|black|red|blue)\b/i.test(n.value);
        if(fixed) {assert.equal(n.parent.selector,'.gradient-border-animated::before');assert.ok(['mask','-webkit-mask'].includes(n.prop));assert.equal(n.value,'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)');masks.push(n.prop);}
    });
    assert.deepEqual(masks.sort(),['-webkit-mask','mask']);
    assert.match(css,/conic-gradient\(from 0deg, var\(--nex-color-brand-evolution\), var\(--nex-color-brand-core\)/);
    assert.doesNotMatch(css,/^\s*;\s*$/m);
    assert.doesNotMatch(read(fido),/^\s*};\s*$/m);
    assert.equal(hash(read(fido).replace(/\n}\n$/, '\n};\n')),"9b6dee217692e549a459411873f1a4e0ef976d0590a4ae9d4645cc353209b7c9");
});
test('quotation cart source changes only its add action colors',()=>{
    const s=read(cart);
    assert.match(s,/className="css-addQuotationCart-btn"/);
    assert.match(s,/backgroundColor: "var\(--nex-color-accent\)"/);
    assert.match(s,/color: "var\(--nex-color-accent-contrast\)"/);
    assert.equal(hash(s.replace('backgroundColor: "var(--nex-color-accent)"','backgroundColor: "#7F55DA"').replace('color: "var(--nex-color-accent-contrast)"','color: "#fff"')),"b08e0580f4b9a7c442eaf4344094edf1eb922cf5fa0db60b87dd680460281c82");
});
