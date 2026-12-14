const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const ts = require('typescript');
const postcss = require('postcss');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const cssExpected = {
    "apps/nex-legacy/src/components/SendEmail/reactQuill.css": {
        "count": 2,
        "sha256": "0f1d2e235e92a620fdc2549c07765524a372606f0de13ba09e176b30f6197b2f"
    },
    "apps/nex-legacy/src/components/Virtualized/grid/ScrollSync.css": {
        "count": 21,
        "sha256": "7f53d2622b907dee18c5bd3ba00193cf7c5719f50c9ca23c61e1e4072263a209"
    },
    "apps/nex-legacy/src/examples/Navbars/style.scss": {
        "count": 43,
        "sha256": "4af9ed3632fe9e7f36f0849ca65da21b53b7995e0a2330dda845f3aa6c5a5caf"
    },
    "apps/nex-legacy/src/layouts/administration/users/createAccount/style.css": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/layouts/administration/users/style.css": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/layouts/compare/virtualziedTable/ScrollSync.css": {
        "count": 21,
        "sha256": "7f53d2622b907dee18c5bd3ba00193cf7c5719f50c9ca23c61e1e4072263a209"
    },
    "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/EditPanel-style.css": {
        "count": 4,
        "sha256": "96ea739725e09c2f63f361668458621951a3b97bcd50637c6072dbc8ae6b9c41"
    },
    "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/supplierToEdit-style.css": {
        "count": 4,
        "sha256": "96ea739725e09c2f63f361668458621951a3b97bcd50637c6072dbc8ae6b9c41"
    },
    "apps/nex-legacy/src/layouts/fido/gestioneRichieste/styles/virtuosoGridVI.css": {
        "count": 28,
        "sha256": "3a6f90fa3165e1989f6a7b8a12c0ea59ae7b97a0a7ca698b975a22d4e60ddc3f"
    },
    "apps/nex-legacy/src/layouts/fido/management/style.css": {
        "count": 28,
        "sha256": "3a6f90fa3165e1989f6a7b8a12c0ea59ae7b97a0a7ca698b975a22d4e60ddc3f"
    },
    "apps/nex-legacy/src/layouts/marketing/anagrafica/style/index.css": {
        "count": 7,
        "sha256": "165b8dc69aaa568e670f9a241f6f482c38d6e9eb80f18e48c2934beb0a8d9f6c"
    },
    "apps/nex-legacy/src/layouts/marketing/gruppi-mailUp/style/index.css": {
        "count": 83,
        "sha256": "1966ad76f08fb143971078439c488439b80ea70e1e86f941e1fe4244ca35bd32"
    },
    "apps/nex-legacy/src/layouts/marketing/newsletters/style/index.css": {
        "count": 81,
        "sha256": "72f0738dd8da0fe714d0074a8d112fc93c92c30b94f8ba9760f4280ff3186189"
    }
};
const jsxExpected = {
    "apps/nex-legacy/src/layouts/marketing/anagrafica/index.tsx": "9780e6070f81dfa32a64241080339905b10759fc7250ac1f79aa1bbaefb0beec",
    "apps/nex-legacy/src/layouts/marketing/gruppi-mailUp/index.tsx": "df9d7e05adce9142e51f98e6fbe5c276df6df8d0283796ee4b350b423a6486c8",
    "apps/nex-legacy/src/layouts/marketing/newsletters/index.tsx": "e884e52d861e5b486953d8367f66aa783c2e08ec91800a8b1e444abad4fcc31d"
};
function hash(s){return crypto.createHash('sha256').update(s).digest('hex');}
function structural(source) {
 const records=[];const tree=postcss.parse(source);
 const context=n=>{const parts=[];for(let p=n.parent;p&&p.type!=='root';p=p.parent)parts.unshift(p.type==='rule'?p.selector:p.name+' '+p.params);return parts;};
 tree.walk(n=>{
  if(n.type==='atrule') records.push([context(n),'@'+n.name,n.params]);
  if(n.type!=='decl'||n.prop.startsWith('--'))return;
  if(/^(?:color|background(?:-color)?|box-shadow|border-color|fill|stroke)$/.test(n.prop))return;
  let value=n.value;
  if(/^border(?:-[a-z]+)?$/.test(n.prop))value=value.replace(/(?:#[\da-f]{3,8}|rgba?\([^)]*\)|var\(--[\w-]+\))$/i,'<color>');
  records.push([context(n),n.prop,value,!!n.important]);
 });
 return {count:records.length,sha256:hash(JSON.stringify(records))};
}
function normalizeMarketing(s){return s.replace(/darkMode \? "#333" : "#fff"|"var\(--nex-color-surface\)"/g,'"<surface>"').replace(/darkMode \? "#fff" : "#000"|"var\(--nex-color-text-primary\)"/g,'"<text>"').replace(/color: (?:"#fff"|"currentColor")/g,'color: "<action>"').replace(/backgroundColor: (?:'#ccc'|'var\(--nex-color-border\)')/g,"backgroundColor: '<border>'");}
const files=Object.keys(cssExpected);
const newsletter=files.find(p=>p.endsWith('newsletters/style/index.css'));
const content=files.map(read).join('\n')+Object.keys(jsxExpected).map(read).join('\n');
const refs=[...content.matchAll(/var\((--nex-[\w-]+)\)/g)].map(m=>m[1]);
const exportsObject={};
vm.runInNewContext(ts.transpileModule(read('packages/theme-system/src/tokens.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:exportsObject});
const {getSemanticThemeTokens}=exportsObject;
function rgb(hex){assert.match(hex,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function lum(rgb){const [r,g,b]=rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test('application CSS '+mode+'/'+accent+': readable surfaces, newsletter states and controls',()=>{
 const t=getSemanticThemeTokens({mode,accent});for(const ref of refs)assert.ok(t[ref],ref);
 const resolve=k=>rgb(t['--nex-color-'+k]);
 const pair=(a,b)=>assert.ok(contrast(resolve(a),resolve(b))>=4.5,a+' / '+b);
 for(const bg of ['surface','surface-subtle','surface-elevated','surface-overlay','success-soft','warning-soft','pressed'])pair('text-primary',bg);
 pair('text-muted','surface');pair('text-secondary','surface-overlay');pair('accent-ink','accent-soft');pair('accent-contrast','accent');pair('evolution-contrast','brand-evolution');
 for(const role of ['success','warning']){const soft=resolve(role+'-soft'),solid=resolve(role);const group=soft.map((n,i)=>n*.88+solid[i]*.12);assert.ok(contrast(resolve('text-primary'),group)>=4.5,role+' group contrast');}
});
test('application CSS retains non-color declarations, selector context and animations',()=>{for(const p of files)assert.deepEqual(structural(read(p)),cssExpected[p],p);});
test('all thirteen application stylesheets use canonical color tokens, with no autonomous palettes or legacy aliases',()=>{
 for(const p of files){postcss.parse(read(p)).walkDecls(d=>{assert.ok(!d.prop.startsWith('--'),p+' '+d.prop);assert.doesNotMatch(d.value,/#(?:[\da-f]{3,8})\b|rgba?\(\s*\d|\b(?:white|black|red)\b/i,p);for(const m of d.value.matchAll(/var\((--[\w-]+)\)/g))assert.match(m[1],/^--nex-/,p);});}
 const s=read(newsletter);assert.match(s,/\.news-active-row,\s*\.active-dot-f\s*\{\s*background-color: var\(--nex-color-success-soft\)/);assert.match(s,/\.news-disabled-row,\s*\.disabled-dot-f\s*\{\s*background-color: var\(--nex-color-warning-soft\)/);assert.match(s,/\.news-unknown-row\s*\{\s*background-color: var\(--nex-color-surface-subtle\)/);assert.match(s,/\.news-active-group,\s*\.active-dot-m\s*\{\s*background-color: color-mix/);assert.match(s,/\.news-disabled-group,\s*\.disabled-dot-m\s*\{\s*background-color: color-mix/);
});
// Preserve the historical contract by reversing the exact approved financial presentation edits.
const financialPresentationEdits=[
  {
    "offset": 746,
    "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
    "after": "\n"
  },
  {
    "offset": 8137,
    "before": "    const palette = MainTheme().palette;\n",
    "after": ""
  },
  {
    "offset": 17451,
    "before": "    // darkMode ? palette.grey[800] : palette.grey[200]\n",
    "after": "    // Use the shared surface-subtle role when an explicit background is needed.\n"
  }
];
function historicalFinancialSource(f,s){
 if(f!=="apps/nex-legacy/src/layouts/marketing/gruppi-mailUp/index.tsx")return s;
 s=s.replace(/\r\n/g,"\n");
 for(const e of [...financialPresentationEdits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"financial edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}
 return s;
}
// MainTheme removal: reverse the exact three comment deletions, retain the original Marketing hash.
const mainThemeCommentEdits=[
  {
    "offset": 2974,
    "before": "  // const palette = MainTheme().palette;\n",
    "after": ""
  },
  {
    "offset": 4448,
    "before": "  // const palette = MainTheme().palette;\n",
    "after": ""
  },
  {
    "offset": 5999,
    "before": "  // const palette = MainTheme().palette;\n",
    "after": ""
  }
];
function historicalMainThemeSource(f,s){
 if(f!=="apps/nex-legacy/src/layouts/marketing/anagrafica/index.tsx")return s;
 s=s.replace(/\r\n/g,"\n");
 for(const e of [...mainThemeCommentEdits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"MainTheme comment edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}
 assert.equal(hash(s),"100240eab3c836e39b1b92d7f69f101122e7fa9835a78337806d1b3026480048","Marketing preimage");return s;
}
test('Marketing inline migration preserves entire normalized source, excluding explicitly enumerated color values',()=>{for(const p of Object.keys(jsxExpected)){const s=read(p);assert.equal(hash(normalizeMarketing(historicalFinancialSource(p,historicalMainThemeSource(p,s)))),jsxExpected[p],p);assert.equal(ts.createSourceFile(p,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,p);}});
