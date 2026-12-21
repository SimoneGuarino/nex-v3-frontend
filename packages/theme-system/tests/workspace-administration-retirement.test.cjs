const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const ts=require('typescript');
const history=require('./administration-retirement-history.json');
const {undoCustomerRegistryRetirement}=require('./customer-registry-retirement-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const registry='apps/nex-legacy/src/runtime/navigation/legacyRouteRegistry.ts';
const handoff='apps/nex-legacy/src/layouts/administration/users/userManagement.js';
test('P08.0C exact eight retired sources absent, historical inline fixtures intact and no runtime references',()=>{
 assert.equal(Object.keys(history.retired).length,8);
 for(const f of Object.keys(history.retired))assert.equal(fs.existsSync(path.join(root,f)),false,f);
 for(const [f,s] of Object.entries(history.historicalInline))assert.equal(sha(s),history.retired[f],f);
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.[jt]sx?$/.test(e.name))assert.doesNotMatch(fs.readFileSync(p,'utf8'),/logs_prodotti|ocf_logs|layouts\/logs\/priceVariations|layouts\/administration\/logs_oc_of|pds-logs\/gt-(?:dt|tt)|logs\/gt-tbl/,p);}}
 for(const app of ['nex-legacy','shell','access-builder','survey-builder']){const dir=path.join(root,'apps',app,'src');if(fs.existsSync(dir))walk(dir);}
});
test('P08.0C registry removes exactly four dedicated lines and retains MailUp and user management',()=>{
 const prior=history.replaced[registry].before,current=undoCustomerRegistryRetirement(read(registry));assert.equal(sha(current),history.replaced[registry].afterSha256);
 assert.equal(current,prior.split(/(?<=\n)/).filter(l=>!/(const OCFLogs =|const ProductsLogs =|\{ key: "logs_prodotti",|\{ key: "ocf_logs",)/.test(l)).join(''));
 assert.match(current,/key: "user_management", component: UserManagement/);assert.match(current,/key: "mailUp_logs", component: MailUpLogs/);
});
test('P08.0C real redirect component uses the existing cross-MFE navigation seam with replace and no timer',()=>{
 const source=read(handoff);assert.equal(sha(source),history.replaced[handoff].afterSha256);assert.doesNotMatch(source,/setTimeout|location\.assign/);
 const calls=[],effects=[],exports={};const react={createElement:(...args)=>args,useEffect:f=>effects.push(f)};
 const result=ts.transpileModule(source,{fileName:handoff,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true});assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
 vm.runInNewContext(result.outputText,{exports,require:n=>n==='react'?react:n==='@nex/shared-platform'?{navigateToPath:(p,o)=>calls.push([p,o.replace])}:n==='@mui/material'?{Divider:'Divider'}:n});
 exports.default();assert.equal(effects.length,1);effects[0]();assert.deepEqual(calls,[['/access-builder',true]]);
});
