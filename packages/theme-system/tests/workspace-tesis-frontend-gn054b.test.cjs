'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'../../..'), src='apps/nex-legacy/src/', base=src+'layouts/ordini/inserimentoOFFB/';
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
function load(p,deps={}) {
    const file=path.join(root,p);
    let s=read(p).replaceAll('import.meta.env.VITE_AUTH_API_ENDPOINT','"/auth/"').replaceAll('import.meta.env.VITE_API_AUTH','"/auth/"').replaceAll('import.meta.env.VITE_API_ORDER','"/orders/"');
    const strip=require('node:module').stripTypeScriptTypes;
    let code;
    if(strip) {
        code=strip(s,{mode:'transform'}).replace(/^import \{([^}]+)\} from (["'][^"']+["']);/gm,'const {$1}=require($2);');
        const names=[...code.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(x=>x[1]);
        code=code.replace(/^export (?=(?:async )?(?:function|const) )/gm,'')+'\n'+names.map(x=>'exports.'+x+'='+x+';').join('\n');
    } else {
        const ts=require('node:module').createRequire(file)('typescript');
        code=ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
    }
    const mod={exports:{}};
    new Function('require','exports','module',code)(name=>{assert.ok(Object.hasOwn(deps,name),'unexpected dependency '+name);return deps[name]},mod.exports,mod);
    return mod.exports;
}
const {CAPS}=load(src+'authz/caps.ts');
const policy=load(src+'authz/policies/tesis.ts',{'../caps':{CAPS}});
const V='ui.panel.ins_of_fb.view', I='legacy.tesis.ins_of_fb.insert';
const user=(caps,group='g1',tenant='Focelda')=>({token:'token',details:{_id:'u1',ruolo:'Admin',authz:{tenant,activeGroupId:group,activeGroupKey:'team',version:'1',caps}}});
const resolve=u=>policy.resolveTesisAccess(u,c=>u?.details?.authz?.caps?.includes(c)??false);
const scope={userId:'u1',groupId:'g1',groupKey:'team'};
const entitlement={userId:'u1',tenant:'Focelda',activeGroupId:'g1',activeGroupKey:'team',caps:[V,I],globalCaps:[V,I]};
const order={tipo:'FB',numero:123,quantita:2,email:'a@example.com',descrizione:'prova',note:''};
function fixture({token='token',response={status:200,msg:'Richiesta completata con successo'},error}={}) {
    const calls=[];
    const api=load(base+'fetchdata/index.ts',{'authz/policies/tesis':policy,'@nex/shared-platform':{
        readToken:()=>token,isApiHttpError:e=>e?.http===true,
        authenticatedFetch:async(url,init,opt)=>{calls.push({url,init,opt});if(error)throw error;return {status:response.status,json:async()=>response};}
    }});
    return {api,calls};
}
test('panel and mutation permission independent of legacy role; wrong group or tenant blocked',()=>{
    assert.equal(resolve(user([V])).canInsert,false);assert.equal(resolve(user([I])).canView,false);
    assert.equal(resolve(user([V,I])).canInsert,true);assert.equal(resolve(user([V,I],'')).canInsert,false);
    assert.equal(resolve(user([V,I],'g1','Other')).canView,false);assert.equal(resolve(null).canView,false);
    const u=user([V,I]);u.details.ruolo='Commerciale';assert.equal(resolve(u).canInsert,true);
    assert.notEqual(resolve(u).key,resolve(user([V,I],'g2')).key);assert.notEqual(resolve(u).key,resolve(user([V])).key);
});
test('unconditional global grants exact user/tenant/group and both capabilities required',()=>{
    assert.equal(policy.hasTesisGlobalAccess(entitlement,scope),true);
    for(const change of [{globalCaps:[V]},{globalCaps:[I]},{globalCaps:undefined},{caps:[V]},{userId:'u2'},{activeGroupId:'other'},{activeGroupKey:'other'},{tenant:'Other'}])assert.equal(policy.hasTesisGlobalAccess({...entitlement,...change},scope),false);
});
test('preflight uses actual Auth endpoint and no POST; stale token no HTTP',async()=>{
    const signal=new AbortController().signal;
    const f=fixture({response:entitlement});assert.equal(await f.api.checkTesisAuthorization(scope,'token',signal),true);
    assert.equal(f.calls[0].url,'/auth/entitlements?tenant=Focelda');assert.equal(f.calls[0].init.method,'GET');assert.equal(f.calls[0].init.cache,'no-store');
    const stale=fixture({token:'different'});assert.equal(await stale.api.checkTesisAuthorization(scope,'token',signal),false);assert.equal(stale.calls.length,0);
});
test('integer validation rejects fractional, scientific, overflow and negative values',()=>{
    const {api}=fixture();for(const v of ['','0','-1','1.2','1e2','+1',' 1','2147483648'])assert.equal(api.isPositiveOrderInteger(v),false,v);
    for(const v of ['1','001','2147483647'])assert.equal(api.isPositiveOrderInteger(v),true,v);
});
test('exact endpoint payload and successful result',async()=>{
    const f=fixture();assert.equal((await f.api.insertOrdineOFFB(order,new AbortController().signal,'token')).kind,'success');
    assert.equal(f.calls.length,1);assert.equal(f.calls[0].url,'/orders/fb/instss/is-dt');assert.equal(f.calls[0].init.method,'POST');assert.deepEqual(JSON.parse(f.calls[0].init.body),{ordine:order});
});
test('audit pending is committed, not failure; unexpected 2xx is uncertain',async()=>{
    for(const [response,kind] of [[{status:200,code:'TESIS_AUDIT_PENDING',msg:'audit'},'auditPending'],[{status:200,msg:'unexpected'},'unknown'],[{status:204},'unknown'],[{status:200,code:'unknown',msg:'unexpected'},'unknown']]){
        const f=fixture({response});assert.equal((await f.api.insertOrdineOFFB(order,new AbortController().signal,'token')).kind,kind);
    }
});
test('known HTTP conflicts, denied, validation and uncertain statuses are distinct',async()=>{
    for(const [status,code,kind] of [[409,'TESIS_ORDER_EXISTS','conflict'],[409,'TESIS_ORDER_BUSY','conflict'],[403,undefined,'forbidden'],[401,undefined,'forbidden'],[419,undefined,'forbidden'],[400,'TESIS_INVALID_INPUT','invalid'],[404,'TESIS_ORDER_EMPTY','invalid'],[422,'TESIS_ORDER_INVALID','invalid'],[503,'TESIS_COMMIT_UNKNOWN','unknown'],[500,undefined,'unknown']]){
        const f=fixture({error:{http:true,status,body:{code}}});assert.equal((await f.api.insertOrdineOFFB(order,new AbortController().signal,'token')).kind,kind);assert.equal(f.calls.length,1);
    }
});
test('network loss never automatically retries, stale token blocks POST',async()=>{
    const f=fixture({error:new TypeError('network')});assert.equal((await f.api.insertOrdineOFFB(order,new AbortController().signal,'token')).kind,'unknown');assert.equal(f.calls.length,1);
    const stale=fixture({token:'different'});assert.equal((await stale.api.insertOrdineOFFB(order,new AbortController().signal,'token')).kind,'forbidden');assert.equal(stale.calls.length,0);
});
test('mounted form is scope-bound, waits for authorization and cleans pending work',()=>{
    const s=read(base+'index.tsx'),form=read(base+'components/Form.tsx');
    assert.match(s,/useAuthz\(\)/);assert.match(s,/TesisWorkspace key=\{access.key\}/);assert.match(s,/checkTesisAuthorization\(access, token, controller.signal\)/);assert.match(s,/verifiedToken !== token/);assert.match(s,/return \(\) => controller.abort\(\)/);
    assert.match(form,/inFlight.current\?\.abort\(\)/);assert.match(form,/if \(inFlight.current \|\| reviewRequired/);assert.match(form,/inFlight.current = controller;[\s\S]*await insertOrdineOFFB/);assert.match(form,/if \(!mounted.current \|\| controller.signal.aborted\) return/);
});
test('form clears only on committed response; uncertain and conflict require review',()=>{
    const s=read(base+'components/Form.tsx');
    assert.match(s,/if \(result.kind === 'success' \|\| result.kind === 'auditPending'\) \{\n\s*setFormState\(createInitialState/);
    assert.match(s,/result.kind === 'unknown' \|\| result.kind === 'conflict'\) \{\n\s*setReviewRequired\(true\)/);
    assert.match(s,/disabled=\{loading \|\| reviewRequired \|\| outcome\?\.kind === "forbidden"\}/);
    assert.match(s,/maxLength=\{100\}/);assert.match(s,/maxLength=\{4600\}/);assert.match(s,/nex-op-panel-warning-bg nex-op-warning/);assert.doesNotMatch(s,/parseInt\(|setTimeout\(|CheckAdminPermissions/);
});
test('DS-01 historical form remains frozen; live semantic field and layout contracts remain',()=>{
    const history=JSON.parse(read('packages/theme-system/tests/tesis-ds01-history.json'));
    const form=read(base+'components/Form.tsx'),old=history[base+'components/Form.tsx'];
    assert.ok(old.includes('await insertOrdineOFFB(ordine, abortController)'));
    assert.match(read('packages/theme-system/tests/workspace-financial-operational-workflows.test.cjs'),/Object.hasOwn\(tesisHistory,f\)/);
    assert.match(form,/formState\.descrizione\.error \? 'nex-op-panel-danger-border' : 'nex-op-field-border'/);
    assert.match(form,/grid grid-cols-1 sm:grid-cols-2/);
});
