const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,'apps/access-builder/src',f),'utf8');
test('membership toggle does not render individual graph nodes or change canvas bounds',()=>{
 const s=read('components/OrganizationCanvas.tsx');
 assert.doesNotMatch(s,/<MemberBranch|<UserMemberNode|showUsers\s*\?\s*690/);
 assert.doesNotMatch(s.slice(s.indexOf('const canvasSize'),s.indexOf('const updateConnectedEdgePaths')), /showUsers|membership/);
 assert.match(s,/members\.slice\(0, 3\)/);
 assert.match(s,/memberCount=\{memberships\.filter\(m => m\.groupId === group\._id\)\.length\}/);
});
test('cluster attaches below the card, opens members-only dock and preserves measured card footprint',()=>{
 const s=read('components/OrganizationCanvas.tsx'),css=read('graphFirst.css');
 assert.match(s,/onOpenGroupProperties\?\.\(group\._id, "members"\)/);
 assert.match(s,/onClick=\{onOpenMembers\}/);
 assert.doesNotMatch(css,/data-members-visible="true"\] \.ab-group-metrics/);
 assert.match(css,/ab-membership-cluster::before[^}]*dashed/);
 assert.match(css,/top: calc\(100% \+ 14px\)/);
 assert.match(s,/maxHeight \+ 48 \+ \(showUsers \? membershipFootprint : 0\)/);
 assert.match(s,/height: size.height \+ \(clusterVisible \? membershipFootprint : 0\)/);
 assert.match(read("App.tsx"),/membersOnly=\{groupInitialSection === "members"\}/);
 assert.match(css,/\.ab-membership-cluster \{ position: absolute;/);
 assert.match(read('App.tsx'),/label="Organizzazione"/);
});
test('organization auto layout transposes hierarchy without changing navigation',()=>{
 assert.match(read('components/OrganizationCanvas.tsx'),/x: point\.y, y: point\.x/);
 assert.doesNotMatch(read('components/NavigationResourcesCanvas.tsx'),/x: point\.y, y: point\.x/);
});
test('member transfer is reachable in inspector and uses existing draft action',()=>{
 const s=read('components/GroupInspectorPanel.tsx'),app=read('App.tsx');
 assert.match(s,/transferId === membership._id/);
 assert.match(s,/FDIconButton[^\n]*MdSwapHoriz/);
 assert.match(s,/!membershipsForUser.some/);
 assert.match(s,/onMoveMembership\(membership._id, moveTargets\[membership._id\]\)/);
 assert.match(s,/g._id !== group._id && g.status === "ACTIVE"/);
 assert.match(s,/onRemoveMembership\(membership._id\)/);
 assert.match(s,/onClick=\{onAddSelectedUser\}/);
 assert.match(app,/<GroupInspectorPanel[\s\S]*?onMoveMembership=\{state.moveMembershipToGroup\}/);
});
