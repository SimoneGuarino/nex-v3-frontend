const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f, source = read(f)) {
    const exports = {};
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports});
    return exports;
}
const { getSemanticThemeTokens } = load('packages/theme-system/src/tokens.ts');
const { workspacePresentationStyles: styles } = load('packages/theme-system/src/workspacePresentation.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`notification ${mode}/${accent}: resolved colors, text and indicators`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        for(const [selector,rule] of Object.entries(styles).filter(([s])=>s.includes('notification'))) for(const value of Object.values(rule)) {
            assert.doesNotMatch(value,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector); assert.ok(resolve(value));
        }
        const value=(name,p)=>resolve(styles['.nex-workspace-'+name][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
        for(const name of ['notification-avatar','notification-info','notification-danger','notification-evolution','notification-counter','warning','neutral']) pair(value(name,'color'),value(name,'backgroundColor'));
        for(const bg of ['surface','surface-overlay','surface-subtle','hover']) {
            for(const name of ['text','muted','secondary']) pair(value(name,'color'),t['--nex-color-'+bg]);
            for(const name of ['notification-info-text','notification-success-text','notification-evolution-text','danger-text']) pair(value(name,'color'),t['--nex-color-'+bg]);
        }
        pair(value('secondary','color'),t['--nex-color-accent-soft']);
        pair(value('notification-marker','backgroundColor'),value('notification-unread','backgroundColor'),3);
        for(const name of ['notification-track-on','notification-track-off']) pair(value(name,'color'),value(name,'backgroundColor'),3);
        assert.equal(value('notification-thumb','backgroundColor'),'currentColor');
    });
}
const folder='apps/shell/src/panels/components/notifications/';
const files=['NotificationComposerDialog.tsx','NotificationComposerSummary.tsx','NotificationEmptyState.tsx','NotificationFilters.tsx','NotificationPanelHeader.tsx','NotificationRow.tsx','NotificationsPanel.tsx','NotificationsSkeleton.tsx','shared.ts'].map(f=>folder+f).concat('apps/shell/src/panels/components/userInfo.tsx');
test('notification consumers parse and no longer contain fixed UI palette classes',()=>{
    for(const f of files) {
        const s=read(f);
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|divide|shadow|from|via|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#[0-9a-f]{6}\b|rgba?\(/i,f);
        const classes=new Set(s.match(/nex-workspace-[\w-]+/g));
        assert.ok(classes.size,f);
        for(const cls of classes) assert.ok(Object.keys(styles).some(sel=>sel.includes('.'+cls)),`${f}: ${cls}`);
    }
});
test('notification type labels and fallback remain compatible; realtime and composer contracts retained',()=>{
    const f=folder+'shared.ts';
    const source=read(f).replace(/import\.meta\.env\.VITE_[A-Z_]+/g,'undefined');
    const {typePillClass,TYPE_OPTIONS,createDefaultDraft}=load(f,source);
    assert.deepEqual(Array.from(TYPE_OPTIONS),['Manutenzione','Info','Allert']);
    assert.equal(createDefaultDraft().type,'Manutenzione');
    for(const [input,expected] of [['Allert','warning'],['Manutenzione','notification-danger'],['INFO','notification-info'],['Pagamenti','notification-evolution'],['unknown','neutral'],[undefined,'neutral']]) assert.equal(typePillClass(input),'nex-workspace-'+expected);
    const row=read(folder+'NotificationRow.tsx'), panel=read(folder+'NotificationsPanel.tsx'), list=read(folder+'NotificationsList.tsx'), composer=read(folder+'NotificationComposerDialog.tsx');
    for(const pattern of [/!item.Viewd/,/onMarkRead\(item._id\)/,/onRemove\(item._id\)/,/__html: String\(item.Title\)/]) assert.match(row,pattern);
    for(const pattern of [/useRealtimeSelector/,/markNotificationViewed\(/,/deleteNotification\(/,/realtimeStoreActions.setNotifications/]) assert.match(panel,pattern);
    for(const pattern of [/realtimeStoreActions.markNotificationViewed\(id\)/,/deleteNotification\(/]) assert.match(list,pattern);
    for(const pattern of [/validateDraft/,/onClick=\{submit\}/,/disableBackdropClose=\{sending\}/,/updateDraft\("desc", html\)/,/if \(!canSend \|\| !open\) return null/]) assert.match(composer,pattern);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits notification selectors and semantic indicators',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-workspace-notification-unread','.nex-workspace-notification-marker','.nex-workspace-notification-divide','.nex-workspace-notification-focus:focus-visible','.nex-workspace-notification-track-on']) assert.ok(markup.includes(selector),selector);
    assert.match(markup,/background-color:var\(--nex-color-info-soft\)/);
});
