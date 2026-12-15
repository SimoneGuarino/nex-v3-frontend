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
    const out = ts.transpileModule(read(f.startsWith('apps/') ? f : 'packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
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
function literals(f,body){
 const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(src.parseDiagnostics.length,0,f);
 // SyntaxKind numeric values are compiler-version dependent; use stable predicate labels.
 const found=[];
 function visit(n){
  const kind=ts.isStringLiteral(n)?'StringLiteral':ts.isNoSubstitutionTemplateLiteral(n)?'NoSubstitutionTemplateLiteral':ts.isTemplateHead(n)?'TemplateHead':ts.isTemplateMiddle(n)?'TemplateMiddle':ts.isTemplateTail(n)?'TemplateTail':null;
  if(kind)found.push({start:n.getStart(src),end:n.end,raw:body.slice(n.getStart(src),n.end),kind});
  ts.forEachChild(n,visit);
 }
 visit(src);return found;
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex')}
function fingerprint(f,body,changes,side,comments=[]){body=body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/workspaceTabLoader.tsx": {
    "sha256": "e72eb913faeac3f54693b1c0a7b6f5e74935192a2bd5cc8c56065178b8f1acc0",
    "changes": [
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 sm:p-6\"",
        "after": "\"rounded-[28px] border nex-op-border nex-op-panel-surface p-4 shadow-sm sm:p-6\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"h-3 w-36 animate-pulse rounded-full bg-slate-200 dark:bg-neutral-800\"",
        "after": "\"h-3 w-36 animate-pulse rounded-full nex-op-skeleton\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"h-24 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-24 animate-pulse rounded-3xl nex-op-panel-subtle\""
      },
      {
        "i": 65,
        "kind": "StringLiteral",
        "before": "\"h-24 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-24 animate-pulse rounded-3xl nex-op-panel-subtle\""
      },
      {
        "i": 66,
        "kind": "StringLiteral",
        "before": "\"h-24 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-24 animate-pulse rounded-3xl nex-op-panel-subtle\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/utils/snackbar.ts": {
    "sha256": "1b803aed8cb2e0946fd64cba165aa29d1ae61e415e9badc1d30a3fc17c84e0a4",
    "changes": [
      {
        "i": 8,
        "kind": "StringLiteral",
        "before": "\"rounded-md px-2 py-1 text-lg leading-none text-white/90 hover:bg-white/15 hover:text-white\"",
        "after": "\"rounded-md px-2 py-1 text-lg leading-none nex-op-mepa-snackbar-dismiss\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/workspaceTabs.ts": "23c4bbc708a5314068f88959357f4ada138aa7c9d6689054084cba76d5359989",
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/WorkspaceTabErrorBoundary.tsx": "5cbd86aba120ad4968bcbcbc4fe8e0e1d7a7a5c724435462cf6c38e914cfa2b6",
  "apps/nex-legacy/src/layouts/mepaTools/domain/workspace.types.ts": "d69016aa71efc6bacd9572e684b7250bce4b78b0304ce514fd7da6435a8f3ba7",
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/documentTags.ts": "4f44b6fd78336ffa1c46c2c2d91e7dda5339dd0da8df20eb56b6b40e1caafbd9",
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/FDColorPicker.tsx": "1a7148ee8f3472100b3d1cdab22e497d2a4a1a0a0ee0c2c75b49d8cf83f0b432",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.appearance.tsx": "e735cb1432781494fe5b62b55262dc6b77b69c9974ca9bb30a5048367f36e8d0",
  "apps/nex-legacy/src/layouts/mepaTools/features/products/ProductsTab.tsx": "0b0c4aa49854c702b00217498a3e159704f3d1a4f6451c4b5340a13761328281",
  "apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaProductsController.ts": "d6a9bb6832c70c64661f0663bf693b22601d983e9b38e60151d4832e458899bf",
  "apps/nex-legacy/src/components/MessageBox/SnackbarProvider/SnackbarProvider.tsx": "83255be4dd6aad1a302da7fa2a766d7d064b480cdf91993e1bbf0fd3cba2635e",
  "apps/nex-legacy/src/components/MessageBox/SnackbarItem/SnackbarItem.tsx": "eeac0d23409254c7da61dca461b856d9cb7b713bed92a85d3d4e8c4d8d4fd722",
  "apps/nex-legacy/src/components/MessageBox/ui/MaterialDesignContent/MaterialDesignContent.tsx": "aec912f44d68c47fcad37c68c20784eceadb3c605a13734c724a30f072f051a5",
  "apps/nex-legacy/src/components/MessageBox/utils/styles.ts": "a06edb80a03917197311623ee3c1611b1dbdab048aa23d4b3b27944706c3d6b8",
  "apps/nex-legacy/src/components/MessageBox/utils/defaultIconVariants.tsx": "2556a78af19f500c92abb5ef77c23ee07a0b040a79ede30d3ddfa5c0307a7c04",
  "apps/nex-legacy/src/components/MessageBox/types.ts": "f63069d6b8d08bd9badd47dcc7a0b887da148e14ea444df4736ccfffb59cdea0",
  "apps/nex-legacy/src/components/MessageBox/SnackbarContent/SnackbarContent.tsx": "79b460dce513bebf6b559dfbef1ea0f5ae2261c9324934f0622300006ea2c605",
  "apps/nex-legacy/src/LegacyRoot.tsx": "0dc17ba3fd6fa266dd0bd07c7d38f8b935c0f70a37ce5532781ddee6396b96ea"
};

const [loader,snackbar]=Object.keys(contracts);
const roles={success:'success',warning:'warning',error:'danger',info:'info'};
const rootSelector=v=>`.nex-op-mepa-snackbar.notistack-MuiContent-${v}`;
const dismiss='.nex-op-mepa-snackbar .nex-op-mepa-snackbar-dismiss';
const scopedLine='        className: "nex-op-mepa-snackbar",\n';
function chromeFingerprint(f,source){
 let s=source.replace(/\r\n/g,'\n');
 if(f===snackbar){assert.equal(s.split(scopedLine).length,2);s=s.replace(scopedLine,'');}
 return fingerprint(f,s,contracts[f].changes,'after');
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA residual chrome ${mode}/${accent}: scoped notification, dismissal and loader contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const [variant,role] of Object.entries(roles)){
  const s=operationalSharedStyles[rootSelector(variant)];
  assert.equal(resolve(s.backgroundColor),get(role));assert.equal(resolve(s.color),get(role+'-contrast'));
  pair(resolve(s.color),resolve(s.backgroundColor));
 }
 assert.equal(operationalSharedStyles[dismiss].color,'inherit');assert.equal(operationalSharedStyles[dismiss].backgroundColor,'transparent');
 const hovered=operationalSharedStyles[dismiss+':hover'];assert.equal(resolve(hovered.color),get('text-primary'));assert.equal(resolve(hovered.backgroundColor),get('surface'));pair(resolve(hovered.color),resolve(hovered.backgroundColor));
 assert.equal(operationalSharedStyles[dismiss+':focus-visible'].outline,'2px solid currentColor');assert.equal(operationalSharedStyles[dismiss+':focus-visible'].outlineOffset,'-2px');
 assert.equal(resolve(styles['.nex-op-panel-surface'].backgroundColor),get('surface'));assert.equal(resolve(styles['.nex-op-panel-subtle'].backgroundColor),get('surface-subtle'));assert.equal(resolve(styles['.nex-op-skeleton'].backgroundColor),get('disabled-bg'));
 // Decorative skeleton blocks are not text or controls; contrast is not a WCAG requirement for them.
 assert.notEqual(get('surface'),get('surface-subtle'));assert.notEqual(get('surface'),get('disabled-bg'));
});
test('MEPA closure retains exact non-presentation source, protected catalogs and only classified residual color utilities',()=>{
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(chromeFingerprint(f,s),c.sha256);assert.equal(chromeFingerprint(f,s.replace(/\n/g,'\r\n')),c.sha256);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(require('./fd-operational-evolution-contract.cjs').undoOperational(f,read(f))),h,f);
 const prefix='apps/nex-legacy/src/layouts/mepaTools/';
 const colorNames='(?:slate|gray|grey|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';
 const colorPrefix='(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|decoration|divide(?:-[xy])?|accent|caret|shadow|from|via|to|placeholder)';
 const colorValue=`(?:${colorNames}-(?:50|[1-9]00|950)|white|black|\\[(?:color:)?(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch)\\([^\\]\\r\\n]+\\)|(?:white|black|red|blue|green))\\])`;
 const tw=new RegExp(`(?<![\\w-])${colorPrefix}-${colorValue}(?![\\w-])(?:/(?:\\d+|\\[[^\\]\\r\\n]+\\]))?`,'g');
 const found={};function walk(rel){for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){const f=rel+'/'+e.name;if(e.isSymbolicLink())continue;if(e.isDirectory()){if(!['node_modules','dist','build','.git','coverage','__tests__','tests'].includes(e.name))walk(f);}else if(e.isFile()&&/\.(?:ts|tsx|js|jsx|css|scss|sass|less)$/i.test(e.name)&&!/\.d\.ts$|\.(?:test|spec)\.[jt]sx?$/i.test(e.name)){const n=[...read(f).matchAll(tw)].length;if(n)found[f]=n;}}}walk(prefix.slice(0,-1));
 assert.deepEqual(found,{[prefix+'features/documents/FDColorPicker.tsx']:2,[prefix+'features/documents/documentTags.ts']:72,[prefix+'features/timeline/timeline.appearance.tsx']:206});
});
test('MEPA closure fingerprints reject changed loading, access, animation and dismissal contracts',()=>{
 const edits=[[loader,[['workspaceTabLoaders.overview().then','workspaceTabLoaders.documents().then'],['preloadedTabs.has(tab)','false'],['preloadedTabs.delete(tab)','preloadedTabs.clear()'],['connection?.saveData','false'],['canViewObservability,','true,'],['timeout: 1800','timeout: 0'],['setTimeout(run, 900)','setTimeout(run, 0)'],['workspaceProps.canViewObservability !== true','false'],['readOnly={Boolean(workspaceProps.productsReadOnly)}','readOnly={false}'],['animate-pulse','animate-none'],['h-24','h-12']]], [snackbar,[['closeSnackbar(snackbarId)','closeSnackbar()'],['horizontal: "right"','horizontal: "left"'],['vertical: "top"','vertical: "bottom"'],['Chiudi avviso','Ignora'],['className: "nex-op-mepa-snackbar"','className: "global-snackbar"']]]];
 for(const [f,pairs] of edits){const s=read(f);for(const [a,b] of pairs){const mutated=s.replace(a,b);assert.notEqual(mutated,s,a);let actual;try{actual=chromeFingerprint(f,mutated);}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(actual,contracts[f].sha256,a);}}
});
test('MEPA snackbar options execute with original variants, keyed dismissal and opt-in content scope; provider handoff is unchanged',()=>{
 const calls=[],exports={};const out=ts.transpileModule(read(snackbar),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
 vm.runInNewContext(out.outputText,{exports,require:(id)=>{if(id==='react')return {createElement:(type,props,children)=>({type,props,children})};if(id==='components/MessageBox')return{closeSnackbar:id=>calls.push(id)};throw new Error(id);}});
 for(const variant of Object.keys(roles)){const o=exports.dismissibleMepaSnackbarOptions(variant);assert.equal(o.variant,variant);assert.equal(o.anchorOrigin.vertical,'top');assert.equal(o.anchorOrigin.horizontal,'right');assert.equal(o.className,'nex-op-mepa-snackbar');assert.deepEqual(Object.keys(o).sort(),['action','anchorOrigin','className','variant']);for(const key of [42,'snack-42']){const el=o.action(key);assert.equal(el.type,'button');assert.equal(el.props.type,'button');assert.equal(el.props['aria-label'],'Chiudi avviso');assert.equal(el.props.title,'Chiudi avviso');assert.equal(el.children,'×');assert.match(el.props.className,/nex-op-mepa-snackbar-dismiss/);el.props.onClick();assert.equal(calls[calls.length-1],key);}}assert.equal(calls.length,8);
 const base='apps/nex-legacy/src/components/MessageBox/';assert.ok(read(base+'SnackbarProvider/SnackbarProvider.tsx').includes('className: clsx(this.props.className, options.className)'));assert.ok(read(base+'SnackbarItem/SnackbarItem.tsx').includes('<Component {...otherSnack} />'));assert.ok(read(base+'ui/MaterialDesignContent/MaterialDesignContent.tsx').includes('ComponentClasses.MuiContentVariant(variant)'));assert.ok(read(base+'utils/styles.ts').includes('`notistack-MuiContent-${variant}`'));assert.ok(read(base+'utils/defaultIconVariants.tsx').includes("fill: 'currentColor'"));
 const l=read(loader);for(const x of ['preloadedTabs.add(tab)','preloadedTabs.delete(tab)','filterVisibleWorkspaceTabs(','connection?.saveData','requestIdleCallback(run, { timeout: 1800 })','window.setTimeout(run, 900)','workspaceProps.canViewObservability !== true','<WorkspaceTabErrorBoundary','<React.Suspense fallback={<WorkspaceTabFallback />}>','readOnly={Boolean(workspaceProps.productsReadOnly)}'])assert.ok(l.includes(x),x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits opt-in MEPA notification content, dismissal and skeleton selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of [...Object.keys(roles).map(rootSelector),dismiss,dismiss+':hover',dismiss+':focus-visible','.nex-op-panel-surface','.nex-op-panel-subtle','.nex-op-skeleton'])assert.ok(markup.includes(key),key);
});
