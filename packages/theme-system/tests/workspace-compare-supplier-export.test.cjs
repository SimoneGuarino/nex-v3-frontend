const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const root=path.join(__dirname,"../../../apps/nex-legacy/src/layouts/compare");
const file=path.join(root,"virtualziedTable/fetchData/distListExport.ts");
const code=stripTypeScriptTypes(fs.readFileSync(file,"utf8").replace(/^import[^\n]*\n/gm,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace("export async function","async function"));
function fixture(change=()=>{}, result={}){
    let token="A", current=true;
    const calls=[],downloads=[],messages=[],ac=new AbortController();
    const update=stage=>change({stage,setToken:t=>token=t,setCurrent:v=>current=v,abort:()=>ac.abort()});
    const invoke=new Function("getAuthToken","authenticatedFetch","enqueueSnackbar","window","document",code+"\nreturn DownloadDistFileAPI;")(
        ()=>token,async(...args)=>{
            calls.push(args);update("response");
            if(result.error)throw result.error;
            return {blob:async()=>{update("blob");return {};},headers:{get:()=>result.filename??'attachment; filename="original.csv"'}};
        },(...args)=>messages.push(args),{URL:{createObjectURL:()=>"blob:test",revokeObjectURL:()=>{}}},
        {body:{appendChild:()=>{}},createElement:()=>({click(){downloads.push(this.download);},remove(){}})});
    return {calls,downloads,messages,setToken:t=>token=t,setCurrent:v=>current=v,invoke:(fmt="csv")=>invoke({nome:"Also",formato:fmt,signal:ac.signal,isCurrent:()=>current})};
}
test("shared authenticated transport, GET, format and original filename preserved",async()=>{
    for(const fmt of ["csv","xlsx"]){
        const f=fixture(()=>{},{filename:`attachment; filename="original.${fmt}"`});await f.invoke(fmt);
        assert.equal(f.calls[0][0],"https://example.invalid/distributors/export/Also/"+fmt);
        assert.equal(f.calls[0][1].method,"GET");assert.equal(f.calls[0][1].headers.Authorization,"Bearer A");
        assert.ok(f.calls[0][1].signal);assert.deepEqual(f.downloads,["original."+fmt]);assert.equal(f.messages.length,0);
    }
});
test("no session or closed scope prevents request",async()=>{
    const a=fixture();a.setToken(null);await a.invoke();assert.equal(a.calls.length,0);
    const b=fixture();b.setCurrent(false);await b.invoke();assert.equal(b.calls.length,0);
});
test("late response or blob cannot trigger download after team rotation, selector change or cancellation",async()=>{
    for(const stage of ["response","blob"]){
        for(const kind of ["token","scope","abort"]){
            const f=fixture(state=>{if(state.stage===stage){if(kind==="token")state.setToken("B");if(kind==="scope")state.setCurrent(false);if(kind==="abort")state.abort();}});
            await f.invoke();assert.equal(f.downloads.length,0);assert.equal(f.messages.length,0);
        }
    }
});
test("backend denial shown only in current context; no file emitted",async()=>{
    const f=fixture(()=>{},{error:new Error("Accesso negato")});await f.invoke();
    assert.equal(f.downloads.length,0);assert.equal(f.messages[0][0],"Accesso negato");
    const stale=fixture(({setToken})=>setToken("B"),{error:new Error("Accesso negato")});
    await stale.invoke();assert.equal(stale.messages.length,0);
});
test("menu and dialog check same capability, preserve tour submit lock, close and abort on context change",()=>{
    const s=fs.readFileSync(path.join(root,"index.tsx"),"utf8");
    assert.match(s,/title: "Scarica listino fornitore",\s*disabled: !canExportSupplierList/);
    assert.match(s,/if \(!canExportSupplierList \|\| lockDownloadListino \|\| supplierExportRef.current\) return;/);
    assert.match(s,/disabled=\{lockDownloadListino \|\| !canExportSupplierList\}/);
    assert.match(s,/supplierExportRef.current\?\.abort\(\);[\s\S]*?\}, \[csvScopeKey\]\);/);
    assert.match(s,/isCurrent = \(\) => csvScopeRef.current === csvScopeKey && supplierExportRef.current === ac/);
});

function dialogFixture() {
    const source=fs.readFileSync(path.join(root,"index.tsx"),"utf8");
    const dialog=source.slice(source.indexOf("<ExportFornitori"),source.indexOf("<ExportConfrontatore"));
    const handler=dialog.match(/onSubmit=\{(async \(value1, value2\) => \{[\s\S]*?\n                \})\}/)[1];
    const csvScopeRef={current:"A"},supplierExportRef={current:null};
    const state={loading:false,open:true}, pending=[];
    const submit=new Function("canExportSupplierList","lockDownloadListino","supplierExportRef","csvScopeRef","csvScopeKey","setLoading","setDownloadModalOpen","DownloadDistFileAPI",
        "return "+stripTypeScriptTypes(handler))(
        true,false,supplierExportRef,csvScopeRef,"A",value=>state.loading=value,value=>state.open=value,
        args=>new Promise((resolve,reject)=>pending.push({args,resolve,reject})));
    return {state, pending, submit, csvScopeRef,supplierExportRef};
}
test("supplier dialog clears loading and closes on success and rejected transport",async()=>{
    for(const failed of [false,true]){
        const f=dialogFixture(), promise=f.submit("Also","CSV");
        assert.deepEqual(f.state,{loading:true,open:true});
        await f.submit("Also","CSV");assert.equal(f.pending.length,1);
        if(failed){f.pending[0].reject(new Error("network"));await assert.rejects(promise,/network/);}
        else {f.pending[0].resolve();await promise;}
        assert.deepEqual(f.state,{loading:false,open:false});assert.equal(f.supplierExportRef.current,null);
    }
});
test("stale scope suppresses download but does not prevent its own dialog cleanup",async()=>{
    const f=dialogFixture(),promise=f.submit("Also","XLSX");
    f.csvScopeRef.current="B";assert.equal(f.pending[0].args.isCurrent(),false);
    f.pending[0].resolve();await promise;
    assert.deepEqual(f.state,{loading:false,open:false});assert.equal(f.supplierExportRef.current,null);
});
test("late old request cannot clear a successor's loading state or close its dialog",async()=>{
    const f=dialogFixture(), old=f.submit("Also","CSV");
    f.supplierExportRef.current.abort();f.supplierExportRef.current=null;
    const next=f.submit("Also","XLSX"), owner=f.supplierExportRef.current;
    assert.equal(f.pending[0].args.isCurrent(),false);
    f.pending[0].resolve();await old;
    assert.deepEqual(f.state,{loading:true,open:true});assert.equal(f.supplierExportRef.current,owner);
    f.pending[1].resolve();await next;
    assert.deepEqual(f.state,{loading:false,open:false});
});
test("closed supplier dialog removes its portal, not just its open prop",()=>{
    const s=fs.readFileSync(path.join(root,"components/ExportFortnitori/ExportFornitoriRoot.tsx"),"utf8");
    assert.match(s,/if \(!open\) return null;\s*return \(\s*<StyledDialog/);
});

test("supplier and advanced export siblings have distinct React keys, stable within scope and reset on scope changes",()=>{
    const s=fs.readFileSync(path.join(root,"index.tsx"),"utf8");
    const keys=["ExportFornitori","ExportConfrontatore"].map(name=>{
        const match=s.match(new RegExp("<"+name+"\\s+key=\\{([^}]+)\\}"));
        assert.ok(match, name+" needs a scope-bound key");
        return new Function("csvScopeKey","return ("+match[1]+");");
    });
    for(const scope of ["A","B",'["group",null,true,false,true]']){
        const values=keys.map(key=>key(scope));
        assert.equal(new Set(values).size,2,"sibling React keys must be unique");
        assert.deepEqual(keys.map(key=>key(scope)),values);
    }
    for(const key of keys)assert.notEqual(key("A"),key("B"),"a new scope must remount the dialog");
});
