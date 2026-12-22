'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests');
const file=path.join(base,'fetchData/sendRequest.ts');
function load(deps) {
 let source=fs.readFileSync(file,'utf8').replace('import.meta.env.VITE_API_ORDER','"/orders/"');
 let code;
 const strip=require('node:module').stripTypeScriptTypes;
 if(strip){
  code=strip(source,{mode:'transform'}).replace(/^import \{([^}]+)\} from (["'][^"']+["']);/gm,'const {$1} = require($2);')
    .replace(/^import (\w+) from (["'][^"']+["']);/gm,'const $1 = require($2);')
    .replace('export function SendRequestAPI','function SendRequestAPI')+'\nexports.SendRequestAPI=SendRequestAPI;';
 }else{
  const ts=require('node:module').createRequire(file)('typescript');
  code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
 }
 const mod={exports:{}};
 new Function('require','exports','module',code)(name=>{
  if(Object.hasOwn(deps,name))return deps[name]; throw Error('Unexpected dependency '+name);
 },mod.exports,mod);return mod.exports.SendRequestAPI;
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
 let resolve,reject;const response=new Promise((ok,fail)=>{resolve=ok;reject=fail;});
 const events=[],notifications=[],requests=[];
 const send=load({
  'components/MessageBox':{enqueueSnackbar:(message)=>events.push(message)},
  '../../api':{postSblocco:(...args)=>{requests.push(args);return response;},sbloccoError:(e,f)=>e.message||f},
  'logs/index':()=>events.push('log'), 'utils/index':{Notifications:async x=>{notifications.push(x);}}
 });
 const call=(tp=1)=>send({
  userContext:{details:{_id:'user',username:'admin'},token:'secret'},tp,objToSend:{_id:'request',stato:1,cliente:{nome:'fake'},esito:{nota:'fake'}},
  abortController:{current:null},setErr:x=>events.push('err:'+x),setOnLoad:x=>events.push('load:'+x),ChangeSendPanelStatus:()=>events.push('closed'),
  setHandleNote:x=>events.push('note:'+x),setFBAlreadyInRequest:x=>events.push('exists:'+x),setSuccess:x=>events.push('success:'+x),
  onCommitted:saved=>events.push('committed:'+saved._id)
 });
 return {call,resolve,reject,events,notifications,requests};
}
test('mutation request does not transmit body token; UI not committed before response',async()=>{
 const f=fixture();f.call();assert.equal(f.requests[0][0],'et-rq');
 assert.equal(f.requests[0][1].tk,undefined);assert.deepEqual(f.events,[]);
 f.resolve({data:{_id:'request',stato:1,cliente:{nome:'Vero'},creata:{da:{username:'original'}},esito:{nota:'<p>Ok</p>'}}});await settle();
 assert.ok(f.events.includes('committed:request'));assert.ok(f.events.includes('success:true'));
});
test('failed or conflicting mutation never commits, clears note or sends notification',async()=>{
 const f=fixture();f.call();f.reject(new Error('Aggiornare la lista'));await settle();
 assert.ok(f.events.includes('Aggiornare la lista'));assert.ok(!f.events.includes('closed'));
 assert.ok(!f.events.some(x=>x.startsWith('committed:')||x.startsWith('note:')));assert.equal(f.notifications.length,0);
});
test('notification recipient, state and note come from server response, never submitted client fields',async()=>{
 const f=fixture();f.call();f.resolve({data:{_id:'request',stato:1,cliente:{nome:'A < B'},creata:{da:{username:'original'}},esito:{nota:'<p>Ok</p>'}}});await settle();
 const n=f.notifications[0].body;
 assert.deepEqual(n.user_target,['original']);assert.match(n.desc,/A &lt; B/);assert.match(n.desc,/<p>Ok<\/p>/);assert.doesNotMatch(n.desc,/fake/);
});
test('group success does not mark the single-order view as already requested',async()=>{
 const f=fixture();f.call(2);f.resolve({data:{_id:'request',stato:0}});await settle();
 assert.ok(f.events.includes('committed:request'));assert.ok(!f.events.includes('exists:true'));assert.equal(f.notifications.length,0);
});
test('component sends immutable id and only updates list, selection and chat in commit callback',()=>{
 const s=fs.readFileSync(path.join(base,'index.tsx'),'utf8'), start=s.indexOf('const Send ='), end=s.indexOf('const FbDetails',start), section=s.slice(start,end);
 assert.match(section,/prepareObj = \{ _id: request\._id, stato: esito/);
 const commit=section.indexOf('onCommitted:');assert.ok(commit!==-1);
 for(const action of ['setGeneralDataOrders((prev','setGeneralCheck(null)','setDataFromManagement((prev','CloseBlock({','DeleteBlock({'])assert.ok(section.indexOf(action)>commit,action);
 assert.match(section,/String\(row\._id\) === String\(saved\._id\)/);
 assert.doesNotMatch(section,/prodotti:|fido:|username:/);
});
