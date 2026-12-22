const assert=require('node:assert/strict'), crypto=require('node:crypto');
const history=require('./financial-gn-transition-history.json');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
exports.undoFidoGN061C=(f,source)=>{
 const e=history[f]; if(e?.checkpoint!=='GN-06.1C')return source;
 const s=source.replace(/\r\n/g,'\n');
 assert.equal(hash(e.historicalSource),e.historicalSha256,f+': GN historical integrity');
 assert.ok([e.approvedLiveSha256,e.historicalSha256].includes(hash(s)),f+': unregistered GN-06.1C transition');
 return e.historicalSource;
};
