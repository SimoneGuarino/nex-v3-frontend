const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

// Run the actual TS store in isolated module copies without React/MUI or a browser.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nex-theme-store-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
function loadCopy(name) {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir);
    for (const file of ['tokens', 'themeStore']) {
        const source = fs.readFileSync(path.join(__dirname, '../src', `${file}.ts`), 'utf8');
        const result = ts.transpileModule(source, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
            reportDiagnostics: true,
        });
        assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
        fs.writeFileSync(path.join(dir, `${file}.js`), result.outputText);
    }
    return require(path.join(dir, 'themeStore.js'));
}
const A = loadCopy('a');
const B = loadCopy('b');
const KEY = 'nex.theme.preferences';
function fixture(raw = null, denied = false) {
    let value = raw, writes = 0, rootWrites = 0;
    const events = new Set(), classes = new Set(), vars = new Map();
    const storage = {
        getItem(key) { assert.equal(key, KEY); return value; },
        setItem(key, next) { assert.equal(key, KEY); writes++; value = next; },
    };
    const doc = {
        defaultView: {
            get localStorage() { if (denied) throw Error('denied'); return storage; },
            addEventListener(type, cb) { assert.equal(type, 'storage'); events.add(cb); },
        },
        documentElement: {
            dataset: {},
            classList: { toggle(key, active) { rootWrites++; active ? classes.add(key) : classes.delete(key); } },
            style: { setProperty(key, v) { vars.set(key, v); } },
        },
    };
    return { doc, storage, classes, vars, events,
        writes: () => writes, rootWrites: () => rootWrites,
        remote(next, key = KEY, area = storage, eventValue = next) {
            value = next;
            for (const cb of events) cb({ key, storageArea: area, newValue: eventValue });
        },
    };
}
const stored = (mode, accent = 'blue') => JSON.stringify({ mode, accent });

test('separate module copies share one document authority and one storage listener', () => {
    const f = fixture(stored('dark', 'violet'));
    const a = A.getDocumentThemeStore(f.doc), b = B.getDocumentThemeStore(f.doc);
    assert.equal(a, b);
    assert.notEqual(a, A.getDocumentThemeStore(fixture().doc));
    a.activate(); b.activate();
    assert.equal(f.events.size, 1);
    assert.equal(f.rootWrites(), 1);
    assert.equal(f.writes(), 0);
    assert.deepEqual(a.getSnapshot(), { mode: 'dark', accent: 'violet' });
    assert.equal(f.doc.documentElement.dataset.themeMode, 'dark');
    assert.equal(f.doc.documentElement.dataset.themeAccent, 'violet');
    assert.equal(f.doc.documentElement.style.colorScheme, 'dark');
    assert.ok(f.classes.has('dark'));
    assert.equal(f.vars.size, 52);
    for (const k of ["rating-b", "rating-b-soft", "rating-d", "rating-d-soft"]) assert.ok(f.vars.has("--nex-color-"+k));
});
test('updates are atomic, immutable, stable and notify both roots once', () => {
    const f = fixture(); const a = A.getDocumentThemeStore(f.doc), b = B.getDocumentThemeStore(f.doc);
    let n = 0, m = 0;
    const unA = a.subscribe(() => n++), unB = b.subscribe(() => m++);
    const first = a.getSnapshot();
    a.update(() => ({ mode: 'dark', accent: 'emerald' }));
    const next = b.getSnapshot();
    assert.notEqual(first, next); assert.ok(Object.isFrozen(next));
    assert.equal(n, 1); assert.equal(m, 1); assert.equal(f.writes(), 1);
    assert.equal(f.vars.get('--nex-color-accent'), '#78D9AC');
    a.update(() => ({ mode: 'dark' }));
    assert.equal(a.getSnapshot(), next); assert.equal(f.writes(), 1); assert.equal(n, 1);
    unA(); unB();
});
test('unmount/remount does not reset root or rewrite storage', () => {
    const f = fixture(); const a = A.getDocumentThemeStore(f.doc);
    let called = 0; const off = a.subscribe(() => called++);
    a.update(() => ({ mode: 'dark' })); off();
    a.update(() => ({ accent: 'violet' })); assert.equal(called, 1);
    const writes = f.writes(), rootWrites = f.rootWrites();
    const b = B.getDocumentThemeStore(f.doc), stop = b.subscribe(() => {});
    assert.deepEqual(b.getSnapshot(), { mode: 'dark', accent: 'violet' });
    assert.equal(f.rootWrites(), rootWrites); assert.equal(f.writes(), writes); assert.equal(f.events.size, 1); stop();
});
test('sequential functional toggles read current shared snapshot', () => {
    const f = fixture(); const a = A.getDocumentThemeStore(f.doc), b = B.getDocumentThemeStore(f.doc);
    const toggle = p => ({ mode: p.mode === 'dark' ? 'light' : 'dark' });
    a.update(toggle); b.update(toggle);
    assert.equal(a.getSnapshot().mode, 'light'); assert.equal(f.writes(), 2); assert.ok(!f.classes.has('dark'));
});
test('remote events use latest localStorage value and never echo persistence', () => {
    const f = fixture(); const a = A.getDocumentThemeStore(f.doc); let notifications = 0;
    a.subscribe(() => notifications++);
    f.remote(stored('dark', 'emerald'), KEY, f.storage, stored('light'));
    assert.equal(a.getSnapshot().mode, 'dark'); assert.equal(notifications, 1); assert.equal(f.writes(), 0);
    f.remote(stored('light'), 'other'); assert.equal(a.getSnapshot().mode, 'dark');
    f.remote(stored('light'), KEY, {}); assert.equal(a.getSnapshot().mode, 'dark');
    f.remote(null, null); assert.deepEqual(a.getSnapshot(), { mode: 'light', accent: 'core' });
    assert.equal(notifications, 2); assert.equal(f.writes(), 0);
});
test('key removal resets defaults without rewriting storage', () => {
    const f = fixture(stored('dark', 'violet')); const a = A.getDocumentThemeStore(f.doc); a.activate();
    f.remote(null); assert.deepEqual(a.getSnapshot(), { mode: 'light', accent: 'core' }); assert.equal(f.writes(), 0);
});
test('malformed or unsupported stored values fall back safely', () => {
    for (const raw of ['{', 'null', '[]', '42', '{"mode":"system","accent":"red"}']) {
        const f = fixture(raw); const a = A.getDocumentThemeStore(f.doc); a.activate();
        assert.deepEqual(a.getSnapshot(), { mode: 'light', accent: 'core' }); assert.equal(f.writes(), 0);
    }
    const f = fixture('{"mode":"dark","accent":"red","other":true}');
    assert.deepEqual(A.getDocumentThemeStore(f.doc).getSnapshot(), { mode: 'dark', accent: 'core' });
});
test('invalid local updates preserve the valid current preference', () => {
    const f = fixture(stored('dark', 'violet')); const a = A.getDocumentThemeStore(f.doc);
    a.update(() => ({ mode: 'unknown', accent: 'invalid' }));
    assert.deepEqual(a.getSnapshot(), { mode: 'dark', accent: 'violet' }); assert.equal(f.writes(), 0);
});
test('blocked storage does not prevent live synchronization', () => {
    const f = fixture(null, true); const a = A.getDocumentThemeStore(f.doc), b = B.getDocumentThemeStore(f.doc);
    let notifications = 0; b.subscribe(() => notifications++);
    a.update(() => ({ mode: 'dark' })); assert.equal(b.getSnapshot().mode, 'dark'); assert.equal(notifications, 1);
    assert.ok(f.classes.has('dark'));
});
test('quota failure preserves live state and notifies subscribers', () => {
    const f = fixture(); f.storage.setItem = () => { throw Error('quota'); };
    const a = A.getDocumentThemeStore(f.doc); let n = 0; a.subscribe(() => n++);
    a.update(() => ({ mode: 'dark' })); assert.equal(a.getSnapshot().mode, 'dark'); assert.equal(n, 1);
});
test('activation reconciles a storage change between render and commit', () => {
    const f = fixture(); const a = A.getDocumentThemeStore(f.doc); assert.equal(a.getSnapshot().mode, 'light');
    f.remote(stored('dark')); a.activate(); assert.equal(a.getSnapshot().mode, 'dark'); assert.equal(f.rootWrites(), 1);
});
test('server fallback never retains mutable cross-request preferences', () => {
    const a = A.getDocumentThemeStore(); const first = a.getSnapshot(); a.update(() => ({ mode: 'dark' }));
    assert.equal(a.getSnapshot(), first); assert.equal(first.mode, 'light'); assert.ok(Object.isFrozen(first));
});
test('all four persisted accents survive activation and a mode change', () => {
    for (const accent of ['core', 'blue', 'violet', 'emerald']) {
        const f = fixture(stored('light', accent));
        const a = A.getDocumentThemeStore(f.doc); a.activate();
        assert.equal(a.getSnapshot().accent, accent);
        assert.equal(f.writes(), 0);
        a.update(() => ({ mode: 'dark' }));
        assert.deepEqual(a.getSnapshot(), { mode: 'dark', accent });
        assert.equal(f.doc.documentElement.dataset.themeAccent, accent);
        assert.equal(f.writes(), 1);
    }
});
test('core preference synchronizes between module copies and from storage events', () => {
    const f = fixture(stored('light', 'blue'));
    const a = A.getDocumentThemeStore(f.doc), b = B.getDocumentThemeStore(f.doc);
    a.activate(); b.update(() => ({ accent: 'core' }));
    assert.equal(a.getSnapshot().accent, 'core');
    assert.equal(f.vars.get('--nex-color-accent'), '#087C75');
    f.remote(stored('dark', 'core'));
    assert.equal(f.vars.get('--nex-color-accent'), '#57D6CD');
    assert.equal(b.getSnapshot().mode, 'dark');
    assert.equal(f.writes(), 1);
});
