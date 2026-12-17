const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../../..");
const read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const shell = "apps/shell/src/shell/ShellLayout.tsx";
const hook = "apps/access-builder/src/hooks/useAccessBuilderState.ts";
const navigation = "packages/shared-platform/src/navigation.ts";
const { undoAccessBuilderReturn, contract } = require("./access-builder-return-contract.cjs");

// Execute the actual platform navigation module with a browser history/event double.
// The snapshot has no installed dependencies; native Node TS stripping is the fallback.
function fixture(initial = "/access-builder") {
    const events = [], prompts = [];
    let answer = false;
    const window = new EventTarget();
    window.location = new URL("https://nex.invalid" + initial);
    window.history = {
        pushState(_state, _title, url) {
            events.push(["push", url]);
            window.location = new URL(url, window.location);
        },
        replaceState() { throw new Error("Return must keep browser history"); },
    };
    window.confirm = text => { prompts.push(["confirm", text]); return answer; };
    window.alert = text => prompts.push(["alert", text]);
    window.addEventListener("popstate", () => events.push(["popstate"]));
    const exports = {};
    let ts;
    try { ts = require("typescript"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
    const source = read(navigation);
    let code;
    if (ts) {
        const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
        assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
        code = result.outputText;
    } else {
        const stripped = require("node:module").stripTypeScriptTypes(source, { mode: "strip" });
        code = stripped.replace(/^\s*import[^\n]+from "\.\/loading";/m, 'const { notifyShellLoadingStart } = require("./loading");')
            .replace(/\bexport\s+(?=(const|function)\b)/g, "");
        code += "\nObject.assign(exports, { requestReturnToNex, registerAccessBuilderReturnGuard, navigateToApp });";
    }
    vm.runInNewContext(code, {
        exports, window, Event, URL, PopStateEvent: Event,
        require: name => { assert.equal(name, "./loading"); return { notifyShellLoadingStart: payload => events.push(["start", payload.app]) }; },
    });
    return { ...exports, window, events, prompts, approve: () => { answer = true; } };
}
test("clean return uses canonical /legacy, Light Passage event, pushState and popstate exactly once", () => {
    const f = fixture();
    f.registerAccessBuilderReturnGuard(0, false);
    f.requestReturnToNex();
    assert.deepEqual(f.events, [["start", "legacy"], ["push", "/legacy"], ["popstate"]]);
    assert.deepEqual(f.prompts, []);
    assert.equal(f.window.location.pathname, "/legacy");
    f.requestReturnToNex();
    assert.equal(f.events.length, 3);
});
test("dirty draft cancellation preserves the current route without emitting loading or history", () => {
    const f = fixture("/access-builder");
    f.registerAccessBuilderReturnGuard(3, false);
    f.requestReturnToNex();
    assert.equal(f.prompts.length, 1);
    assert.equal(f.prompts[0][0], "confirm");
    assert.equal(f.window.location.pathname, "/access-builder");
    assert.deepEqual(f.events, []);
    f.approve();
    f.requestReturnToNex();
    assert.equal(f.window.location.pathname, "/legacy");
    assert.equal(f.events.length, 3);
});
test("publishing or profile save blocks return even with an empty draft", () => {
    const f = fixture();
    const off = f.registerAccessBuilderReturnGuard(0, true);
    f.requestReturnToNex();
    assert.equal(f.prompts[0][0], "alert");
    assert.deepEqual(f.events, []);
    off();
    f.registerAccessBuilderReturnGuard(0, false);
    f.requestReturnToNex();
    assert.equal(f.events.length, 3);
});
test("guard cleanup leaves no stale draft warning after remount; other apps are unaffected", () => {
    const f = fixture();
    const off = f.registerAccessBuilderReturnGuard(4, false);
    off();
    f.requestReturnToNex();
    assert.deepEqual(f.prompts, []);
    const other = fixture("/survey-builder");
    other.requestReturnToNex();
    assert.deepEqual(other.events, []);
    const legacy = fixture("/legacy");
    legacy.requestReturnToNex();
    assert.deepEqual(legacy.events, []);
});
test("Shell uses existing FD button only for Access Builder and hook registers reactive guard with cleanup", () => {
    const s = require("./app-launcher-contract.cjs").undoAppLauncher(shell, read(shell)), h = read(hook);
    assert.match(s, /isAccessBuilder=\{activeMicrofrontend\?\.name === MICROFRONTENDS\.access\.name\}/);
    assert.match(s, /\{isAccessBuilder \? \(\s*<FDButton[\s\S]*?onClick=\{requestReturnToNex\}>\s*Torna a NEX\s*<\/FDButton>\s*\) : <span className="nex-shell-adaptive-label">\{label\}<\/span>\}/);
    assert.match(s, /chromeMode !== "hidden" \? <ShellHeader/);
    assert.match(h, /useLayoutEffect\(\(\) => registerAccessBuilderReturnGuard\(pendingChanges\.length, isPublishing \|\| isUserProfileSaving\),\s*\[pendingChanges\.length, isPublishing, isUserProfileSaving\]\)/);
    assert.doesNotMatch(s, /window\.location\.(assign|replace)|history\.back\(/);
});
test("current Shell chrome reverses exactly into unchanged historical P06/P03 contracts and rejects drift", () => {
    const s = read(shell), prev = undoAccessBuilderReturn(shell, s);
    assert.equal(undoAccessBuilderReturn(shell, s.replace(/\n/g, "\r\n")), prev);
    assert.throws(() => undoAccessBuilderReturn(shell, s.replace("FDAppLauncher", "UnexpectedLauncher")));
    assert.equal(require("node:crypto").createHash("sha256").update(prev).digest("hex"), contract.before);
    const { undoCommandCenter } = require("./command-center-contract.cjs");
    const { undoAdaptive } = require("./adaptive-navigation-contract.cjs");
    assert.equal(undoCommandCenter(shell, s), undoCommandCenter(shell, prev));
    assert.equal(undoAdaptive(shell, s), undoAdaptive(shell, prev));
    assert.throws(() => undoCommandCenter(shell, s + "\n// drift"));
    assert.throws(() => undoAdaptive(shell, s + "\n// drift"));
});
