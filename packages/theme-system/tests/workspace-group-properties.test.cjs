const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..','apps/access-builder/src');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
async function load(file){
 const source=read(file).replace(/^import type .*;\r?\n/gm,'');
 const strip=require('node:module').stripTypeScriptTypes;
 if(strip)return import('data:text/javascript;base64,'+Buffer.from(strip(source)).toString('base64'));
 const ts=require('typescript');const exports={};
 require('node:vm').runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports});
 return exports;
}
test('mouse policy is right-button marquee; both buttons use Ctrl/Meta selection modifier',async()=>{
 const g=await load('engine/canvas/graphInteraction.ts');
 for(const button of [0,1,2])assert.equal(g.isGraphMarqueeGesture({button,pointerType:'mouse'}),button===2);
 assert.equal(g.isGraphMarqueeGesture({button:2,pointerType:'touch'}),false);
 for(const button of [0,2])assert.equal(g.isGraphSelectionModifier({button,ctrlKey:true,metaKey:false}),true);
 for(const file of ['components/OrganizationCanvas.tsx','components/NavigationResourcesCanvas.tsx']){
  const s=read(file);assert.match(s,/isGraphMarqueeGesture\(event\)/);assert.match(s,/isGraphSelectionModifier\(event\)/);
 }
});
test('custom group properties allow safe edits, reject duplicate, protected and scoped keys',async()=>{
 const g=await load('engine/groupLifecycle.ts');
 const a={_id:'a'.repeat(24),key:'a',name:'A'},b={_id:'b'.repeat(24),key:'b',name:'B'},groups=[a,b];
 assert.equal(g.validateGroupProperties(a,{name:'Updated',key:'new_key',description:'Details',protected:true},groups,[]),null);
 for(const patch of [{name:''},{key:'b'},{key:'admin'},{key:'Bad Key'},{description:'x'.repeat(2001)}])assert.ok(g.validateGroupProperties(a,patch,groups,[]));
 for(const protectedGroup of [{...a,meta:{system:true}},{...a,systemProtected:true},{...a,key:'buyers_all'}]){
  assert.ok(g.validateGroupProperties(protectedGroup,{protected:false},groups,[]));assert.ok(g.validateGroupProperties(protectedGroup,{key:'new_key'},groups,[]));
 }
 const locked={...a,meta:{protected:true}};
 assert.ok(g.groupDeleteBlockReason(locked,[]));assert.ok(g.validateGroupProperties(locked,{key:'new_key'},groups,[]));assert.equal(g.validateGroupProperties(locked,{protected:false},groups,[]),null);
 const grants=[{scope:{kind:'ORG_UNIT',value:'a'}}];assert.ok(g.validateGroupProperties(a,{key:'new_key'},groups,grants));
 assert.ok(g.validateGroupProperties(a,{protected:false},groups,[{principalType:'GROUP',principalId:a._id,permission:'ui.action.access_builder.manage'}]));
});
test('both editing surfaces stage through one draft function, with lock and description',()=>{
 const app=read('App.tsx'),org=read('components/OrganizationCanvas.tsx'),panel=read('components/GroupInspectorPanel.tsx'),hook=read('hooks/useAccessBuilderState.ts');
 assert.equal((app.match(/onUpdateGroup=\{state.updateGroupProperties\}/g)||[]).length,2);
 assert.match(org,/onDoubleClick=\{event => startEdit\("name", event\)\}/);assert.match(org,/onDoubleClick=\{event => startEdit\("key", event\)\}/);
 assert.match(org,/MdLockOpen/);assert.match(panel,/FDTextArea label="Descrizione"/);assert.match(panel,/Applica al draft/);
 assert.match(hook,/type: "GROUP_UPDATE"/);assert.match(hook,/c.type === "GROUP_CREATE"/);assert.match(hook,/validateGroupProperties/);
});
