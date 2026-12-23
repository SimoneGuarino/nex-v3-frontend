const crypto=require('node:crypto'),assert=require('node:assert/strict');
const history=require('./accounting-gn072a-history.json');
const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
exports.historicalAccounting=(file,live)=>{
 if(!Object.hasOwn(history,file))return live;
 const entry=history[file];
 assert.equal(hash(entry.historicalSource),entry.historicalSha256,file);
 assert.ok(hash(live)===entry.approvedLiveSha256||hash(live)===entry.historicalSha256,file+': unregistered GN-07.2A transition');
 return entry.historicalSource;
};
