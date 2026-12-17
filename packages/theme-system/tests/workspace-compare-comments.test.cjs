const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../../../apps/nex-legacy/src");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const panel = read("layouts/compare/virtualziedTable/comments/CommentsPanel.tsx");
const actions = "layouts/compare/virtualziedTable/fetchData/actions/";
const caps = read("authz/caps.ts");
function loadAction(name, fn, fetch) {
    const source = read(actions+name).replace(/^import[^\n]*\n/m,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace("export function","function");
    return new Function("FetchData",source+"\nreturn "+fn+";")(fetch);
}
test("create adapter returns authenticated transport promise; no body token",async()=>{
    let args;
    const add=loadAction("addNote.js","AddNote",(...a)=>{args=a;return Promise.resolve({status:true});});
    assert.deepEqual(await add("temp",{_id:"product"},"note",null),{status:true});
    assert.deepEqual(args,["https://example.invalid/notes/create/note","POST",{_id:"product",tempId:"temp",text:"note"},null]);
});
test("delete adapter uses selected note identity, never UI index or username",async()=>{
    let args;
    const remove=loadAction("removeNote.js","RemoveNote",(...a)=>{args=a;return Promise.reject({status:403});});
    await assert.rejects(remove({_id:"note",tempId:"temp",username:"bob"},{_id:"product"},null),{status:403});
    assert.deepEqual(args,["https://example.invalid/notes/delete/note","POST",{_idProduct:"product",_idNote:"note",_idTemp:"temp"},null]);
});
test("panel uses effective capabilities and ownership, never legacy role",()=>{
    assert.match(caps,/COMPARATORE_COMMENTS_MODERATE: "legacy\.comparatore\.comments\.moderate"/);
    assert.match(panel,/hasCap\(CAPS\.COMPARATORE_COMMENTS_MODERATE\)/);
    assert.match(panel,/moderate \|\| \(me && c\.username === me\)/);
    assert.doesNotMatch(panel,/details\??\.ruolo|getRolesMappedByLabel/);
});
test("panel waits for success and discards stale token results before UI changes",()=>{
    assert.match(panel,/await AddNote[\s\S]*?getAuthToken\(\) !== token[\s\S]*?result\?\.status !== true[\s\S]*?setComments/);
    assert.match(panel,/await RemoveNote\(target, row, abortController\)[\s\S]*?getAuthToken\(\) !== token[\s\S]*?result\?\.status !== true[\s\S]*?setComments/);
});

test("comment action portal is exempt only from its parent click-away", () => {
    const table = read("layouts/compare/virtualziedTable/index.tsx");
    assert.match(panel, /<ContextMenu\s+openFor=\{Boolean\(moreSettings\)\}\s+className="nex-compare-comment-actions-portal"/);
    assert.match(table, /openFor=\{commentsOpen\}\s+ignoreOutsideClickSelectors=\{\['\[data-fd-select-portal="true"\]', "\.nex-compare-comment-actions-portal"\]\}/);
    assert.match(table, /onClose=\{\(\) => handleCloseMenu\(\)\}/);
});
test("delete selection is bound to the exact note, not a mutable sorted index", () => {
    assert.match(panel, /useState<CommentEntry \| null>\(null\)/);
    assert.match(panel, /onClick=\{\(\) => setMoreSettings\(c\)\}/);
    assert.match(panel, /onClick=\{\(\) => onRemove\(moreSettings\)\}/);
    assert.match(panel, /if \(!target \|\| !token \|\| !canDelete\(target\)/);
    assert.doesNotMatch(panel, /sorted\[moreSettings\]/);
});

test("search rows without an authorized thread show unavailable, not an empty editable thread", () => {
    assert.match(panel, /const canPost = row\?\.commentAccess !== false && hasView/);
    assert.match(panel, /if \(row\?\.commentAccess === false\) \{[\s\S]*?Commenti non disponibili per questo prodotto/);
    assert.match(panel, /const moderate = !ownMode && hasCap\(CAPS\.COMPARATORE_COMMENTS_MODERATE\)/);
});

test("search result containing shared comments cannot update state after token rotation", () => {
    const search = read("layouts/compare/filter/Search/hintbox/fetchData/sendData.ts");
    assert.match(search, /const token = getAuthToken\(\)/);
    assert.match(search, /await FetchData[\s\S]*?if \(getAuthToken\(\) !== token\) return;[\s\S]*?setSearchDataContext\(\(oldValues\) => \{\s*if \(getAuthToken\(\) !== token\) return oldValues/);
});
