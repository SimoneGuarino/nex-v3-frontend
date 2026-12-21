const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"../../.."),read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const p="apps/nex-legacy/src/";
test("dedicated marketing module and optional migration test no longer exist",()=>{
 for(const f of ["index.tsx","crud/getData.tsx","style/index.css"])assert.equal(fs.existsSync(path.join(root,p+"layouts/marketing/anagrafica",f)),false,f);
 assert.equal(fs.existsSync(path.join(__dirname,"workspace-marketing-customer-registry.test.cjs")),false);
});
test("registry and legacy lists have no retired panel; real Clienti and surviving Marketing remain",()=>{
 const registry=read(p+"runtime/navigation/legacyRouteRegistry.ts");
 assert.doesNotMatch(registry,/AnagraficaClienti|anagraficaClienti/);
 assert.match(registry,/key: "clienti", component: CustomersSituation/);
 assert.match(registry,/key: "lsd", component: Rubrica/);
 for(const k of ["newsletters","gruppi_mailUp","mailUp_logs"])assert.ok(registry.includes('key: "'+k+'"'));
 assert.doesNotMatch(read(p+"classes/permission.js"),/anagraficaClienti/);
 assert.doesNotMatch(read(p+"authz/caps.ts"),/ui\.panel\.anagraficaClienti\.view/);
});
test("exact registry retirement preserves historical administration fingerprint",()=>{
 const before=require("./customer-registry-retirement-contract.cjs").undoCustomerRegistryRetirement(read(p+"runtime/navigation/legacyRouteRegistry.ts"));
 const hist=require("./administration-retirement-history.json");
 assert.equal(crypto.createHash("sha256").update(before).digest("hex"),hist.replaced[p+"runtime/navigation/legacyRouteRegistry.ts"].afterSha256);
});
