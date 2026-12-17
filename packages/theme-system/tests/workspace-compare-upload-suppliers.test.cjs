const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const src=path.join(__dirname,"../../../apps/nex-legacy/src");
const base=path.join(src,"layouts/compare");
const source=fs.readFileSync(path.join(base,"virtualziedTable/fetchData/CSVUpload.ts"),"utf8");
const code=stripTypeScriptTypes(source.replace(/^import[^\n]*\n/gm,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace("export async function","async function"));
async function fixture(visibleColumns,distributorNames){
    const calls=[],messages=[],downloads=[];
    const request=new Function("authenticatedFetch","getAuthToken","enqueueSnackbar","document","URL",code+"\nreturn CSVUploadRequest;")(
        async(...args)=>{calls.push(args);return new Response("CSV",{headers:{"Content-Type":"text/csv"}});},
        ()=>"token",(...args)=>messages.push(args),
        {createElement:()=>({click(){downloads.push(this.download)},remove(){}}),body:{appendChild(){}}},
        {createObjectURL:()=>"blob:fixture",revokeObjectURL(){}});
    const formData=new FormData();formData.set("csvFile",new File(["CDART\n123"],"input.csv"));
    await request({formData,visibleColumns,distributorNames,signal:new AbortController().signal,isCurrent:()=>true,setProgress(){}});
    return {calls,messages,downloads};
}
test("payload is actual visible columns, dynamic suppliers and display order, never cookie",async()=>{
    const f=await fixture(["Dettagli","NewDist","Esprinet","Also","Keepa"],["Also","Axro","Esprinet","NewDist"]);
    assert.equal(f.calls.length,1);
    assert.deepEqual(JSON.parse(f.calls[0][1].body.get("__dist")),[{Name:"NewDist"},{Name:"Esprinet"},{Name:"Also"}]);
    assert.equal(f.downloads.length,1);
    assert.doesNotMatch(source,/RetriveSupplierFromCookies|stored_settings/);
});
test("hidden-all and not-ready block rather than silently exporting all",async()=>{
    for(const [visible,configured] of [[[],["Also"]],[null,["Also"]],[["Also"],[]]]){
        const f=await fixture(visible,configured);
        assert.equal(f.calls.length,0);assert.equal(f.messages.length,1);
    }
});
test("live visibility is wired from table to upload",()=>{
    const table=fs.readFileSync(path.join(src,"components/Virtualized/table/index.tsx"),"utf8");
    const child=fs.readFileSync(path.join(base,"virtualziedTable/index.tsx"),"utf8");
    const parent=fs.readFileSync(path.join(base,"index.tsx"),"utf8");
    assert.match(table,/onVisibleColumnsChange\(defaultColumnOrder\.filter\(\(label: string\) => visibleColumns\.includes\(label\)\)\)/);
    assert.match(child,/onVisibleColumnsChange=\{props\.onVisibleColumnsChange\}/);
    assert.match(parent,/visibleColumns: uploadVisibleColumnsRef\.current/);
    assert.match(parent,/distributorNames: distList/);
});
