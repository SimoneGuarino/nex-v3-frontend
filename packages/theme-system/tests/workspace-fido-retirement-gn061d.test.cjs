const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'apps/nex-legacy/src');
const {retiredPaths,retiredSource}=require('./fido-gn061d-retirement-contract.cjs');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
test('GN061D exact retired sources absent, no production reference or drawer state',()=>{
 assert.equal(retiredPaths.length,18);
 for(const p of retiredPaths)retiredSource(p);
 for(const p of walk(src).filter(f=>/\.(?:[jt]sx?|mjs|cjs|css|scss|json)$/.test(f))){
  const s=fs.readFileSync(p,'utf8');
  assert.doesNotMatch(s,/ReqFidoStatus|OPEN_REQFIDOSTATUS|fido[\\/]management(?:[\\/]|['"])/i,p);
 }
});
test('GN061D active routes and personal status remain present',()=>{
 const s=fs.readFileSync(path.join(src,'runtime/navigation/legacyRouteRegistry.ts'),'utf8');
 for(const marker of ['layouts/fido/customerProfile','layouts/fido/gestioneRichieste/pages/FidoManagement','fido_cliente_by_id','gestione_fido']) assert.ok(s.includes(marker),marker);
 assert.ok(fs.existsSync(path.join(src,'layouts/fido/status.js')));
 assert.match(fs.readFileSync(path.join(src,'layouts/fido/customerProfile/statusRequestedFidi/fidoStatusCard.js'),'utf8'),/layouts\/fido\/status/);
});
