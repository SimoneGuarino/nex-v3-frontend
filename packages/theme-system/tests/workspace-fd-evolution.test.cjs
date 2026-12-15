const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const ts=require('typescript');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const changes=require('./fd-evolution-contract.cjs');
const {undoOperational}=require('./fd-operational-evolution-contract.cjs');
const theme='packages/theme-system/src/';
const fd='packages/fd-ui/src/components/UI/';
function load(f){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports,require:name=>{assert.equal(name,"./fdEvolutionTokens");return load(theme+"fdEvolutionTokens.ts");}});return exports;}
const {fdEvolutionGeometry:g,fdEvolutionStyles:styles}=load(theme+'fdEvolutionPresentation.ts');
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
function reverse(f,s){s=undoOperational(f,s);const e=changes[f];assert.equal(hash(s),e.after,f+' postimage drift');const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];for(const h of [...e.edits].reverse()){const n=h.new.match(/[^\n]*\n|[^\n]+$/g)||[];const o=h.old.match(/[^\n]*\n|[^\n]+$/g)||[];assert.equal(lines.slice(h.at,h.at+n.length).join(''),h.new,f);lines.splice(h.at,n.length,...o);}const result=lines.join('');if(e.before===null)assert.equal(result,'');else assert.equal(hash(result),e.before,f+' preimage drift');return result;}
const ast=(f,s)=>ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
function declarations(f,s){return ast(f,s).statements.filter(n=>ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n)).map(n=>n.getText());}
test('FD Evolution source changes are exactly reversible, parse and preserve existing interface and type declarations',()=>{for(const f of Object.keys(changes)){const s=read(f),old=reverse(f,s);assert.equal(ast(f,s).parseDiagnostics.length,0,f);if(changes[f].before)assert.deepEqual(declarations(f,s),declarations(f,old),f);assert.throws(()=>reverse(f,s+'\n// unapproved mutation'));}});
test('FD Evolution geometry is centrally defined, standard/compact scopes are independent of color palette',()=>{assert.equal(g.typography.body,14);assert.equal(g.radius.control,9);assert.equal(g.radius.panel,14);assert.equal(styles[':root']['--nex-fd-control-height'],'38px');assert.equal(styles[':root']['--nex-fd-row-height'],'48px');assert.equal(styles['[data-nex-fd-density="compact"]']['--nex-fd-control-height'],'32px');assert.equal(styles['[data-nex-fd-density="compact"]']['--nex-fd-row-height'],'36px');assert.equal(styles['[data-nex-fd-density="standard"]']['--nex-fd-control-height'],'38px');assert.deepEqual(JSON.stringify(styles['[data-nex-fd-density="comfortable"]']),JSON.stringify(styles['[data-nex-fd-density="standard"]']));assert.equal(styles['[data-nex-fd-density="touch"]']['--nex-fd-control-height'],'48px');assert.match(read(theme+'provider.tsx'),/<GlobalStyles styles=\{fdPresentationStyles\} \/>[\s\S]*?<GlobalStyles styles=\{fdEvolutionStyles\} \/>/);assert.match(read(theme+'index.ts'),/export \* from "\.\/fdEvolutionTokens"/);for(const [selector,rule] of Object.entries(styles)){assert.doesNotMatch(JSON.stringify(rule),/#[0-9a-f]{3,8}\b|rgba?\(/i,selector);}});
test('FD Evolution action geometry defaults yield to explicit size, radius, height and typography; loading still disables action',()=>{const b=read(fd+'buttons/FDButton.tsx'),i=read(fd+'buttons/FDIconButton.tsx');for(const s of [b,i]){assert.match(s,/props.size === undefined/);assert.match(s,/"aria-busy": loading \|\| undefined/);assert.match(s,/disabled: isDisabled/);assert.match(s,/whileTap=\{!isDisabled && !reducedMotion/);assert.match(s,/\.\.\.motionRest/);assert.match(s,/\.\.\.nativeRest/);assert.match(s,/onClick,/);assert.match(s,/useReducedMotion\(\)/);}assert.match(b,/props.size === undefined && !customHeight/);assert.match(b,/rest.style\?\.height/);assert.match(b,/props.radius === undefined/);assert.match(b,/props.textSize === undefined/);assert.match(i,/props.rounded === undefined/);});
test('FD Evolution field defaults do not change explicit sizes, select option windowing or date value contracts',()=>{for(const n of ['FDInput','FDSelect','FDDate','FDTextArea']){const f=fd+'input/'+n+'.tsx',s=read(f),o=reverse(f,s);assert.match(s,/requestedSize \?\? "md"/);assert.match(s,/requestedRadius === undefined/);assert.equal(s.match(/const sizeClasses:[\s\S]*?\n};/)[0],o.match(/const sizeClasses:[\s\S]*?\n};/)[0],n);}const s=read(fd+'input/FDSelect.tsx'),d=read(fd+'input/FDDate.tsx');for(const literal of ['const rowH = itemHeight ?? sizeCfg.itemH','Math.floor(scrollTop / rowH)','createPortal(menuContent, document.body)','onMenuScrollToBottom','onSearchChange','aria-selected={sel}','id={`${id}-trigger`}'])assert.ok(s.includes(literal),literal);for(const literal of ['commit({ ...val, from: e.target.value || undefined })','commit({ ...val, to: e.target.value || undefined })','openPicker(inputRefFrom)','openPicker(inputRefTo)'])assert.ok(d.includes(literal),literal);});
test('FD Evolution retains switch and checkbox native callbacks, editor engines and content swatches',()=>{const sw=read(fd+'input/FDSwitch.tsx'),cb=read(fd+'input/FDCheckbox.tsx');assert.match(sw,/onChange\?\.\(next\)/);assert.match(sw,/onClick\?\.\(event\)/);assert.match(sw,/aria-checked=\{isChecked\}/);assert.match(cb,/onChange/);for(const n of ['FDCodeEditor','MarkdownEditor','RichTextEditor']){const f=fd+'input/'+n+'.tsx',s=read(f),o=reverse(f,s);assert.match(s,/nex-fd-evo-panel-radius/);const extract=t=>{let a=[];function visit(n){if(ts.isJsxAttribute(n)&&/^(on(Change|KeyDown|Input|Paste|Scroll|Blur|Click)|contentEditable|value|defaultValue|rows|spellCheck)$/.test(n.name.getText()))a.push(n.getText());ts.forEachChild(n,visit);}visit(ast(f,t));return a;};assert.deepEqual(extract(s),extract(o),n);}});
test('FD Evolution default controls respect reduced motion without disabling interaction',()=>{const reduce=styles['@media (prefers-reduced-motion: reduce)'];assert.ok(Object.values(reduce).some(x=>x.transition==='none !important'));assert.ok(Object.values(reduce).some(x=>x.animation==='none !important'));for(const n of ['FDInput','FDTextArea','FDSelect','FDDate']){const s=read(fd+'input/'+n+'.tsx');assert.match(s,/useReducedMotion\(\)/);assert.match(require('./functional-motion-contract.cjs').undoFunctionalMotion(fd+'input/'+n+'.tsx',s),/reducedMotion \?/);assert.match(s,/useNexReducedMotion as useReducedMotion/);}assert.match(read(fd+'input/FDCodeEditor.tsx'),/initial=\{false\}/);});
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`FD Evolution ${mode}/${accent}: all new semantic color references resolve; canonical palette still has 52 tokens`,()=>{const t=getSemanticThemeTokens({mode,accent});assert.equal(Object.keys(t).length,52);for(const name of JSON.stringify(styles).match(/--nex-color-[\w-]+/g)||[])assert.ok(t[name],name);});
let mui;try{mui=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits FD Evolution geometry and reduced-motion selectors',{skip:!mui&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server');const markup=renderToString(React.createElement(require(mui).default,{styles}));for(const v of ['--nex-fd-control-height:38px','--nex-fd-control-height:32px','nex-fd-evo-control-radius','prefers-reduced-motion: reduce'])assert.ok(markup.includes(v),v);});

test('Unified FD density projections agree for standard, comfortable, compact and touch',()=>{
    const {getFDEvolutionTokens,getFDEvolutionMotionSpec}=load(theme+'fdEvolutionTokens.ts');
    for(const density of ['standard','comfortable','compact','touch']){
        const t=getFDEvolutionTokens(density),scope=styles[`[data-nex-fd-density="${density}"]`];
        assert.equal(scope['--nex-fd-control-height'],t['--nex-density-control-height']);
        assert.equal(scope['--nex-fd-row-height'],t['--nex-density-row-min-height']);
        assert.equal(scope['--nex-fd-control-padding-inline'],t['--nex-density-control-padding-inline']);
        assert.equal(styles[':root']['--nex-fd-control-radius'],t['--nex-radius-control']);
    }
    for(const [role,key] of [['quick','hover'],['standard','overlay'],['signature','signature']])assert.equal(styles[':root'][`--nex-fd-motion-${key}`],getFDEvolutionMotionSpec(role).cssDuration);
    assert.match(read(theme+'fdEvolutionPresentation.ts'),/import \{ fdEvolutionGeometry \} from "\.\/fdEvolutionTokens"/);
    assert.doesNotMatch(read(theme+'fdEvolutionPresentation.ts'),/const fdEvolutionGeometry\s*=/);
});
test('Actual NEX roots use evolved FD components and shared density without a separate lab',()=>{
    const lab='apps/nex-legacy/tools/fd-ui-lab/';
    for(const name of ['README.md','index.html','lab.css','main.tsx','tsconfig.json','vite.config.mts'])assert.ok(!fs.existsSync(path.join(root,lab,name)),name);
    assert.match(read(theme+'provider.tsx'),/<GlobalStyles styles=\{fdEvolutionStyles\} \/>/);
    assert.match(read('apps/nex-legacy/src/LegacyRoot.tsx'),/NexThemeProvider/);
    assert.match(read('apps/nex-legacy/src/components/Virtualized/table/index.tsx'),/nex-fd-evo-table/);
    assert.match(read(fd+'box/FDDialog.tsx'),/nex-fd-evo-dialog-header/);
});
