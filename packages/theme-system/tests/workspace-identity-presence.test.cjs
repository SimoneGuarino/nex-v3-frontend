const {test}=require('node:test');
const assert=require('node:assert/strict');
const {onlineIdentityIds,identityPresence,groupOnlineFirst}=require('../../../apps/access-builder/src/engine/identityPresence.ts');
const a={_id:'a'}, b={_id:'b'}, c={_id:'c',disabilitato:true};
test('presence uses exact ids, deduplicates and distinguishes unavailable from offline',()=>{
 const ids=onlineIdentityIds([{_id:'b'},{_id:'b'},null,{username:'a'},{_id:'c'}]);
 assert.equal(ids.size,2);
 assert.equal(identityPresence(a,true,ids),'offline');
 assert.equal(identityPresence(b,true,ids),'online');
 assert.equal(identityPresence(b,false,ids),'unknown');
 assert.equal(identityPresence(c,true,ids),'disabled');
});
test('online grouping preserves relative order and excludes disabled accounts',()=>{
 const rows=[a,c,b].map(user=>({user}));
 assert.deepEqual(groupOnlineFirst(rows,new Set(['b','c'])).map(r=>r.user._id),['b','a','c']);
 assert.deepEqual(rows.map(r=>r.user._id),['a','c','b']);
});
