const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const prefix='apps/access-builder/src/';
const read=f=>fs.readFileSync(path.join(root,prefix,f),'utf8').replace(/\r\n/g,'\n');
const app=read('App.tsx'), css=read('graphFirst.css'), org=read('components/OrganizationCanvas.tsx'), tree=read('components/GroupTreePanel.tsx');
function extract(name,source){const ast=ts.createSourceFile('source.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const decl=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);assert.ok(decl,name);return decl.getText(ast);}
const exportsTree={};vm.runInNewContext(ts.transpileModule(extract('groupExplorerRows',tree),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:exportsTree});
const rows=exportsTree.groupExplorerRows;
const g=id=>({_id:id,name:id,key:id,kind:'TEAM'}), edge=(p,c)=>({parentGroupId:p,childGroupId:c});
const plain=x=>JSON.parse(JSON.stringify(x));
test('Access Explorer retains roots, descendant paths, multi-parent groups, collapse and unique search matches',()=>{
    const groups=['A','B','C','D'].map(g),edges=[edge('A','C'),edge('B','C'),edge('C','D'),edge('C','D')];
    const result=rows(groups,edges,new Set(),'');
    assert.deepEqual(plain(result.map(r=>[r.group._id,r.depth])),[['A',0],['C',1],['D',2],['B',0],['C',1],['D',2]]);
    assert.equal(new Set(result.map(r=>r.path)).size,result.length);
    assert.deepEqual(plain(rows(groups,edges,new Set([JSON.stringify(['A'])]),'').map(r=>r.group._id)),['A','B','C','D']);
    assert.deepEqual(plain(rows(groups,edges,new Set(),'D').map(r=>r.group._id)),['D']);
});
test('Access Explorer does not loop on malformed cycles or hide disconnected and dangling groups',()=>{
    const groups=['A','B','C','D'].map(g),edges=[edge('A','B'),edge('B','A'),edge('missing','C'),edge('C','missing')];
    const result=rows(groups,edges,new Set(),'');
    assert.deepEqual(plain(result.map(r=>r.group._id)).sort(),['A','B','C','D']);
    assert.equal(result.find(r=>r.group._id==='B').hasChildren,false);
});
test('Access Explorer uses the shared dock, FD controls and original selection and draft creation callbacks',()=>{
    assert.match(app,/workspaceMode === "access" && accessExplorerOpen \? \(\s*<GraphOverlay title="Esplora risorse" side="left"/);
    assert.match(app,/onSelectGroup=\{state.setSelectedGroupId\}/);assert.match(app,/onCreateGroup=\{state.createGroup\}/);
    assert.doesNotMatch(app,/label="Gruppi"|title: "Struttura gruppi"/);
    for(const pattern of [/className="ab-resource-explorer"/,/className="ab-resource-tree"/,/className="ab-tree-resource"/,/<FDInput aria-label="Cerca gruppo" variant="filled"/,/onSelectGroup\(group._id\)/,/onCreateGroup\(trimmed, kind, createUnderSelected \? selectedGroup\?._id \?\? null : null\)/])assert.match(tree,pattern);
    assert.match(css,/\.ab-graph-overlay-left\s*\{\s*inset: 0 auto 0 0;/);
});
test('Access nodes keep geometry and selection, membership, link and layout handlers; contextual mode guidance is unscaled',()=>{
    assert.doesNotMatch(org,/Builder canvas|Organigramma permessi/);
    for(const pattern of [/w-\[270px\]/,/ab-access-node-surface/,/selected && "nex-access-selected"/,/connectSource && "nex-access-connect"/,/multiSelected && "nex-access-multi"/,/userDropTarget && "nex-access-drop"/,/onPointerDown\(event, group\)/,/onClick=\{onOpenMembers\}/,/onCreateEdge\(/,/onDeleteEdge\(/,/onLayoutPositionsChange\?\./,/role="status" className="ab-access-mode-hint"/])assert.match(org,pattern);
    assert.doesNotMatch(org,/<UserMemberNode|<MemberBranch/);
    assert.match(read('components/GroupInspectorPanel.tsx'),/onMoveMembership\(membership._id, moveTargets\[membership._id\]\)/);
    assert.match(app,/className="ab-chrome-surface ab-access-tools"/);
    assert.match(css,/\.ab-workspace \.ab-access-node-surface\s*\{[^}]*border: 0;/);
    for(const [f,s] of [['App.tsx',app],['OrganizationCanvas.tsx',org],['GroupTreePanel.tsx',tree]])assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
});
test('Access graph exact inverse chains into the previous hash-pinned Graph Chrome contract',()=>{
    const {undoAccessGraphChrome,contract}=require('./access-graph-chrome-contract.cjs');
    const f=prefix+'App.tsx';assert.equal(contract.before,require('./graph-chrome-contract.cjs').contract.after);
    assert.equal(undoAccessGraphChrome(f,app.replace(/\n/g,'\r\n')),undoAccessGraphChrome(f,app));
    assert.throws(()=>undoAccessGraphChrome(f,app+'// unrelated'));
});

test('Access group properties uses the right dock, contextual selection and unified permission controls',()=>{
    const inspector=read('components/GroupInspectorPanel.tsx'), library=read('components/ResourceLibraryPanel.tsx');
    assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "users"\) && groupPropertiesOpen && !!state.selectedGroup \? \(\s*<GraphOverlay title=\{groupInitialSection === "members" \? "Membri del gruppo" : "Proprietà risorsa"\} side="right"/);
    assert.doesNotMatch(app,/label="Proprietà risorsa"|label="Inspector"|label="Risorse"|<ResourceLibraryPanel/);
    assert.match(app,/onOpenGroupProperties=\{openGroupProperties\}/);assert.match(app,/onSelectGroup=\{id => \{ openGroupProperties\(id\); sendGraphCommand\("focus", id\); \}\}/);
    assert.match(org,/if \(mode === "move"\) onOpenGroupProperties\?\.\(groupId\)/);
    for(const p of [/onAddSelectedUser=\{state.addSelectedUserToSelectedGroup\}/,/onRemoveMembership=\{state.removeMembership\}/,/onRemoveGrant=\{state.removeGrant\}/,/onGrantChange=\{state.setResourceGrantForSelectedGroup\}/])assert.match(app,p);
    for(const p of [/onSelectUser\(value\)/,/onClick=\{onAddSelectedUser\}/,/onRemoveMembership\(membership._id\)/,/<ResourceLibraryPanel resources=\{resources\} directGrants=\{grants\}/])assert.match(inspector,p);
    for(const p of [/onRemoveGrant\(grant._id\)/,/grant.context.actorRoles.join/,/onGrantChange\(row.permission, option.effect\)/,/disabled=\{busy \|\| conditional \|\| pending \|\| state === option.target\}/])assert.match(library,p);
    for(const [f,s] of [['GroupInspectorPanel.tsx',inspector],['ResourceLibraryPanel.tsx',library]])assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
    assert.match(css,/\.ab-graph-overlay-right\s*\{[^}]*inset: 0 0 0 auto;[^}]*width: var\(--ab-inspector-width\)/);
    assert.match(css,/\.ab-graph-overlay-right \.ab-graph-overlay-body\s*\{[^}]*overflow-y: auto/);
    assert.match(css,/\.ab-access-workspace\.ab-group-inspector-open \.ab-topbar-region\s*\{[^}]*right: calc\(var\(--ab-inspector-width\) \+ 12px\)/);
});


test('User profile opens only from a move-mode click, keeping connect and unlink semantics',()=>{
    const match=org.match(/const handleUserClick = \(member: CanvasMember\) => \{[\s\S]*?\n    \};/);
    assert.ok(match);
    for(const mode of ['move','connect','delete-link','multi-select']) for(const suppressed of [true,false]){
        const calls=[];
        const context={mode,suppressClickRef:{current:suppressed},onSelectUser:id=>calls.push(['selectUser',id]),onSelectGroup:id=>calls.push(['selectGroup',id]),onOpenUserProfile:(id,g)=>calls.push(['open',id,g]),onRemoveMembership:id=>calls.push(['remove',id]),setLinkSourceId:id=>calls.push(['link',id]),setUserLinkSource:v=>calls.push(['userLink',v.membershipId]),member:{user:{_id:'u'},membership:{_id:'m',groupId:'g'}}};
        vm.runInNewContext(ts.transpileModule(match[0]+'\nhandleUserClick(member);',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText,context);
        assert.deepEqual(calls,suppressed?[]:[['selectUser','u'],['selectGroup','g'],...(mode==='move'?[['open','u','g']]:mode==='connect'?[['link',null],['userLink','m']]:mode==='delete-link'?[['remove','m']]:[])]);
    }
    const drag=org.match(/const startUserDrag = [\s\S]*?\n    \};/)[0];assert.doesNotMatch(drag,/onOpenUserProfile/);
});
test('User properties share the right dock and member rows open profiles without changing memberships',()=>{
    const group=read('components/GroupInspectorPanel.tsx'), profile=read('components/EffectiveAccessPreviewPanel.tsx');
    assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "users"\) && activePanel === "preview" \? \(\s*<GraphOverlay title=\{workspaceMode === "users" \? "Profilo utente" : "Proprietà risorsa"\} side="right"/);
    assert.match(app,/onOpenUserProfile=\{openUserProfile\}/);
    assert.match(app,/onOpenUserProfile=\{id => openUserProfile\(id, state.selectedGroupId\)\}/);
    assert.doesNotMatch(app,/onBackToGroup|returnToGroupId|label="Preview"/);
    assert.match(group,/onClick=\{\(\) => onOpenUserProfile\(membership.userId\)\}/);
    assert.match(group,/onRemoveMembership\(membership._id\)/);
    assert.match(group,/onSelectUser\(value\)/);
    assert.match(app,/selectedUserProfile\?._id === state.selectedUserId \? state.selectedUserProfile : null/);
    assert.match(app,/state.preview.userId === state.selectedUserId && state.preview.actorRole === state.selectedActorRole/);
    assert.match(profile,/const canSave = selectedUserProfile\?._id === selectedUserId && !!selectedUserProfile/);
    assert.match(profile,/onSaveUserProfile\(patchFromForm\(form\)\)/);
    assert.doesNotMatch(profile,/onCreateUser|isCreatingUser|Torna al gruppo/);assert.match(profile,/onAddToSelectedGroup/);
    assert.match(profile,/>Profilo<\/FDButton>/);assert.match(profile,/>Accessi effettivi<\/FDButton>/);
    assert.match(profile,/Simulazione locale con le modifiche in draft/);
    assert.match(profile,/onChange=\{onChange\}\s+ariaLabel=\{label\}/);
    assert.equal(ts.createSourceFile('EffectiveAccessPreviewPanel.tsx',profile,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0);
});
test('Explorer is an independent absolute trigger, never a flex child of the moving topbar',()=>{
    assert.ok(app.indexOf('className="ab-explorer-trigger ab-chrome-surface"')<app.indexOf('<div className="ab-topbar-region">'));
    assert.match(css,/\.ab-workspace > \.ab-explorer-trigger \{ position: absolute; left: 12px; top: 12px;/);
    assert.doesNotMatch(css,/\.ab-explorer-trigger\s*\{[^}]*position: static/);
});


test('User directory and independent creation dialog remain reachable without Preview toolbar',()=>{
    const create=read('components/CreateUserDialog.tsx'), profile=read('components/EffectiveAccessPreviewPanel.tsx');
    assert.match(app,/label="Nuovo utente" title="Crea un nuovo utente" onClick=\{onCreateUser\}/);
    assert.match(app,/onCreateUser=\{openCreateUser\}/);
    assert.match(app,/onOpenUserProfile=\{id => openUserProfile\(id\)\}/);
    assert.match(app,/onCreate=\{state.createUser\}/);
    assert.match(app,/onCreated=\{profile => \{ setCreateUserOpen\(false\); setDirectoryVersion\(value => value \+ 1\); openUserProfile\(profile._id\); \}\}/);
    assert.match(tree,/directory === "users"/);assert.match(tree,/onOpenUserProfile\(user._id\)/);assert.match(tree,/onClick=\{onCreateUser\}>Nuovo utente/);
    assert.match(create,/<FDDialog open onClose=\{close\} title="Crea utente"/);
    assert.doesNotMatch(create,/UserProfileForm|EffectiveAccessPreviewPanel|UserHero/);
    assert.doesNotMatch(profile,/CreateUserDialog|password|onCreateUser|Torna al gruppo/);
    assert.match(create,/if \(submitting.current \|\| !valid \|\| step !== 2\) return/);
    assert.match(create,/const profile = await onCreate\(createPayloadFromForm\(form\)\)/);
    assert.match(create,/onCreated\(profile\)/);assert.match(create,/catch \(reason\)/);
    for(const [f,s] of [['CreateUserDialog.tsx',create],['userForm.ts',read('model/userForm.ts')]])assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,f);
});
test('Creation form validation, payload mapping and isolated default state retain all existing fields',()=>{
    const exports={}; const source=read('model/userForm.ts');
    vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports});
    const {newUserForm,canCreateAccount,createPayloadFromForm,patchFromForm}=exports;
    const roles=[{id:3,name:'Buyer'},{id:4,name:'Other'}];
    const a=newUserForm(3,roles), b=newUserForm(3,roles); assert.equal(a.password,''); assert.equal(a.ruolo,3); assert.notEqual(a.multiRuolo,b.multiRuolo);
    assert.equal(newUserForm(999,roles).ruolo,-1);assert.equal(canCreateAccount(a,roles),false);
    const input={...a,nome:' Nome ',cognome:' Cognome ',username:' USER@EXAMPLE.TEST ',password:'test-password',agente:' A ',ulterioriAgente:'B, C',sede:'HQ',biografia:'bio',avatar:'avatar',cover:'cover',cellulare:'123',isMEPA:true,disabilitato:true};
    assert.equal(canCreateAccount(input,roles),true);assert.equal(canCreateAccount({...input,ruolo:999},roles),false);assert.equal(canCreateAccount({...input,password:'short'},roles),false);
    const payload=createPayloadFromForm(input);assert.equal(payload.password,input.password);assert.equal(payload.username,'user@example.test');assert.equal(payload.nome,'Nome');assert.equal(payload.cognome,'Cognome');assert.equal(payload.codici.agente,'A');assert.deepEqual(plain(payload.codici.ulterioriAgente),['B','C']);assert.equal(payload.details.sede,'HQ');assert.equal(payload.details.recapiti.cellulare,'123');assert.equal(payload.details.immagini.avatar,'avatar');assert.equal(payload.details.immagini.cover,'cover');assert.equal(payload.details.biografia,'bio');assert.equal(payload.isMEPA,true);assert.equal(payload.disabilitato,true);assert.equal('password' in patchFromForm(input),false);
});
test('Creation never returns fixture users, errors preserve the dialog, conflict is still surfaced',async()=>{
    const api=read('api/accessBuilderApi.ts'), hook=read('hooks/useAccessBuilderState.ts');
    const source=extract('createAccessBuilderUser',api);assert.doesNotMatch(source,/withMockFallback|buildFixtureUserProfile/);
    let returned={_id:'real-id',username:'new@example.test'}, failure=null;const calls=[];const exports={};
    const context={exports,accessUrl:p=>p,requestJson:async(url,init)=>{calls.push([url,init]);if(failure)throw failure;return returned;},normalizeConflictError:e=>{throw e;}};
    vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,context);
    const create=exports.createAccessBuilderUser, payload={username:'new@example.test'};
    assert.equal(await create(payload,'tenant','rev'),returned);assert.equal(JSON.parse(calls[0][1].body).baseRevision,'rev');
    returned={_id:'draft:user:1',username:payload.username};await assert.rejects(create(payload),/Creazione non confermata/);
    returned={_id:'real-id',username:'other'};await assert.rejects(create(payload),/Creazione non confermata/);
    failure=new Error('request failed');await assert.rejects(create(payload),/request failed/);
    const createHook=hook.slice(hook.indexOf('const createUser ='),hook.indexOf('const refreshSelectedUserProfile'));
    assert.match(createHook,/setPublishConflict\(e.conflict\)/);assert.doesNotMatch(createHook,/setError\(/);assert.match(createHook,/throw e/);
});
