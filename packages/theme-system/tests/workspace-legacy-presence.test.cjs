const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "../../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

test("Legacy obtains current presence from the shared snapshot, not an event-only local copy", () => {
    const context = read("apps/nex-legacy/src/context/GeneralDataContext.tsx");
    const app = read("apps/nex-legacy/src/App.tsx");
    const adapter = read("apps/nex-legacy/src/runtime/LegacyRealtimeAdapter.tsx");
    const hooks = read("packages/realtime-store/src/hooks.ts");
    const subscription = read("packages/realtime-store/src/useRealtimeStore.ts");
    const selectors = read("packages/realtime-store/src/selectors.ts");
    assert.match(context, /import\s*\{\s*useRealtimeUsersOnline\s*\}\s*from\s*['"]@nex\/realtime-store['"]/);
    assert.match(context, /const usersOnline = useRealtimeUsersOnline\(\) as OnlineUsers\[\]/);
    assert.doesNotMatch(context + app + adapter, /\bsetUsersOnline\b/);
    assert.doesNotMatch(adapter, /case "users-online"/);
    assert.match(hooks, /useRealtimeSelector\(selectUsersOnline\)/);
    assert.match(subscription, /useSyncExternalStore\(\s*subscribeRealtimeStore,\s*\(\) => selector\(getRealtimeSnapshot\(\)\)/);
    assert.match(selectors, /selectUsersOnline = \(snapshot: RealtimeSnapshot\) => snapshot.usersOnline/);
    assert.match(read("apps/nex-legacy/src/examples/Navbars/components/usersOnline/index.tsx"), /const \{ usersOnline \} = useGeneralDataContext\(\)/);
    assert.match(adapter, /case "chat-message"/);
    assert.match(adapter, /case "maintenance-status"/);
});

test("a late subscriber can read the existing presence and observes subsequent updates", async () => {
    const previousWindow = global.window;
    global.window = {};
    try {
        const { getRealtimeSnapshot, subscribeRealtimeStore, realtimeStoreActions } =
            await import(pathToFileURL(path.join(root, "packages/realtime-store/src/store.ts")).href);

        realtimeStoreActions.setConnection("admin", true);
        const first = [{ _id: "user-1", nome: "First" }];
        // Presence arrives before the Legacy provider mounts.
        realtimeStoreActions.setUsersOnline(first);
        assert.deepEqual(getRealtimeSnapshot().usersOnline, first);

        const seen = [];
        const unsubscribe = subscribeRealtimeStore(() => {
            seen.push(getRealtimeSnapshot().usersOnline);
        });
        assert.deepEqual(getRealtimeSnapshot().usersOnline, first);
        const next = [...first, { _id: "user-2", nome: "Second" }];
        realtimeStoreActions.setUsersOnline(next);
        realtimeStoreActions.setUsersOnline([]);
        assert.deepEqual(seen, [next, []]);
        unsubscribe();
        realtimeStoreActions.setUsersOnline(first);
        assert.equal(seen.length, 2);
        // A re-mounted consumer still sees the current snapshot.
        assert.deepEqual(getRealtimeSnapshot().usersOnline, first);
    } finally {
        if (previousWindow === undefined) delete global.window;
        else global.window = previousWindow;
    }
});
