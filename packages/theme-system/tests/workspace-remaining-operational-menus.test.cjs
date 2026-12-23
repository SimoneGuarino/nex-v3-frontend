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
const {fdPresentationStyles}=load('fdPresentation.ts');
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`remaining operational menus ${mode}/${accent}: interactive toggles, fields and status contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const key of ['--nex-color-surface','--nex-color-surface-elevated','--nex-color-surface-subtle','--nex-color-surface-overlay']) {
            for(const role of ['text','muted','secondary','info','danger','warning']) pair(value('.nex-op-'+role,'color'),t[key]);
            pair(value('.nex-op-field-border','borderColor'),t[key],3);
            pair(t['--nex-color-focus-ring'],t[key],3);
        }
        for(const role of ['info','warn','neutral','ok']) pair(value('.nex-op-pill-'+role,'color'),value('.nex-op-pill-'+role,'backgroundColor'));
        for(const role of ['menu-group','menu-surface','menu-danger-action:enabled:hover']) pair(value('.nex-op-'+role,'color'),value('.nex-op-'+role,'backgroundColor'));
        for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
        for(const key of ['.nex-fd-button.nex-fd-toggle-inactive:enabled','.nex-fd-button.nex-fd-toggle-inactive:enabled:hover, .nex-fd-button.nex-fd-toggle-inactive:enabled:active']) {
            const rule=fdPresentationStyles[key];pair(resolve(rule.color),resolve(rule.backgroundColor));
        }
    });
}
const contract={
  "apps/nex-legacy/src/layouts/drive/brandsDrive/filters/index.js": {
    "count": 105,
    "sha256": "62517ab9c65ecc423dc3ec4fb4d1165d2233a1a11ddca164d0a4302f11e411b4"
  },
  "apps/nex-legacy/src/layouts/compare/index.tsx": {
    "count": 136,
    "sha256": "6841be6ee871807c6ce93fddb9f13e048fc036c3797c9964c64a32552bfdd616"
  },
  "apps/nex-legacy/src/layouts/compare/filter/index.tsx": {
    "count": 124,
    "sha256": "5cbe5e506865cd0da1dc882eab1b051598edb55343e696514029760726290042"
  },
  "apps/nex-legacy/src/layouts/stocks/payments/index.tsx": {
    "count": 51,
    "sha256": "6fa41f113e846dec59ae451816fb7805d6ae62e4e4a3c093b93bee4d42efa1fa"
  },
  "apps/nex-legacy/src/layouts/stocks/payments/filters/index.tsx": {
    "count": 56,
    "sha256": "55ff339c288c82039cd49784b1c351aa57268a477d13f8f18c3c1646ed75d39e"
  },
  "apps/nex-legacy/src/layouts/workplane/index.tsx": {
    "count": 126,
    "sha256": "24694298e321b577f3fe58b8debd06212394d5c1d0c8a42dc39437050167a622"
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/index.tsx": {
    "count": 57,
    "sha256": "8f97cd6d86b4536ee26b4731bc615044a26bb9a1cb4044dcd4dfcd12bb33f514"
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/components/tag.tsx": {
    "count": 22,
    "sha256": "5f932382f72f066b8e5f67246f4c1f99096dcbb6b10ccc400d9aef62d1a0b20a"
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/components/tagPanel.tsx": {
    "count": 11,
    "sha256": "b6083cb4bad45f1e8fba2d5f10aa1e1ebf6c1042ae19eeb6a73793fb89c84b57"
  },
  "apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx": {
    "count": 91,
    "sha256": "8bacd27c4c1b7ab1afb03b1ad7d57c5317dbdfcb0df59c436596624389d74c53"
  },
  "apps/nex-legacy/src/layouts/documentiPDF/index.tsx": {
    "count": 134,
    "sha256": "d4c2ff105d566c3b7aa692be3d947f2d05a5fef256f6d89b76993161db5e8f79"
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/Filters.tsx": {
    "count": 68,
    "sha256": "fcdb3f71397ca11bb45d892dd23030bd946b7dc44e7e639289f01b2460b508b3"
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/Topbar.tsx": {
    "count": 158,
    "sha256": "23705741a6f37a6e8f2b975b204204288f81abc381a9efc8cd4121ee432dfdcd"
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/FiltersMenu.tsx": {
    "count": 51,
    "sha256": "53625f84643a51b590262d8fb58c27cbcb8937d2f051e29b0895f2a13e1e30bf"
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/ReservationMenu.tsx": {
    "count": 137,
    "sha256": "6a2af89ce018c2d72328c56aadbb4a7ce78be7db7690f5e7b6b0974e2cf79626"
  },
  "apps/nex-legacy/src/layouts/AI/index.tsx": {
    "count": 87,
    "sha256": "55acefc8b7770be46d3a468aa87705ba2c676bdb455bcaa4d46b438f6f5b44dd"
  }
};
const parents={
  "apps/nex-legacy/src/layouts/drive/brandsDrive/filters/index.js": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/compare/index.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/stocks/payments/index.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/workplane/index.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/pesiVolumi/index.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/pesiVolumi/components/tag.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx": [
    1,
    0
  ],
  "apps/nex-legacy/src/layouts/documentiPDF/index.tsx": [
    1,
    1
  ],
  "apps/nex-legacy/src/layouts/buyerAssistant/components/Topbar.tsx": [
    1,
    2
  ],
  "apps/nex-legacy/src/layouts/AI/index.tsx": [
    0,
    1
  ]
};
const regions={
  "apps/nex-legacy/src/layouts/drive/brandsDrive/filters/index.js": [
    "<ContextMenu panelPresentation=",
    null
  ],
  "apps/nex-legacy/src/layouts/compare/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/compare/filter/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/stocks/payments/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/stocks/payments/filters/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/workplane/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/pesiVolumi/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/pesiVolumi/components/tag.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/pesiVolumi/components/tagPanel.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx": [
    "<ContextMenu panelPresentation=",
    null
  ],
  "apps/nex-legacy/src/layouts/documentiPDF/index.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/documentiPDF/components/Filters.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/buyerAssistant/components/Topbar.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/buyerAssistant/components/FiltersMenu.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/buyerAssistant/components/ReservationMenu.tsx": [
    null,
    null
  ],
  "apps/nex-legacy/src/layouts/AI/index.tsx": [
    "const contextMenuPINNED",
    "const contextMenuMODELS"
  ]
};
function operational(src){
    const presentation = n => ts.isJsxAttribute(n) && /^(className)$/.test(n.name.getText(src));
    // Compare source tokens, not TypeScript printer output (which varies by compiler version).
    function tokens(n, out) {
        if (presentation(n)) return;
        const children = n.getChildren(src);
        if (children.length) {
            for (const child of children) tokens(child,out);
        } else {
            const text = n.getText(src);
            if (text) out.push(text);
        }
    }
    const attrs = [];
    function visit(n) {
        if (presentation(n)) return;
        if (ts.isJsxAttribute(n)) {
            const values = [];
            tokens(n,values);
            attrs.push(values);
        }
        ts.forEachChild(n,visit);
    }
    visit(src);
    return {count:attrs.length,sha256:crypto.createHash('sha256').update(JSON.stringify(attrs)).digest('hex')};
}
// Preserve the historical contract by reversing the exact approved financial presentation edits.
const financialPresentationEdits=[
  {
    "offset": 2967,
    "before": "const palette = [\"#2563eb\", \"#ef44a2\", \"#e2d628\", \"#59af52\", \"#7c3aed\", \"#22d3ee\"];\n",
    "after": "const palette = [\"var(--nex-color-info)\", \"var(--nex-color-core-ink)\", \"var(--nex-color-chart-economic)\", \"var(--nex-color-success)\", \"var(--nex-color-evolution-ink)\", \"var(--nex-color-danger)\"];\n"
  },
  {
    "offset": 24561,
    "before": "            if (lbl === \"current\") map[k] = \"#2563eb\";\n            else if (lbl === \"previous\") map[k] = \"#ef4444\";\n",
    "after": "            if (lbl === \"current\") map[k] = \"var(--nex-color-info)\";\n            else if (lbl === \"previous\") map[k] = \"var(--nex-color-text-secondary)\";\n"
  },
  {
    "offset": 28236,
    "before": "                                tick={{ fontSize: 12, fill: \"#4B5563\" }}\n",
    "after": "                                tick={{ fontSize: 12, fill: \"var(--nex-color-text-muted)\" }}\n"
  },
  {
    "offset": 28642,
    "before": "                                tick={{ fontSize: 12, fill: \"#4B5563\" }}\n",
    "after": "                                tick={{ fontSize: 12, fill: \"var(--nex-color-text-muted)\" }}\n"
  },
  {
    "offset": 29029,
    "before": "                                cursor={{ stroke: \"#9CA3AF\", strokeDasharray: \"4 4\" }}\n",
    "after": "                                cursor={{ stroke: \"var(--nex-color-border-strong)\", strokeDasharray: \"4 4\" }}\n"
  },
  {
    "offset": 30216,
    "before": "                                        <div className=\"bg-gray-900 text-white text-sm rounded-lg p-2 pointer-events-none min-w-[220px]\">\n",
    "after": "                                        <div className=\"nex-op-profile-tooltip nex-op-text text-sm rounded-lg p-2 pointer-events-none min-w-[220px]\">\n"
  },
  {
    "offset": 30947,
    "before": "                                                    const color = colorForKey[k] || \"#ffffff\";\n",
    "after": "                                                    const color = colorForKey[k] || \"var(--nex-color-text-primary)\";\n"
  },
  {
    "offset": 34325,
    "before": "                                const stroke = colorForKey[k] || \"#8884d8\";\n",
    "after": "                                const stroke = colorForKey[k] || \"var(--nex-color-info)\";\n"
  },
  {
    "offset": 35371,
    "before": "                                    stroke=\"#6b7280\"\n",
    "after": "                                    stroke=\"var(--nex-color-text-secondary)\"\n"
  }
];
function historicalFinancialSource(f,s){
 if(f!=="apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx")return s;
 s=s.replace(/\r\n/g,"\n");
 for(const e of [...financialPresentationEdits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"financial edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}
 return s;
}
// Approved commercial presentation only, retaining historical operational fingerprints.
const commercialPresentationEdits={
  "apps/nex-legacy/src/layouts/AI/index.tsx": [
    {
      "offset": 50930,
      "before": "            icon: <IoCloud className={selectedModel === agentSelectValue ? \"text-yellow-500\" : \"\"} />,\n",
      "after": "            icon: <IoCloud className={selectedModel === agentSelectValue ? \"nex-op-accent\" : \"\"} />,\n"
    },
    {
      "offset": 51946,
      "before": "                <div className={`${isEmbedded ? 'relative h-full min-h-0 w-full overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900' : `fixed inset-0 overflow-hidden ${mode === 'fullscreen' ? 'z-50' : 'z-20 pointer-events-none'}`}`}>\n",
      "after": "                <div className={`${isEmbedded ? 'relative h-full min-h-0 w-full overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface shadow-sm' : `fixed inset-0 overflow-hidden ${mode === 'fullscreen' ? 'z-50' : 'z-20 pointer-events-none'}`}`}>\n"
    },
    {
      "offset": 52829,
      "before": "                        className={`relative pointer-events-auto z-20 bg-white dark:bg-zinc-800 transition-colors duration-300\n                    ${isEmbedded ? 'h-full w-full shadow-none rounded-[28px]' : 'shadow-2xl'} flex flex-row overflow-hidden dark:text-white text-black`}\n",
      "after": "                        className={`relative pointer-events-auto z-20 nex-op-panel-surface transition-colors duration-300\n                    ${isEmbedded ? 'h-full w-full shadow-none rounded-[28px]' : 'shadow-2xl'} flex flex-row overflow-hidden nex-op-text`}\n"
    }
  ],
  "apps/nex-legacy/src/layouts/buyerAssistant/components/Topbar.tsx": [
    {
      "offset": 11406,
      "before": "                <span className=\"text-xs text-sky-500 ml-1 font-bold\">\n",
      "after": "                <span className=\"text-xs nex-op-accent ml-1 font-bold\">\n"
    },
    {
      "offset": 12516,
      "before": "                  className=\"text-yellow-600 dark:text-yellow-400 text-md\"\n",
      "after": "                  className=\"nex-op-warning text-md\"\n"
    }
  ],
  "apps/nex-legacy/src/layouts/compare/index.tsx": [
    {
      "offset": 20366,
      "before": "            <span class=\"w-[10px] h-[10px] rounded-full bg-red-200 shrink-0 self-start mt-[2px]\"></span>\n",
      "after": "            <span class=\"w-[10px] h-[10px] rounded-full nex-op-commercial-danger-marker shrink-0 self-start mt-[2px]\"></span>\n"
    },
    {
      "offset": 20666,
      "before": "            <span class=\"w-[10px] h-[10px] rounded-full bg-blue-200 shrink-0 self-start mt-[2px]\"></span>\n",
      "after": "            <span class=\"w-[10px] h-[10px] rounded-full nex-op-commercial-info-marker shrink-0 self-start mt-[2px]\"></span>\n"
    },
    {
      "offset": 24887,
      "before": "                                {AiOutlineInfoCircle({ size: \"1.3em\", color: darkMode ? \"#8b8b8b\" : \"#6e6e6e\" })}\n",
      "after": "                                {AiOutlineInfoCircle({ size: \"1.3em\", color: \"var(--nex-color-text-muted)\" })}\n"
    },
    {
      "offset": 26095,
      "before": "                                            className=\"text-xs text-sky-500 ml-1 font-bold\">({chips.length})</span>\n",
      "after": "                                            className=\"text-xs nex-op-accent ml-1 font-bold\">({chips.length})</span>\n"
    },
    {
      "offset": 29818,
      "before": "                                                color: \"#344767\",\n",
      "after": "                                                color: \"var(--nex-color-text-secondary)\",\n"
    },
    {
      "offset": 33023,
      "before": "                        backgroundColor: \"#0000004d\",\n",
      "after": "                        backgroundColor: \"var(--nex-overlay-backdrop)\",\n"
    }
  ]
};
function historicalCommercialSource(f,s){
 s=require('./functional-motion-contract.cjs').undoFunctionalMotion(f,s,false);
 const edits=commercialPresentationEdits[f];if(!edits)return s;
 s=s.replace(/\r\n/g,"\n");
 for(const e of [...edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"commercial edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}
 return s;
}
// Preserve original JSX fingerprint through the approved Drive palette removal.
const documentsFilterEdits=[
  {
    "offset": 139,
    "before": "import { MainTheme } from 'assets/settingsTheme';\nimport { useMaterialUIController } from 'context/index';\n",
    "after": ""
  },
  {
    "offset": 1394,
    "before": "    const [controller] = useMaterialUIController();\n    const { darkMode } = controller;\n    const palette = MainTheme().palette;\n",
    "after": ""
  },
  {
    "offset": 7333,
    "before": "                            sx={{ height: 28, backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} /> \n",
    "after": "                            sx={{ height: 28, backgroundColor: \"var(--nex-color-border)\" }} />\n"
  },
  {
    "offset": 7458,
    "before": "                        <Skeleton sx={{ width: 300, height: 45, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} />\n",
    "after": "                        <Skeleton sx={{ width: 300, height: 45, bgcolor: \"var(--nex-color-disabled-bg)\" }} />\n"
  },
  {
    "offset": 9447,
    "before": "                            {tags.length > 0 ? <span className=\"ml-1 text-xs text-sky-500\" data-tooltip-id='actionBar-tooltip' data-tooltip-content={`Filtri Attivi: (${tags.map(tag => tag.label).join(', ')})`}>\n",
    "after": "                            {tags.length > 0 ? <span className=\"ml-1 text-xs nex-op-accent\" data-tooltip-id='actionBar-tooltip' data-tooltip-content={`Filtri Attivi: (${tags.map(tag => tag.label).join(', ')})`}>\n"
  },
  {
    "offset": 10541,
    "before": "                        sx={{ height: 28, backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />\n",
    "after": "                        sx={{ height: 28, backgroundColor: \"var(--nex-color-border)\" }} />\n"
  }
];
function historicalDocumentsSource(f,s){if(f!=="apps/nex-legacy/src/layouts/drive/brandsDrive/filters/index.js")return s;s=s.replace(/\r\n/g,"\n");for(const e of [...documentsFilterEdits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"documents filter edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}return s;}
test('nine panels and four submenus become adaptive; portable JSX contracts are preserved',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.js')?ts.ScriptKind.JSX:ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        const transitions=require('./financial-gn-transition-history.json');
        // GN-02 / GN-03 changed operational JSX after the DS-01 snapshots.
        // Reverse only the exact approved live source, keeping the original fingerprints.
        const commercialTransitions=require('./operational-gn-transition-history.json');
        const entry=f.includes('/stocks/payments/') ? transitions[f] : commercialTransitions[f];
        let historical=s;
        if(entry){
            const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
            assert.equal(hash(entry.historicalSource),entry.historicalSha256,f);
            assert.ok(hash(s)===entry.approvedLiveSha256||hash(s)===entry.historicalSha256,f+': unregistered operational transition');
            historical=entry.historicalSource;
        }
        assert.deepEqual(operational(ts.createSourceFile(f,historicalFinancialSource(f,historicalCommercialSource(f,historicalDocumentsSource(f,historical))),ts.ScriptTarget.Latest,true,f.endsWith('.js')?ts.ScriptKind.JSX:ts.ScriptKind.TSX)),expected,f);
        if(parents[f]) {
            assert.ok((s.match(/panelPresentation="adaptive"/g)||[]).length>=parents[f][0],f);
            assert.ok((s.match(/submenuPresentation="adaptive"/g)||[]).length>=parents[f][1],f);
            assert.doesNotMatch(s,/(?:panel|submenu)Presentation="legacy-dark"/,f);
        }
        for(const cls of new Set(s.match(/nex-op-[\w-]+/g)||[])) assert.ok(selectors.has('.'+cls),f+': '+cls);
        if(!parents[f] || regions[f][0]) {
            const [start,end]=regions[f];const i=start?s.indexOf(start):0;const j=end?s.indexOf(end,i):s.length;
            assert.ok(i>=0&&j>=i,f);const part=s.slice(i,j);
            assert.doesNotMatch(part,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b|(?:bg|text|border|ring)-\[#[0-9a-f]+\]/i,f);
            assert.doesNotMatch(part,/\[color-scheme:dark\]|\bdark:/,f);
        }
    }
});
test('no application panel or submenu requires the legacy dark scope',()=>{
    const legacy=path.join(root,'apps/nex-legacy/src');const remaining=[];
    function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.[jt]sx?$/.test(e.name)){const s=fs.readFileSync(p,'utf8');const n=(s.match(/(?:panel|submenu)Presentation="legacy-dark"/g)||[]).length;if(n) remaining.push([path.relative(legacy,p).split(path.sep).join('/'),n]);}}}
    walk(legacy);remaining.sort((a,b)=>a[0].localeCompare(b[0]));
    assert.deepEqual(remaining,[]);
    const chart=read('apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx');assert.equal((chart.match(/nex-fd-toggle-inactive/g)||[]).length,4);
    assert.match(chart,/setVisible\(\(v\) =>/);assert.match(chart,/handleToggleGranularity\("day"\)/);assert.match(chart,/setWinIdx\(i\)/);
    const reservation=read('apps/nex-legacy/src/layouts/buyerAssistant/components/ReservationMenu.tsx');assert.match(reservation,/handleRemoveBrand\(brand.id\)/);assert.match(reservation,/aria-expanded=\{isExpanded\}/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits remaining menu surface and enabled toggle styles',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:operationalSharedStyles}),React.createElement(GlobalStyles,{styles:fdPresentationStyles})));
    for(const s of ['@layer components','.nex-op-menu-group','.nex-op-menu-surface','.nex-op-field-border','.nex-op-menu-danger-action:enabled:hover','.nex-fd-button.nex-fd-toggle-inactive:enabled','var(--nex-color-surface-subtle)']) assert.ok(markup.includes(s),s);
});
