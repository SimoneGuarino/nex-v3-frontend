const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');
const root = path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/contribuzione');
const src = p => fs.readFileSync(path.join(root,p),'utf8');

function loadCode(code, names, bindings={}) {
    const stripped=stripTypeScriptTypes(code.replace(/^import .*;\r?\n/gm,'')
        .replace(/export (async function|function|const) /g,'$1 ')
        .replace(/^export type /gm,'type ')
        .replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.test/"'));
    return new Function(...Object.keys(bindings),stripped+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
}
const { CAPS }=loadCode(src('../../authz/caps.ts').replace(/export type /g,'type '),['CAPS']);
const scopes=loadCode(src('scope.ts'),['resolveContributionPolicy','contributionScopeKey'],{CAPS});
const { visibleContributionBudgets }=loadCode(src('table/visibleContributionBudgets.ts'),['visibleContributionBudgets']);
const view=CAPS.CONTRIBUZIONE_VIEW,own=CAPS.CONTRIBUZIONE_BUYER_MODE,
    general=CAPS.CONTRIBUZIONE_ADMIN_FILTERS_VIEW,select=CAPS.CONTRIBUZIONE_BUYER_IMPERSONATE,manage=CAPS.CONTRIBUZIONE_MANAGE;
function user(caps,group='group-A',token='token-A',version='v1',actor='actor-A') {
    return {token,details:{_id:actor,role:'ignored',ruolo:0,codici:{buyer:'RAF'},
        authz:{tenant:'Focelda',activeGroupId:group,activeGroupKey:'irrelevant-name',version,caps}}};
}
const policy=caps=>scopes.resolveContributionPolicy(cap=>caps.includes(cap));
const key=u=>scopes.contributionScopeKey(u,cap=>u.details.authz.caps.includes(cap));
function fixture(caps=[view,general,select,manage]) {
    let snapshot=user(caps),legacyToken=snapshot.token;
    const calls=[];
    let responder=async path=>path.includes('gt-xls')?{data:[1,2,3]}:path.includes('gt?')?{data:[{_id:'product'}]}:
        path.includes('tablecategories')?{categories:[],brand:[]}:path.includes('gt-ctb')?[{idBudget:'budget',codBuyer:'RAF'}]:[{_id:'buyer',value:'RAF',name:'Buyer'}];
    const api=loadCode(src('table/fetchData/api.ts'),[
        'isContributionCurrent','readContributionProducts','readContributionCategories','readContributionBudgets',
        'readContributionBuyers','readContributionWorkspace','requestContributionBOIMP'
    ],{
        authenticatedFetch:async(url,init,options)=>{calls.push({url,init,options,body:JSON.parse(init.body)});return {json:()=>responder(url)};},
        readSharedSessionSnapshot:()=>snapshot,getAuthToken:()=>legacyToken,
        RetriveSupplierFromCookies:()=>[{Name:'Runner'}],contributionScopeKey:scopes.contributionScopeKey,
    });
    const ctx={token:snapshot.token,scope:key(snapshot)};
    return {api,ctx,calls,setSnapshot:v=>{snapshot=v;},setToken:v=>{legacyToken=v;},respond:fn=>{responder=fn;}};
}
test('panel + read mode required; own mode wins even with general and impersonate; manage alone is never authority',()=>{
    for(const caps of [[],[view],[own],[manage],[view,manage]]) assert.equal(policy(caps).canRead,false);
    assert.deepEqual(policy([view,own,general,select,manage]),{canRead:true,ownBudgetScope:true,generalBudgetScope:false,canSelectBudgetBuyer:false,canExport:true});
    assert.equal(policy([view,general]).canSelectBudgetBuyer,false);
    assert.equal(policy([view,general,select]).canSelectBudgetBuyer,true);
    assert.equal(policy([view,own]).canExport,false);
});
test('scope key requires actual tenant actor group session; changes with group, actor, caps, version and buyer code, never token or role name',()=>{
    const a=user([view,own]);
    assert.ok(key(a));assert.equal(key(user([view,own],null)),null);
    assert.equal(key({...a,token:null}),null);
    assert.equal(key(user([view])),null);
    for(const b of [user([view,own],'group-B'),user([view,own],'group-A','token-A','v2'),user([view,own,manage]),user([view,own],'group-A','token-A','v1','other')])
        assert.notEqual(key(a),key(b));
    const b=user([view,own],'group-A','different');
    b.details.role='Admin';b.details.authz.activeGroupKey='renamed';
    assert.equal(key(a),key(b));assert.equal(key(a).includes('token-A'),false);
    b.details.codici.buyer='ABC';assert.notEqual(key(a),key(b));
});
test('all workspace endpoints share the selected buyer id; general and own omit it; no legacy usr or tk or duplicate disp',async()=>{
    for(const [caps,id] of [[[view,own],null],[[view,general],null],[[view,general,select],'buyer-id']]){
        const f=fixture(caps),r=new AbortController();
        const result=await f.api.readContributionWorkspace(f.ctx,r,id,'dfcat=1&disp=1','contribuzione_settings');
        assert.equal(result.budgetState.buyerId,id);assert.equal(result.budgetState.status,'ready');
        assert.equal(result.products.length,1);assert.equal(f.calls.length,3);
        for(const c of f.calls){
            assert.equal(c.body.byid,id??undefined);
            assert.equal(c.body.usr,undefined);assert.equal(c.body.tk,undefined);
            assert.equal(c.init.headers.Authorization,'Bearer token-A');
            assert.equal(c.init.cache,'no-store');assert.equal(c.init.signal,r.signal);
            assert.equal(c.options.invalidateOnAuthFailure,false);
        }
        const product=f.calls.find(c=>c.url.includes('contribution/gt?'));
        assert.equal(new URL(product.url).searchParams.getAll('disp').length,1);
        assert.deepEqual(product.body.__dist,[{Name:'Runner'}]);
        assert.equal(f.calls.find(c=>c.url.includes('tablecategories')).body.frm,0);
    }
});
test('ordinary product filters make one request, buyer directory uses a token-free body',async()=>{
    const f=fixture(),r=new AbortController();
    await f.api.readContributionProducts(f.ctx,r,'selected-id','disp=1&cat=03','settings');
    assert.equal(f.calls.length,1);assert.equal(f.calls[0].body.byid,'selected-id');
    await f.api.readContributionBuyers(f.ctx,r);
    assert.deepEqual(f.calls[1].body,{});
});
test('BOIMP preserves canonical product id, buyer, fields and buffer contract',async()=>{
    const f=fixture(),r=new AbortController(),rows=[{productId:'123456789012345678901234',XCDESC:'SKU',XPZOF1:2.55,XCDCON:'CODE'}];
    const result=await f.api.requestContributionBOIMP(f.ctx,r,'buyer-id',rows);
    assert.deepEqual(f.calls[0].body,{byid:'buyer-id',data:rows});
    assert.deepEqual(result,{data:[1,2,3]});
    const table=src('table/index.js');
    assert.match(table,/productId: String\(e\._id\),\s*XCDESC: e\.CodiceProduttore,/);
    assert.match(table,/XPZOF1: parseFloat\(price\.toFixed\(2\)\)/);
    assert.match(table,/FetchBOIMP\(arrayElaborated, buyerTarget\?\._id \?\? null\)/);
});
test('own buyer sees all three authorized budgets without a target; general catalog is not an operational list',()=>{
    const rows=[{idBudget:'9530',codBuyer:'RAF'},{idBudget:'9248',codBuyer:'RAF'},{idBudget:'9333',codBuyer:'RAF'}];
    const state={buyerId:null,rows,status:'ready'};
    assert.deepEqual(visibleContributionBudgets(state,true,false),rows);
    assert.deepEqual(visibleContributionBudgets(state,false,true,'buyer-id'),[]);
    assert.deepEqual(visibleContributionBudgets({...state,buyerId:'buyer-id'},false,true,'buyer-id'),rows);
    assert.deepEqual(visibleContributionBudgets({...state,buyerId:'other'},false,true,'buyer-id'),[]);
    assert.deepEqual(visibleContributionBudgets({...state,buyerId:'buyer-id'},false,false,'buyer-id'),[]);
    assert.deepEqual(visibleContributionBudgets({...state,status:'loading'},true,false),[]);
    assert.deepEqual(visibleContributionBudgets({...state,status:'error'},true,false),[]);
});
test('stale requests never start after token, group or capabilities change',async()=>{
    for(const change of [
        f=>f.setToken('new-token'),
        f=>f.setSnapshot(user([view,general,select,manage],'new-group')),
        f=>f.setSnapshot(user([view,general,select])),
    ]){
        const f=fixture();change(f);
        await assert.rejects(f.api.readContributionBuyers(f.ctx,new AbortController()),{name:'AbortError'});
        assert.equal(f.calls.length,0);
    }
});
test('old group response is rejected even when bearer token stays unchanged',async()=>{
    const f=fixture(),r=new AbortController();let resolve;
    f.respond(()=>new Promise(res=>resolve=res));
    const promise=f.api.readContributionBudgets(f.ctx,r,null);
    await new Promise(setImmediate);
    f.setSnapshot(user([view,own],'new-group'));
    resolve([{idBudget:'old'}]);
    await assert.rejects(promise,{name:'AbortError'});
});
test('buyer change cancellation ignores old products and budget JSON; pending BOIMP also rejected after abort',async()=>{
    const f=fixture(),r=new AbortController();let resolve;
    f.respond(()=>new Promise(res=>resolve=res));
    const promise=f.api.requestContributionBOIMP(f.ctx,r,'old-buyer',[{}]);
    await new Promise(setImmediate);r.abort();resolve({data:[1]});
    await assert.rejects(promise,{name:'AbortError'});
    const g=fixture(),r2=new AbortController();let resolve2;
    g.respond(()=>new Promise(res=>resolve2=res));
    const products=g.api.readContributionProducts(g.ctx,r2,'old','disp=1','settings');
    await new Promise(setImmediate);r2.abort();resolve2({data:[{_id:'old'}]});
    await assert.rejects(products,{name:'AbortError'});
});
test('failed IBM budget is distinguished from genuinely empty 200 response while products stay usable',async()=>{
    const f=fixture();
    f.respond(async path=>{
        if(path.includes('gt-ctb')) throw new Error('IBM i unavailable');
        return path.includes('tablecategories')?{categories:[],brand:[]}:{data:[{_id:'p'}]};
    });
    const result=await f.api.readContributionWorkspace(f.ctx,new AbortController(),null,'disp=1','settings');
    assert.equal(result.budgetState.status,'error');assert.equal(result.products.length,1);
    f.respond(async path=>path.includes('gt-ctb')?[]:path.includes('tablecategories')?{categories:[],brand:[]}:{data:[]});
    const empty=await f.api.readContributionWorkspace(f.ctx,new AbortController(),null,'disp=1','settings');
    assert.equal(empty.budgetState.status,'ready');assert.deepEqual(empty.budgetState.rows,[]);
});
test('workspace owns data, keyed by scope and token epoch, and retires requests',()=>{
    const container=src('index.js'),table=src('table/index.js'),admin=src('filters/admin/index.js'),filter=src('filters/index.js');
    assert.match(container,/key=\{JSON\.stringify\(\[scope, sessionLifetime\.epoch\]\)\}/);
    assert.match(container,/useState\(\[\]\)/);
    assert.doesNotMatch(container,/SearchDataContext/);
    assert.match(container,/readContributionWorkspace\(requestContext, request, null, "disp=1"/);
    assert.match(container,/exportRequest\.current\?\.abort\(\)/);
    assert.match(table,/filterRequest\.current\?\.abort\(\)/);
    assert.match(table,/composeFiltersFunc\(nextBuyer, true\)/);
    assert.match(table,/CancelBOIMP\(\)/);
    assert.match(admin,/if \(!canSelectBudgetBuyer\) return/);
    assert.match(admin,/readContributionBuyers\(requestContext, request\)/);
    assert.match(filter,/requestContext=\{requestContext\}/);
});
test('general selector and role-free UI preserved; export capability enforced at entry and execution',()=>{
    const table=src('table/index.js'),bar=src('table/extraBar/index.tsx'),admin=src('filters/admin/index.js'),actions=src('table/actionsBar/index.js'),rootCode=src('index.js'),params=src('table/paramBar/index.js'),selector=src('filters/admin/virtualizedBuyerFilter.js');
    assert.match(bar,/canSelectBudgetBuyer && !buyerSelected \?\s*<FDButton[\s\S]*?Seleziona buyer/);
    assert.match(bar,/generalBudgetScope && !canSelectBudgetBuyer/);
    assert.match(selector,/isOptionEqualToValue=\{\(option, value\) => option\._id === value\._id\}/);
    assert.doesNotMatch(table+admin+actions,/CheckAdminPermissions|\.details\.role\b|\.details\.ruolo\b/);
    assert.match(params,/canExport && <FDIconButton disabled=\{exportDisabled\}/);
    assert.match(table,/if \(!canExport \|\| loadState \|\| onDownload/);
    assert.match(rootCode,/if \(!policy\.canExport \|\| \(buyerId && !policy\.canSelectBudgetBuyer\)/);
    assert.match(rootCode,/if \(!isContributionCurrent\(requestContext, request\)\) return;\s*await CreateAndDownloadExcel/);
});
