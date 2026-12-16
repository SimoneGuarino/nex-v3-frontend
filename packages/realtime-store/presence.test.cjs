const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
const {getRealtimeSnapshot,realtimeStoreActions:a}=require('./src/store.ts');
test('empty authoritative list differs from unavailable presence',()=>{assert.equal(getRealtimeSnapshot().presenceAvailable,false);a.setConnection('admin',true);assert.equal(getRealtimeSnapshot().presenceAvailable,false);a.setUsersOnline([]);assert.equal(getRealtimeSnapshot().presenceAvailable,true);a.setConnection('admin',false);assert.equal(getRealtimeSnapshot().presenceAvailable,false);a.setConnection('admin',true);assert.equal(getRealtimeSnapshot().presenceAvailable,false);a.setUsersOnline([{_id:'a'}]);assert.equal(getRealtimeSnapshot().presenceAvailable,true);a.setPresenceUnavailable();assert.equal(getRealtimeSnapshot().presenceAvailable,false);});
