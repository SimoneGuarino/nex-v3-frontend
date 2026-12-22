'use strict';
const assert = require('node:assert/strict'), { test } = require('node:test');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '../../..');
const base = path.join(root, 'apps/nex-legacy/src/layouts/ordini/sbloccoOrdini');
const read = f => fs.readFileSync(path.join(base, f), 'utf8').replace(/\r\n/g, '\n');
function load(file) {
    const source = fs.readFileSync(file, 'utf8');
    const strip = require('node:module').stripTypeScriptTypes;
    let code;
    if (strip) {
        code = strip(source, { mode: 'transform' });
        const names = [...code.matchAll(/^export (?:function|const|let) (\w+)/gm)].map(x => x[1]);
        code = code.replace(/^export (?=(?:function|const|let) )/gm, '') + '\n' +
            names.map(name => 'exports.'+name+'='+name+';').join('\n');
    } else {
        const ts = require('node:module').createRequire(file)('typescript');
        const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
        assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
        code = result.outputText;
    }
    const mod = { exports: {} };
    new Function('require', 'exports', 'module', code)(name => { throw Error('Unexpected dependency '+name); }, mod.exports, mod);
    return mod.exports;
}
const { statusList, StatusToColor, resolveSbloccoStatus } = load(path.join(base, 'statusToColor.ts'));
const { getSemanticThemeTokens } = load(path.join(root, 'packages/theme-system/src/tokens.ts'));
const components = ['management/components/table/renderRow.tsx','requests/components/chrono/chronoMyRequests.tsx','requests/components/blocks/client.tsx','requests/components/blocks/cartBar.tsx'];
const files = fs.readdirSync(base, { recursive: true }).filter(x => /\.tsx?$/.test(x));
test('status labels and numeric API mapping preserved; unknown state remains neutral', () => {
    assert.deepEqual(statusList, ['in Attesa', 'Accettata', 'Rifiutata']);
    for (const [state, label, tone, bg] of [[0,'in Attesa','text-muted','surface-subtle'],[1,'Accettata','success','success-soft'],[2,'Rifiutata','danger','danger-soft'],[99,'Stato non disponibile','text-muted','surface-subtle']]) {
        assert.deepEqual(resolveSbloccoStatus(state), { text: label, color: 'var(--nex-color-'+tone+')', backgroundColor: 'var(--nex-color-'+bg+')' });
    }
    assert.equal(resolveSbloccoStatus(undefined).text, 'Stato non disponibile');
    assert.equal(resolveSbloccoStatus(0, true).color, 'var(--nex-color-warning)');
    assert.equal(resolveSbloccoStatus(0, true).text, 'Richiesta già in Elaborazione.');
    for (const text of statusList) assert.deepEqual(StatusToColor(text, true), StatusToColor(text, false));
});
test('all four operational views consume the same status tag and keep their original decision branches', () => {
    for (const f of components) {
        assert.match(read(f), /<SbloccoStatusTag state=/, f);
        assert.doesNotMatch(read(f), /<Tag text=\{statusList|StatusToColor\(/, f);
    }
    for (const f of components.slice(2)) {
        const s=read(f);
        assert.match(s, /<SbloccoStatusTag processing fontSize="0.8rem"/);
        assert.match(s, /!FBAlreadyInRequest/);
        assert.match(s, /checkAdminDev \? "Gestisci" : "Richiedi"/);
        assert.match(s, /onClick=\{\(\) => ChangeSendPanelStatus\(\)\}/);
    }
    assert.match(read('statusTag.tsx'), /<Tag text=\{text\} fontSize=\{fontSize\} color=\{backgroundColor\} textColor=\{color\}/);
});
test('panel presentation has no local palette, hard-coded UI colors or mode-based styles', () => {
    for (const f of files) {
        const s=read(f);
        assert.doesNotMatch(s, /\b(?:MainTheme|MainColors|useMaterialUIController|darkMode|settingsTheme)\b|\bdark:|\blight:|#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/i, f);
        assert.doesNotMatch(s, /\b(?:bg|text|border|fill|stroke|ring|from|via|to)-(?:white|black|(?:gray|slate|red|green|blue|amber|orange|purple|violet|emerald|zinc|neutral)-\d{2,3})\b/, f);
    }
    assert.doesNotMatch(read('requests/components/blocks/fatturati.tsx'), /linear-gradient/);
    assert.match(read('requests/customersOrdersTable.tsx'), /icon_view\(\{\s*color: 'var\(--nex-color-text-secondary\)'/);
});
test('management and chronology retain filters, canonical controls and selected row treatment', () => {
    for (const f of ['management/components/filters/index.tsx','requests/components/chrono/filters/index.tsx']) {
        const s=read(f);
        assert.match(s, /FDBox variant="solid" color="neutral" border/);
        assert.match(s, /FDIconButton (?:loading=\{onLoad\} )?variant="primary"/);
        assert.match(s, /onClick=\{\(\) => Search\(\)\}/);
        assert.match(s, /abortController: requestRef/);
        assert.match(s, /customerFilter\(/);
        assert.match(s, /<DatePicker/);
    }
    assert.match(read(components[0]), /data-selected=\{isSelected\}/);
    assert.match(read(components[0]), /nex-op-finance-row border/);
    assert.match(read(components[1]), /nex-op-panel-subtle border nex-op-border/);
});
test('overlays retain tour locks and actions; close is neutral, accept/reject use semantic FD tones', () => {
    const notes=read('extraPanel/note.tsx'), comments=read('extraPanel/comments.tsx'), overview=read('management/components/overview.tsx');
    assert.match(notes, /variant="text"\s+ariaLabel="Chiudi richiesta"/);
    assert.match(notes, /color='success'[\s\S]*Send\(\{ tp: 1, esito: 1 \}\)/);
    assert.match(notes, /color='error'[\s\S]*Send\(\{ tp: 1, esito: 2 \}\)/);
    assert.match(comments, /variant="text"[\s\S]*disabled=\{lockInteractions\}[\s\S]*data-tour="sblocco-comm-close"/);
    assert.match(comments, /StringAvatar\([^\n]*\)\.children/);
    for(const s of [comments, overview]) {
        assert.match(s, /var\(--nex-overlay-backdrop\)/);
        assert.match(s, /var\(--nex-color-surface-overlay\)/);
    }
});
test('historical DS-01 snapshots reproduce all 14 exact financial preimages without using new live source as history', () => {
    const history=require('./sblocco-ordini-ds01-history.json');
    const {undoInline}=require('./inline-presentation-contract.cjs');
    const financial=fs.readFileSync(path.join(__dirname,'workspace-financial-operational-workflows.test.cjs'),'utf8').replace(/\r\n/g,'\n');
    const marker='const contracts = ', start=financial.indexOf(marker)+marker.length, end=financial.indexOf('\n};',start)+2;
    const contracts=JSON.parse(financial.slice(start,end));
    assert.deepEqual(Object.keys(history).sort(),Object.keys(contracts).filter(f=>f.includes('/sbloccoOrdini/')).sort());
    assert.equal(Object.keys(history).length,14);
    for(const [f,source] of Object.entries(history)){
        let body=undoInline(f,source);
        const c=contracts[f];
        for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
            assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,f);
            body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
        }
        assert.equal(crypto.createHash('sha256').update(body).digest('hex'),c.beforeSha256,f);
    }
});
const luminance = h => {
    assert.match(h,/^#[0-9a-f]{6}$/i);
    const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return r*.2126+g*.7152+b*.0722;
};
const ratio = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test('Sblocco semantic token references and text contrast '+mode+'/'+accent,()=>{
    const tokens=getSemanticThemeTokens({mode,accent});
    for(const f of files) for(const m of read(f).matchAll(/var\((--nex-[\w-]+)\)/g)) assert.ok(tokens[m[1]],f+': '+m[1]);
    const v=k=>tokens['--nex-color-'+k];
    for(const [fg,bg] of [['text-muted','surface-subtle'],['success','success-soft'],['danger','danger-soft'],['warning','warning-soft'],['accent-ink','accent-soft'],['accent-contrast','accent'],['success-contrast','success'],['danger-contrast','danger'],['text-primary','surface-overlay'],['text-secondary','surface'],['text-muted','surface']]) {
        assert.ok(ratio(v(fg),v(bg))>=4.5,fg+'/'+bg);
    }
});
