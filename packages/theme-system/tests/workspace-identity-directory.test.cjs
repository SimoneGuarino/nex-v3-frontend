const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const base=path.join(root,'apps/access-builder/src');
const {identityDirectoryRows,identityGraphLayout}=require(path.join(base,'engine/identityDirectory.ts'));
const read=f=>fs.readFileSync(path.join(base,f),'utf8').replace(/\r\n/g,'\n');
const users=[{_id:'u1',nome:'Éva',cognome:'Rossi',username:'eva@example.test',ruolo:2},{_id:'u2',nome:'Luigi',cognome:'Bianchi',username:'luigi@example.test',ruolo:1,disabilitato:true},{_id:'u3',nome:'Sara',cognome:'Verdi',username:'sara@example.test',ruolo:1,multiRuolo:[2]}];
const groups=[{_id:'g1',name:'Vendite'},{_id:'g2',name:'Admin'}],roles=[{id:1,name:'Base'},{id:2,name:'Direzione'}];
const memberships=[{userId:'u1',groupId:'g1'},{userId:'u1',groupId:'g1'},{userId:'u3',groupId:'g2'},{userId:'u2',groupId:'missing'}];
const filters={search:'',status:'all',group:'all',role:'all',sort:'asc'};
const rows=(changes={},m=memberships)=>identityDirectoryRows(users,groups,m,roles,{...filters,...changes});
test('global identity search is accent-insensitive and supports reversed names and username',()=>{
 assert.deepEqual(rows({search:'rossi eva'}).map(r=>r.user._id),['u1']);
 assert.deepEqual(rows({search:'luigi@EXAMPLE'}).map(r=>r.user._id),['u2']);
 assert.deepEqual(rows({search:'not found'}),[]);
});
test('direct membership filters reflect draft, ignore dangling groups and deduplicate direct memberships',()=>{
 assert.deepEqual(rows({group:'none'}).map(r=>r.user._id),['u2']);
 assert.deepEqual(rows({group:'g1'}).map(r=>r.groups.length),[1]);
 assert.deepEqual(rows({group:'g1'},[{userId:'u2',groupId:'g1'}]).map(r=>r.user._id),['u2']);
});
test('status, primary/multiple qualifications and stable sort compose',()=>{
 assert.deepEqual(rows({status:'active',role:'2'}).map(r=>r.user._id),['u1','u3']);
 assert.deepEqual(rows({status:'disabled'}).map(r=>r.user._id),['u2']);
 assert.deepEqual(rows({sort:'desc'}).map(r=>r.user._id),['u3','u1','u2']);
});
test('global directory uses live bounded cursor pages and never substitutes fixtures',()=>{
 const api=read('api/accessBuilderApi.ts');
 const fn=api.slice(api.indexOf('export async function getIdentityDirectory'),api.indexOf('export async function getAccessBuilderUserProfile'));
 assert.match(fn,/while \(after !== null\)/);
 assert.match(fn,/requestJson\(accessUrl/);
 assert.match(fn,/page.nextCursor !== previous/);
 assert.doesNotMatch(fn,/withMockFallback|accessBuilderFixture/);
 const view=read('components/IdentityDirectory.tsx');
 assert.match(view,/getIdentityDirectory\(snapshot.tenant, controller.signal\)/);
 assert.match(view,/controller.abort\(\)/);
 assert.match(view,/onError\(error\)/);
 assert.match(view,/allRows.map\(/);
 assert.doesNotMatch(view,/rows.slice\(currentPage/);
});
test('directory reuses shared profile/create workflow, clears group context and registers live selected id for draft preview',()=>{
 const app=read('App.tsx'),hook=read('hooks/useAccessBuilderState.ts'),profile=read('components/EffectiveAccessPreviewPanel.tsx');
 assert.match(app,/label="Utenti"/);
 assert.match(app,/state.registerDirectoryUser\(user\); openUserProfile\(user._id\)/);
 assert.match(app,/if \(workspaceMode === "users"\) state.setSelectedGroupId\(null\)/);
 assert.match(app,/identityLocked=\{workspaceMode === "users"\}/);
 assert.match(app,/directGroups=\{identityDirectGroups\(state.snapshot, state.selectedUserId\)\}/);
 assert.doesNotMatch(app,/Gruppi diretti \(draft corrente\)|ab-directory-groups/);
 assert.match(app,/selectedGroupName=\{workspaceMode === "users" \? null/);
 assert.match(hook,/\[\.\.\.current.users, user\]/);
 assert.match(profile,/!identityLocked && <FDSelect/);
 assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "users"\) && createUserOpen/);
 assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "navigation"\) \? \(\s*<CanvasActionToolbar/);
 const {undoAccessGraphChrome}=require('./access-graph-chrome-contract.cjs');
 assert.throws(()=>undoAccessGraphChrome('apps/access-builder/src/App.tsx',app+'// unrelated'));
 assert.ok(undoAccessGraphChrome('apps/access-builder/src/App.tsx',app).length);
});

test('150 identities have unique non-overlapping stable world rectangles',()=>{
 const input=Array.from({length:150},(_,i)=>({_id:String(i)}));
 const nodes=identityGraphLayout(input);
 assert.equal(nodes.length,150);
 assert.deepEqual(nodes,identityGraphLayout(input));
 for(const a of nodes) for(const b of nodes) if(a!==b) assert.ok(a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y);
});

test('identity canvas shares graph grid and uses compact independent search and filter controls',()=>{
 const view=read('components/IdentityDirectory.tsx'),css=read('graphFirst.css');
 assert.match(view,/ab-identity-viewport nex-access-canvas/);
 assert.match(view,/searchOpen && <div className="ab-identity-search"/);
 assert.match(view,/filtersOpen && <div className="ab-identity-filter-panel/);
 assert.match(view,/querySelector\("input"\)\?\.focus/);
 assert.match(css,/\.ab-identity-directory \{ position: absolute; inset: 0;/);
 assert.match(css,/\.ab-identity-viewport \{[^}]*background-size: 24px 24px/);
 assert.doesNotMatch(view,/ab-directory-filters|ab-directory-heading/);
});
