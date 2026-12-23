const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const base='apps/nex-legacy/src/';
const panel=base+'components/UI/panels/customersPanel/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
let ts;try{ts=require('typescript')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
function load(file,imports){
    const exports={};
    const src=read(file);
    let code;
    if(ts){
        const result=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
        assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
        code=result.outputText;
    }else{
        // Offline snapshot test only; Windows gate runs actual TypeScript.
        code=require('node:module').stripTypeScriptTypes(src,{mode:'transform'});
        const names=[];
        code=code.replace(/^import\s+\{([^}]+)\}\s+from\s+["']([^"']+)["'];?\s*$/gm,'const {$1}=require("$2");')
            .replace(/\bexport (function|const) (\w+)/g,(_,kind,name)=>{names.push(name);return kind+' '+name;});
        code+='\nObject.assign(exports,{'+names.join(',')+'});';
    }
    vm.runInNewContext(code,{exports,require:id=>{assert.ok(Object.hasOwn(imports,id),id);return imports[id];},DOMException,AbortController,JSON,Array,Object,Number,Boolean,String,Promise});
    return exports;
}
const {CAPS}=load(base+'authz/caps.ts',{});
const policy=load(base+'authz/policies/fido.ts',{'../caps':{CAPS}});
function fixture({scope='OWNED',caps=[CAPS.CUSTOMERS_FIDO_READ],global=caps,local=caps,overrides={},reject=false}={}){
    const user={token:'token',details:{_id:'u',authz:{tenant:'Focelda',activeGroupId:'g',activeGroupKey:'team',caps:local}}};
    const controller=new AbortController(),calls=[];
    let current=true;
    const transport={
        isFidoSessionCurrent:()=>current,
        fidoJson:async(_,url,method,body,ref)=>{
            assert.equal(ref.current,controller);
            calls.push({url,method,body});
            if(method==='GET'){
                if(reject)throw Error('offline');
                return {userId:'u',tenant:'Focelda',activeGroupId:'g',activeGroupKey:'team',customerScope:scope,caps,globalCaps:global,...overrides};
            }
            return {Focelda:{Corrente:0},IOT:{Corrente:0}};
        }
    };
    const h=load(panel+'helpers/creditAccess.ts',{'authz/policies/fido':policy,'layouts/fido/shared/fidoTransport':transport});
    return {h,calls,controller,change:()=>{current=false},reader:h.createCustomerCreditReader(user,'/fido/','/auth/',controller)};
}
test('three sections share a single fresh authority lookup; exact endpoint and body',async()=>{
    const f=fixture();
    const results=await Promise.all(['gt-cpd','ctm-cs','gt-cpdyrs'].map(e=>f.reader.read(e,{ctm:'001'})));
    assert.ok(results.every(x=>x.allowed));
    assert.deepEqual(f.calls.map(x=>x.url),['/auth/entitlements?tenant=Focelda','/fido/gt-cpd','/fido/ctm-cs','/fido/gt-cpdyrs']);
    assert.ok(f.calls.slice(1).every(x=>x.method==='POST'&&x.body.ctm==='001'));
});
test('conditional-only, unrelated or revoked caps and invalid group/tenant/scope deny all protected calls',async()=>{
    for(const opts of [{global:[]},{local:[]},{caps:['unrelated']},{overrides:{activeGroupId:'other'}},{overrides:{tenant:'IOT'}},{scope:'DENY'},{overrides:{globalCaps:null}},{reject:true}]){
        const f=fixture(opts);
        for(const e of ['gt-cpd','ctm-cs','gt-cpdyrs'])assert.equal((await f.reader.read(e,{ctm:'1'})).allowed,false);
        assert.equal(f.calls.length,1);
    }
});
test('read-all alone does not widen MEPA; group-native explicit read grants remain valid',async()=>{
    for(const [scope,allowed] of [['OWNED',true],['ALL',true],['OWNED_AND_MEPA_CHANNELS',false]]){
        const f=fixture({scope,caps:[CAPS.LEGACY_CUSTOMERS_FIDO_READ_ALL]});
        assert.equal((await f.reader.read('gt-cpd',{ctm:'1'})).allowed,allowed);
    }
});
test('abort or active group switch after authority prevents protected request',async()=>{
    for(const action of ['abort','change']){
        const f=fixture();await f.reader.read('gt-cpd',{ctm:'1'});
        if(action==='abort')f.controller.abort();else f.change();
        await assert.rejects(f.reader.read('ctm-cs',{ctm:'1'}),{name:'AbortError'});
        assert.equal(f.calls.length,2);
    }
});
test('only explicit authorized IOT field generates actm, even for equal account codes',()=>{
    const {h}=fixture();
    const p={Anagrafica:{CodiceClienteIOT:'001'}};
    assert.equal(h.creditYearsRequest('001',p).actm,'001');
    for(const raw of [null,'','abc',{},[],1.2,-1])assert.equal(h.creditYearsRequest('001',{Anagrafica:{CodiceClienteIOT:raw}}).actm,undefined);
    assert.equal(h.creditYearsRequest('001',{actm:'002',IOT:'003'}).actm,undefined);
});
test('no authorized link means no IOT; authorized zero is preserved, values unchanged',()=>{
    const {h}=fixture();const raw={Focelda:{Corrente:10},IOT:{Corrente:0}};
    assert.equal(h.projectCreditYears(raw,{ctm:'1'}).IOT,undefined);
    const valid=h.projectCreditYears(raw,{ctm:'1',actm:'2'});
    assert.equal(valid.IOT.Corrente,0);assert.equal(valid.Focelda.Corrente,10);
    assert.equal(raw.IOT.Corrente,0);assert.equal(h.projectCreditYears({IOT:{}},{ctm:'1'}),null);
});
test('live call sites use guarded reader, no legacy fetch and history transition exact; IOT placeholder distinct from zero',()=>{
    const index=read(panel+'fetchdata/index.ts'),ui=read(panel+'sections/Credit.tsx');
    for(const e of ['gt-cpd','ctm-cs','gt-cpdyrs'])assert.ok(index.includes('creditReader.read("'+e+'"'));
    assert.match(index,/projectCreditYears\(result, creditsYearsPayload\)/);
    assert.match(ui,/\{iot \? \(/);assert.match(ui,/Dati IOT non disponibili\./);
    assert.match(ui,/formatCurrencyIt\(iot.Corrente \?\? 0\)/);
    const history=require('./credit-gn062c-history.json'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
    assert.equal(hash(ui),history.after);assert.equal(hash(history.source),history.before);
    assert.equal(history.before,'100a3b31d0ffc9a3159daad571f0a12cc75f4d2df5bce59bdd60fe238cbf5317');
});
