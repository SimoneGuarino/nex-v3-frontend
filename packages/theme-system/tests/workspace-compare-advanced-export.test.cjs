const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const root=path.join(__dirname,"../../../apps/nex-legacy/src/layouts/compare");
const file=path.join(root,"virtualziedTable/fetchData/confrontatore-v2.ts");
const code=stripTypeScriptTypes(fs.readFileSync(file,"utf8").replace(/^import[^\n]*\n/gm,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace(/export (interface|async function)/g,"$1"));
function fixture(change=()=>{}){
    let token="A", current=true;
    const calls=[],downloads=[],messages=[],statuses=[];
    const ac=new AbortController();
    const json=(data)=>({kind:"json",json:data});
    const request=new Function("getAuthToken","FetchFileData","enqueueSnackbar","window","document",code+"\nreturn DownloadConfrontatoreFileV2;")(
        ()=>token,async(url,opts)=>{
            calls.push([url,opts]);change({url,opts,setToken:t=>token=t,setCurrent:v=>current=v,abort:()=>ac.abort()});
            if(opts.method==="DELETE") return json({status:"error"});
            if(opts.method==="POST") return json({jobId:"job-id",status:"pending"});
            if(url.includes("download=1")) return {kind:"blob",blob:{},filename:"table.csv"};
            return json({jobId:"job-id",status:"done",writtenRows:2});
        },(...args)=>messages.push(args),
        {URL:{createObjectURL:()=>"blob:test",revokeObjectURL:()=>{}}},
        {body:{appendChild:()=>{}},createElement:()=>({click(){downloads.push(this.download);},remove(){}})});
    return {calls,downloads,messages,statuses,invoke:fmt=>request({suppliers:["Also"],format:fmt??"csv",rangeDays:14,buyerTargetId:"B",widget:false,isCurrent:()=>current,signal:ac.signal,onStatus:s=>statuses.push(s)})};
}
test("create, polling and download retain format, selected Buyer, days and authenticated transport",async()=>{
    for(const fmt of ["csv","xlsx"]){
        const f=fixture();await f.invoke(fmt);
        assert.equal(f.calls[0][0],"https://example.invalid/confrontatore-v2/export/"+fmt);
        assert.deepEqual(JSON.parse(f.calls[0][1].body),{suppliers:["Also"],byid:"B",widget:false});
        assert.equal(f.calls[0][1].headers["x-range-days"],"14");
        assert.deepEqual(f.calls.map(c=>c[1].method),["POST","GET","GET"]);
        assert.deepEqual(f.downloads,["table.csv"]);assert.equal(f.messages.length,0);
    }
});
test("token rotation after create or download cannot launch download or cancel with new context",async()=>{
    for(const stage of ["POST","download"]){
        const f=fixture(({url,opts,setToken})=>{if(opts.method===stage || (stage==="download"&&url.includes("download=1")))setToken("B");});
        await f.invoke();assert.equal(f.downloads.length,0);assert.equal(f.messages.length,0);
        assert.ok(!f.calls.some(c=>c[1].method==="DELETE"));
    }
});
test("closing dialog or changing selector before polling completes cancels only with original credential",async()=>{
    for(const mode of ["abort","scope"]){
        const f=fixture(({url,opts,abort,setCurrent})=>{if(opts.method==="GET"&&!url.includes("download=1")) mode==="abort"?abort():setCurrent(false);});
        await f.invoke();
        assert.equal(f.downloads.length,0);assert.deepEqual(f.calls.map(c=>c[1].method),["POST","GET","DELETE"]);
    }
});
test("rendered menu gates capability and dialog is rebound to active scope",()=>{
    const page=fs.readFileSync(path.join(root,"index.tsx"),"utf8");
    assert.match(page,/title: "Esporta confrontatore \(CSV\/Excel\)",\s*disabled: !canExportTableCsv/);
    assert.match(page,/<ExportConfrontatore\s*key=\{"advanced-export:" \+ csvScopeKey\}\s*buyerTargetId=\{buyerTarget\?\._id \?\? null\}/);
    const dialog=fs.readFileSync(path.join(root,"components/ExportConfrontatore/index.tsx"),"utf8");
    assert.match(dialog,/abortRef.current !== ac \|\| ac.signal.aborted \|\| !isCurrent\(\)/);
    assert.match(dialog,/return \(\) => \{\s*abortRef.current\?\.abort\(\)/);
});
