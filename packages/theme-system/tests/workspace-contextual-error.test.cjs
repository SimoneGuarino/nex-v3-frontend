const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root, 'apps/access-builder/src', f), 'utf8');
test('only snapshot failure sets the workspace error; profile and preview use contextual feedback', () => {
    const hook = read('hooks/useAccessBuilderState.ts');
    assert.equal((hook.match(/setError\(String/g) || []).length, 1);
    assert.equal((hook.match(/enqueueSnackbar\(e\)/g) || []).length, 4);
    assert.match(hook, /setSelectedUserProfile\(null\);\s*setIsUserProfileLoading\(false\)/);
    assert.match(hook, /setPreview\(null\);\s*setIsPreviewLoading\(false\)/);
    assert.match(hook, /if \(isAuthInvalidationError\(e\)\) return/);
    assert.match(hook, /e.status === 404/);
});
test('user profile, preview and save never substitute fixture identities or success', () => {
    const api = read('api/accessBuilderApi.ts');
    const operations = api.slice(api.indexOf('export async function getEffectiveAccessPreview'), api.indexOf('export async function createAccessBuilderUser'));
    assert.doesNotMatch(operations, /withMockFallback|accessBuilderFixture/);
    assert.equal((operations.match(/profile\._id !== userId/g) || []).length, 2);
});
test('shared FD snackbar is dismissible and the historical App contract remains pinned', () => {
    const app = read('App.tsx');
    assert.match(app, /<FDSnackbar/);
    assert.match(app, /window.clearTimeout\(timer\)/);
    assert.match(app, /state.feedback.map/);
    require('./access-graph-chrome-contract.cjs').undoAccessGraphChrome('apps/access-builder/src/App.tsx', app);
});
