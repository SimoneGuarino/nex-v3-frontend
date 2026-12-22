'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs'), path = require('node:path');
const base = path.resolve(__dirname, '../../../apps/nex-legacy/src/layouts/ordini/sbloccoOrdini');
const source = name => fs.readFileSync(path.join(base, name), 'utf8');
function load(name, deps = {}) {
    const file = path.join(base, name);
    const input = source(name).replace('import.meta.env.VITE_API_ORDER', '"/orders/"');
    const strip = require('node:module').stripTypeScriptTypes;
    let code;
    if (strip) {
        code = strip(input, { mode: 'transform' })
            .replace(/^import \{([^}]+)\} from (["'][^"']+["']);/gm, 'const {$1} = require($2);');
        const exports = [...code.matchAll(/^export (?:async )?function (\w+)/gm)].map(x => x[1]);
        code = code.replace(/^export (?=(?:async )?function )/gm, '') + '\n' +
            exports.map(x => 'exports.' + x + '=' + x + ';').join('\n');
    } else {
        const ts = require('node:module').createRequire(file)('typescript');
        code = ts.transpileModule(input, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    }
    const mod = { exports: {} };
    new Function('require', 'exports', 'module', code)(name => {
        if (Object.hasOwn(deps, name)) return deps[name];
        throw Error('Unexpected dependency ' + name);
    }, mod.exports, mod);
    return mod.exports;
}
const VIEW = 'ui.panel.sblocco_ordini.view', MANAGE = 'legacy.ordini.sblocco.manage';
const access = load('access.ts', { 'authz/caps': { CAPS: { ORDINI_SBLOCCO_MANAGE: MANAGE } } });
const user = (caps, group = 'a', role = 'Admin') => ({ token: 'secret', details: {
    _id: 'uid', ruolo: role, authz: { tenant: 'Focelda', activeGroupId: group, caps }
} });
const api = load('api.ts', { '@nex/shared-platform': { authenticatedFetch: async () => ({ json: async () => ({ data: [] }) }) } });
test('view and manage follow active capabilities, never legacy role', () => {
    assert.equal(access.resolveSbloccoAccess(user([VIEW])).canManage, false);
    assert.equal(access.resolveSbloccoAccess(user([VIEW, MANAGE], 'a', 'Commerciale')).canManage, true);
    assert.equal(access.resolveSbloccoAccess(user([MANAGE])).canView, false);
    assert.equal(access.resolveSbloccoAccess(user([VIEW], '')).canView, false);
    const other = user([VIEW]); other.details.authz.tenant = 'Other';
    assert.equal(access.resolveSbloccoAccess(other).canView, false);
});
test('workspace scope changes with group and capability revision, never role', () => {
    const key = access.resolveSbloccoAccess(user([VIEW])).key;
    assert.notEqual(key, access.resolveSbloccoAccess(user([VIEW], 'b')).key);
    assert.notEqual(key, access.resolveSbloccoAccess(user([VIEW, MANAGE])).key);
    assert.equal(key, access.resolveSbloccoAccess(user([VIEW], 'a', 'Dev')).key);
    assert.match(source('index.tsx'), /SbloccoWorkspace key=\{access.key\}/);
});
test('tour profiles derive from capability mode and have separate completion IDs', () => {
    assert.equal(access.sbloccoTourProfile(true), 'Amministrativo');
    assert.equal(access.sbloccoTourProfile(false), 'Commerciale');
    assert.match(source('index.tsx'), /nex_v3_sbloccoOrdini_manage.*nex_v3_sbloccoOrdini_request/);
    assert.match(source('index.tsx'), /role: sbloccoTourProfile\(canManage\)/);
});
test('own filters include customer and omit commercial/admin identity; pagination keeps it', () => {
    const input = { stato: 3, cli: '000123', com: 'other', amm: 'otherAdmin', dateRange: { da: '2026-01-01', a: '2026-12-21' } };
    const first = api.searchBody(input, 0, false, true), second = api.searchBody(input, 1, false, false);
    assert.equal(first.cli, '000123'); assert.equal(first.com, undefined); assert.equal(first.amm, undefined);
    const { ofs, fsc, ...filters } = first;
    assert.equal(fsc, true); assert.deepEqual(second, { ...filters, ofs: 1 });
    assert.equal(api.customerFilter([{ codiceCliente: { Focelda: '000123' } }], 0), '000123');
    assert.equal(api.customerFilter([], ''), null);
});
test('management list and export share the applied filters, not pending controls', () => {
    const input = { stato: 0, cli: '0001', com: 'com' };
    const { ofs, fsc, ...filters } = api.searchBody(input, 0, true, true);
    assert.deepEqual(filters, api.managementFilters(input));
    assert.match(source('management/fetchData/exportList.ts'), /filters: managementFilters\(filters\)/);
    assert.match(source('management/index.tsx'), /searchParam: appliedSearchParam/);
    assert.match(source('requests/components/chrono/chronoMyRequests.tsx'), /searchParam: appliedSearchParam/);
    assert.match(source('requests/components/chrono/filters/index.tsx'), /cli: customerFilter\(customersList.customersFromRequest, userSelected_Cliente\)/);
});
test('shared authenticated transport sends no duplicated bearer or tk', async () => {
    const calls = [];
    const transport = load('api.ts', { '@nex/shared-platform': { authenticatedFetch: async (...args) => {
        calls.push(args); return { json: async () => ({ exists: true }) };
    } } });
    const ref = { current: null };
    await transport.postSblocco('ex-rq', { fbc: '123' }, ref);
    assert.equal(calls[0][0], '/orders/fb/extbdg/ex-rq');
    assert.deepEqual(JSON.parse(calls[0][1].body), { fbc: '123' });
    assert.equal(calls[0][1].headers.Authorization, undefined);
    assert.equal(calls[0][1].signal, ref.current.signal);
});
test('superseded detail, JSON and error response are never used', async () => {
    for (const fail of [false, true]) {
        let finish;
        const delayed = new Promise((resolve, reject) => { finish = fail ? reject : resolve; });
        const transport = load('api.ts', { '@nex/shared-platform': { authenticatedFetch: async () => ({ json: () => delayed }) } });
        const ref = { current: null };
        const pending = transport.postSblocco('gt-dt', { nord: '1' }, ref);
        await new Promise(resolve => setImmediate(resolve));
        transport.restartSbloccoRequest(ref);
        finish(fail ? new Error('old error') : { dati: [] });
        await assert.rejects(pending, { name: 'AbortError' });
    }
});
test('all Orders calls use one transport and each list owns the same request reference', () => {
    const files = fs.readdirSync(base, { recursive: true }).filter(x => /\.tsx?$/.test(x));
    for (const file of files) {
        assert.doesNotMatch(source(file), /\bCheckAdminPermissions\b|\.ruolo\b|\btk\s*:|\bFetchData\b|\bfetch\s*\(/, file);
    }
    for (const file of ['management/components/filters/index.tsx', 'requests/components/chrono/filters/index.tsx']) {
        assert.match(source(file), /abortController: requestRef/);
        assert.doesNotMatch(source(file), /ofs.current = 0/);
    }
    assert.match(source('management/fetchData/tableData.ts'), /ofs.current = 1/);
    assert.match(source('requests/fetchData/chronoData.ts'), /ofs.current = 1/);
});
test('failed or superseded first page does not commit filters, offset or results', async () => {
    const calls = [], events = [], pending = [];
    const module = load('requests/fetchData/chronoData.ts', {
        'components/MessageBox': { enqueueSnackbar: message => events.push(message) },
        '../../api': { ...api, postSblocco: (...args) => {
            calls.push(args);
            return new Promise((resolve, reject) => pending.push({ resolve, reject }));
        } }
    });
    const ofs = { current: 3 }, ref = { current: null };
    const props = { userContext: user([VIEW]), abortController: ref, ofs, searchParam: { cli: '0001', stato: 3 },
        setData: data => events.push(data), setErr: () => assert.fail('global error'), setOnLoad: () => {},
        setTableTotalData: () => {}, setTableEuroTotal: () => {}, onSuccess: () => events.push('applied') };
    module.ChronoAPI(props);
    assert.equal(calls[0][1].cli, '0001'); assert.equal(ofs.current, 3);
    pending[0].reject(new Error('Denied'));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, ['Denied']); assert.equal(ofs.current, 3);
    module.ChronoAPI(props);
    pending[1].resolve({ data: [], total: 0, euroTotal: 0 });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(ofs.current, 1); assert.deepEqual(events, ['Denied', [], 'applied']);
});
