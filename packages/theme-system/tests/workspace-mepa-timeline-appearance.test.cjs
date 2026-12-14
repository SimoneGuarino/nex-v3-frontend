const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read('packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`MEPA timeline ${mode}/${accent}: adaptive chrome, selection and focus`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,a+'/'+b+': '+contrast(a,b));
        for(const key of ['.nex-op-menu-surface','.nex-op-menu-group','.nex-op-timeline-option','.nex-op-timeline-option:enabled:hover',".nex-op-timeline-option[aria-pressed='true'], .nex-op-timeline-option[aria-pressed='true']:enabled:hover"]) {
            const rule=styles[key];pair(resolve(rule.color),resolve(rule.backgroundColor));
            if(rule.borderColor) pair(resolve(rule.borderColor),resolve(rule.backgroundColor),3);
        }
        for(const bg of ['--nex-color-surface','--nex-color-surface-subtle']) {
            pair(t['--nex-color-text-muted'],t[bg]);pair(t['--nex-color-text-secondary'],t[bg]);
            pair(t['--nex-color-focus-ring'],t[bg],3);pair(t['--nex-color-accent'],t[bg],3);
        }
        for(const [key,rule] of Object.entries(styles)) if(key.includes('nex-op-timeline')) for(const v of Object.values(rule)) assert.ok(resolve(v));
    });
}
const contract={
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineTab.tsx": {
    "count": 220,
    "sha256": "2ef25d34b6b6b3d6199c22d4b4b28a4e97f10d762d3b3379b07fce45208a422e"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/UnifiedTimelineRail.tsx": {
    "count": 77,
    "sha256": "64fbd2ed8ab06b0fcea388f9c36590d3803d30b511109a9b23b4a63ef2fd8f2e"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineAppearancePanel.tsx": {
    "count": 39,
    "sha256": "b22beaa3efc97f8dea442c74b0bde0e2e2ead19040edf1e2565192f2a4dd802c"
  }
};
const appearanceFile="apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.appearance.tsx";
function restoreAppearanceStatus(s){const after="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"nex-op-status-ring-warning\",\n            dot: \"nex-op-status-bar-warning\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"nex-op-status-ring-danger\",\n            dot: \"nex-op-status-bar-danger\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-success\",\n            dot: \"nex-op-status-bar-success\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"nex-op-timeline-status-ring-neutral\",\n        dot: \"nex-op-status-bar-success\",\n        label: \"Corrente\",\n    };\n}\n\n",before="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-600\",\n            dot: \"bg-slate-400\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"ring-amber-300 dark:ring-amber-700\",\n            dot: \"bg-amber-500\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"ring-violet-300 dark:ring-violet-700\",\n            dot: \"bg-violet-500\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-700\",\n            dot: \"bg-slate-400\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"ring-rose-300 dark:ring-rose-800\",\n            dot: \"bg-rose-500\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"ring-emerald-300 dark:ring-emerald-700\",\n            dot: \"bg-emerald-500\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"ring-cyan-300 dark:ring-cyan-800\",\n            dot: \"bg-cyan-500\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"ring-white/80 dark:ring-neutral-700\",\n        dot: \"bg-emerald-500\",\n        label: \"Corrente\",\n    };\n}\n\n";assert.equal(s.split(after).length-1,1);return s.replace(after,before);}
const appearanceHash="0b863f33a017401008f21a40356063283fe73211117201c3b1467622a748eee1";
function fingerprint(file, text) {
    // P02.3e.3c.3c.2: reverse only the exact approved summary palette literals.
    if(file.endsWith('/TimelineTab.tsx')) for(const [after,before] of [["icon: <FiTargetIcon />,\n            classes: \"nex-op-product-danger-fill\"","icon: <FiTargetIcon />,\n            classes: \"from-rose-500 to-orange-400 text-white\""],["icon: <FiCalendarIcon />,\n            classes: \"nex-op-product-info-fill\"","icon: <FiCalendarIcon />,\n            classes: \"from-sky-500 to-cyan-400 text-white\""],["icon: <FiClockIcon />,\n            classes: \"nex-op-status-neutral\"","icon: <FiClockIcon />,\n            classes: \"from-violet-500 to-fuchsia-400 text-white\""],["icon: <FiAlertTriangleIcon />,\n            classes: \"nex-op-product-warning-fill\"","icon: <FiAlertTriangleIcon />,\n            classes: \"from-amber-400 to-orange-400 text-amber-950\""]]) {
        assert.equal(text.split(after).length-1,1,after);text=text.replace(after,before);
    }
    const src=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.equal(src.parseDiagnostics.length,0,file);
    const remove=[]; let count=0;
    function visit(n) {
        if(ts.isJsxAttribute(n)) {
            if(n.name.getText(src)==='className') { remove.push([n.getFullStart(),n.end]); return; }
            count++;
        }
        ts.forEachChild(n,visit);
    }
    visit(src);
    let body=text;
    for(const [a,b] of remove.sort((a,b)=>b[0]-a[0])) body=body.slice(0,a)+body.slice(b);
    return {count,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
test('both timeline menus are adaptive and all non-class source remains unchanged except explicit appearance props',()=>{
    for(const [file,expected] of Object.entries(contract)) {
        const s=read(file);assert.deepEqual(fingerprint(file,s),expected,file);
        assert.doesNotMatch(s,/panelPresentation="legacy-dark"/);
        if(!file.endsWith('TimelineAppearancePanel.tsx')) assert.match(s,/panelPresentation="adaptive"/);
        else {
            assert.match(s,/appearance="system"/);
            assert.doesNotMatch(s,/\b(?:bg|text|border|ring|scrollbar-thumb)-(?:white|black|neutral|sky|slate|gray)(?:-\d+)?\b|(?:bg|text|border|ring)-\[#[0-9a-f]+\]/i);
            for(const anchor of ['${appearance.node}','${theme.node}','${theme.nodeHover}','onUpdate(event, { color: theme.color })','onUpdate(event, { emoji, iconKey: "AUTO" })','onReset(event)']) assert.ok(s.includes(anchor),anchor);
        }
    }
});
test('timeline preference storage, marker catalog, semantic keys and resolution source are byte-identical after newline normalization',()=>{
    assert.equal(crypto.createHash('sha256').update(restoreAppearanceStatus(read(appearanceFile))).digest('hex'),appearanceHash);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits adaptive timeline option and swatch rules',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['.nex-op-timeline-scroll','.nex-op-timeline-swatch[aria-pressed=','.nex-op-timeline-option[aria-pressed=','var(--nex-color-accent-soft)','var(--nex-color-focus-ring)']) assert.ok(markup.includes(s),s);
});
