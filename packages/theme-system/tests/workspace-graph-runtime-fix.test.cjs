const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../../../apps/access-builder/src/components',f),'utf8').replace(/\r\n/g,'\n');
function compile(source){
    const result=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});
    assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    return result.outputText;
}
function extractFunction(source,name){
    const file=ts.createSourceFile('component.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const declaration=file.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name);
    assert.ok(declaration,name);return declaration.getText(file);
}
function walk(element){return !element||typeof element!=='object'?[]:[element,...(Array.isArray(element)?element:[]).flatMap(walk),...walkChildren(element.props?.children)];}
function walkChildren(children){return Array.isArray(children)?children.flatMap(walk):walk(children);}
test('Graph runtime IconPicker executes on mount, filters on typing, selects and clears the icon',()=>{
    const source=extractFunction(read('NavigationResourceInspectorPanel.tsx'),'IconPicker');
    let query,initialized=false;const selections=[];const jsx=(type,props)=>({type,props});
    const exports={};
    vm.runInNewContext(compile('export '+source),{exports,require:n=>{assert.equal(n,'react/jsx-runtime');return {jsx,jsxs:jsx};},
        useState:initial=>{if(!initialized){query=initial;initialized=true;}return [query,next=>{query=next;}];},useMemo:fn=>fn(),
        FDInput:"FDInput",normalizeNavigationIconSpec:v=>v,renderNavigationIcon:()=>null,cx:(...v)=>v.filter(Boolean).join(' '),
        NAVIGATION_ICON_CATALOG:[{pack:'lu',name:'LuBox',label:'Prodotti',keywords:['box']},{pack:'md',name:'MdFolder',label:'Gruppo',keywords:['folder']}]
    });
    const render=value=>walk(exports.IconPicker({value,onChange:v=>selections.push(v)}));
    let elements=render(null);const input=elements.find(e=>e.type==='FDInput');assert.equal(input.props.value,'');assert.equal(elements.filter(e=>e.type==='button').length,2);
    input.props.onChange({target:{value:'FOLDER'}});elements=render(null);assert.equal(elements.find(e=>e.type==='FDInput').props.value,'FOLDER');
    const options=elements.filter(e=>e.type==='button');assert.equal(options.length,1);options[0].props.onClick();assert.equal(selections[0].name,'MdFolder');
    elements=render({pack:'md',name:'MdFolder'});elements.find(e=>e.type==='button'&&e.props.children==='Rimuovi').props.onClick();assert.equal(selections[1],null);
});
function wheelSource(){
    const source=read('NavigationResourcesCanvas.tsx');
    const from=source.indexOf('    const handleWheel = useCallback('),to=source.indexOf('    const localPoint =',from);assert.ok(from>=0&&to>from);
    return {source,block:source.slice(from,to)};
}
test('Graph runtime wheel uses one native non-passive viewport listener with exact cleanup',()=>{
    const {source,block}=wheelSource();assert.doesNotMatch(source,/onWheel=\{handleWheel\}/);
    const calls=[];let cleanup;const viewport={addEventListener:(...args)=>calls.push(['add',...args]),removeEventListener:(...args)=>calls.push(['remove',...args])};
    vm.runInNewContext(compile(block),{useCallback:f=>f,useLayoutEffect:f=>{cleanup=f();},viewportRef:{current:viewport},onZoomChange:()=>{},zoom:1,actionRequest:null});
    assert.equal(calls.length,1);assert.equal(calls[0][1],'wheel');assert.equal(calls[0][3].passive,false);cleanup();assert.equal(calls[1][1],'wheel');assert.equal(calls[0][2],calls[1][2]);
});
test('Graph runtime wheel preserves cursor anchor, interactive scrolling and gesture guards',()=>{
    const {source,block}=wheelSource();
    class Element{constructor(interactive=false){this.interactive=interactive;}closest(){return this.interactive?this:null;}}
    const target=new Element(),interactive=new Element(true),outside=new Element();let wheel,pan,zoomed,prevented=0,anchor='initial';
    const viewport={contains:t=>t===target||t===interactive,getBoundingClientRect:()=>({left:10,top:20}),addEventListener:(_,fn)=>{wheel=fn;},removeEventListener:()=>{}};
    const panRef={current:{x:30,y:40}},dragRef={current:null},panRefState={current:null},marqueeRef={current:null};
    vm.runInNewContext(compile(source.match(/const minZoom = [^;]+;/)[0]+'\n'+source.match(/const maxZoom = [^;]+;/)[0]+'\n'+extractFunction(source,'clampZoom')+'\n'+block),{Element,viewportRef:{current:viewport},useCallback:f=>f,useLayoutEffect:f=>f(),onZoomChange:z=>{zoomed=z;},zoom:1,actionRequest:null,dragRef,panRefState,marqueeRef,panRef,setPan:p=>{pan=p;},setActionAnchor:v=>{anchor=v;}});
    const event=(t=target,cancelable=true)=>({target:t,cancelable,clientX:140,clientY:160,deltaY:-1,preventDefault:()=>{prevented++;}});
    wheel(event(interactive));wheel(event(outside));dragRef.current={};wheel(event());dragRef.current=null;assert.equal(prevented,0);assert.equal(zoomed,undefined);
    wheel(event());assert.equal(prevented,1);assert.equal(anchor,null);assert.equal(zoomed,1.08);assert.ok(Math.abs((130-pan.x)/zoomed-100)<1e-8);assert.ok(Math.abs((140-pan.y)/zoomed-100)<1e-8);
    wheel(event(target,false));assert.equal(prevented,1);
});
