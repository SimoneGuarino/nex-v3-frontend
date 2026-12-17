const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const base='apps/nex-legacy/src/examples/Sidenav/';
const component='packages/fd-ui/src/components/UI/menu/FDAppLauncher.tsx';
const shell='apps/shell/src/shell/ShellLayout.tsx',navbar='apps/nex-legacy/src/examples/Navbars/index.tsx';
function load(f,modules={}){const exports={};const out=ts.transpileModule(read(f),{fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.hasOwn(modules,n),n);return modules[n];}});return exports;}
const model=load(base+'navigationModel.ts');
const {canLaunchAccessBuilder}=load(base+'appLauncherAccess.ts',{'./navigationModel':model});
const entry={key:'user_management',type:'visible',route:'/administration/user_management'};
test('launcher derives Access Builder visibility only from the live authorized tree',()=>{
 assert.equal(canLaunchAccessBuilder([]),false);assert.equal(canLaunchAccessBuilder([entry]),true);
 assert.equal(canLaunchAccessBuilder([{key:'admin',type:'nested',nested:{elements:[entry]}}]),true);
 for(const routes of [[{...entry,hide:true}],[{...entry,type:'hidden'}],[{...entry,route:undefined}],[{...entry,key:'other'}],[{key:'admin',type:'nested',hide:true,nested:[entry]}]])assert.equal(canLaunchAccessBuilder(routes),false);
});
function fixture(active,authorized,reduced=false){let anchor=null,calls=0;const jsx=(type,props,...children)=>({type,props:props||{},children});const react={createElement:jsx,Fragment:'Fragment',useState:()=>[anchor,v=>{anchor=v;}]};const icons=Object.fromEntries(['BsGrid3X3Gap','BsGrid1X2','BsDiagram3','BsCheck2'].map(k=>[k,k]));const C=load(component,{react,'@mui/material/Menu':'Menu','@mui/material/MenuItem':'MenuItem','react-icons/bs':icons,'@nex/theme-system':{useNexReducedMotion:()=>reduced,getFunctionalMotionSpec:(_role,r)=>({durationMs:r?0:160})},'../buttons/FDIconButton':'FDIconButton'}).default;
 const render=()=>C({active,onSwitch:authorized?()=>calls++:undefined});return {render,calls:()=>calls};}
test('shared FD launcher opens anchored menu and lists only authorized targets',()=>{
 const f=fixture('legacy',false);let [button,menu]=f.render().children;assert.equal(button.type,'FDIconButton');assert.equal(menu.props.open,false);const anchor={};button.props.onClick({currentTarget:anchor});[,menu]=f.render().children;assert.equal(menu.props.anchorEl,anchor);assert.equal(menu.props.open,true);assert.equal(menu.children[0].length,1);assert.equal(menu.children[0][0].props['aria-current'],'page');menu.children[0][0].props.onClick();assert.equal(f.calls(),0);assert.equal(f.render().children[1].props.open,false);
});
test('both hosts switch only to the other app and honor reduced motion',()=>{
 for(const active of ['legacy','access']){const f=fixture(active,true,true);const [button]=f.render().children;button.props.onClick({currentTarget:{}});const menu=f.render().children[1];assert.equal(menu.props.transitionDuration,0);assert.equal(menu.children[0].length,2);menu.children[0].find(x=>x.props['aria-current']==='page').props.onClick();assert.equal(f.calls(),0);menu.children[0].find(x=>!x.props['aria-current']).props.onClick();assert.equal(f.calls(),1);assert.equal(f.render().children[1].props.open,false);}
});
test('host wiring preserves chrome ownership, canonical navigation and guarded return',()=>{
 assert.match(read(shell),/<FDAppLauncher active="access" onSwitch=\{requestReturnToNex\}/);assert.match(read(shell),/chromeMode !== "hidden" \? <ShellHeader/);assert.doesNotMatch(read(shell),/Torna a NEX/);
 assert.match(read(navbar),/canLaunchAccessBuilder\(navigationRoutes\) \? \(\) => navigateToPath\("\/access-builder"\) : undefined/);assert.doesNotMatch(read(component),/Survey Builder|window\.location|#[0-9a-f]{3,8}\b/i);
});
test('new delta reverses exactly and rejects mutations, including CRLF',()=>{
 const {contracts,undoAppLauncher}=require('./app-launcher-contract.cjs');for(const f of Object.keys(contracts)){const s=read(f),before=undoAppLauncher(f,s);assert.equal(undoAppLauncher(f,s.replace(/\n/g,'\r\n')),before);assert.throws(()=>undoAppLauncher(f,s+'\n// drift'));}
});
