const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const root=path.join(__dirname,"../../../apps/nex-legacy/src/layouts/compare");
const source=fs.readFileSync(path.join(root,"virtualziedTable/fetchData/CSVDataRequest.ts"),"utf8");
const code=stripTypeScriptTypes(source.replace(/^import[^\n]*\n/gm,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace("export async function","async function"));
function fixture(result){
    let token="A", current=true;
    const calls=[],downloads=[],messages=[];
    const request=new Function("CreateAndDownloadCSV","FetchData","RetriveSupplierFromCookies","getAuthToken","enqueueSnackbar",code+"\nreturn CSVDataRequest;")(
        (...args)=>downloads.push(args),async(...args)=>{calls.push(args);return await result();},
        ()=>[{Name:"Also"}],()=>token,(...args)=>messages.push(args));
    return {calls,downloads,messages,setToken:t=>token=t,setCurrent:c=>current=c,
        invoke:()=>request({details:{username:"alice"}},"buyer",null,"disp=1&nt=1",()=>current)};
}
test("CSV uses authenticated transport, explicit scope and unchanged contents and filename",async()=>{
    const f=fixture(()=> "A;B\r\n1;2"); await f.invoke();
    assert.deepEqual(f.calls,[["https://example.invalid/tablecsv?skip=0&disp=1&nt=1","POST",{csv:1,byid:"buyer",__dist:[{Name:"Also"}]},null]]);
    assert.equal(f.downloads[0][0],"A;B\r\n1;2");assert.match(f.downloads[0][1],/^export_focelda_comp_/);
});
test("no token or inactive scope prevents transport",async()=>{
    for(const change of [f=>f.setToken(null),f=>f.setCurrent(false)]){
        const f=fixture(()=> "a");change(f);await f.invoke();assert.equal(f.calls.length,0);
    }
});
test("late result after team or buyer switch does not initiate a download",async()=>{
    for(const change of [f=>f.setToken("B"),f=>f.setCurrent(false)]){
        let resolve;const f=fixture(()=>new Promise(r=>resolve=r));const pending=f.invoke();change(f);resolve("a");await pending;
        assert.equal(f.downloads.length,0);assert.equal(f.messages.length,0);
    }
});
test("denied requests and non-CSV response never generate a file",async()=>{
    for(const result of [()=>Promise.reject({message:{msg:"Scope non autorizzato"}}),()=>({msg:"error"}),()=> ""]){
        const f=fixture(result);await f.invoke();assert.equal(f.downloads.length,0);assert.equal(f.messages.length,1);
    }
});
test("menu and callback share the capability gate; promo and selected buyer reach CSV only",()=>{
    const src=fs.readFileSync(path.join(root,"index.tsx"),"utf8");
    assert.match(src,/hasCap\(CAPS\.COMPARATORE_VIEW\) &&\s*\(hasCap\(CAPS\.COMPARATORE_BUYER_MODE\) \|\| hasCap\(CAPS\.COMPARATORE_ADMIN_FILTERS_VIEW\)\)/);
    assert.match(src,/title: "Scarica CSV tabella",\s*disabled: !canExportTableCsv/);
    assert.match(src,/if \(!canExportTableCsv\) return;/);
    assert.match(src,/codicePromo: from === "csv" \? codicePromo : undefined/);
    assert.match(src,/codiceListino: from === "csv" \? codiceListino : undefined/);
    assert.match(src,/csvScopeRef.current === csvScopeKey/);
});
