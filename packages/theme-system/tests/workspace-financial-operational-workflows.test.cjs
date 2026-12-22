// NEX DS-01: Financial & Operational Workflows — exact approved presentation deltas.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const fbHistory=require('./fb-solicitations-retirement-history.json');
const sbloccoHistory=require('./sblocco-ordini-ds01-history.json');
// DS-01 fingerprints are historical; live GN-05.2 behavior is covered in its own suite.
const tesisHistory=require('./tesis-ds01-history.json');
const transitionHistory=require('./financial-gn-transition-history.json');
const readHistorical=f=>Object.hasOwn(tesisHistory,f)?tesisHistory[f]:Object.hasOwn(sbloccoHistory,f)?sbloccoHistory[f]:Object.hasOwn(fbHistory,f)?fbHistory[f]:Object.hasOwn(transitionHistory,f)?historicalTransition(f,read(f)):read(f);
// Historical chromatic audit is NOT permission to accept arbitrary functional drift.
// Only the exact recorded live postimage (or historical version) may be reversed.
function historicalTransition(f,live){
 const entry=transitionHistory[f];
 assert.equal(hash(entry.historicalSource),entry.historicalSha256,`${f}: historical transition source integrity`);
 const actual=hash(live);
 assert.ok(actual===entry.approvedLiveSha256||actual===entry.historicalSha256,`${f}: unregistered live transition ${actual}; expected ${entry.approvedLiveSha256} or ${entry.historicalSha256}`);
 return entry.historicalSource;
}
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const theme='packages/theme-system/src/';
function load(f){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports});return exports;}
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
const {operationalSharedStyles}=load(theme+'operationalSharedPresentation.ts');
const {fdPresentationStyles}=load(theme+'fdPresentation.ts');
const styles={...operationalSharedStyles,...operationalSharedStyles['@layer components'],...fdPresentationStyles};
const styleFile=theme+'operationalSharedPresentation.ts';
const contracts = {
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/editPanel.tsx": {
    "beforeSha256": "dfa673dec8a8dff3c42b0642816dd388c6d80b8fe9c20ac722e0db8d3333f8f6",
    "edits": [
      {
        "offset": 407,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1590,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2037,
        "before": "        backgroundColor: `${darkMode ? palette.grey[700] : '#e9eef3' }`, \n",
        "after": "        backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 2386,
        "before": "        sx={{ backgroundColor: `${darkMode ? palette.primary.light : palette.grey[800]}`, width: '1px', height: '100%' }} />\n",
        "after": "        sx={{ backgroundColor: `var(--nex-color-border)`, width: '1px', height: '100%' }} />\n"
      },
      {
        "offset": 5189,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/filtersBar.tsx": {
    "beforeSha256": "bd7d125c11cbb84cb550c4f1e21bf22276e5e8a0f138f842486f5a801070c74a",
    "edits": [
      {
        "offset": 385,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1478,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4467,
        "before": "            backgroundColor: `${darkMode ? palette.grey[700] : palette.primary.light}`,\n",
        "after": "            backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 13220,
        "before": "                            darkMode ? palette.grey[800] : palette.grey[300]\n                            : darkMode ? palette.grey[500] : palette.grey[600]}`\n",
        "after": "                            'var(--nex-color-disabled-text)'\n                            : 'var(--nex-color-text-muted)'}`\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/virtualizedCategoryFilter.js": {
    "beforeSha256": "1f731a3896a21f2406958cc014b6a15134393a5ee3bf3f295dff9bea5bd3600d",
    "edits": [
      {
        "offset": 601,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 3773,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 6702,
        "before": "                            darkMode ? palette.grey[900] : palette.grey[400]\n                            : darkMode ? palette.grey[800] : palette.grey[200]}`, borderRadius: 2\n",
        "after": "                            'var(--nex-color-disabled-bg)'\n                            : 'var(--nex-color-surface-subtle)'}`, borderRadius: 2\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/index.js": {
    "beforeSha256": "3a3c4fb995ab8e992f5a877798a8a641997f794e0649412e0e13133da7edeabe",
    "edits": [
      {
        "offset": 1059,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 1234,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/BlockView_Card.js": {
    "beforeSha256": "d4428d38a1f7dd842a8b633af8a964d0cebb874a5b9765c9168995e67375e7df",
    "edits": [
      {
        "offset": 452,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1013,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3249,
        "before": "            '&:hover': { backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}` } }}>\n",
        "after": "            '&:hover': { backgroundColor: `var(--nex-color-hover)` } }}>\n"
      },
      {
        "offset": 11811,
        "before": "                        sx={{ backgroundColor: `${darkMode ? palette.grey[900]: '#fff6e7'}`, borderRadius: 2, padding: 1 }}>\n",
        "after": "                        sx={{ backgroundColor: `var(--nex-color-warning-soft)`, borderRadius: 2, padding: 1 }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/TableView_Card.js": {
    "beforeSha256": "e4d9a7a1d368fa31970a8603a949004c99e5255515c611765233e42e898b1745",
    "edits": [
      {
        "offset": 603,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1121,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3366,
        "before": "            '&:hover': { backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}` } }}\n",
        "after": "            '&:hover': { backgroundColor: `var(--nex-color-hover)` } }}\n"
      },
      {
        "offset": 11758,
        "before": "                                mt='auto' sx={{ backgroundColor: `${darkMode ? palette.grey[900]: '#fff6e7'}`, borderRadius: 2, padding: 1 }}>\n",
        "after": "                                mt='auto' sx={{ backgroundColor: `var(--nex-color-warning-soft)`, borderRadius: 2, padding: 1 }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/actionsBar/index.js": {
    "beforeSha256": "17699c60de76a1b8ef47508c15166cb2b2e453886288f8819124eddf81e0d099",
    "edits": [
      {
        "offset": 622,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1102,
        "before": "    const palette = MainTheme().palette;\n    const { trasparent } = palette;\n",
        "after": "    const trasparent = \"transparent\";\n"
      },
      {
        "offset": 2611,
        "before": "            style={{ backgroundColor: palette.primary.light, padding: '2px 20px', borderRadius: 15, flexWrap: \"wrap\" }}\n",
        "after": "            style={{ backgroundColor: 'var(--nex-color-accent-soft)', padding: '2px 20px', borderRadius: 15, flexWrap: \"wrap\" }}\n"
      },
      {
        "offset": 2809,
        "before": "                {genIconButton('annulla selezione', 'IconButton', icon_close({ color: `${darkMode ? palette.white.main : \"\"}`}), () => MakeEmptySelection())}\n                {genIconButton('salva i cambiamenti', 'IconButton', icon_save({ color: `${darkMode ? palette.white.main : \"\"}`}), () => SetParamOnBlock(temp_param))}\n",
        "after": "                {genIconButton('annulla selezione', 'IconButton', icon_close({ color: `var(--nex-color-text-primary)`}), () => MakeEmptySelection())}\n                {genIconButton('salva i cambiamenti', 'IconButton', icon_save({ color: `var(--nex-color-text-primary)`}), () => SetParamOnBlock(temp_param))}\n"
      },
      {
        "offset": 5126,
        "before": "                    style={!marginVisibility ? {backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`, \n",
        "after": "                    style={!marginVisibility ? {backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 5280,
        "before": "                    sx={{ m: 1, width: '10ch', color: '#fff' }}\n",
        "after": "                    sx={{ m: 1, width: '10ch', color: \"var(--nex-color-text-primary)\" }}\n"
      },
      {
        "offset": 6029,
        "before": "                        data-tooltip-content='Questo elemento ha funzionalità multiple'>{icon_multiFunction({ color: `${darkMode ? \"white\" : 'black'}`})}</span>\n",
        "after": "                        data-tooltip-content='Questo elemento ha funzionalità multiple'>{icon_multiFunction({ color: \"var(--nex-color-text-primary)\"})}</span>\n"
      },
      {
        "offset": 6452,
        "before": "                    style={!ribassoVisibility ? {backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`, \n",
        "after": "                    style={!ribassoVisibility ? {backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 6641,
        "before": "                        startAdornment: <Stack direction='row' sx={{ borderRight: '1px solid #ccc' }}>\n",
        "after": "                        startAdornment: <Stack direction='row' sx={{ borderRight: '1px solid var(--nex-color-border)' }}>\n"
      },
      {
        "offset": 6964,
        "before": "                                backgroundColor: `${!temp_param.ribasso_type ? palette.primary.dark : trasparent}`, p: 0.5, borderRadius: 1 }}\n",
        "after": "                                backgroundColor: `${!temp_param.ribasso_type ? 'var(--nex-color-accent)' : trasparent}`, p: 0.5, borderRadius: 1 }}\n"
      },
      {
        "offset": 7158,
        "before": "                                {icon_percent({ width: 15, height: 15, color: `${!temp_param.ribasso_type ? palette.primary.contrastText : palette.primary.dark}`})}</InputAdornment>\n",
        "after": "                                {icon_percent({ width: 15, height: 15, color: `${!temp_param.ribasso_type ? 'var(--nex-color-accent-contrast)' : 'var(--nex-color-accent-ink)'}`})}</InputAdornment>\n"
      },
      {
        "offset": 7556,
        "before": "                                backgroundColor: `${temp_param.ribasso_type ? palette.primary.dark : trasparent}`, p: 0.5, borderRadius: 1 }}\n                            position=\"start\">{icon_eurSymbol({ width: 15, height: 15, color: `${temp_param.ribasso_type ? palette.primary.contrastText : palette.primary.dark}` })}</InputAdornment>\n",
        "after": "                                backgroundColor: `${temp_param.ribasso_type ? 'var(--nex-color-accent)' : trasparent}`, p: 0.5, borderRadius: 1 }}\n                            position=\"start\">{icon_eurSymbol({ width: 15, height: 15, color: `${temp_param.ribasso_type ? 'var(--nex-color-accent-contrast)' : 'var(--nex-color-accent-ink)'}` })}</InputAdornment>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/extraPanel/detailsDist.tsx": {
    "beforeSha256": "9d9efd495f8a62a2d12d3e62922848054d36224d4da630722cfc8c279b1c5e35",
    "edits": [
      {
        "offset": 639,
        "before": "        <h3 className=\"text-[1.3rem] mb-2 font-semibold text-slate-800 dark:text-slate-100\">\n",
        "after": "        <h3 className=\"text-[1.3rem] mb-2 font-semibold nex-op-text\">\n"
      },
      {
        "offset": 795,
        "before": "            <p className=\"m-0 text-base font-light text-[#344767] dark:text-slate-300\">\n",
        "after": "            <p className=\"m-0 text-base font-light nex-op-secondary\">\n"
      },
      {
        "offset": 905,
        "before": "            <p className=\"m-0 text-base font-light ml-auto text-slate-700 dark:text-slate-200\">\n",
        "after": "            <p className=\"m-0 text-base font-light ml-auto nex-op-text\">\n"
      },
      {
        "offset": 1160,
        "before": "            <p className=\"m-0 text-base font-light text-[#344767] dark:text-slate-300\">\n",
        "after": "            <p className=\"m-0 text-base font-light nex-op-secondary\">\n"
      },
      {
        "offset": 1277,
        "before": "            <p className=\"m-0 text-base font-light ml-auto text-slate-700 dark:text-slate-200\">\n",
        "after": "            <p className=\"m-0 text-base font-light ml-auto nex-op-text\">\n"
      },
      {
        "offset": 1874,
        "before": "                    <span className=\"block w-full h-px bg-slate-200 dark:bg-neutral-600 m-0\" />\n",
        "after": "                    <span className=\"block w-full h-px nex-op-finance-divider m-0\" />\n"
      },
      {
        "offset": 2339,
        "before": "        <p className=\"text-sm font-medium leading-[1.57] tracking-[0.007em] text-slate-500\">\n",
        "after": "        <p className=\"text-sm font-medium leading-[1.57] tracking-[0.007em] nex-op-muted\">\n"
      },
      {
        "offset": 2466,
        "before": "        <p className=\"text-sm font-medium leading-[1.57] tracking-[0.007em] ml-auto text-slate-700\">\n",
        "after": "        <p className=\"text-sm font-medium leading-[1.57] tracking-[0.007em] ml-auto nex-op-text\">\n"
      },
      {
        "offset": 3277,
        "before": "                <h3 className=\"text-[1.3rem] mb-2 font-semibold text-slate-800\">{e.da}</h3>\n",
        "after": "                <h3 className=\"text-[1.3rem] mb-2 font-semibold nex-op-text\">{e.da}</h3>\n"
      },
      {
        "offset": 3393,
        "before": "                <span className=\"block w-full h-px bg-slate-200 m-0\" aria-hidden=\"true\" />\n",
        "after": "                <span className=\"block w-full h-px nex-op-finance-divider m-0\" aria-hidden=\"true\" />\n"
      },
      {
        "offset": 5499,
        "before": "                        <span className=\"text-slate-500\">{icon_info()}</span>\n",
        "after": "                        <span className=\"nex-op-muted\">{icon_info()}</span>\n"
      },
      {
        "offset": 5965,
        "before": "                            className=\"ml-auto text-slate-400 hover:text-slate-600\"\n",
        "after": "                            className=\"ml-auto nex-op-finance-close\"\n"
      },
      {
        "offset": 6182,
        "before": "                        <span className=\"block h-px w-full bg-slate-200 dark:bg-neutral-600 mb-4\" />\n",
        "after": "                        <span className=\"block h-px w-full nex-op-finance-divider mb-4\" />\n"
      },
      {
        "offset": 6857,
        "before": "                                    <p className=\"text-[0.94rem] text-slate-400 font-bold self-center\">\n",
        "after": "                                    <p className=\"text-[0.94rem] nex-op-muted font-bold self-center\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fatturati/components/StatsPanels.tsx": {
    "beforeSha256": "63fd3efa62fd027f4601a8a76cfe336aef2d79ee37fc26f94d96e5fc2bfe9bb6",
    "edits": [
      {
        "offset": 9308,
        "before": "                        <div className=\"text-xs font-medium uppercase text-gray-500 dark:text-gray-400\">\n",
        "after": "                        <div className=\"text-xs font-medium uppercase nex-op-muted\">\n"
      },
      {
        "offset": 9471,
        "before": "                        <div className=\"text-md font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                        <div className=\"text-md font-semibold nex-op-text\">\n"
      },
      {
        "offset": 10008,
        "before": "                                    className=\"flex items-center justify-between gap-4 text-sm text-gray-600 dark:text-gray-300 md:min-w-[156px]\"\n",
        "after": "                                    className=\"flex items-center justify-between gap-4 text-sm nex-op-secondary md:min-w-[156px]\"\n"
      },
      {
        "offset": 10172,
        "before": "                                    <span className=\"text-xs font-medium text-gray-500 dark:text-gray-400\">\n",
        "after": "                                    <span className=\"text-xs font-medium nex-op-muted\">\n"
      },
      {
        "offset": 10351,
        "before": "                                    <span className=\"text-xs font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                                    <span className=\"text-xs font-semibold nex-op-text\">\n"
      },
      {
        "offset": 10730,
        "before": "                    <div className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                    <div className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 10873,
        "before": "                <div className=\"mt-auto flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300\">\n",
        "after": "                <div className=\"mt-auto flex flex-col gap-1 text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 12093,
        "before": "                                        ? \"bg-green-100 text-green-700\"\n                                        : \"bg-red-100 text-red-700\"\n",
        "after": "                                        ? \"nex-op-panel-success-bg nex-op-panel-success-text\"\n                                        : \"nex-op-panel-danger-bg nex-op-danger\"\n"
      },
      {
        "offset": 12550,
        "before": "                                <span className=\"text-xs text-gray-500\">\n",
        "after": "                                <span className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 13088,
        "before": "                    <div className=\"text-xs font-medium uppercase text-gray-500 dark:text-gray-400\">\n",
        "after": "                    <div className=\"text-xs font-medium uppercase nex-op-muted\">\n"
      },
      {
        "offset": 13237,
        "before": "                    <div className=\"text-md font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                    <div className=\"text-md font-semibold nex-op-text\">\n"
      },
      {
        "offset": 13412,
        "before": "                <div className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                <div className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 13708,
        "before": "                <div className=\"mt-2 flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300\">\n",
        "after": "                <div className=\"mt-2 flex flex-col gap-1 text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 15048,
        "before": "                                    ? \"bg-green-100 text-green-700\"\n                                    : \"bg-red-100 text-red-700\"\n",
        "after": "                                    ? \"nex-op-panel-success-bg nex-op-panel-success-text\"\n                                    : \"nex-op-panel-danger-bg nex-op-danger\"\n"
      },
      {
        "offset": 15475,
        "before": "                            <span className=\"text-xs text-gray-500\">\n",
        "after": "                            <span className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 16038,
        "before": "                            <div className=\"text-xs font-medium uppercase text-gray-500 dark:text-gray-400\">\n",
        "after": "                            <div className=\"text-xs font-medium uppercase nex-op-muted\">\n"
      },
      {
        "offset": 16213,
        "before": "                            <div className=\"text-md font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                            <div className=\"text-md font-semibold nex-op-text\">\n"
      },
      {
        "offset": 16420,
        "before": "                        <div className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                        <div className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 16567,
        "before": "                        <div className=\"mt-2 flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300\">\n",
        "after": "                        <div className=\"mt-2 flex flex-col gap-1 text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 17361,
        "before": "                            <div className=\"text-xs font-medium uppercase text-gray-500 dark:text-gray-400\">\n",
        "after": "                            <div className=\"text-xs font-medium uppercase nex-op-muted\">\n"
      },
      {
        "offset": 17534,
        "before": "                            <div className=\"text-md font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                            <div className=\"text-md font-semibold nex-op-text\">\n"
      },
      {
        "offset": 17744,
        "before": "                        <div className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                        <div className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 18137,
        "before": "                <div className=\"text-xs font-medium uppercase text-gray-500 dark:text-gray-400\">\n",
        "after": "                <div className=\"text-xs font-medium uppercase nex-op-muted\">\n"
      },
      {
        "offset": 18280,
        "before": "                <div className=\"text-2xl font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                <div className=\"text-2xl font-semibold nex-op-text\">\n"
      },
      {
        "offset": 18461,
        "before": "                <div className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                <div className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 18616,
        "before": "                <div className=\"mt-2 flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-300\">\n",
        "after": "                <div className=\"mt-2 flex flex-col gap-2 text-sm nex-op-secondary\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fatturati/components/TopBar.tsx": {
    "beforeSha256": "6b8f0f18a8f15729dc125d408dc5e1e1e0d88fd54886c2fd20ec5b5381822e5e",
    "edits": [
      {
        "offset": 15342,
        "before": "                                    <span className=\"text-xs text-sky-500 ml-1 font-bold\">\n",
        "after": "                                    <span className=\"text-xs nex-op-accent ml-1 font-bold\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fatturati/components/charts/BarChart.tsx": {
    "beforeSha256": "4b2bc5309b5221524d12431c262d577b7a0f5776e1dd6ca79fb4749e91ac9fbe",
    "edits": [
      {
        "offset": 5742,
        "before": "            ? \"border-emerald-200/80 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100\"\n",
        "after": "            ? \"nex-op-panel-success-border nex-op-panel-success-bg nex-op-panel-success-text\"\n"
      },
      {
        "offset": 5867,
        "before": "                ? \"border-slate-200/70 bg-slate-50/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300\"\n                : \"border-slate-200/80 bg-white/80 text-slate-900 shadow-sm dark:border-white/10 dark:bg-neutral-950/35 dark:text-slate-100\";\n",
        "after": "                ? \"nex-op-border nex-op-panel-subtle nex-op-text\"\n                : \"nex-op-border nex-op-panel-surface nex-op-text shadow-sm\";\n"
      },
      {
        "offset": 6095,
        "before": "            <div className=\"text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400\">\n",
        "after": "            <div className=\"text-[10px] font-medium uppercase tracking-[0.12em] nex-op-muted\">\n"
      },
      {
        "offset": 6419,
        "before": "    <div className=\"flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400\">\n",
        "after": "    <div className=\"flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed nex-op-border nex-op-panel-subtle text-center text-sm nex-op-muted\">\n"
      },
      {
        "offset": 10027,
        "before": "                        <span className=\"grid h-8 w-8 place-items-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10\">\n",
        "after": "                        <span className=\"grid h-8 w-8 place-items-center rounded-2xl nex-op-panel-subtle nex-op-text shadow-sm\">\n"
      },
      {
        "offset": 10370,
        "before": "                                <h3 className=\"text-sm font-semibold text-slate-950 dark:text-white\">{title}</h3>\n                                <span className=\"rounded-full border border-slate-200 bg-white/70 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400\">\n",
        "after": "                                <h3 className=\"text-sm font-semibold nex-op-text\">{title}</h3>\n                                <span className=\"rounded-full border nex-op-border nex-op-panel-surface px-2 py-0.5 text-[11px] font-medium nex-op-muted\">\n"
      },
      {
        "offset": 10801,
        "before": "                            <p className=\"mt-1 text-xs text-slate-500 dark:text-slate-400\">\n",
        "after": "                            <p className=\"mt-1 text-xs nex-op-muted\">\n"
      },
      {
        "offset": 12343,
        "before": "                    className=\"pb-4 w-full flex-1 bg-white/55 dark:bg-neutral-950/20\"\n",
        "after": "                    className=\"pb-4 w-full flex-1 nex-op-panel-surface\"\n"
      },
      {
        "offset": 13041,
        "before": "                                    <stop offset=\"0%\" stopColor=\"#3b82f6\" stopOpacity={0.95} />\n                                    <stop offset=\"100%\" stopColor=\"#3b82f6\" stopOpacity={0.9} />\n",
        "after": "                                    <stop offset=\"0%\" stopColor=\"var(--nex-color-info)\" stopOpacity={0.95} />\n                                    <stop offset=\"100%\" stopColor=\"var(--nex-color-info)\" stopOpacity={0.9} />\n"
      },
      {
        "offset": 13418,
        "before": "                                    <stop offset=\"0%\" stopColor=\"#14b8a6\" stopOpacity={0.9} />\n                                    <stop offset=\"100%\" stopColor=\"#14b8a6\" stopOpacity={0.9} />\n",
        "after": "                                    <stop offset=\"0%\" stopColor=\"var(--nex-color-core-ink)\" stopOpacity={0.9} />\n                                    <stop offset=\"100%\" stopColor=\"var(--nex-color-core-ink)\" stopOpacity={0.9} />\n"
      },
      {
        "offset": 13926,
        "before": "                                stroke=\"rgba(148, 163, 184, 0.34)\"\n",
        "after": "                                stroke=\"var(--nex-color-border)\"\n"
      },
      {
        "offset": 14346,
        "before": "                                tick={{ fontSize: 9, fill: \"#64748b\" }}\n",
        "after": "                                tick={{ fontSize: 9, fill: \"var(--nex-color-text-muted)\" }}\n"
      },
      {
        "offset": 14552,
        "before": "                                tick={{ fontSize: 11, fill: \"#64748b\" }}\n",
        "after": "                                tick={{ fontSize: 11, fill: \"var(--nex-color-text-muted)\" }}\n"
      },
      {
        "offset": 15193,
        "before": "                                    tick={{ fontSize: 11, fill: \"#64748b\" }}\n",
        "after": "                                    tick={{ fontSize: 11, fill: \"var(--nex-color-text-muted)\" }}\n"
      },
      {
        "offset": 15697,
        "before": "                                cursor={{ fill: \"rgba(15, 23, 42, 0.06)\" }} offset={8}\n",
        "after": "                                cursor={{ fill: \"var(--nex-color-hover)\" }} offset={8}\n"
      },
      {
        "offset": 16531,
        "before": "                                        <div className=\"w-[210px] rounded-xl border border-white/10 bg-slate-950/95 p-2 text-[11px] text-white shadow-2xl backdrop-blur-xl\">\n                                            <div className=\"mb-2 border-b border-white/10 pb-2\">\n                                                <div className=\"text-[11px] uppercase tracking-[0.14em] text-slate-400\">\n",
        "after": "                                        <div className=\"w-[210px] rounded-xl border nex-op-border nex-op-profile-tooltip p-2 text-[11px] nex-op-text shadow-2xl backdrop-blur-xl\">\n                                            <div className=\"mb-2 border-b nex-op-border pb-2\">\n                                                <div className=\"text-[11px] uppercase tracking-[0.14em] nex-op-muted\">\n"
      },
      {
        "offset": 17421,
        "before": "                                                <div className=\"mb-2 flex justify-between gap-3 rounded-xl bg-white/5 px-2 py-1.5\">\n                                                    <span className=\"text-slate-300\">\n",
        "after": "                                                <div className=\"mb-2 flex justify-between gap-3 rounded-xl nex-op-panel-subtle px-2 py-1.5\">\n                                                    <span className=\"nex-op-secondary\">\n"
      },
      {
        "offset": 18355,
        "before": "                                                    <span className=\"text-slate-300\">Fatturato</span>\n",
        "after": "                                                    <span className=\"nex-op-secondary\">Fatturato</span>\n"
      },
      {
        "offset": 18863,
        "before": "                                                            <span className=\"text-slate-300\">Utile</span>\n",
        "after": "                                                            <span className=\"nex-op-secondary\">Utile</span>\n"
      },
      {
        "offset": 19266,
        "before": "                                                            <span className=\"text-slate-300\">Margine %</span>\n",
        "after": "                                                            <span className=\"nex-op-secondary\">Margine %</span>\n"
      },
      {
        "offset": 19776,
        "before": "                                                    <span className=\"text-slate-300\">Quantità</span>\n",
        "after": "                                                    <span className=\"nex-op-secondary\">Quantità</span>\n"
      },
      {
        "offset": 20147,
        "before": "                                                    <span className=\"text-slate-300\">Quota fatturato</span>\n",
        "after": "                                                    <span className=\"nex-op-secondary\">Quota fatturato</span>\n"
      },
      {
        "offset": 22523,
        "before": "                                        stroke=\"#94a3b8\"\n",
        "after": "                                        stroke=\"var(--nex-color-text-secondary)\"\n"
      },
      {
        "offset": 22930,
        "before": "                    <footer className=\"flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400\">\n",
        "after": "                    <footer className=\"flex flex-wrap items-center justify-between gap-2 text-[10px] nex-op-muted\">\n"
      },
      {
        "offset": 23202,
        "before": "                                <span className=\"h-2 w-2 rounded-full bg-blue-500\" />\n",
        "after": "                                <span className=\"h-2 w-2 rounded-full nex-op-info-dot\" />\n"
      },
      {
        "offset": 23542,
        "before": "                                        <span className=\"h-2 w-2 rounded-full bg-teal-500\" />\n",
        "after": "                                        <span className=\"h-2 w-2 rounded-full nex-op-finance-series-profit\" />\n"
      },
      {
        "offset": 23831,
        "before": "                                        <span className=\"h-2 w-2 rounded-full bg-slate-400\" />\n",
        "after": "                                        <span className=\"h-2 w-2 rounded-full nex-op-finance-series-margin\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fatturati/components/charts/LineChart.tsx": {
    "beforeSha256": "dcaffab5f610a80dac2721b92a5ce95e2770757c6678c9125642ab075b99b10e",
    "edits": [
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
    ]
  },
  "apps/nex-legacy/src/layouts/fatturati/index.tsx": {
    "beforeSha256": "c03ffd26d0506386e9ce5c1f6b0e9dfb68b16b738149b7f103361ca259c359b9",
    "edits": [
      {
        "offset": 47693,
        "before": "                                <div className=\"w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                                <div className=\"w-full h-full min-h-[350px] nex-op-skeleton rounded animate-pulse\" />\n"
      },
      {
        "offset": 48923,
        "before": "                                <div className=\"w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                                <div className=\"w-full h-full min-h-[350px] nex-op-skeleton rounded animate-pulse\" />\n"
      },
      {
        "offset": 49641,
        "before": "                    <div className=\"w-full h-full min-h-[350px] bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                    <div className=\"w-full h-full min-h-[350px] nex-op-skeleton rounded animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/filters/index.js": {
    "beforeSha256": "56135607fc56c867aacf2eafb864f5651cdc07c0883c53bc972d29633c97f308",
    "edits": [
      {
        "offset": 763,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1430,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 11179,
        "before": "                                            icon={icon_back({ color: `${palette.error.main}` })} func={() => {\n",
        "after": "                                            icon={icon_back({ color: `var(--nex-color-danger)` })} func={() => {\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/index.js": {
    "beforeSha256": "01211a58f6372ec001011da1c7a60d12c62df559e60a444450693592d681a972",
    "edits": [
      {
        "offset": 1548,
        "before": "import { MainTheme } from 'assets/settingsTheme.tsx';\n",
        "after": ""
      },
      {
        "offset": 2173,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 9684,
        "before": "                                                justifyContent='center' gap={2} sx={{ backgroundColor: `${darkMode ? '#151515' : palette.white.main}`, borderRadius: 2 }}>\n",
        "after": "                                                justifyContent='center' gap={2} sx={{ backgroundColor: `var(--nex-color-surface)`, borderRadius: 2 }}>\n"
      },
      {
        "offset": 11048,
        "before": "                                                    justifyContent='center' gap={2} sx={{ backgroundColor: `${darkMode ? '#151515' : palette.white.main}`, borderRadius: 2 }}>\n",
        "after": "                                                    justifyContent='center' gap={2} sx={{ backgroundColor: `var(--nex-color-surface)`, borderRadius: 2 }}>\n"
      },
      {
        "offset": 32282,
        "before": "                                    background: `linear-gradient(17deg, ${darkMode ? palette.dark.main : palette.white.main} 33%,\n                                    ${indexKey != 0 ? difFatturato < 0 ? '#ca673929' : '#c4eac47d' : '#fff'} 110%)`\n",
        "after": "                                    background: `linear-gradient(17deg, var(--nex-color-surface) 33%,\n                                    ${indexKey != 0 ? difFatturato < 0 ? 'var(--nex-color-danger-soft)' : 'var(--nex-color-success-soft)' : 'var(--nex-color-surface)'} 110%)`\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/requestFido/index.js": {
    "beforeSha256": "13d96af559bddeaddf0b16eb8b441240bfaee9128d2d46f63ad9921a479738cc",
    "edits": [
      {
        "offset": 3847,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 4873,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 28418,
        "before": "                    color: `${darkMode ? palette.white.main : palette.black.main}`, borderColor: '#ccc',\n",
        "after": "                    color: `var(--nex-color-text-primary)`, borderColor: 'var(--nex-color-border)',\n"
      },
      {
        "offset": 32002,
        "before": "            sx={{ backgroundColor: `${darkMode ? palette.dark.main : '#f9f9f9'}`, borderRadius: 5, zIndex: 1 }} gap={2}>\n",
        "after": "            sx={{ backgroundColor: `var(--nex-color-surface-subtle)`, borderRadius: 5, zIndex: 1 }} gap={2}>\n"
      },
      {
        "offset": 33490,
        "before": "                                            border: `1px solid ${darkMode ? palette.grey[700] : palette.grey[400]}`, color: `${darkMode ? palette.grey[700] : palette.grey[400]}`,\n",
        "after": "                                            border: `1px solid var(--nex-color-border-strong)`, color: \"var(--nex-color-text-muted)\",\n"
      },
      {
        "offset": 35082,
        "before": "                    background: `${darkMode ? palette.grey[900] : '#f5fdff'}`,\n                    border: `1px solid ${darkMode ? palette.black.main : '#d2f6ff'}`, borderRadius: 2, marginTop: 'auto'\n",
        "after": "                    background: `var(--nex-color-info-soft)`,\n                    border: `1px solid var(--nex-color-info)`, borderRadius: 2, marginTop: 'auto'\n"
      },
      {
        "offset": 35979,
        "before": "                        border: `1px solid ${darkMode ? palette.warning.main : palette.warning.main}`, borderRadius: 2, mt: 1\n",
        "after": "                        border: `1px solid var(--nex-color-warning)`, borderRadius: 2, mt: 1\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/statusRequestedFidi/fidoStatusCard.js": {
    "beforeSha256": "c0559c7cee8ce41e2b3f6b9410e42258cb911b118a4b1bac304d532fdd11edcd",
    "edits": [
      {
        "offset": 597,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1476,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 5245,
        "before": "                                                backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[300]}`, borderRadius: 2, padding: 1\n",
        "after": "                                                backgroundColor: `var(--nex-color-surface-subtle)`, borderRadius: 2, padding: 1\n"
      },
      {
        "offset": 10697,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[400]}`,\n",
        "after": "                                backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 11141,
        "before": "                                color: \"#606060\"\n",
        "after": "                                color: \"var(--nex-color-text-secondary)\"\n"
      },
      {
        "offset": 12519,
        "before": "        <Card key={key_prop} id={`fido-status-card-${index}`} sx={{ width: '100%', background: `${darkMode ? palette.grey[800] : palette.grey[200]}` }}>\n",
        "after": "        <Card key={key_prop} id={`fido-status-card-${index}`} sx={{ width: '100%', background: `var(--nex-color-surface-subtle)` }}>\n"
      },
      {
        "offset": 12676,
        "before": "                sx={{ color: `${darkMode ? palette.white.main : palette.black.main} !important` }}\n",
        "after": "                sx={{ color: `var(--nex-color-text-primary) !important` }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/ChronologyPanel.tsx": {
    "beforeSha256": "8ec95f95bb8bb6b1e88d1af1e72f81024412d335e3d3d37777552a7d6ea46e02",
    "edits": [
      {
        "offset": 76,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 1139,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1333,
        "before": "            sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}` }}\n",
        "after": "            sx={{ backgroundColor: `var(--nex-color-surface-subtle)` }}\n"
      },
      {
        "offset": 2885,
        "before": "                            sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }}\n",
        "after": "                            sx={{ backgroundColor: `var(--nex-color-border)` }}\n"
      },
      {
        "offset": 3412,
        "before": "                                color={`${darkMode ? palette.grey[600] : palette.grey[200]}`}\n",
        "after": "                                color={`var(--nex-color-surface-subtle)`}\n"
      },
      {
        "offset": 3756,
        "before": "                                color={`${darkMode ? palette.grey[600] : palette.grey[200]}`}\n",
        "after": "                                color={`var(--nex-color-surface-subtle)`}\n"
      },
      {
        "offset": 3937,
        "before": "                <Divider sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />\n",
        "after": "                <Divider sx={{ backgroundColor: `var(--nex-color-border)` }} />\n"
      },
      {
        "offset": 5673,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/FidoRequestDetailsOverview.tsx": {
    "beforeSha256": "c30e4a34e46e85f98a6fd1cf275543efade6355a9d7e05dd0aa80feb06b2ac0d",
    "edits": [
      {
        "offset": 2550,
        "before": "    \"bg-neutral-200 text-neutral-600 dark:bg-neutral-700/60 dark:text-neutral-300\",\n    \"bg-amber-200 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300\",\n    \"bg-lime-200 text-lime-800 dark:bg-lime-400/20 dark:text-lime-300\",\n    \"bg-red-200 text-red-800 dark:bg-red-400/20 dark:text-red-300\",\n",
        "after": "    \"nex-op-panel-subtle nex-op-secondary\",\n    \"nex-op-panel-warning-bg nex-op-warning\",\n    \"nex-op-panel-success-bg nex-op-panel-success-text\",\n    \"nex-op-panel-danger-bg nex-op-danger\",\n"
      },
      {
        "offset": 2744,
        "before": "const DETAIL_ICON_CLASSES = \"h-5 w-5 text-slate-400 dark:text-slate-500\";\n",
        "after": "const DETAIL_ICON_CLASSES = \"h-5 w-5 nex-op-muted\";\n"
      },
      {
        "offset": 7729,
        "before": "            return <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">Non presente</p>;\n",
        "after": "            return <p className=\"text-[11px] nex-op-muted\">Non presente</p>;\n"
      },
      {
        "offset": 8049,
        "before": "                        className=\"rounded-lg border border-neutral-200/70 p-2 dark:border-neutral-800/70\"\n",
        "after": "                        className=\"rounded-lg border nex-op-border p-2\"\n"
      },
      {
        "offset": 8914,
        "before": "            return <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">Non presente</p>;\n",
        "after": "            return <p className=\"text-[11px] nex-op-muted\">Non presente</p>;\n"
      },
      {
        "offset": 9433,
        "before": "                        <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                        <p className=\"text-[11px] nex-op-muted\">\n"
      },
      {
        "offset": 10111,
        "before": "                        <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                        <p className=\"text-[11px] nex-op-muted\">\n"
      },
      {
        "offset": 10343,
        "before": "                            className=\"border-l border-neutral-200 pl-3 dark:border-neutral-800\"\n",
        "after": "                            className=\"border-l nex-op-border pl-3\"\n"
      },
      {
        "offset": 11388,
        "before": "                    <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">Fido richiesto</p>\n",
        "after": "                    <p className=\"text-[11px] nex-op-muted\">Fido richiesto</p>\n"
      },
      {
        "offset": 12727,
        "before": "                    <p className=\"text-lg font-semibold text-sky-700 dark:text-sky-300\">\n",
        "after": "                    <p className=\"text-lg font-semibold nex-op-info\">\n"
      },
      {
        "offset": 15164,
        "before": "                                        <span className=\"text-right text-[11px] font-semibold text-neutral-900 dark:text-neutral-100\">\n",
        "after": "                                        <span className=\"text-right text-[11px] font-semibold nex-op-text\">\n"
      },
      {
        "offset": 15531,
        "before": "                                <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                                <p className=\"text-[11px] nex-op-muted\">\n"
      },
      {
        "offset": 17948,
        "before": "                            <p className=\"text-[11px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                            <p className=\"text-[11px] nex-op-muted\">\n"
      },
      {
        "offset": 22216,
        "before": "            className={`${scrollOverviewAnimStatus ? \"shadow-none\" : \"shadow-[0_-2rem_2rem_rgba(0,0,0,0.14)]\"} flex w-full gap-2 rounded-b-2xl border-t border-neutral-200/80 bg-white/90 p-4 transition-shadow dark:border-neutral-800/80 dark:bg-neutral-900/90`}\n",
        "after": "            className={`${scrollOverviewAnimStatus ? \"shadow-none\" : \"nex-op-finance-top-shadow\"} flex w-full gap-2 rounded-b-2xl border-t nex-op-border nex-op-panel-translucent p-4 transition-shadow`}\n"
      },
      {
        "offset": 22847,
        "before": "                        className=\"fixed inset-0 z-40 cursor-default bg-black/35 dark:bg-black/55\"\n",
        "after": "                        className=\"fixed inset-0 z-40 cursor-default nex-op-portfolio-backdrop\"\n"
      },
      {
        "offset": 24159,
        "before": "                            {!isActive && <div aria-hidden=\"true\" className=\"absolute inset-0 z-50 bg-black/5\" />}\n",
        "after": "                            {!isActive && <div aria-hidden=\"true\" className=\"absolute inset-0 z-50 nex-op-finance-scrim-light\" />}\n"
      },
      {
        "offset": 31549,
        "before": "                                                                className=\"h-10 w-px bg-neutral-200 dark:bg-neutral-700\"\n",
        "after": "                                                                className=\"h-10 w-px nex-op-panel-subtle\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/FidoRequestRow.tsx": {
    "beforeSha256": "480818a08f12d7cdf9c6475013e97b817fdc2fbbf12b5f92d6d0dfd24554e788",
    "edits": [
      {
        "offset": 163,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 1526,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1821,
        "before": "    const borderLeft = \"border-l border-neutral-300/70 dark:border-white/10 pl-4\";\n",
        "after": "    const borderLeft = \"border-l nex-op-border pl-4\";\n"
      },
      {
        "offset": 2288,
        "before": "            className=\"flex w-full flex-row items-center gap-2 overflow-x-auto overflow-y-hidden p-2 text-slate-700 transition-colors !justify-start cursor-pointer active:bg-neutral-200 bg-white hover:bg-neutral-200 dark:bg-transparent dark:border dark:border-white/10 dark:text-neutral-100 dark:hover:bg-white/5 data-[selected=true]:bg-neutral-100 data-[selected=true]:hover:bg-neutral-100 dark:data-[selected=true]:ring-blue-400/20\"\n",
        "after": "            className=\"flex w-full flex-row items-center gap-2 overflow-x-auto overflow-y-hidden p-2 nex-op-text transition-colors !justify-start cursor-pointer nex-op-finance-row dark:border\"\n"
      },
      {
        "offset": 2900,
        "before": "                        color: darkMode ? palette.grey[400] : palette.grey[700],\n",
        "after": "                        color: 'var(--nex-color-text-secondary)',\n"
      },
      {
        "offset": 3988,
        "before": "                <p className=\"text-base font-semibold text-slate-700 dark:text-neutral-100\">\n",
        "after": "                <p className=\"text-base font-semibold nex-op-text\">\n"
      },
      {
        "offset": 4482,
        "before": "                    <p className=\"text-left text-base font-semibold text-slate-700 dark:text-neutral-100\">\n",
        "after": "                    <p className=\"text-left text-base font-semibold nex-op-text\">\n"
      },
      {
        "offset": 5514,
        "before": "                <p className=\"text-xl font-semibold text-slate-700 dark:text-neutral-100\">\n",
        "after": "                <p className=\"text-xl font-semibold nex-op-text\">\n"
      },
      {
        "offset": 5882,
        "before": "                    <span className=\"inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-neutral-200 px-3 font-semibold text-slate-700 dark:bg-neutral-800 dark:text-neutral-300\">\n",
        "after": "                    <span className=\"inline-flex min-h-10 min-w-10 items-center justify-center rounded-full nex-op-panel-subtle px-3 font-semibold nex-op-text\">\n"
      },
      {
        "offset": 6287,
        "before": "                            color: darkMode ? palette.grey[400] : palette.grey[700],\n",
        "after": "                            color: 'var(--nex-color-text-secondary)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/FiltersBar.tsx": {
    "beforeSha256": "e67499f62f13fb4f2465e4fb62b754a9fc8e8b90c4abeb2bddcbed8a135aeab7",
    "edits": [
      {
        "offset": 510,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 1676,
        "before": "const FILTER_LABEL_SURFACE_CLASS = \"dark:[&_label]:!bg-neutral-900\";\n",
        "after": "const FILTER_LABEL_SURFACE_CLASS = \"nex-op-finance-filter-label\";\n"
      },
      {
        "offset": 2040,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 12875,
        "before": "                          border border-neutral-300 dark:border-neutral-600\n                          accent-blue-600 dark:accent-yellow-500\n                          bg-white dark:bg-neutral-800\n",
        "after": "                          border nex-op-field-border\n                          nex-op-native-choice\n                          nex-op-panel-surface\n"
      },
      {
        "offset": 13059,
        "before": "                          hover:border-neutral-400 dark:hover:border-neutral-500\n                          focus:outline-none focus:ring-2 focus:ring-yellow-500/40\n",
        "after": "                          nex-op-profile-border-hover\n                          focus:outline-none focus:ring-2 nex-op-finance-focus\n"
      },
      {
        "offset": 14766,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,\n",
        "after": "                                backgroundColor: `var(--nex-color-border-strong)`,\n"
      },
      {
        "offset": 15157,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,\n",
        "after": "                                backgroundColor: `var(--nex-color-border-strong)`,\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/NotePanel.tsx": {
    "beforeSha256": "fa608765f9353432b45abcc1076c93d14a4bb7940a3452c23ec6ebc73118c86d",
    "edits": [
      {
        "offset": 239,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 805,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/VirtuosoGridVI.tsx": {
    "beforeSha256": "a0ac6e6a88ca599772f0259cdf498d3259e9cda355168fa651ea620422ebaff4",
    "edits": [
      {
        "offset": 514,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 2729,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 8009,
        "before": "                                background: palette.background.default,\n",
        "after": "                                background: 'var(--nex-color-bg-app)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/marketing/gruppi-mailUp/index.tsx": {
    "beforeSha256": "0b726f05761883c97611a7385a8ba5ffe2fafcdc9fbcbb93dd6d4a3a2e30a78d",
    "edits": [
      {
        "offset": 746,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 8137,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 17451,
        "before": "    // darkMode ? palette.grey[800] : palette.grey[200]\n",
        "after": "    // Use the shared surface-subtle role when an explicit background is needed.\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/inserimentoOFFB/components/Form.tsx": {
    "beforeSha256": "17d03de20fad0c65aba2e4558f1a4b03b57fa4687278a2ea3a7331a512523879",
    "edits": [
      {
        "offset": 5810,
        "before": "                            Tipo di Ordine <span className=\"text-red-500\">*</span>\n",
        "after": "                            Tipo di Ordine <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 6516,
        "before": "                            Numero Ordine <span className=\"text-red-500\">*</span>\n",
        "after": "                            Numero Ordine <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 7252,
        "before": "                            Quantità <span className=\"text-red-500\">*</span>\n",
        "after": "                            Quantità <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 7993,
        "before": "                            Mail apertura ticket <span className=\"text-red-500\">*</span>\n",
        "after": "                            Mail apertura ticket <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 8968,
        "before": "                            Richiesta <span className=\"text-red-500\">*</span>\n",
        "after": "                            Richiesta <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 9160,
        "before": "                            className={`border rounded-md w-full h-32 p-2 text-sm resize-none dark:bg-neutral-900 dark:border-neutral-700 ${formState.descrizione.error ? 'border-red-500' : 'border-neutral-300'\n",
        "after": "                            className={`border rounded-md w-full h-32 p-2 text-sm resize-none nex-op-finance-field ${formState.descrizione.error ? 'nex-op-panel-danger-border' : 'nex-op-field-border'\n"
      },
      {
        "offset": 9836,
        "before": "                            <span className=\"text-xs text-red-500 ml-1.5\">{formState.descrizione.message}</span>\n",
        "after": "                            <span className=\"text-xs nex-op-danger ml-1.5\">{formState.descrizione.message}</span>\n"
      },
      {
        "offset": 10223,
        "before": "                            className=\"border rounded-md w-full h-32 p-2 text-sm resize-none dark:bg-neutral-900 dark:border-neutral-700 border-neutral-300\"\n",
        "after": "                            className=\"border rounded-md w-full h-32 p-2 text-sm resize-none nex-op-finance-field nex-op-field-border\"\n"
      },
      {
        "offset": 10648,
        "before": "                    <p className=\"text-green-600 bg-green-50 dark:bg-green-900/20 p-3 rounded-md text-sm text-center\">\n",
        "after": "                    <p className=\"nex-op-panel-success-text nex-op-panel-success-bg p-3 rounded-md text-sm text-center\">\n"
      },
      {
        "offset": 10896,
        "before": "                    <p className=\"text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-md text-sm text-center\">\n",
        "after": "                    <p className=\"nex-op-danger nex-op-panel-danger-bg p-3 rounded-md text-sm text-center\">\n"
      },
      {
        "offset": 11089,
        "before": "                <p className=\"text-xs text-neutral-500 text-center\">\n                    I campi contrassegnati con <span className=\"text-red-500\">*</span> sono obbligatori.\n",
        "after": "                <p className=\"text-xs nex-op-muted text-center\">\n                    I campi contrassegnati con <span className=\"nex-op-danger\">*</span> sono obbligatori.\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/inserimentoOFFB/components/InfoPanel.tsx": {
    "beforeSha256": "e46c9cb11611178ee5bf98c6ce12bed845320239cdb68090f9cf170d3a33ecaa",
    "edits": [
      {
        "offset": 933,
        "before": "                    <span className=\"text-red-500 !text-xs/4\">Attenzione, gli LTI-TEST non sono più attivi da Aprile 2025, sono già stati resi noti i nuovi codici di lavorazione univoci, nel caso abbiate già inserito un LTI-TEST nell’FB lo dovete rimuovere e sostituire con un dei codici sottostanti (nel link ?).</span>\n                    <span className=\"text-red-500 !text-xs/4\">Il codice univoco inserito in FB verrà comunque controllato se adeguato alla lavorazione richiesta.</span>\n",
        "after": "                    <span className=\"nex-op-danger !text-xs/4\">Attenzione, gli LTI-TEST non sono più attivi da Aprile 2025, sono già stati resi noti i nuovi codici di lavorazione univoci, nel caso abbiate già inserito un LTI-TEST nell’FB lo dovete rimuovere e sostituire con un dei codici sottostanti (nel link ?).</span>\n                    <span className=\"nex-op-danger !text-xs/4\">Il codice univoco inserito in FB verrà comunque controllato se adeguato alla lavorazione richiesta.</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/ordiniFB/filter/FBFiltersVI.tsx": {
    "beforeSha256": "23e5df5134d664a586d440179932c7777716e78971d1aae1815f245794141612",
    "edits": [
      {
        "offset": 2743,
        "before": "                className=\"border border-gray-300 rounded px-3 py-1 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400\"\n",
        "after": "                className=\"border nex-op-field-border rounded px-3 py-1 text-sm cursor-pointer focus:outline-none focus:ring-2 nex-op-finance-focus\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/ordiniFB/filter/index.tsx": {
    "beforeSha256": "ef9b7997e6a7f728d320d01487cd52dde423aad599a8c2467597276dc7e0a989",
    "edits": [
      {
        "offset": 5182,
        "before": "                    <div className=\"border-l border-gray-300 h-auto\" />\n",
        "after": "                    <div className=\"border-l nex-op-field-border h-auto\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/ordiniFB/index.tsx": {
    "beforeSha256": "fcf25c649519f82749dd8ae92da284acd1e9cbe0e9fa5d67ea2d4fee6833dc8f",
    "edits": [
      {
        "offset": 11972,
        "before": "                        <div className='h-full shadow rounded bg-white'>\n",
        "after": "                        <div className='h-full shadow rounded nex-op-panel-surface'>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/extraPanel/comments.tsx": {
    "beforeSha256": "e939d22226d05e26fb49c23eaf1835b4b0a1b03453d4a32d9c6adc02b9e5a5c3",
    "edits": [
      {
        "offset": 291,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 785,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1425,
        "before": "            <Stack p={2} sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`, borderRadius: 3, direction: \"ltr\" }} height='fit-content'>\n                {message ? <p style={{ color: `${darkMode ? palette.white.main : palette.black.main}`, fontSize: \"0.9rem\", fontWeight: \"300\", maxWidth: \"60em\" }}\n",
        "after": "            <Stack p={2} sx={{ backgroundColor: `var(--nex-color-hover)`, borderRadius: 3, direction: \"ltr\" }} height='fit-content'>\n                {message ? <p style={{ color: `var(--nex-color-text-primary)`, fontSize: \"0.9rem\", fontWeight: \"300\", maxWidth: \"60em\" }}\n"
      },
      {
        "offset": 2744,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4735,
        "before": "            <PopupInfo title='Info Commenti' icon={icon_info({ color: `${darkMode ? palette.grey[600] : palette.grey[500]}` })}\n",
        "after": "            <PopupInfo title='Info Commenti' icon={icon_info({ color: `var(--nex-color-text-muted)` })}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/extraPanel/note.tsx": {
    "beforeSha256": "6ade55bd0c67ddddf959c2bfc4634b1ae50e6ea4b58f70587942438a0e9f5712",
    "edits": [
      {
        "offset": 1454,
        "before": "            className=\"fixed inset-0 z-50 flex items-center justify-center bg-black/60\"\n",
        "after": "            className=\"fixed inset-0 z-50 flex items-center justify-center nex-op-portfolio-backdrop\"\n"
      },
      {
        "offset": 1963,
        "before": "                        <span className=\"text-sm text-neutral-600 dark:text-neutral-400\">\n",
        "after": "                        <span className=\"text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 2113,
        "before": "                        <span className=\"text-xs text-neutral-400\">\n",
        "after": "                        <span className=\"text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/management/components/filters/index.tsx": {
    "beforeSha256": "6b94d59c5f47c25063b7a9dce9c1537854b8e458c2b867843146f869faf9f427",
    "edits": [
      {
        "offset": 1092,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 5016,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 8719,
        "before": "        \"& .MuiOutlinedInput-root div button\": { color: `${darkMode ? palette.grey[600] : ''}` }\n",
        "after": "        \"& .MuiOutlinedInput-root div button\": { color: `var(--nex-color-text-muted)` }\n"
      },
      {
        "offset": 9741,
        "before": "                <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40, }} />\n",
        "after": "                <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40, }} />\n"
      },
      {
        "offset": 10352,
        "before": "                            backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,\n",
        "after": "                            backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 10885,
        "before": "                            backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,\n",
        "after": "                            backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 11483,
        "before": "                <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40, }} />\n",
        "after": "                <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40, }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/management/components/overview.tsx": {
    "beforeSha256": "8ce068d25abb51c7cdc38cc03acb357b66d0bc5c3d688bd79d940662f1e1d929",
    "edits": [
      {
        "offset": 236,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 2974,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3754,
        "before": "            backgroundColor: `${darkMode ? '#1c1c1c' : palette.grey[300]}`, width: '90%', height: '90%', borderRadius: 5, p: 2,\n",
        "after": "            backgroundColor: `var(--nex-color-surface-subtle)`, width: '90%', height: '90%', borderRadius: 5, p: 2,\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/management/components/table/renderRow.tsx": {
    "beforeSha256": "524805c97403c4629f74ab6acfeac5da68b1ccd29f6dc51c9672507f0f6f6d26",
    "edits": [
      {
        "offset": 188,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 3818,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 5679,
        "before": "    const borderL = \"border-l border-neutral-300/70 dark:border-white/10 pl-4\";\n",
        "after": "    const borderL = \"border-l nex-op-border pl-4\";\n"
      },
      {
        "offset": 6024,
        "before": "        flex flex-row w-full items-center text-slate-700 dark:text-neutral-100 cursor-pointer gap-2\n        transition-colors active:bg-neutral-200 bg-white hover:bg-neutral-200 dark:bg-transparent dark:border dark:border-white/10 dark:hover:bg-white/5 \n        data-[selected=true]:bg-neutral-100 data-[selected=true]:hover:bg-neutral-100 dark:data-[selected=true]:ring-blue-400/20 p-2\">\n",
        "after": "        flex flex-row w-full items-center nex-op-text cursor-pointer gap-2\n        transition-colors nex-op-finance-row dark:border\n        p-2\">\n"
      },
      {
        "offset": 6645,
        "before": "                    <p className=\"text-[0.7rem] font-semibold text-slate-700 dark:text-neutral-100\">{elm.codiceFb}</p>\n",
        "after": "                    <p className=\"text-[0.7rem] font-semibold nex-op-text\">{elm.codiceFb}</p>\n"
      },
      {
        "offset": 7127,
        "before": "            <p className=\"text-base font-semibold text-slate-700 dark:text-neutral-100\">{elm.creata.da.username}</p>\n",
        "after": "            <p className=\"text-base font-semibold nex-op-text\">{elm.creata.da.username}</p>\n"
      },
      {
        "offset": 7516,
        "before": "                <p className=\"text-base font-semibold text-left text-slate-700 dark:text-neutral-100\">{elm.cliente.nome}</p>\n",
        "after": "                <p className=\"text-base font-semibold text-left nex-op-text\">{elm.cliente.nome}</p>\n"
      },
      {
        "offset": 8432,
        "before": "            <p className=\"text-xl font-semibold text-slate-700 dark:text-neutral-100\">{NumberToEuro({ convert: elm.prodotti.ordineTotale })}</p>\n",
        "after": "            <p className=\"text-xl font-semibold nex-op-text\">{NumberToEuro({ convert: elm.prodotti.ordineTotale })}</p>\n"
      },
      {
        "offset": 8710,
        "before": "                <span className=\"text-neutral-400 dark:text-neutral-500\"\n",
        "after": "                <span className=\"nex-op-secondary\"\n"
      },
      {
        "offset": 8921,
        "before": "                    {icon_note({ width: 25, height: 25, color: `${darkMode ? palette.grey[700] : palette.grey[500]}` })}</span>\n",
        "after": "                    {icon_note({ width: 25, height: 25, color: `var(--nex-color-text-secondary)` })}</span>\n"
      },
      {
        "offset": 10441,
        "before": "                    {icon_forum({ width: 25, height: 25, color: `${darkMode ? palette.grey[400] : palette.grey[700]}` })}\n",
        "after": "                    {icon_forum({ width: 25, height: 25, color: `var(--nex-color-text-secondary)` })}\n"
      },
      {
        "offset": 10927,
        "before": "                                    text-white\n                                    bg-red-600\n",
        "after": "\n                                    nex-op-finance-danger-fill\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/cartBar.tsx": {
    "beforeSha256": "d271836cb058deb764d3b48f20d521f4ca35a7a30859c0ec17b91e130f1424fc",
    "edits": [
      {
        "offset": 326,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1336,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4145,
        "before": "                        <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 45, }} />\n",
        "after": "                        <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 45, }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/client.tsx": {
    "beforeSha256": "71b851df3f0e2d15448b7e62f2148cf358fa9aceb02709fb5237284653c565c9",
    "edits": [
      {
        "offset": 392,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1594,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1869,
        "before": "        color: palette.grey[600]\n",
        "after": "        color: 'var(--nex-color-text-muted)'\n"
      },
      {
        "offset": 5298,
        "before": "                        sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}`, width: 'fit-content', }}\n",
        "after": "                        sx={{ backgroundColor: `var(--nex-color-surface-subtle)`, width: 'fit-content', }}\n"
      },
      {
        "offset": 6169,
        "before": "                                        color: `${palette.grey[500]}`\n",
        "after": "                                        color: `var(--nex-color-text-muted)`\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/fido.tsx": {
    "beforeSha256": "156c8ac5c08a5f88ce4f8ab6cf6a5f0975cca37ad66e519557309fcfc5646bcd",
    "edits": [
      {
        "offset": 318,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 696,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1940,
        "before": "                    <MDTypography variant='body2' sx={{ fontSize: '0.75rem', mt: 'auto', color: `${darkMode ? palette.grey[400] : palette.grey[600]}` }}>Il valore presente specifica il fido residuo, valore messo a\n",
        "after": "                    <MDTypography variant='body2' sx={{ fontSize: '0.75rem', mt: 'auto', color: `var(--nex-color-text-muted)` }}>Il valore presente specifica il fido residuo, valore messo a\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/tipiFido.tsx": {
    "beforeSha256": "b95f2b7a21ff71cd6aea89a3ab47cd0edee1f9cc66d9111126a9dc20a2c19c58",
    "edits": [
      {
        "offset": 27,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 613,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 658,
        "before": "        sx={{ width: '33.3%', minWidth: 250, backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[200]}` }}>\n",
        "after": "        sx={{ width: '33.3%', minWidth: 250, backgroundColor: `var(--nex-color-surface-subtle)` }}>\n"
      },
      {
        "offset": 1144,
        "before": "                    <Tag text={eval(e) || 'Vuoto'} color={`${darkMode ? palette.grey[700] : palette.grey[300]}`} />\n",
        "after": "                    <Tag text={eval(e) || 'Vuoto'} color={`var(--nex-color-surface-subtle)`} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/chrono/chronoMyRequests.tsx": {
    "beforeSha256": "cdf54db6d94bae5eafae69d82bd5a662d0565b28d0af15d6bb7ef177d98c70a4",
    "edits": [
      {
        "offset": 478,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 2868,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4879,
        "before": "    return <div className=\"w-full rounded-2xl overflow-x-auto overflow-y-hidden bg-neutral-100 dark:bg-transparent dark:border dark:border-white/10\">\n        <div className=\"flex flex-row w-full items-center px-6 py-4 text-slate-700 dark:text-neutral-100\">\n",
        "after": "    return <div className=\"w-full rounded-2xl overflow-x-auto overflow-y-hidden nex-op-panel-subtle dark:border nex-op-border\">\n        <div className=\"flex flex-row w-full items-center px-6 py-4 nex-op-text\">\n"
      },
      {
        "offset": 5561,
        "before": "                        <p className=\"text-[0.7rem] font-semibold text-slate-700 dark:text-neutral-100\">{elm.codiceFb}</p>\n",
        "after": "                        <p className=\"text-[0.7rem] font-semibold nex-op-text\">{elm.codiceFb}</p>\n"
      },
      {
        "offset": 5786,
        "before": "            <div className=\"mx-6 h-[55px] w-px bg-neutral-300/70 dark:bg-white/10\" />\n",
        "after": "            <div className=\"mx-6 h-[55px] w-px nex-op-finance-divider\" />\n"
      },
      {
        "offset": 6126,
        "before": "                <p className=\"text-base font-semibold text-slate-700 dark:text-neutral-100\">{elm.creata.da.username}</p>\n",
        "after": "                <p className=\"text-base font-semibold nex-op-text\">{elm.creata.da.username}</p>\n"
      },
      {
        "offset": 6242,
        "before": "            <div className=\"mx-6 h-[55px] w-px bg-neutral-300/70 dark:bg-white/10\" />\n",
        "after": "            <div className=\"mx-6 h-[55px] w-px nex-op-finance-divider\" />\n"
      },
      {
        "offset": 6576,
        "before": "                    <p className=\"text-base font-semibold text-slate-700 dark:text-neutral-100\">{elm.cliente.nome}</p>\n",
        "after": "                    <p className=\"text-base font-semibold nex-op-text\">{elm.cliente.nome}</p>\n"
      },
      {
        "offset": 7381,
        "before": "            <div className=\"mx-6 h-[55px] w-px bg-neutral-300/70 dark:bg-white/10\" />\n",
        "after": "            <div className=\"mx-6 h-[55px] w-px nex-op-finance-divider\" />\n"
      },
      {
        "offset": 7598,
        "before": "                <p className=\"text-xl font-semibold text-slate-700 dark:text-neutral-100\">{NumberToEuro({ convert: elm.prodotti.ordineTotale })}</p>\n",
        "after": "                <p className=\"text-xl font-semibold nex-op-text\">{NumberToEuro({ convert: elm.prodotti.ordineTotale })}</p>\n"
      },
      {
        "offset": 8197,
        "before": "                    icon={icon_note({ width: 25, height: 25, color: `${darkMode ? palette.grey[400] : palette.grey[700]}` })}\n",
        "after": "                    icon={icon_note({ width: 25, height: 25, color: `var(--nex-color-text-secondary)` })}\n"
      },
      {
        "offset": 8323,
        "before": "            <div className=\"mx-6 h-[55px] w-px bg-neutral-300/70 dark:bg-white/10\" />\n",
        "after": "            <div className=\"mx-6 h-[55px] w-px nex-op-finance-divider\" />\n"
      },
      {
        "offset": 8749,
        "before": "                icon={icon_forum({ width: 25, height: 25, color: `${darkMode ? palette.grey[400] : palette.grey[700]}` })}\n",
        "after": "                icon={icon_forum({ width: 25, height: 25, color: `var(--nex-color-text-secondary)` })}\n"
      },
      {
        "offset": 11673,
        "before": "        <div className=\"w-full h-px bg-neutral-300/70 dark:bg-white/10\" />\n",
        "after": "        <div className=\"w-full h-px nex-op-finance-divider\" />\n"
      },
      {
        "offset": 11848,
        "before": "            <h2 className=\"text-xl font-semibold text-slate-700 dark:text-neutral-100\">Cronologia delle Richieste Effettuate</h2>\n",
        "after": "            <h2 className=\"text-xl font-semibold nex-op-text\">Cronologia delle Richieste Effettuate</h2>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/chrono/filters/index.tsx": {
    "beforeSha256": "e00e7525692b83015d68ed779d5f43bc809dce8197ff76f4bde584bc80e71374",
    "edits": [
      {
        "offset": 851,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 4178,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 6541,
        "before": "                    <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40 }} />\n",
        "after": "                    <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40 }} />\n"
      },
      {
        "offset": 7090,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,\n",
        "after": "                                backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 7714,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[400]}`,\n",
        "after": "                                backgroundColor: `var(--nex-color-disabled-bg)`,\n"
      },
      {
        "offset": 8306,
        "before": "                    <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40 }} />\n",
        "after": "                    <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40 }} />\n"
      },
      {
        "offset": 9002,
        "before": "                        <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40 }} />\n",
        "after": "                        <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40 }} />\n"
      },
      {
        "offset": 9342,
        "before": "                    <Divider orientation='vertical' sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`, height: 40 }} />\n                    <IconButton sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}` }} onClick={() => Search()}>\n",
        "after": "                    <Divider orientation='vertical' sx={{ backgroundColor: `var(--nex-color-border-strong)`, height: 40 }} />\n                    <IconButton sx={{ backgroundColor: `var(--nex-color-surface-subtle)` }} onClick={() => Search()}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/search.tsx": {
    "beforeSha256": "fc098555cda5a935048b0b7f98fc899a230ee0eba0a5cbc6e41f6e956ae71b42",
    "edits": [
      {
        "offset": 6415,
        "before": "                        className='border border-neutral-200 dark:border-neutral-800'\n",
        "after": "                        className='border nex-op-border'\n"
      },
      {
        "offset": 6774,
        "before": "                        className='border border-neutral-200 dark:border-neutral-800'\n",
        "after": "                        className='border nex-op-border'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/customersOrdersTable.tsx": {
    "beforeSha256": "0e6ee44f1ef2d78f9c181e4e06be53a0cd2f1f020a0c2414a665363be8d198d0",
    "edits": [
      {
        "offset": 309,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1195,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3378,
        "before": "                                palette.grey[600]\n",
        "after": "                                'var(--nex-color-text-muted)'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/index.tsx": {
    "beforeSha256": "e3765cac8d7e2a351f60454b3b75946c7b8856a3a9750eb175185a855fdc4f8f",
    "edits": [
      {
        "offset": 26535,
        "before": "        {(isDetailView && dataFromManagement) && <div className='sticky top-0 flex z-10 justify-end space-x-2 bg-white/30 backdrop-blur-sm p-2 dark:bg-black/30 rounded-lg'>\n",
        "after": "        {(isDetailView && dataFromManagement) && <div className='sticky top-0 flex z-10 justify-end space-x-2 nex-op-finance-glass backdrop-blur-sm p-2 rounded-lg'>\n"
      },
      {
        "offset": 27007,
        "before": "                    className='border border-neutral-400 dark:border-neutral-800'\n",
        "after": "                    className='border nex-op-panel-border-strong'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sendEmail/index.tsx": {
    "beforeSha256": "62851952c97a601b7820f346311a26d0dd629e418986fb7608811f2d46c6eb64",
    "edits": [
      {
        "offset": 1193,
        "before": "                    className=\"ml-auto border-b border-[#ccc]\"\n                    icon={icon_close({ color: '#d35a29' })}\n",
        "after": "                    className=\"ml-auto border-b nex-op-border\"\n                    icon={icon_close({ color: 'var(--nex-color-danger)' })}\n"
      },
      {
        "offset": 1438,
        "before": "                <span className=\"text-base font-medium border border-[#ccc] px-5 rounded\">A</span>\n",
        "after": "                <span className=\"text-base font-medium border nex-op-border px-5 rounded\">A</span>\n"
      },
      {
        "offset": 1740,
        "before": "        <div className=\"fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50\">\n            <div className=\"h-[70%] w-[35%] rounded-xl bg-white shadow flex flex-col\">\n",
        "after": "        <div className=\"fixed inset-0 nex-op-portfolio-backdrop flex items-center justify-center z-50\">\n            <div className=\"h-[70%] w-[35%] rounded-xl nex-op-panel-surface nex-op-text shadow flex flex-col\">\n"
      },
      {
        "offset": 2832,
        "before": "                            className=\"min-w-[100px] text-white\"\n",
        "after": "                            className=\"min-w-[100px]\"\n"
      },
      {
        "offset": 3166,
        "before": "                            icon={icon_delete({ color: \"#7f7e7e\" })}\n",
        "after": "                            icon={icon_delete({ color: 'var(--nex-color-text-muted)' })}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/preventivi/components/QuoteDetailsTable.tsx": {
    "beforeSha256": "a17b68f4717836e42ea7fe6dc4efc81b30000072213617811a6c64e28132a1be",
    "edits": [
      {
        "offset": 2957,
        "before": "                \"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70\",\n                \"bg-neutral-50/60 dark:bg-neutral-900/40 p-3\",\n",
        "after": "                \"rounded-xl border nex-op-border\",\n                \"nex-op-panel-subtle p-3\",\n"
      },
      {
        "offset": 3076,
        "before": "            <div className=\"text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "            <div className=\"text-[10px] font-semibold uppercase tracking-[0.08em] nex-op-muted\">\n"
      },
      {
        "offset": 3216,
        "before": "            <div className=\"mt-2 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 break-words\">\n",
        "after": "            <div className=\"mt-2 text-[13px] font-semibold nex-op-text break-words\">\n"
      },
      {
        "offset": 3522,
        "before": "        <div className=\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\">\n            <p className=\"text-xs text-neutral-500 dark:text-neutral-400\">{label}</p>\n            <p className=\"mt-1 text-xs font-semibold text-neutral-900 dark:text-neutral-100\">\n",
        "after": "        <div className=\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\">\n            <p className=\"text-xs nex-op-muted\">{label}</p>\n            <p className=\"mt-1 text-xs font-semibold nex-op-text\">\n"
      },
      {
        "offset": 4277,
        "before": "        <div className=\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-4\">\n            <p className=\"text-[12px] text-neutral-500 dark:text-neutral-400\">{children}</p>\n",
        "after": "        <div className=\"rounded-xl border nex-op-border nex-op-panel-subtle p-4\">\n            <p className=\"text-[12px] nex-op-muted\">{children}</p>\n"
      },
      {
        "offset": 4639,
        "before": "        <div className=\"border-t border-neutral-200/60 dark:border-neutral-800/70 px-4 py-3\">\n",
        "after": "        <div className=\"border-t nex-op-border px-4 py-3\">\n"
      },
      {
        "offset": 9328,
        "before": "                        <span className=\"inline-flex h-2 w-2 rounded-full bg-sky-500\" />\n                        <h2 className=\"text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 truncate\">\n",
        "after": "                        <span className=\"inline-flex h-2 w-2 rounded-full nex-op-info-dot\" />\n                        <h2 className=\"text-sm font-semibold tracking-tight nex-op-text truncate\">\n"
      },
      {
        "offset": 10208,
        "before": "                        className=\"bg-white dark:bg-neutral-900 border-neutral-300 text-sm dark:border-neutral-700 shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-800\"\n",
        "after": "                        className=\"nex-op-finance-export text-sm shadow-sm\"\n"
      },
      {
        "offset": 11194,
        "before": "                    <div className=\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/60 shadow-sm overflow-hidden\">\n                        <div className=\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-start gap-3\">\n",
        "after": "                    <div className=\"rounded-2xl border nex-op-border nex-op-panel-surface shadow-sm overflow-hidden\">\n                        <div className=\"px-4 py-3 border-b nex-op-border flex items-start gap-3\">\n"
      },
      {
        "offset": 11538,
        "before": "                                    <span className=\"inline-flex h-2 w-2 rounded-full bg-sky-500\" />\n                                    <h3 className=\"text-[13px] font-semibold text-neutral-900 dark:text-neutral-50 truncate\">\n",
        "after": "                                    <span className=\"inline-flex h-2 w-2 rounded-full nex-op-info-dot\" />\n                                    <h3 className=\"text-[13px] font-semibold nex-op-text truncate\">\n"
      },
      {
        "offset": 11889,
        "before": "                                <p className=\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2\">\n",
        "after": "                                <p className=\"mt-1 text-[11px] nex-op-muted line-clamp-2\">\n"
      },
      {
        "offset": 12494,
        "before": "                    <div className=\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/70 dark:bg-neutral-900/40 overflow-hidden min-h-[320px]\">\n",
        "after": "                    <div className=\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden min-h-[320px]\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/preventivi/components/TopBar.tsx": {
    "beforeSha256": "8e47e013ca0f71ccfb534ea4c07824741e4a1264907daf5de88f6638fbda23f7",
    "edits": [
      {
        "offset": 3312,
        "before": "                            <span className=\"ml-1 text-xs text-sky-500\">({filtersCount})</span>\n",
        "after": "                            <span className=\"ml-1 text-xs nex-op-accent\">({filtersCount})</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/preventivi/index.tsx": {
    "beforeSha256": "2b03c4691cad5b8e21ab731874d0f41dada6a664b99309a78702bd69151c21b8",
    "edits": [
      {
        "offset": 19354,
        "before": "                        className=\"absolute inset-0 bg-black/20 pointer-events-auto\"\n",
        "after": "                        className=\"absolute inset-0 nex-op-finance-scrim pointer-events-auto\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/purchases/components/PurchasesTable.tsx": {
    "beforeSha256": "ae8bd0ada8a04d4d087563618e9562be7b86365ac70849638f053ab0d3939e18",
    "edits": [
      {
        "offset": 2987,
        "before": "                        <div className=\"w-full h-full flex items-center justify-center text-xs text-neutral-500\">-</div>\n",
        "after": "                        <div className=\"w-full h-full flex items-center justify-center text-xs nex-op-muted\">-</div>\n"
      },
      {
        "offset": 4068,
        "before": "                        <div className=\"w-full h-full flex items-center justify-center text-xs text-neutral-500\">-</div>\n",
        "after": "                        <div className=\"w-full h-full flex items-center justify-center text-xs nex-op-muted\">-</div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/purchases/components/TopBar.tsx": {
    "beforeSha256": "76d1414d929aac388e17f7750ef1baa21c8a9cfd9b848825e0754f704aa758d5",
    "edits": [
      {
        "offset": 3397,
        "before": "                            {filtersCount > 0 ? <span className=\"ml-1 text-xs text-sky-500\">({filtersCount})</span> : null}\n",
        "after": "                            {filtersCount > 0 ? <span className=\"ml-1 text-xs nex-op-accent\">({filtersCount})</span> : null}\n"
      },
      {
        "offset": 4223,
        "before": "                    <div className=\"rounded-lg border border-neutral-200 dark:border-neutral-600 px-3 py-2\">\n                        <div className=\"text-xs text-neutral-500\">Righe filtrate</div>\n",
        "after": "                    <div className=\"rounded-lg border nex-op-border px-3 py-2\">\n                        <div className=\"text-xs nex-op-muted\">Righe filtrate</div>\n"
      },
      {
        "offset": 4541,
        "before": "                    <div className=\"rounded-lg border border-neutral-200 dark:border-neutral-600 px-3 py-2\">\n                        <div className=\"text-xs text-neutral-500\">Quantità totale</div>\n",
        "after": "                    <div className=\"rounded-lg border nex-op-border px-3 py-2\">\n                        <div className=\"text-xs nex-op-muted\">Quantità totale</div>\n"
      },
      {
        "offset": 4859,
        "before": "                    <div className=\"rounded-lg border border-neutral-200 dark:border-neutral-600 px-3 py-2\">\n                        <div className=\"text-xs text-neutral-500\">Valore totale</div>\n",
        "after": "                    <div className=\"rounded-lg border nex-op-border px-3 py-2\">\n                        <div className=\"text-xs nex-op-muted\">Valore totale</div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/payments/index.tsx": {
    "beforeSha256": "98d0e7e04a85e25311e0c8aa221faede0454dab57531e34f0d58e48bdef5e2f2",
    "edits": [
      {
        "offset": 16027,
        "before": "                                <span className=\"text-xs text-sky-500 ml-1 font-bold\">\n",
        "after": "                                <span className=\"text-xs nex-op-accent ml-1 font-bold\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/extraBar/extraFooter.tsx": {
    "beforeSha256": "7cbe1ef365eeb2edaa1ef2d71523d483d8297a2988511a8590759c9060f48ab1",
    "edits": [
      {
        "offset": 86,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 476,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1532,
        "before": "                        fontSize: '0.7rem', backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`,\n",
        "after": "                        fontSize: '0.7rem', backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 2027,
        "before": "                    <Divider orientation=\"vertical\" sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}`}}/>}\n",
        "after": "                    <Divider orientation=\"vertical\" sx={{ backgroundColor: `var(--nex-color-border)`}}/>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/extraBar/filtersBar.tsx": {
    "beforeSha256": "792744c3061a96e973d9376139441af9197e8b69199d82404e2519abbc8f6991",
    "edits": [
      {
        "offset": 61,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 605,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 844,
        "before": "                    <Box component=\"div\"  display=\"flex\" paddingBottom=\"10px\" borderBottom={`1px solid ${darkMode ? palette.grey[700] : palette.grey[400]}`} width=\"100%\">\n",
        "after": "                    <Box component=\"div\"  display=\"flex\" paddingBottom=\"10px\" borderBottom={`1px solid var(--nex-color-border)`} width=\"100%\">\n"
      },
      {
        "offset": 1222,
        "before": "                                fontSize: '0.6rem', backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`,\n",
        "after": "                                fontSize: '0.6rem', backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/extraPanel/groupedDetails.tsx": {
    "beforeSha256": "6cc1587c5e7d4d2c1ff357b54300e60e9bdc40c9b1713714c23d36aaa49e6c18",
    "edits": [
      {
        "offset": 329,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 1327,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1817,
        "before": "        backgroundColor: `${darkMode ? palette.grey[700] : '#e9eef3'}`,\n",
        "after": "        backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 2701,
        "before": "                    backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`,\n",
        "after": "                    backgroundColor: `var(--nex-color-surface-subtle)`,\n"
      },
      {
        "offset": 3335,
        "before": "            backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`,\n",
        "after": "            backgroundColor: `var(--nex-color-surface-elevated)`,\n"
      },
      {
        "offset": 4031,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 6527,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/filters/index.js": {
    "beforeSha256": "3837b32fe7374c56b993e5454e1fca90a0939fc580064412bfa02db4a65ee5bf",
    "edits": [
      {
        "offset": 403,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 825,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 8464,
        "before": "                    }} sx={{ marginTop: 'auto', backgroundColor: palette.primary.main, mb: 1 }}>\n",
        "after": "                    }} sx={{ marginTop: 'auto', backgroundColor: 'var(--nex-color-accent)', color: 'var(--nex-color-accent-contrast)', mb: 1 }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/index.tsx": {
    "beforeSha256": "a5612be673b08818674568329c78d56b0de908352be184981d44677311e107b4",
    "edits": [
      {
        "offset": 798,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 3281,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "packages/theme-system/src/operationalSharedPresentation.ts": {
    "beforeSha256": "2d5b5f05e39531163341def8e71e2ebe7447b549ba1c7b209c5ccb052bc9ebf1",
    "edits": [
      {
        "offset": 810,
        "before": "",
        "after": "    // Financial and operational workflows: scoped overrides outrank FD variant defaults.\n    \".nex-fd-box.nex-op-finance-row\": { backgroundColor: surface, backgroundImage: \"none\", color: text, borderColor: border },\n    \".nex-fd-box.nex-op-finance-row:hover\": { backgroundColor: hover },\n    \".nex-fd-box.nex-op-finance-row:active\": { backgroundColor: css(\"--nex-color-pressed\") },\n    \".nex-fd-box.nex-op-finance-row[data-selected='true'], .nex-fd-box.nex-op-finance-row[data-selected='true']:hover, .nex-fd-box.nex-op-finance-row[data-selected='true']:active\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-fd-button.nex-op-finance-export:enabled\": { backgroundColor: surface, borderColor: css(\"--nex-color-border-strong\"), color: text },\n    \".nex-fd-button.nex-op-finance-export:enabled:hover\": { backgroundColor: hover },\n    \".nex-fd-button.nex-op-finance-close:enabled\": { color: muted },\n    \".nex-fd-button.nex-op-finance-close:enabled:hover\": { color: text },\n    \".nex-op-finance-filter-label label\": { backgroundColor: `${surface} !important` },\n"
      },
      {
        "offset": 26760,
        "before": "",
        "after": "        // Shared native controls, data indicators and adaptive financial chrome.\n        \".nex-op-finance-divider\": { backgroundColor: border },\n        \".nex-op-finance-series-profit\": { backgroundColor: css(\"--nex-color-core-ink\") },\n        \".nex-op-finance-series-margin\": { backgroundColor: css(\"--nex-color-text-secondary\") },\n        \".nex-op-finance-danger-fill\": { backgroundColor: css(\"--nex-color-danger\"), color: css(\"--nex-color-danger-contrast\") },\n        \".nex-op-finance-glass\": { backgroundColor: `color-mix(in srgb, ${surface} 75%, transparent)` },\n        \".nex-op-finance-scrim\": { backgroundColor: css(\"--nex-overlay-backdrop\") },\n        \".nex-op-finance-scrim-light\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-overlay-backdrop\")} 20%, transparent)` },\n        \".nex-op-finance-field\": { backgroundColor: surface, color: text },\n        \".nex-op-finance-focus:focus-visible\": { \"--tw-ring-color\": focus, outline: `2px solid ${focus}`, outlineOffset: \"2px\" },\n        \".nex-op-finance-top-shadow\": { boxShadow: `0 -2rem 2rem ${css(\"--nex-overlay-backdrop\")}` },\n"
      }
    ]
  }
};
const colorNames='(?:slate|gray|grey|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';
const colorPrefix='(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|decoration|divide(?:-[xy])?|accent|caret|shadow|from|via|to|placeholder)';
const colorValue=`(?:${colorNames}-(?:50|[1-9]00|950)|white|black|\\[(?:color:)?(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch)\\([^\\]\\r\\n]+\\)|(?:white|black|red|blue|green))\\])`;
const colorOccurrence=new RegExp(`(?<![\\w-])${colorPrefix}-${colorValue}(?![\\w-])(?:/(?:\\d+|\\[[^\\]\\r\\n]+\\]))?`,'g');
const structural=/(?<![\w-])(?:flex(?:-col|-row|-wrap|-1|-none|-shrink-0|-grow)?|grid(?:-cols-\d+|-rows-\d+)?|(?:p[trblxy]?|m[trblxy]?|gap(?:-[xy])?|w|h|min-w|max-w|min-h|max-h)-(?:\d+(?:\.\d+)?|full|auto|screen|\[[^\]\r\n]+\])|rounded(?:-\w+)?|items-(?:center|start|end|stretch)|justify-(?:center|between|start|end)|overflow-(?:hidden|auto|scroll)|text-(?:xs|sm|base|lg|xl|[2-9]xl)|font-(?:medium|semibold|bold|normal))(?![\w-])/g;
function parse(f,s){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true);assert.equal(ast.parseDiagnostics.length,0,f);return ast;}
// GN-03.3C: undo only the exact additive ERP-category flag rules for the historical DS-01 fingerprint.
// The live style object remains unchanged and is used by the semantic/contrast assertions below.
const buyerFlagStyleAddition = "        // Buyer Assistant: ERP flag colors encode categories, not theme accents or status tones.\n        \".nex-op-buyer-flag[data-flag='1']\": { backgroundColor: \"#ff0000\" },\n        \".nex-op-buyer-flag[data-flag='2']\": { backgroundColor: \"#ff00ff\" },\n        \".nex-op-buyer-flag[data-flag='3']\": { backgroundColor: \"#0066ff\" },\n        \".nex-op-buyer-flag[data-flag='4']\": { backgroundColor: \"#30d5c8\" },\n        \".nex-op-buyer-flag[data-flag='5']\": { backgroundColor: \"#ffd700\" },\n        \".nex-op-buyer-flag[data-flag='E']\": { backgroundColor: \"#00b050\" },\n        \".nex-op-buyer-flag[data-flag='7']\": { backgroundColor: \"#ffffff\", border: `1px solid ${css(\"--nex-color-border-strong\")}` },\n";
function stripBuyerFlagStyles(body){
 const beforeHash="13f3d1db805c7ac3f0f41e1220dc10a45d3fbd9c484051e91180fbed9a775fa4", afterHash="49901bc2903f623a98293cde9fcf70d1047efc2b965e18b055a56ed27065d9b2";
 const actual=hash(body);
 if(actual===beforeHash)return body;
 assert.equal(actual,afterHash,"GN-03.3C shared style: unregistered live transition");
 const index=body.indexOf(buyerFlagStyleAddition);
 assert.ok(index>=0,"Buyer Assistant flag style addition drift");
 assert.equal(body.indexOf(buyerFlagStyleAddition,index+1),-1,"duplicate Buyer Assistant flag style addition");
 const historical=body.slice(0,index)+body.slice(index+buyerFlagStyleAddition.length);
 assert.equal(hash(historical),beforeHash,"GN-03.3C shared style preimage drift");
 return historical;
}
// Commercial & AI: reverse the exact approved additive rules before historical verification.
const approvedCommercialStyleEdits = [
  {
    "offset": 810,
    "before": "",
    "after": "    // Commercial & AI: explicit presentation overrides, using the same semantic authority.\n    \".nex-op-commercial-important-hover:hover, .nex-fd-button.nex-op-commercial-important-hover:enabled:hover\": { backgroundColor: `${hover} !important` },\n    \".nex-op-commercial-important-muted\": { color: `${muted} !important` },\n    \".nex-op-commercial-important-text\": { color: `${text} !important` },\n    \".nex-op-commercial-segment-active, .nex-op-commercial-segment-active:hover, .nex-op-commercial-segment-active:active\": { backgroundColor: `${css(\"--nex-color-accent\")} !important`, color: `${css(\"--nex-color-accent-contrast\")} !important` },\n    \".nex-op-commercial-segment-idle\": { backgroundColor: `${surface} !important`, color: `${text} !important` },\n    \".nex-op-commercial-card\": { backgroundColor: `${surface} !important` },\n    \".nex-op-commercial-card-subtle\": { backgroundColor: subtle },\n    \".nex-fd-box.nex-op-commercial-product-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border },\n    \".MuiTypography-root.nex-op-commercial-mui-muted, .nex-op-commercial-mui-muted\": { color: muted },\n    \".MuiTypography-root.nex-op-commercial-mui-text, .nex-op-commercial-mui-text\": { color: text },\n    \".MuiTypography-root.nex-op-commercial-mui-secondary, .nex-op-commercial-mui-secondary\": { color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-commercial-selection-bg\": { backgroundColor: css(\"--nex-color-accent-soft\") },\n    \".nex-op-commercial-selection-hover:hover\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-color-accent-soft\")} 90%, ${accent})`, color: css(\"--nex-color-accent-ink\") },\n    \".nex-op-commercial-selection-border\": { borderColor: accent },\n    \".nex-op-commercial-filter-tag, .nex-fd-box.nex-op-commercial-filter-tag\": { backgroundColor: css(\"--nex-color-warning-soft\"), backgroundImage: \"none\", color: css(\"--nex-color-warning\") },\n    \".nex-op-commercial-tag-remove\": { color: css(\"--nex-color-danger\") },\n    \".nex-fd-button.nex-op-commercial-tag-hover:enabled:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-info-hover:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-zebra:nth-child(even)\": { backgroundColor: subtle },\n    \".nex-op-commercial-spinner\": { borderColor: accent, borderTopColor: \"transparent\" },\n    \".nex-op-commercial-danger-marker\": { backgroundColor: css(\"--nex-color-danger-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-danger\")}` },\n    \".nex-op-commercial-info-marker\": { backgroundColor: css(\"--nex-color-info-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-info\")}` },\n    \".nex-op-commercial-exceeded\": { backgroundColor: css(\"--nex-color-success\"), color: css(\"--nex-color-success-contrast\") },\n    \".nex-op-commercial-neutral-strong\": { backgroundColor: css(\"--nex-color-surface-elevated\") },\n"
  }
];
// Documents & Tools: reverse only the exact additive shared rules.
const documentsStyleAddition="    // Documents and tools: scoped FD overrides, adaptive preview chrome and SQL tokens.\n    \".nex-op-doc-card, .nex-fd-box.nex-op-doc-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border, color: text },\n    \".nex-op-doc-card.nex-op-doc-hover:hover, .nex-fd-box.nex-op-doc-card.nex-op-doc-hover:hover\": { backgroundColor: hover },\n    \".nex-op-doc-card.nex-op-doc-selected, .nex-fd-box.nex-op-doc-card.nex-op-doc-selected\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-op-doc-sticky\": { backgroundColor: `color-mix(in srgb, ${surface} 95%, transparent)` },\n    \".nex-op-doc-avatar\": { backgroundColor: subtle, color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-doc-preview-gradient\": { \"--tw-gradient-stops\": `${css(\"--nex-color-disabled-bg\")}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${css(\"--nex-color-disabled-bg\")}, ${subtle})` },\n    \".nex-op-doc-folder-gradient\": { \"--tw-gradient-stops\": `${surface}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${surface}, ${subtle})` },\n    \".nex-op-doc-overlay-message\": { backgroundColor: surface, color: text },\n    \".nex-op-doc-overlay-error\": { backgroundColor: css(\"--nex-color-danger-soft\"), color: css(\"--nex-color-danger\") },\n    \".nex-op-doc-tool-icon\": { backgroundColor: css(\"--nex-color-accent-soft\"), color: css(\"--nex-color-accent-ink\") },\n    \".nex-fd-button.nex-op-doc-query-token:enabled\": { backgroundColor: css(\"--nex-color-info-soft\"), color: css(\"--nex-color-info\"), borderColor: css(\"--nex-color-info\"), backgroundImage: \"none\" },\n    \".nex-fd-button.nex-op-doc-query-token:enabled:hover\": { backgroundColor: hover, color: css(\"--nex-color-info\") },\n    \".nex-op-doc-control-border, .nex-fd-button.nex-op-doc-control-border, .nex-fd-icon-button.nex-op-doc-control-border\": { borderColor: border },\n    \".nex-fd-box.nex-op-doc-box-muted\": { color: muted },\n    \".nex-op-doc-responsive-border\": { borderRightColor: border },\n";
function stripDocumentsStyles(body){const index=body.indexOf(documentsStyleAddition);assert.ok(index>=0,"documents style addition drift");assert.equal(body.indexOf(documentsStyleAddition,index+1),-1);return body.slice(0,index)+body.slice(index+documentsStyleAddition.length);}
function stripCommercialStyles(body){
 body=stripDocumentsStyles(body);
 for(const e of [...approvedCommercialStyleEdits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,"commercial style addition drift");
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 return body;
}
const {undoInline}=require('./inline-presentation-contract.cjs');
function reverse(f,s){s=undoInline(f,s);const c=contracts[f];if(f===styleFile)s=stripCommercialStyles(stripBuyerFlagStyles(s));for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved presentation edit at ${e.offset}`);s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}assert.equal(hash(s),c.beforeSha256,`${f}: non-presentation drift`);return s;}
function mainThemeCalls(ast){let n=0;function visit(node){if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&node.expression.text==='MainTheme')n++;ts.forEachChild(node,visit);}visit(ast);return n;}
function matches(s,re){return [...s.matchAll(re)].map(m=>m[0]);}
const file=suffix=>{const f=Object.keys(contracts).find(f=>f.endsWith(suffix));assert.ok(f,suffix);return f;};
test('financial and operational DS-01 sources retain exact historical preimages and registered live transitions, structural matches and no MainTheme or fixed color utilities',()=>{
 let count=0,calls=0;for(const f of Object.keys(contracts)){const s=readHistorical(f),before=reverse(f,s);const a=parse(f,s),b=parse(f,before);assert.equal(reverse(f,s.replace(/\n/g,'\r\n')),before,f);
  if(f===styleFile)continue;
  count+=matches(before,colorOccurrence).length;calls+=mainThemeCalls(b);assert.equal(matches(s,colorOccurrence).length,0,f);assert.equal(mainThemeCalls(a),0,f);assert.doesNotMatch(s,/from\s+["']assets\/settingsTheme(?:\.tsx)?["']/);
  assert.deepEqual(matches(s,structural),matches(before,structural),`${f}: structural matches`);
 }
 assert.equal(Object.keys(contracts).length,56);assert.equal(count,379);assert.equal(calls,38);
});
test('financial workflow mutation guards reject state, authorization, amount, callbacks, chart data and geometry edits',()=>{
 // Reject even a one-character modification of the approved shared style transition.
 const liveStyle=read(styleFile);
 const historicalStyle=stripBuyerFlagStyles(liveStyle);
 assert.equal(stripBuyerFlagStyles(historicalStyle),historicalStyle);
 assert.throws(()=>stripBuyerFlagStyles(liveStyle+"\n// unregistered shared style change"),/unregistered live transition/);
 if(liveStyle.includes(buyerFlagStyleAddition)){
  assert.throws(()=>stripBuyerFlagStyles(liveStyle.replace("#ff0000","#ff0001")),/unregistered live transition/);
 }
 // Approved GN transitions cannot become a blanket exemption for future live edits.
 for(const f of Object.keys(transitionHistory)){
  const entry=transitionHistory[f],live=read(f);
  assert.equal(historicalTransition(f,live),entry.historicalSource);
  assert.equal(historicalTransition(f,entry.historicalSource),entry.historicalSource);
  assert.throws(()=>historicalTransition(f,live+'\n// unregistered functional change'),/unregistered live transition/);
 }
 const mutations=[['FidoRequestRow.tsx','if (!lockOverviewOpen) openOverview(index)','if (lockOverviewOpen) openOverview(index)'],['FidoRequestDetailsOverview.tsx','scrollOverviewAnimStatus ? "shadow-none"','!scrollOverviewAnimStatus ? "shadow-none"'],['ordini/inserimentoOFFB/components/Form.tsx','maxLength={100}','maxLength={200}'],['management/components/table/renderRow.tsx','unread > 99','unread > 100'],['fatturati/components/charts/BarChart.tsx','dataKey="revenue"','dataKey="profit"'],['fatturati/components/charts/LineChart.tsx','if (!visible[k]) return null;','if (visible[k]) return null;'],['contribuzione/table/actionsBar/index.js','SetParamOnBlock(temp_param)','SetParamOnBlock({})'],['stocks/targetStocks/filters/index.js','DataRetrive(userChoose)','DataRetrive({})']];
 for(const [suffix,from,to] of mutations){const f=file(suffix),s=readHistorical(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);}
});
test('chart legend roles follow actual SVG series; current/previous distinction and all protected data predicates remain explicit',()=>{
 const bar=read(file('fatturati/components/charts/BarChart.tsx')),line=read(file('fatturati/components/charts/LineChart.tsx'));
 assert.equal((bar.match(/stopColor="var\(--nex-color-info\)"/g)||[]).length,2);assert.equal((bar.match(/stopColor="var\(--nex-color-core-ink\)"/g)||[]).length,2);assert.match(bar,/stroke="var\(--nex-color-text-secondary\)"/);
 assert.equal(styles['.nex-op-info-dot'].backgroundColor,'var(--nex-color-info)');assert.equal(styles['.nex-op-finance-series-profit'].backgroundColor,'var(--nex-color-core-ink)');assert.equal(styles['.nex-op-finance-series-margin'].backgroundColor,'var(--nex-color-text-secondary)');
 assert.match(bar,/\{canViewMargins && \(/);assert.match(line,/lbl === "current"\) map\[k\] = "var\(--nex-color-info\)"/);assert.match(line,/lbl === "previous"\) map\[k\] = "var\(--nex-color-text-secondary\)"/);assert.match(line,/strokeDasharray=\{isPrevious \? "4 4" : undefined\}/);
 assert.match(read(file('FidoRequestDetailsOverview.tsx')), /"nex-op-panel-subtle nex-op-secondary",\s*"nex-op-panel-warning-bg nex-op-warning",\s*"nex-op-panel-success-bg nex-op-panel-success-text",\s*"nex-op-panel-danger-bg nex-op-danger"/);
});
test('FD row selection outranks hover and pressed states, native error and existing capability predicates remain intact',()=>{
 const row=read(file('FidoRequestRow.tsx')),ord=read(file('management/components/table/renderRow.tsx'));
 for(const s of [row,ord]){assert.match(s,/data-selected=\{isSelected\}/);assert.match(s,/nex-op-finance-row/);}
 const selected=Object.entries(operationalSharedStyles).find(([s])=>s.includes('.nex-op-finance-row[data-selected='));assert.ok(selected);assert.match(selected[0],/:hover/);assert.match(selected[0],/:active/);assert.equal(selected[1].backgroundColor,'var(--nex-color-accent-soft)');assert.equal(selected[1].borderColor,'var(--nex-color-accent)');
 assert.equal(operationalSharedStyles['.nex-fd-box.nex-op-finance-row'].backgroundImage,'none');
 assert.match(read(file('ordini/inserimentoOFFB/components/Form.tsx')),/formState\.descrizione\.error \? 'nex-op-panel-danger-border' : 'nex-op-field-border'/);
});
function lum(rgb){const x=typeof rgb==='string'?[1,3,5].map(i=>parseInt(rgb.slice(i,i+2),16)):rgb;assert.equal(x.length,3);const a=x.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const blend=(a,b,p)=>rgb(a).map((v,i)=>v*p+rgb(b)[i]*(1-p));
const selectorNames=new Set(Object.keys(styles).flatMap(x=>x.match(/\.nex-op-[\w-]+/g)||[]));
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`financial operations ${mode}/${accent}: states, charts, native controls and semantic contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const x=t['--nex-color-'+k];assert.match(x,/^#[0-9a-f]{6}$/i,k);return x;};
 for(const bg of ['surface','surface-subtle','surface-overlay','bg-app','accent-soft','hover'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const fg of ['text-primary','text-secondary'])assert.ok(ratio(v(fg),v('pressed'))>=4.5,`${fg}/pressed`);
 for(const tone of ['warning','success','danger','info']){assert.ok(ratio(v(tone),v(tone+'-soft'))>=4.5,tone);assert.ok(ratio(v(tone),v(tone+'-contrast'))>=4.5,tone);assert.ok(ratio(v(tone),v('surface'))>=3,tone);}
 for(const key of ['info','core-ink','chart-economic','success','evolution-ink','danger','text-secondary'])for(const bg of ['surface','surface-overlay'])assert.ok(ratio(v(key),v(bg))>=3,`${key}/${bg}`);
 assert.ok(ratio(v('accent-contrast'),v('accent'))>=4.5);assert.ok(ratio(v('focus-ring'),v('surface'))>=3);assert.ok(ratio(v('border-strong'),v('surface'))>=3);assert.ok(ratio(v('danger'),v('surface'))>=3);
 for(const bg of ['surface','surface-subtle','bg-app'])assert.ok(ratio(v('text-primary'),blend(v('surface'),v(bg),.75))>=4.5,`glass/${bg}`);
 for(const [f,c] of Object.entries(contracts)){if(f===styleFile)continue;for(const e of c.edits){const old=new Set(e.before.match(/\bnex-op-[\w-]+/g)||[]);for(const name of new Set(e.after.match(/\bnex-op-[\w-]+/g)||[]))if(!old.has(name))assert.ok(selectorNames.has('.'+name),`${f}: ${name}`);for(const m of e.after.matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${f}: ${m[1]}`);}}
 for(const [s,p] of Object.entries(styles)){if(!s.includes('nex-op-finance-'))continue;for(const value of Object.values(p))for(const m of String(value).matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${s}: ${m[1]}`);}
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits financial row, selected hover/active, FD export, native focus and chart roles',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-fd-box.nex-op-finance-row:hover','.nex-fd-box.nex-op-finance-row:active','nex-op-finance-row[data-selected=','.nex-fd-button.nex-op-finance-export:enabled:hover','.nex-op-finance-focus:focus-visible','.nex-op-finance-series-profit','var(--nex-color-accent-soft)'])assert.ok(markup.includes(s),s);
});
