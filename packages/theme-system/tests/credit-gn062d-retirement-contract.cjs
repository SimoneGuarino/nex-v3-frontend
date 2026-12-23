// Exact GN-06.2D history. Never expose a retired runtime module via this helper.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..');
const history=require('./credit-gn062d-retirement-history.json');
const retiredPath="apps/nex-legacy/src/components/UI/panels/customersPanel/components/Credit.tsx";
const fixedHash="060044e97549debd31b7a8c7e5e1e3cfdcdfa5c0663523881056f3104996e0c1";
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function historicalCredit(file){
 assert.equal(file,retiredPath);
 assert.equal(history.path,retiredPath);
 assert.equal(fs.existsSync(path.join(root,retiredPath)),false,'Retired Credit runtime source reappeared');
 assert.equal(history.sha256,fixedHash);
 assert.equal(hash(history.source),fixedHash);
 return history.source;
}
exports.readWithCreditRetirement=(file,readLive)=>file===retiredPath?historicalCredit(file):readLive(file);
exports.retiredPath=retiredPath;
exports.historicalCredit=historicalCredit;
