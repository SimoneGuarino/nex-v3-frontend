const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..','apps/access-builder/src');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const plain=x=>JSON.parse(JSON.stringify(x));
function load(s,ctx={}){const exports={};const out=ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);vm.runInNewContext(out.outputText,{...ctx,exports});return exports;}
const {groupDeletionPlan,removeGroupsFromSnapshot}=load(read('engine/groupLifecycle.ts'));
const graph=load(read('engine/canvas/graphInteraction.ts'));
const A='a'.repeat(24),B='b'.repeat(24),C='c'.repeat(24),D='d'.repeat(24);
const group=(id,key=id)=>({_id:id,key,name:key,tenant:'Focelda',kind:'TEAM',status:'ACTIVE'});
const snapshot=()=>({groups:[group(A,'a'),{...group(B,'b'),parentGroupIds:[A,C]},group(C,'c'),group(D,'admin')],edges:[{_id:'e1',parentGroupId:A,childGroupId:B},{_id:'e2',parentGroupId:C,childGroupId:B},{_id:'e3',parentGroupId:B,childGroupId:C}],memberships:[{_id:'m1',groupId:A,userId:'u1'},{_id:'m2',groupId:B,userId:'u1'}],grants:[{_id:'p1',principalType:'GROUP',principalId:A,permission:'p',effect:'DENY',scope:{kind:'GLOBAL'}},{_id:'p2',principalType:'GROUP',principalId:B,permission:'p',effect:'ALLOW',scope:{kind:'GLOBAL'}},{_id:'p3',principalType:'USER',principalId:A,permission:'q',scope:{kind:'GLOBAL'}}],users:[{_id:'u1'}],resources:[{_id:'r'}]});
test('Group deletion projection removes incident edges in both directions, memberships and direct grants but preserves other users, groups and grants',()=>{
 const s=snapshot(),plan=groupDeletionPlan(s,[A]);assert.equal(plan.reason,null);assert.equal(plan.edges.length,1);assert.equal(plan.memberships.length,1);assert.equal(plan.grants.length,1);
 const n=removeGroupsFromSnapshot(s,[A]);assert.deepEqual(plain(n.groups.map(g=>g._id)),[B,C,D]);assert.deepEqual(plain(n.groups[0].parentGroupIds),[C]);assert.deepEqual(plain(n.edges.map(e=>e._id)),['e2','e3']);assert.deepEqual(plain(n.memberships.map(m=>m._id)),['m2']);assert.deepEqual(plain(n.grants.map(g=>g._id)),['p2','p3']);assert.equal(n.users,s.users);assert.equal(n.resources,s.resources);assert.equal(s.groups.length,4);
 const multi=removeGroupsFromSnapshot(s,[A,B]);assert.deepEqual(plain(multi.edges),[]);assert.deepEqual(plain(multi.memberships),[]);assert.deepEqual(plain(multi.grants.map(g=>g._id)),['p3']);
});
test('Deletion plan protects admin, marked system groups, administration grants, external scopes, unsaved and missing groups',()=>{
 const s=snapshot();assert.match(groupDeletionPlan(s,[D]).reason,/protetto/);assert.match(groupDeletionPlan(s,['missing']).reason,/valida/);
 s.groups.push(group('draft:group:1','new'));assert.match(groupDeletionPlan(s,['draft:group:1']).reason,/Pubblica o scarta/);
 s.groups[0].meta={system:true};assert.match(groupDeletionPlan(s,[A]).reason,/protetto/);delete s.groups[0].meta;
 s.grants.push({principalType:'GROUP',principalId:A,permission:'ui.action.access_builder.manage',scope:{kind:'GLOBAL'}});assert.match(groupDeletionPlan(s,[A]).reason,/protetto/);s.grants.pop();
 s.grants.push({principalType:'GROUP',principalId:B,permission:'scope',scope:{kind:'ORG_UNIT',value:A}});assert.match(groupDeletionPlan(s,[A]).reason,/ambito/);assert.equal(groupDeletionPlan(s,[A,B]).reason,null);
});
// Execute the actual gesture callbacks in isolation, using lightweight DOM/ref doubles. Not a mounted React app.
const org=read('components/OrganizationCanvas.tsx');
const ast=ts.createSourceFile('OrganizationCanvas.tsx',org,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const names=['clientPoint','finishSelection','beginSecondary','moveSecondary','endSecondary'];const declarations={};
function visit(n){if(ts.isVariableStatement(n)){for(const d of n.declarationList.declarations)if(names.includes(d.name.getText(ast)))declarations[d.name.getText(ast)]=n.getText(ast);}ts.forEachChild(n,visit);}visit(ast);assert.equal(Object.keys(declarations).length,names.length);
function gestureHarness(){
 const groupIds=[A,B,C],groups=groupIds.map(id=>group(id)),selection=new Set();let capture=null,marquee=null,anchor=null,pending=null,persisted=[],selected=[];
 const positionsRef={current:{[A]:{x:100,y:100},[B]:{x:300,y:100},[C]:{x:600,y:200}}};
 const bounds={left:10,top:20,width:1000,height:800};
 const viewport={getBoundingClientRect:()=>bounds,focus:()=>{},setPointerCapture:id=>capture=id,hasPointerCapture:id=>capture===id,releasePointerCapture:id=>{if(capture===id)capture=null;}};
 const refs=new Map(groupIds.map(id=>[id,{querySelector:selector=>{assert.equal(selector,'[data-access-group-card]');return {getBoundingClientRect:()=>{const p=positionsRef.current[id];return {left:p.x+10,right:p.x+110,top:p.y+20,bottom:p.y+70};}};}}]));
 const context={...graph,groups,edges:[],positions:{},positionsRef,nodeElementRefs:{current:refs},viewportRef:{current:viewport},secondaryRef:{current:null},dragRef:{current:null},userDragRef:{current:null},panGestureRef:{current:null},pinchRef:{current:null},activePointersRef:{current:new Map()},busy:false,actionRequest:null,multiSelectedIds:selection,selectedGroupId:null,zoom:1,computeInitialPosition:()=>{throw Error('missing');},setActionAnchor:v=>anchor=v,setActionError:()=>{},setMarquee:v=>marquee=v,setMultiSelectedIds:v=>context.multiSelectedIds=v,onGroupSelection:v=>{selected=plain(v);context.selectedGroupId=v.length===1?v[0]:null;},scheduleDomPositionCommit:v=>pending=v,flushPendingPosition:()=>{for(const p of pending??[])positionsRef.current[p.id]={x:p.x,y:p.y};pending=null;},onLayoutPositionsChange:v=>persisted.push(plain(v))};
 const live=vm.createContext(context);
 const output=ts.transpileModule(names.map(n=>declarations[n]).join('\n')+'\nthis.cb={beginSecondary,moveSecondary,endSecondary};',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 vm.runInContext(output,live);
 return {context,positionsRef,get selected(){return selected;},get anchor(){return anchor;},get marquee(){return marquee;},get capture(){return capture;},persisted,callbacks:context.cb};
}
function ev(x,y,ctrlKey=false,pointerId=7){return {clientX:x+10,clientY:y+20,ctrlKey,metaKey:false,pointerId,button:2,pointerType:'mouse',preventDefault(){},stopPropagation(){}};}
function run(h,start,end,groupId,ctrl=false){h.callbacks.beginSecondary(ev(...start,ctrl),groupId);h.callbacks.moveSecondary(ev(...end,ctrl));h.callbacks.endSecondary(7,false,{x:end[0],y:end[1]});}
test('Right-drag marquee selects only intersecting group cards in either direction and commits toolbar at release',()=>{
 const h=gestureHarness();h.callbacks.beginSecondary(ev(420,170));assert.equal(h.capture,7);assert.equal(h.anchor,null);h.callbacks.moveSecondary(ev(90,80));assert.deepEqual(plain(h.marquee),{left:90,top:80,right:420,bottom:170});assert.equal(h.anchor,null);h.callbacks.endSecondary(7,false,{x:90,y:80});assert.deepEqual(h.selected,[A,B]);assert.deepEqual(plain(h.anchor),{x:90,y:80});assert.equal(h.marquee,null);assert.equal(h.capture,null);assert.equal(h.persisted.length,0);
});
test('Ctrl-right toggles group selection; right drag on selected box moves the full selection preserving spacing',()=>{
 const h=gestureHarness();run(h,[120,120],[120,120],A);run(h,[320,120],[320,120],B,true);assert.deepEqual(h.selected,[A,B]);run(h,[120,120],[150,160],A);assert.deepEqual(plain(h.positionsRef.current[A]),{x:130,y:140});assert.deepEqual(plain(h.positionsRef.current[B]),{x:330,y:140});assert.equal(h.persisted.length,1);run(h,[350,150],[350,150],B,true);assert.deepEqual(h.selected,[A]);run(h,[120,120],[120,120],A,true);assert.deepEqual(h.selected,[]);assert.equal(h.anchor,null);
});
test('Right gesture pointer cancellation restores prior positions and selection and never persists movement',()=>{
 const h=gestureHarness();run(h,[120,120],[120,120],A);h.callbacks.beginSecondary(ev(120,120),A);h.callbacks.moveSecondary(ev(170,170));h.callbacks.endSecondary(99,true);assert.equal(h.capture,7);h.callbacks.endSecondary(7,true);assert.equal(h.capture,null);assert.deepEqual(plain(h.positionsRef.current[A]),{x:100,y:100});assert.equal(h.persisted.length,0);assert.deepEqual([...h.context.multiSelectedIds],[A]);assert.equal(h.anchor,null);
});
test('Access group action toolbar uses FD confirmation, no direct API from canvas, and leaves user click/drag paths intact',()=>{
 const app=read('App.tsx'),hook=read('hooks/useAccessBuilderState.ts');
 for(const pattern of [/isGraphMarqueeGesture\(event\)/,/onContextMenu=/,/onLostPointerCapture=/,/onDeleteGroups\(actionRequest.ids\)/,/role="toolbar" aria-label="Azioni gruppi selezionati"/,/FDConfirmationDialog/,/onMoveMembership\(/,/onOpenUserProfile\?\.\(/])assert.match(org,pattern);
 assert.match(app,/onDeleteGroups=\{state.deleteGroups\}/);assert.match(hook,/type: "GROUP_DELETE"/);assert.match(hook,/removeGroupsFromSnapshot\(current, \[\.\.\.ids\]\)/);assert.doesNotMatch(org,/fetch\(|requestJson\(/);
 for(const file of ['App.tsx','components/OrganizationCanvas.tsx','hooks/useAccessBuilderState.ts','model/types.ts','engine/groupLifecycle.ts','api/accessBuilderApi.ts'])assert.equal(ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,file);
});
test('Group publish requires the exact deletion acknowledgement and does not accept a missing or mismatched count',async()=>{
 const api=read('api/accessBuilderApi.ts'),body=api.slice(api.indexOf('export async function publishAccessBuilderChanges'),api.indexOf('export function buildBuilderCanvasLayoutChange'));
 let result={ok:true,applied:1,revision:'2',results:[{type:'GROUP_DELETE',status:'DELETED',id:`${A},${B}`,groupsDeleted:2}]};
 const {publishAccessBuilderChanges}=load(body,{accessUrl:p=>p,normalizeConflictError:e=>{throw e;},requestJson:async()=>result});
 const changes=[{type:'GROUP_DELETE',payload:{groupIds:[A,B]}}];await publishAccessBuilderChanges(changes,'Focelda','1');
 for(const results of [undefined,[],[{type:'GROUP_DELETE',status:'DELETED',id:A,groupsDeleted:1}],[{type:'GROUP_DELETE',status:'DELETED',id:`${A},${C}`,groupsDeleted:2}]]){result={...result,results};await assert.rejects(publishAccessBuilderChanges(changes,'Focelda','1'),/Cancellazione gruppi non verificabile/);}
});
