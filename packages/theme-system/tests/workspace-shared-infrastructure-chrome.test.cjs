// NEX DS-01: shared infrastructure & chrome — approved reversible edits only.
const {test}=require('node:test');
const {undoAdaptive}=require('./adaptive-navigation-contract.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function load(f,modules={}){
 const exports={}; const source=require('./fluid-notification-contract.cjs').undoFluid(f,read(f),false);
 const result=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true});
 assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
 vm.runInNewContext(result.outputText,{exports,require:name=>{assert.ok(Object.prototype.hasOwnProperty.call(modules,name),name);return modules[name];}});return exports;
}
const theme='packages/theme-system/src/';
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
const {operationalSharedStyles}=load(theme+'operationalSharedPresentation.ts');
const {workspacePresentationStyles}=load(theme+'workspacePresentation.ts');
const {fdPresentationStyles}=load(theme+'fdPresentation.ts');
const {fdEvolutionStyles}=load(theme+'fdEvolutionPresentation.ts',{'./fdEvolutionTokens':load(theme+'fdEvolutionTokens.ts')});
const {getOperationalScopedStyles}=load(theme+'fdMenuScopedStyles.ts',{'./tokens':{getSemanticThemeTokens}});
const styles={...operationalSharedStyles,...operationalSharedStyles['@layer components'],...workspacePresentationStyles,...fdPresentationStyles};
const contracts = {
  "apps/access-builder/src/spa.tsx": {
    "beforeSha256": "7340c67bea47212de9a6a9f1366c482d34c9336960d10e3e3bf2ad9a10898221",
    "edits": [
      {
        "offset": 811,
        "before": "            <div className=\"m-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800\">\n",
        "after": "            <div className=\"m-6 rounded-2xl border p-6\" style={{ borderColor: \"var(--nex-color-danger, CanvasText)\", backgroundColor: \"var(--nex-color-danger-soft, Canvas)\", color: \"var(--nex-color-danger, CanvasText)\" }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/ui/MaterialDesignContent/MaterialDesignContent.tsx": {
    "beforeSha256": "ad52f698094a0dd3584c8b1c73c9f9ef5feae71215787e7ba81ac98da37e6ae0",
    "edits": [
      {
        "offset": 286,
        "before": "        backgroundColor: '#313131', // dark grey\n",
        "after": "        backgroundColor: 'var(--nex-snackbar-background, var(--nex-color-surface-overlay))',\n        color: 'var(--nex-snackbar-foreground, var(--nex-color-text-primary))',\n"
      },
      {
        "offset": 551,
        "before": "        color: '#fff',\n",
        "after": ""
      },
      {
        "offset": 658,
        "before": "            '0px 3px 5px -1px rgba(0,0,0,0.2),0px 6px 10px 0px rgba(0,0,0,0.14),0px 1px 18px 0px rgba(0,0,0,0.12)',\n",
        "after": "            '0px 3px 5px -1px var(--nex-overlay-backdrop),0px 6px 10px 0 color-mix(in srgb, var(--nex-overlay-backdrop) 70%, transparent),0px 1px 18px 0 color-mix(in srgb, var(--nex-overlay-backdrop) 60%, transparent)',\n"
      },
      {
        "offset": 963,
        "before": "        backgroundColor: '#313131', // dark grey\n",
        "after": "        '--nex-snackbar-background': 'var(--nex-color-surface-overlay)',\n        '--nex-snackbar-foreground': 'var(--nex-color-text-primary)',\n"
      },
      {
        "offset": 1128,
        "before": "        backgroundColor: '#43a047', // green\n",
        "after": "        '--nex-snackbar-background': 'var(--nex-color-success)',\n        '--nex-snackbar-foreground': 'var(--nex-color-success-contrast)',\n"
      },
      {
        "offset": 1287,
        "before": "        backgroundColor: '#d32f2f', // dark red\n",
        "after": "        '--nex-snackbar-background': 'var(--nex-color-danger)',\n        '--nex-snackbar-foreground': 'var(--nex-color-danger-contrast)',\n"
      },
      {
        "offset": 1446,
        "before": "        backgroundColor: '#ff9800', // amber\n",
        "after": "        '--nex-snackbar-background': 'var(--nex-color-warning)',\n        '--nex-snackbar-foreground': 'var(--nex-color-warning-contrast)',\n"
      },
      {
        "offset": 1604,
        "before": "        backgroundColor: '#2196f3', // nice blue\n",
        "after": "        '--nex-snackbar-background': 'var(--nex-color-info)',\n        '--nex-snackbar-foreground': 'var(--nex-color-info-contrast)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/userPanel/UserPanelHost.tsx": {
    "beforeSha256": "43f8e68effcb382ce8070485740ee6872271ceffdea2540e3f745981a4707717",
    "edits": [
      {
        "offset": 2199,
        "before": "const buttonClass='rounded border border-neutral-400 px-3 py-1 text-sm disabled:opacity-40';\n",
        "after": "const buttonClass='rounded border nex-op-field-border px-3 py-1 text-sm nex-op-focus disabled:opacity-40';\n"
      },
      {
        "offset": 2545,
        "before": "function Metrics({items}:{items:Array<[string,string]>}){return <div className=\"grid grid-cols-2 md:grid-cols-4 gap-2\">{items.map(([label,value])=><div key={label} className=\"rounded border border-neutral-300 dark:border-neutral-700 p-3\"><div className=\"text-xs opacity-70\">{label}</div><strong>{value}</strong></div>)}</div>;}\nfunction CustomerRows({rows}:{rows:UserPortfolioRow[]}){return <div className=\"overflow-x-auto\"><table className=\"w-full text-sm text-left\"><thead><tr>{['Codice','Cliente','Fatturato','Utile','Margine','Documenti','Ultimo movimento','Stato'].map(s=><th key={s} scope=\"col\" className=\"p-2\">{s}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.code} className=\"border-t border-neutral-300 dark:border-neutral-700\"><td className=\"p-2\">{r.code}</td><td>{r.label}</td><td>{displayNumber(r.revenue,'currency')}</td><td>{displayNumber(r.profit,'currency')}</td><td>{displayNumber(r.marginPct,'percent')}</td><td>{r.documents}</td><td>{r.lastMovement??'—'}</td><td>{r.active?'Attivo':'Inattivo'}</td></tr>)}</tbody></table>{rows.length===0&&<p>Nessun cliente.</p>}</div>;}\n",
        "after": "function Metrics({items}:{items:Array<[string,string]>}){return <div className=\"grid grid-cols-2 md:grid-cols-4 gap-2\">{items.map(([label,value])=><div key={label} className=\"rounded border nex-op-border p-3\"><div className=\"text-xs opacity-70\">{label}</div><strong>{value}</strong></div>)}</div>;}\nfunction CustomerRows({rows}:{rows:UserPortfolioRow[]}){return <div className=\"overflow-x-auto\"><table className=\"w-full text-sm text-left\"><thead><tr>{['Codice','Cliente','Fatturato','Utile','Margine','Documenti','Ultimo movimento','Stato'].map(s=><th key={s} scope=\"col\" className=\"p-2\">{s}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.code} className=\"border-t nex-op-border\"><td className=\"p-2\">{r.code}</td><td>{r.label}</td><td>{displayNumber(r.revenue,'currency')}</td><td>{displayNumber(r.profit,'currency')}</td><td>{displayNumber(r.marginPct,'percent')}</td><td>{r.documents}</td><td>{r.lastMovement??'—'}</td><td>{r.active?'Attivo':'Inattivo'}</td></tr>)}</tbody></table>{rows.length===0&&<p>Nessun cliente.</p>}</div>;}\n"
      },
      {
        "offset": 3684,
        "before": "function Series({title,points,max}:{title:string;points:Array<{x:string;y:number}>;max:number}){return <section className=\"min-w-0\"><h4 className=\"font-semibold\">{title}</h4>{points.length===0?<p>Nessun dato.</p>:<div className=\"max-h-64 overflow-auto\">{points.map(p=><div key={p.x} className=\"grid grid-cols-[7rem_1fr_8rem] gap-2 items-center text-xs py-1\"><span>{p.x}</span><div className=\"h-3 bg-neutral-200 dark:bg-neutral-700 flex\"><div className={`h-3 ${p.y<0?'bg-orange-500':'bg-indigo-500'}`} style={{width:`${Math.abs(p.y)/max*100}%`}}/></div><span className=\"text-right\">{displayNumber(p.y,'currency')}</span></div>)}</div>}</section>;\n",
        "after": "function Series({title,points,max}:{title:string;points:Array<{x:string;y:number}>;max:number}){return <section className=\"min-w-0\"><h4 className=\"font-semibold\">{title}</h4>{points.length===0?<p>Nessun dato.</p>:<div className=\"max-h-64 overflow-auto\">{points.map(p=><div key={p.x} className=\"grid grid-cols-[7rem_1fr_8rem] gap-2 items-center text-xs py-1\"><span>{p.x}</span><div className=\"h-3 nex-op-progress-track flex\"><div className={`h-3 ${p.y<0?'nex-op-user-series-negative':'nex-op-user-series-positive'}`} style={{width:`${Math.abs(p.y)/max*100}%`}}/></div><span className=\"text-right\">{displayNumber(p.y,'currency')}</span></div>)}</div>}</section>;\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/userPanel/UserProfileOverview.tsx": {
    "beforeSha256": "6813114e3131474062ae8e277aedc7121664f40fdb4c35243532cac9ead9db88",
    "edits": [
      {
        "offset": 1606,
        "before": "    return <section className=\"rounded-xl border border-neutral-300 dark:border-neutral-700 overflow-hidden\">\n        <div className=\"relative h-32 bg-gradient-to-br from-indigo-700 to-sky-500\"><ProfileImage key={cover??'cover'} url={cover} alt=\"\" className=\"absolute inset-0 w-full h-full object-cover\"/></div>\n",
        "after": "    return <section className=\"rounded-xl border nex-op-border overflow-hidden\">\n        <div className=\"relative h-32 nex-fd-avatar-cover\"><ProfileImage key={cover??'cover'} url={cover} alt=\"\" className=\"absolute inset-0 w-full h-full object-cover\"/></div>\n"
      },
      {
        "offset": 1913,
        "before": "            <div className=\"relative -mt-12 h-20 w-20 rounded-full border-4 border-white dark:border-neutral-800 bg-indigo-600 text-white overflow-hidden flex items-center justify-center font-bold text-xl\">\n",
        "after": "            <div className=\"relative -mt-12 h-20 w-20 rounded-full border-4 nex-op-workplane-avatar-separator nex-fd-avatar-fallback overflow-hidden flex items-center justify-center font-bold text-xl\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/config/dist_avatars.ts": {
    "beforeSha256": "4344048cebd9a73498855027f8b2e7cb97a5385727b3c00770bc555d7977eb7d",
    "edits": [
      {
        "offset": 3013,
        "before": "    pdf: { iconName: \"FaFilePdf\", colorClass: \"text-red-600\", label: \"PDF Document\" },\n    doc: { iconName: \"FaFileWord\", colorClass: \"text-blue-600\", label: \"Word Document\" },\n    docx: { iconName: \"FaFileWord\", colorClass: \"text-blue-600\", label: \"Word Document\" },\n    xls: { iconName: \"FaFileExcel\", colorClass: \"text-green-600\", label: \"Excel Spreadsheet\" },\n    xlsx: { iconName: \"FaFileExcel\", colorClass: \"text-green-600\", label: \"Excel Spreadsheet\" },\n    jpg: { iconName: \"FaFileImage\", colorClass: \"text-pink-500\", label: \"Image File\" },\n    jpeg: { iconName: \"FaFileImage\", colorClass: \"text-pink-500\", label: \"Image File\" },\n    png: { iconName: \"FaFileImage\", colorClass: \"text-pink-500\", label: \"Image File\" },\n    gif: { iconName: \"FaFileImage\", colorClass: \"text-pink-500\", label: \"Image File\" },\n    zip: { iconName: \"FaFileArchive\", colorClass: \"text-yellow-500\", label: \"Archive File\" },\n    rar: { iconName: \"FaFileArchive\", colorClass: \"text-yellow-500\", label: \"Archive File\" },\n    \"7z\": { iconName: \"FaFileArchive\", colorClass: \"text-yellow-500\", label: \"Archive File\" },\n    mp4: { iconName: \"FaFileVideo\", colorClass: \"text-purple-600\", label: \"Video File\" },\n    mov: { iconName: \"FaFileVideo\", colorClass: \"text-purple-600\", label: \"Video File\" },\n    avi: { iconName: \"FaFileVideo\", colorClass: \"text-purple-600\", label: \"Video File\" },\n    mp3: { iconName: \"FaFileAudio\", colorClass: \"text-indigo-500\", label: \"Audio File\" },\n    wav: { iconName: \"FaFileAudio\", colorClass: \"text-indigo-500\", label: \"Audio File\" },\n    txt: { iconName: \"FaFileAlt\", colorClass: \"text-gray-700\", label: \"Text File\" },\n    rtf: { iconName: \"FaFileAlt\", colorClass: \"text-gray-700\", label: \"Text File\" },\n    js: { iconName: \"FaFileCode\", colorClass: \"text-sky-600\", label: \"Code File\" },\n    ts: { iconName: \"FaFileCode\", colorClass: \"text-sky-600\", label: \"Code File\" },\n    tsx: { iconName: \"FaFileCode\", colorClass: \"text-sky-600\", label: \"Code File\" },\n    swift: { iconName: \"FaFileCode\", colorClass: \"text-sky-600\", label: \"Code File\" },\n    json: { iconName: \"FaFileCode\", colorClass: \"text-sky-600\", label: \"Code File\" },\n    ppt: { iconName: \"FaFilePowerpoint\", colorClass: \"text-orange-500\", label: \"Presentation File\" },\n    pptx: { iconName: \"FaFilePowerpoint\", colorClass: \"text-orange-500\", label: \"Presentation File\" },\n",
        "after": "    pdf: { iconName: \"FaFilePdf\", colorClass: \"nex-op-danger\", label: \"PDF Document\" },\n    doc: { iconName: \"FaFileWord\", colorClass: \"nex-op-info\", label: \"Word Document\" },\n    docx: { iconName: \"FaFileWord\", colorClass: \"nex-op-info\", label: \"Word Document\" },\n    xls: { iconName: \"FaFileExcel\", colorClass: \"nex-op-panel-success-text\", label: \"Excel Spreadsheet\" },\n    xlsx: { iconName: \"FaFileExcel\", colorClass: \"nex-op-panel-success-text\", label: \"Excel Spreadsheet\" },\n    jpg: { iconName: \"FaFileImage\", colorClass: \"nex-op-file-media\", label: \"Image File\" },\n    jpeg: { iconName: \"FaFileImage\", colorClass: \"nex-op-file-media\", label: \"Image File\" },\n    png: { iconName: \"FaFileImage\", colorClass: \"nex-op-file-media\", label: \"Image File\" },\n    gif: { iconName: \"FaFileImage\", colorClass: \"nex-op-file-media\", label: \"Image File\" },\n    zip: { iconName: \"FaFileArchive\", colorClass: \"nex-op-warning\", label: \"Archive File\" },\n    rar: { iconName: \"FaFileArchive\", colorClass: \"nex-op-warning\", label: \"Archive File\" },\n    \"7z\": { iconName: \"FaFileArchive\", colorClass: \"nex-op-warning\", label: \"Archive File\" },\n    mp4: { iconName: \"FaFileVideo\", colorClass: \"nex-op-file-media\", label: \"Video File\" },\n    mov: { iconName: \"FaFileVideo\", colorClass: \"nex-op-file-media\", label: \"Video File\" },\n    avi: { iconName: \"FaFileVideo\", colorClass: \"nex-op-file-media\", label: \"Video File\" },\n    mp3: { iconName: \"FaFileAudio\", colorClass: \"nex-op-file-media\", label: \"Audio File\" },\n    wav: { iconName: \"FaFileAudio\", colorClass: \"nex-op-file-media\", label: \"Audio File\" },\n    txt: { iconName: \"FaFileAlt\", colorClass: \"nex-op-secondary\", label: \"Text File\" },\n    rtf: { iconName: \"FaFileAlt\", colorClass: \"nex-op-secondary\", label: \"Text File\" },\n    js: { iconName: \"FaFileCode\", colorClass: \"nex-op-file-code\", label: \"Code File\" },\n    ts: { iconName: \"FaFileCode\", colorClass: \"nex-op-file-code\", label: \"Code File\" },\n    tsx: { iconName: \"FaFileCode\", colorClass: \"nex-op-file-code\", label: \"Code File\" },\n    swift: { iconName: \"FaFileCode\", colorClass: \"nex-op-file-code\", label: \"Code File\" },\n    json: { iconName: \"FaFileCode\", colorClass: \"nex-op-file-code\", label: \"Code File\" },\n    ppt: { iconName: \"FaFilePowerpoint\", colorClass: \"nex-op-file-presentation\", label: \"Presentation File\" },\n    pptx: { iconName: \"FaFilePowerpoint\", colorClass: \"nex-op-file-presentation\", label: \"Presentation File\" },\n"
      },
      {
        "offset": 6320,
        "before": "        colorClass: \"text-gray-400\",\n",
        "after": "        colorClass: \"nex-op-muted\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/ChangeEmaPass/index.tsx": {
    "beforeSha256": "a70cada513596639cc567c216cf42a07fcaa0b360356c4f1420bb2b97e8be649",
    "edits": [
      {
        "offset": 1346,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 1729,
        "before": "import { useNexTheme } from \"@nex/theme-system\";\n",
        "after": ""
      },
      {
        "offset": 2714,
        "before": "}>(({ theme, ownerState }) => ({\n    color: theme.palette.mode === \"dark\" ? theme.palette.grey[700] : \"#eaeaf0\",\n",
        "after": "}>(({ ownerState }) => ({\n    color: \"var(--nex-color-border-strong)\",\n"
      },
      {
        "offset": 2879,
        "before": "        color: \"#784af4\",\n",
        "after": "        color: \"var(--nex-color-accent-ink)\",\n"
      },
      {
        "offset": 2973,
        "before": "        color: \"#784af4\",\n",
        "after": "        color: \"var(--nex-color-accent-ink)\",\n"
      },
      {
        "offset": 3813,
        "before": "}>(({ theme, ownerState }) => ({\n    backgroundColor: theme.palette.mode === \"dark\" ? theme.palette.grey[700] : \"#ccc\",\n",
        "after": "}>(({ ownerState }) => ({\n    backgroundColor: \"var(--nex-color-surface-subtle)\",\n"
      },
      {
        "offset": 3910,
        "before": "    color: \"#fff\",\n",
        "after": "    color: \"var(--nex-color-text-secondary)\",\n"
      },
      {
        "offset": 4120,
        "before": "        backgroundImage:\n            \"linear-gradient( 136deg, rgb(235 235 235) 0%, rgb(225 139 150) 50%, rgb(255 170 43) 100%)\",\n        boxShadow: \"0 4px 10px 0 rgba(0,0,0,.25)\",\n",
        "after": "        backgroundColor: \"var(--nex-color-accent)\",\n        color: \"var(--nex-color-accent-contrast)\",\n        boxShadow: \"0 4px 10px 0 var(--nex-overlay-backdrop)\",\n"
      },
      {
        "offset": 4328,
        "before": "        backgroundImage:\n            \"linear-gradient( 136deg, rgb(235 235 235) 0%, rgb(225 139 150) 50%, rgb(255 170 43) 100%)\",\n",
        "after": "        backgroundColor: \"var(--nex-color-accent)\",\n        color: \"var(--nex-color-accent-contrast)\",\n"
      },
      {
        "offset": 6230,
        "before": "    const { preferences } = useNexTheme();\n    const darkMode = preferences.mode === \"dark\";\n    const palette = (MainTheme() as any).palette as any;\n",
        "after": ""
      },
      {
        "offset": 11398,
        "before": "        background: (palette as any).primary.main,\n",
        "after": "        background: \"var(--nex-color-accent)\",\n"
      },
      {
        "offset": 11515,
        "before": "        boxShadow: `0rem 0rem 0.8rem 0.5rem rgb(255 255 255 / 44%), 0rem 0rem 0rem 0.7rem rgb(${darkMode ? \"193 100 100\" : \"100 189 193\"\n            } / 10%) !important`,\n",
        "after": "        boxShadow: \"0rem 0rem 0.8rem 0.5rem var(--nex-color-accent-soft), 0rem 0rem 0rem 0.7rem var(--nex-color-accent-soft)\",\n"
      },
      {
        "offset": 11758,
        "before": "            <Backdrop sx={{ color: \"#fff\", zIndex: (theme: Theme) => theme.zIndex.drawer + 1 }} open={open}>\n",
        "after": "            <Backdrop sx={{ color: \"var(--nex-color-text-primary)\", zIndex: (theme: Theme) => theme.zIndex.drawer + 1 }} open={open}>\n"
      },
      {
        "offset": 14127,
        "before": "                                                        color: `${palette.grey[500]}`,\n",
        "after": "                                                        color: \"var(--nex-color-text-muted)\",\n"
      },
      {
        "offset": 16127,
        "before": "                                                sx={{ ml: \"auto\", maxWidth: 150, mt: 5, color: \"#fff\" }}\n",
        "after": "                                                sx={{ ml: \"auto\", maxWidth: 150, mt: 5, color: \"var(--nex-color-accent-contrast)\" }}\n"
      },
      {
        "offset": 18747,
        "before": "                                                        color: (palette as any).grey[500],\n",
        "after": "                                                        color: \"var(--nex-color-text-muted)\",\n"
      },
      {
        "offset": 20720,
        "before": "                                            sx={{ ml: \"auto\", color: \"#fff\", mt: 5 }}\n",
        "after": "                                            sx={{ ml: \"auto\", color: \"var(--nex-color-accent-contrast)\", mt: 5 }}\n"
      },
      {
        "offset": 23746,
        "before": "                                                    color: \"#344767\",\n",
        "after": "                                                    color: \"var(--nex-color-text-secondary)\",\n"
      },
      {
        "offset": 28020,
        "before": "                                            sx={{ ml: \"auto\", color: \"#fff\", mt: 5 }}\n",
        "after": "                                            sx={{ ml: \"auto\", color: \"var(--nex-color-accent-contrast)\", mt: 5 }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/chat/components/usersBlocks.tsx": {
    "beforeSha256": "f86381407e5ef3f458b55d5d9ca9ce79a6742e22a7ebc522d1ddf8ed6bd0ac37",
    "edits": [
      {
        "offset": 1092,
        "before": "    hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer\">\n",
        "after": "    nex-op-hover cursor-pointer\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/release/components/ReleaseCard.tsx": {
    "beforeSha256": "e25953c57e6eb5fc4d9c4da68224a5f2a93958a0d9c44194f8995e02d48fdf4c",
    "edits": [
      {
        "offset": 673,
        "before": "    <span className={`px-3 py-0.5 border dark:border-gray-600 border-gray-400 rounded-xl text-gray-500\n",
        "after": "    <span className={`px-3 py-0.5 border nex-op-border rounded-xl nex-op-muted\n"
      },
      {
        "offset": 954,
        "before": "    palette: any;\n",
        "after": ""
      },
      {
        "offset": 1660,
        "before": "                    <span className=\"text-sm dark:text-indigo-300 bg-indigo-300 text-indigo-800 font-bold\n                    dark:bg-indigo-800 px-4 py-0.5 rounded-lg\">{`v${note.versione}`}</span>\n                    <p className=\"mt-2 text-xs dark:text-white/70  text-gray-800\">\n",
        "after": "                    <span className=\"text-sm nex-op-release-version font-bold px-4 py-0.5 rounded-lg\">{`v${note.versione}`}</span>\n                    <p className=\"mt-2 text-xs nex-op-secondary\">\n"
      },
      {
        "offset": 2704,
        "before": "                        <h2 className=\"text-2xl font-medium leading-snug dark:text-inherit text-gray-800\">\n",
        "after": "                        <h2 className=\"text-2xl font-medium leading-snug nex-op-text\">\n"
      },
      {
        "offset": 2934,
        "before": "                        <h3 className=\"mt-2 text-sm text-gray-500 leading-snug\">\n",
        "after": "                        <h3 className=\"mt-2 text-sm nex-op-muted leading-snug\">\n"
      },
      {
        "offset": 3202,
        "before": "                    className=\"ml-auto mt-4 text-sm opacity-90 text-indigo-400 hover:text-indigo-300 \n",
        "after": "                    className=\"ml-auto mt-4 text-sm opacity-90 nex-op-accent nex-op-hover-text\n"
      },
      {
        "offset": 3810,
        "before": "                                        \"linear-gradient(135deg, rgba(168,85,247,.5), rgba(59,130,246,.5))\",\n",
        "after": "                                        \"var(--nex-gradient-signature)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/release/components/ReleaseDetailsModal.tsx": {
    "beforeSha256": "7401be1c843262036e674e383060c94792316d0f0108a543df5416180a365757",
    "edits": [
      {
        "offset": 5971,
        "before": "            dlg.className = \"backdrop:bg-black/80 rounded-xl open:backdrop:backdrop-blur-sm p-0 place-self-center\";\n",
        "after": "            dlg.className = \"nex-op-release-lightbox rounded-xl open:backdrop:backdrop-blur-sm p-0 place-self-center\";\n"
      },
      {
        "offset": 6315,
        "before": "                      class=\"absolute right-2 top-2 rounded-md bg-slate-900/90 px-2 py-1 text-xs font-medium text-slate-200 bg-red-400 shadow hover:bg-slate-900\">\n",
        "after": "                      class=\"absolute right-2 top-2 rounded-md nex-workspace-action nex-workspace-action-active px-2 py-1 text-xs font-medium shadow\">\n"
      },
      {
        "offset": 12093,
        "before": "                                    className=\"relative rounded-2xl shadow-2xl shadow-black/30 ring-1 ring-white/10 overflow-hidden\"\n",
        "after": "                                    className=\"relative rounded-2xl shadow-2xl nex-op-release-shell-shadow ring-1 nex-op-release-shell-ring overflow-hidden\"\n"
      },
      {
        "offset": 12501,
        "before": "                                            <div className=\"animate-pulse text-white\">\n",
        "after": "                                            <div className=\"animate-pulse nex-op-text\">\n"
      },
      {
        "offset": 12831,
        "before": "                                                <main className=\"relative text-white antialiased\">\n",
        "after": "                                                <main className=\"relative nex-op-text antialiased\">\n"
      },
      {
        "offset": 13232,
        "before": "                                                        icon={<CloseIcon size={20} className=\"text-gray-100\" />}\n",
        "after": "                                                        icon={<CloseIcon size={20} className=\"text-inherit\" />}\n"
      },
      {
        "offset": 14160,
        "before": "                                                        className=\"relative mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-start md:gap-10 md:py-10\"\n",
        "after": "                                                        className=\"relative mx-auto flex nex-op-pinned-dark nex-workspace-canvas max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-start md:gap-10 md:py-10\"\n"
      },
      {
        "offset": 22359,
        "before": "                                                        {note.descrizione && <p className=\"mb-4 mt-2 text-lg text-white/80\">{note.descrizione}</p>}\n",
        "after": "                                                        {note.descrizione && <p className=\"mb-4 mt-2 text-lg nex-op-secondary\">{note.descrizione}</p>}\n"
      },
      {
        "offset": 23622,
        "before": "                                                            className=\"fixed bottom-4 right-4 ml-auto block md:absolute hover:bg-gray-800 z-[20]\"\n",
        "after": "                                                            className=\"fixed bottom-4 right-4 ml-auto block md:absolute nex-op-release-action z-[20]\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/release/index.tsx": {
    "beforeSha256": "b5c6340ed1d85458b8ac3047ab6c13b88dd2d260856c89376ddae28b7c9ac185",
    "edits": [
      {
        "offset": 225,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 1238,
        "before": "const paletteOf = () => MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2093,
        "before": "        const palette = paletteOf();\n",
        "after": ""
      },
      {
        "offset": 9902,
        "before": "                                    \"radial-gradient(1200px 500px at 20% -20%, rgba(0, 153, 255, 0.95), transparent 60%),\" +\n                                    \"radial-gradient(1200px 600px at 120% -20%, rgba(55, 0, 255, 0.94), transparent 60%),\" +\n                                    (darkMode ? \"#0B0B0C\" : \"#dfdfdfff\"),\n",
        "after": "                                    \"radial-gradient(1200px 500px at 20% -20%, color-mix(in srgb, var(--nex-color-brand-core) 12%, transparent), transparent 60%),\" +\n                                    \"radial-gradient(1200px 600px at 120% -20%, color-mix(in srgb, var(--nex-color-brand-evolution) 12%, transparent), transparent 60%),\" +\n                                    \"var(--nex-color-bg-app)\",\n"
      },
      {
        "offset": 10458,
        "before": "                                <div className=\"absolute inset-0 top-[-40%] blur-2xl opacity-70 pointer-events-none\"\n                                    style={{ background: \"conic-gradient(from 45deg, rgba(34, 174, 255, 0.35), rgba(236,72,153,.35), rgba(0, 255, 242, 0.59))\" }} />\n                                <div className=\"flex relative px-5 sm:px-8 pt-6 pb-5 border-b border-neutral-400/90 dark:border-neutral-700\">\n",
        "after": "                                <div className=\"absolute inset-0 top-[-40%] blur-2xl opacity-10 pointer-events-none\"\n                                    style={{ background: \"var(--nex-gradient-signature)\" }} />\n                                <div className=\"flex relative px-5 sm:px-8 pt-6 pb-5 border-b nex-op-border\">\n"
      },
      {
        "offset": 11098,
        "before": "                                    <h1 className=\"text-4xl dark:text-gray-200 text-gray-700 pl-4 font-extrabold px-5 sm:px-8 select-none\">\n",
        "after": "                                    <h1 className=\"text-4xl nex-op-text pl-4 font-extrabold px-5 sm:px-8 select-none\">\n"
      },
      {
        "offset": 12823,
        "before": "                                                palette={palette}\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/userInfo.tsx": {
    "beforeSha256": "c6652f0c7fec7844cd966d5ef5216ffd30ce328613d2c06fe6bede163e7ed2f1",
    "edits": [
      {
        "offset": 5985,
        "before": "    return (<div className='flex mr-2 items-center hover:bg-gray-100 px-2\n        dark:hover:bg-neutral-700 transition-colors duration-200 cursor-pointer rounded-md'\n",
        "after": "    return (<div className='flex mr-2 items-center nex-op-hover px-2\n         transition-colors duration-200 cursor-pointer rounded-md'\n"
      },
      {
        "offset": 6348,
        "before": "        <StarIcon className='text-indigo-500 animate-bounce' />\n",
        "after": "        <StarIcon className='nex-op-accent animate-bounce' />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/authentication/reset-password/index.tsx": {
    "beforeSha256": "39857f0d92b4e69e3ade8c86f00e92925b8deb124281e4b5700abcfcfa23665f",
    "edits": [
      {
        "offset": 222,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 5584,
        "before": "                        sx={{ ml: 'auto', maxWidth: 150, mt: 5, color: '#fff' }}\n",
        "after": "                        sx={{ ml: 'auto', maxWidth: 150, mt: 5, color: 'var(--nex-color-accent-contrast)' }}\n"
      },
      {
        "offset": 6876,
        "before": "    const { preferences } = useNexTheme();\n    const darkMode = preferences.mode === \"dark\";\n    const palette = MainTheme().palette;\n\n",
        "after": ""
      },
      {
        "offset": 9850,
        "before": "        background: palette.primary.main,\n",
        "after": "        background: \"var(--nex-color-accent)\",\n"
      },
      {
        "offset": 9967,
        "before": "        boxShadow: `0rem 0rem 0.8rem 0.5rem rgb(255 255 255 / 44%), 0rem 0rem 0rem 0.7rem rgb(${darkMode ? \"193 100 100\" : \"100 189 193\"} / 10%) !important`,\n",
        "after": "        boxShadow: \"0rem 0rem 0.8rem 0.5rem var(--nex-color-accent-soft), 0rem 0rem 0rem 0.7rem var(--nex-color-accent-soft)\",\n"
      },
      {
        "offset": 10474,
        "before": "                    <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"#4b365a\", fontWeight: \"500\", mt: 1 }}>\n",
        "after": "                    <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"var(--nex-color-text-primary)\", fontWeight: \"500\", mt: 1 }}>\n"
      },
      {
        "offset": 11579,
        "before": "                    <TabPanel value=\"1\" style={{ color: \"#344767\" }} id=\"emailCodeTextField\">\n",
        "after": "                    <TabPanel value=\"1\" style={{ color: \"var(--nex-color-text-secondary)\" }} id=\"emailCodeTextField\">\n"
      },
      {
        "offset": 11908,
        "before": "                            <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"#4b365a\", fontWeight: \"500\", mt: 1 }}>\n",
        "after": "                            <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"var(--nex-color-text-primary)\", fontWeight: \"500\", mt: 1 }}>\n"
      },
      {
        "offset": 12850,
        "before": "                    <TabPanel value=\"2\" style={{ color: \"#344767\" }}>\n",
        "after": "                    <TabPanel value=\"2\" style={{ color: \"var(--nex-color-text-secondary)\" }}>\n"
      },
      {
        "offset": 13149,
        "before": "                            <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"#4b365a\", fontWeight: \"500\", mt: 1 }}>\n",
        "after": "                            <MDTypography variant=\"h3\" fontWeight=\"medium\" sx={{ color: \"var(--nex-color-text-primary)\", fontWeight: \"500\", mt: 1 }}>\n"
      },
      {
        "offset": 17752,
        "before": "                                    <LoadingButton variant=\"contained\" loading={loadStatus.checkVCode} sx={{ color: '#fff' }} onClick={() => CheckRCode()}>\n",
        "after": "                                    <LoadingButton variant=\"contained\" loading={loadStatus.checkVCode} sx={{ color: 'var(--nex-color-accent-contrast)' }} onClick={() => CheckRCode()}>\n"
      },
      {
        "offset": 18274,
        "before": "                                    <LoadingButton variant=\"contained\" loading={loadStatus.checkVCode} sx={{ color: '#fff' }} onClick={() => ChangePassword(handlePassField, handleConfPassField)}>\n",
        "after": "                                    <LoadingButton variant=\"contained\" loading={loadStatus.checkVCode} sx={{ color: 'var(--nex-color-accent-contrast)' }} onClick={() => ChangePassword(handlePassField, handleConfPassField)}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/authentication/sign-in/index.tsx": {
    "beforeSha256": "cb9c47f46ccfbf7ab0ccd5f6d1a30080cc7dd0aa843e83d9eef28dff7a9c32c5",
    "edits": [
      {
        "offset": 4812,
        "before": "                        bg-white dark:bg-neutral-800 overflow-auto rounded-l-4xl\n",
        "after": "                        nex-workspace-surface overflow-auto rounded-l-4xl\n"
      },
      {
        "offset": 5721,
        "before": "                        <div className=\"h-full w-full flex flex-col items-center dark:text-gray-500 text-gray-700\">\n",
        "after": "                        <div className=\"h-full w-full flex flex-col items-center nex-op-secondary\">\n"
      },
      {
        "offset": 8622,
        "before": "                                        className=\"cursor-pointer hover:underline text-blue-600 dark:text-blue-400\"\n",
        "after": "                                        className=\"cursor-pointer hover:underline nex-op-accent\"\n"
      },
      {
        "offset": 9188,
        "before": "                                    className=\"w-full py-2 px-4 bg-gray-800 dark:bg-blue-600 hover:bg-gray-900 dark:hover:bg-blue-700 text-white rounded-lg transition-all disabled:opacity-60\"\n",
        "after": "                                    className=\"w-full py-2 px-4 nex-op-portfolio-action nex-op-portfolio-action-hover nex-op-portfolio-action-text nex-op-focus rounded-lg transition-all disabled:opacity-60\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/profile/components/ProfileDetailsCard.tsx": {
    "beforeSha256": "8e64758d6a5f984ab0306a18cd0e24f616fe7b5a9008e00a5d920f5dcc413fe6",
    "edits": [
      {
        "offset": 2651,
        "before": "                    <p className=\"text-xs text-gray-400 dark:text-gray-500\">{label}</p>\n",
        "after": "                    <p className=\"text-xs nex-op-muted\">{label}</p>\n"
      },
      {
        "offset": 4518,
        "before": "                    <p className=\"text-xs text-gray-400 dark:text-gray-500\">Informazioni utente</p>\n",
        "after": "                    <p className=\"text-xs nex-op-muted\">Informazioni utente</p>\n"
      },
      {
        "offset": 5322,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Email</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Email</p>\n"
      },
      {
        "offset": 5547,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Divisione</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Divisione</p>\n"
      },
      {
        "offset": 5784,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Sede</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Sede</p>\n"
      },
      {
        "offset": 6076,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Ruolo</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Ruolo</p>\n"
      },
      {
        "offset": 6601,
        "before": "                                    <p className=\"text-xs text-gray-400 dark:text-gray-500\">Ruoli disponibili</p>\n",
        "after": "                                    <p className=\"text-xs nex-op-muted\">Ruoli disponibili</p>\n"
      },
      {
        "offset": 7376,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Codici</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Codici</p>\n"
      },
      {
        "offset": 8087,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Ultimo accesso</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Ultimo accesso</p>\n"
      },
      {
        "offset": 8408,
        "before": "                            <p className=\"text-xs text-gray-400 dark:text-gray-500\">Registrato</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">Registrato</p>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/profile/components/ProfileHeader.tsx": {
    "beforeSha256": "02fc05a86046ffdf211efbefcb59c7f6270271299b9ddb5ea625877a37e3d3d8",
    "edits": [
      {
        "offset": 5769,
        "before": "                            <div className=\"absolute h-full w-full bg-black/5 dark:bg-white/5 animate-pulse \" />\n",
        "after": "                            <div className=\"absolute h-full w-full nex-op-skeleton animate-pulse \" />\n"
      },
      {
        "offset": 8186,
        "before": "                                        <div className=\"h-full w-full bg-black/5 dark:bg-white/5 animate-pulse\" />\n",
        "after": "                                        <div className=\"h-full w-full nex-op-skeleton animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/legacy/LegacyRoutesHost.tsx": {
    "beforeSha256": "803b1ec32babf5dfe7b0532447a129fa01b0953ff5188ffb97cb3511a72d6f61",
    "edits": [
      {
        "offset": 1383,
        "before": "            <Suspense fallback={<div className=\"min-h-[60vh] px-6 py-8 text-sm text-neutral-600 dark:text-neutral-300\">Caricamento modulo...</div>}>\n",
        "after": "            <Suspense fallback={<div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted\">Caricamento modulo...</div>}>\n"
      },
      {
        "offset": 1708,
        "before": "            <div className=\"min-h-[60vh] px-6 py-8 text-sm text-neutral-600 dark:text-neutral-300\">\n",
        "after": "            <div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted\">\n"
      },
      {
        "offset": 1959,
        "before": "                <div className=\"max-w-xl rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100\">\n",
        "after": "                <div className=\"max-w-xl rounded-2xl border nex-op-pill-warn p-4 text-sm shadow-sm\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/tour/components/Popover.tsx": {
    "beforeSha256": "66c4ca3047d8599f9328c1072ca1bc69ceb393a3d1595bd08c19cf1061e26ebd",
    "edits": [
      {
        "offset": 131,
        "before": "",
        "after": "import nexLogo from \"assets/images/login/logo_nex_transp.webp\";\nimport { useNexTheme } from \"@nex/theme-system\";\n"
      },
      {
        "offset": 1010,
        "before": "",
        "after": "    const { preferences } = useNexTheme();\n"
      },
      {
        "offset": 5925,
        "before": "            <div className=\"w-[min(90vw,520px)] overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/90 text-neutral-100 shadow-2xl backdrop-blur\">\n                <header className=\"flex items-center gap-3 border-b border-white/10 px-4 py-3\">\n                    <img src={nexLogoWhite} alt=\"\" className=\"w-20\" />\n",
        "after": "            <div className=\"w-[min(90vw,520px)] overflow-hidden rounded-2xl border nex-op-border nex-workspace-surface shadow-2xl backdrop-blur\">\n                <header className=\"flex items-center gap-3 border-b nex-op-border px-4 py-3\">\n                    <img src={preferences.mode === \"dark\" ? nexLogoWhite : nexLogo} alt=\"\" className=\"w-20\" />\n"
      },
      {
        "offset": 6398,
        "before": "                        <div className=\"text-xs text-neutral-400\">Step {index + 1} / {total}</div>\n",
        "after": "                        <div className=\"text-xs nex-op-muted\">Step {index + 1} / {total}</div>\n"
      },
      {
        "offset": 6590,
        "before": "                        className=\"rounded-lg border border-white/10 px-3 py-1 text-sm hover:bg-white/5\"\n",
        "after": "                        className=\"rounded-lg border nex-op-border px-3 py-1 text-sm nex-op-hover nex-op-focus\"\n"
      },
      {
        "offset": 6812,
        "before": "                <div className=\"px-4 py-3 text-sm leading-relaxed text-neutral-200\">\n",
        "after": "                <div className=\"px-4 py-3 text-sm leading-relaxed nex-op-secondary\">\n"
      },
      {
        "offset": 6962,
        "before": "                        <p className=\"mt-2 text-xs text-amber-300/90\">{hint}</p>\n",
        "after": "                        <p className=\"mt-2 text-xs nex-op-warning\">{hint}</p>\n"
      },
      {
        "offset": 7243,
        "before": "                        <p className=\"mt-2 text-xs text-amber-300/90\">\n",
        "after": "                        <p className=\"mt-2 text-xs nex-op-warning\">\n"
      },
      {
        "offset": 7476,
        "before": "                <footer className=\"flex justify-end gap-2 border-t border-white/10 px-4 py-3\">\n",
        "after": "                <footer className=\"flex justify-end gap-2 border-t nex-op-border px-4 py-3\">\n"
      },
      {
        "offset": 7685,
        "before": "                        className=\"rounded-lg border border-white/10 px-3 py-1 text-sm text-neutral-200 hover:bg-white/5 disabled:opacity-40 cursor-pointer\"\n",
        "after": "                        className=\"rounded-lg border nex-op-border px-3 py-1 text-sm nex-op-secondary nex-op-hover nex-op-focus disabled:opacity-40 cursor-pointer\"\n"
      },
      {
        "offset": 8003,
        "before": "                        className={`rounded-lg bg-white px-3 py-1 text-sm font-medium text-neutral-900 hover:bg-neutral-100 disabled:opacity-40 \n",
        "after": "                        className={`rounded-lg nex-op-portfolio-action nex-op-portfolio-action-text nex-op-portfolio-action-hover nex-op-focus px-3 py-1 text-sm font-medium disabled:opacity-40\n"
      }
    ]
  },
  "apps/nex-legacy/src/tour/components/UI/Important.tsx": {
    "beforeSha256": "64ed4949ff8442d9be4fc44ea4889ce772bcc62ef2dd08dd6c8a79684eef5cf3",
    "edits": [
      {
        "offset": 622,
        "before": "        <div className=\"mt-3 rounded-lg border border-orange-300/25 bg-orange-800/10 px-2.5 py-3 text-xs text-orange-300/90\">\n",
        "after": "        <div className=\"mt-3 rounded-lg border nex-op-pill-warn px-2.5 py-3 text-xs\">\n"
      },
      {
        "offset": 771,
        "before": "                <FiAlertTriangleIcon className=\"h-3.5 w-3.5 text-orange-200/95\" />\n                <span className=\"text-[10px] font-semibold uppercase tracking-wide text-orange-200/95\">\n",
        "after": "                <FiAlertTriangleIcon className=\"h-3.5 w-3.5 nex-op-warning\" />\n                <span className=\"text-[10px] font-semibold uppercase tracking-wide nex-op-warning\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/tour/components/UI/TourModal.tsx": {
    "beforeSha256": "2f3199c0eea2c170c2bc5fb57b9b1071fc695180791112aa1aec56e6e6737aab",
    "edits": [
      {
        "offset": 300,
        "before": "import nexLogoWhite from \"assets/images/login/logo_nex_transp.webp\";\n",
        "after": "import nexLogo from \"assets/images/login/logo_nex_transp.webp\";\nimport nexLogoWhite from \"assets/images/login/logo_nex_transp_white.webp\";\nimport { useNexTheme } from \"@nex/theme-system\";\n"
      },
      {
        "offset": 986,
        "before": "",
        "after": "    const { preferences } = useNexTheme();\n"
      },
      {
        "offset": 2049,
        "before": "                    <div className=\"bg-gray-200\">\n",
        "after": "                    <div className=\"nex-op-panel-subtle\">\n"
      },
      {
        "offset": 2198,
        "before": "                            <img src={nexLogoWhite} alt=\"\" className=\"w-20\" loading=\"lazy\" />\n",
        "after": "                            <img src={preferences.mode === \"dark\" ? nexLogoWhite : nexLogo} alt=\"\" className=\"w-20\" loading=\"lazy\" />\n"
      },
      {
        "offset": 2943,
        "before": "                        <div className=\"text-sm text-neutral-700 dark:text-neutral-200 space-y-6 mb-4\">\n",
        "after": "                        <div className=\"text-sm nex-op-secondary space-y-6 mb-4\">\n"
      },
      {
        "offset": 4657,
        "before": "                            <p className=\"text-[12px] text-neutral-400 dark:text-neutral-600\">\n",
        "after": "                            <p className=\"text-[12px] nex-op-muted\">\n"
      },
      {
        "offset": 4998,
        "before": "                        <div className=\"mb-4 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs \n                            text-blue-900 dark:bg-blue-900/20 dark:border-blue-500 dark:text-blue-100\">\n",
        "after": "                        <div className=\"mb-4 rounded-lg border nex-op-pill-info px-3 py-2 text-xs\">\n"
      },
      {
        "offset": 5309,
        "before": "                            <div className=\"mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs \n                            text-amber-900 dark:bg-amber-900/20 dark:border-amber-500 dark:text-amber-100\">\n",
        "after": "                            <div className=\"mb-4 rounded-lg border nex-op-pill-warn px-3 py-2 text-xs\">\n"
      }
    ]
  },
  "apps/shell/src/auth/AuthGate.tsx": {
    "beforeSha256": "f5df5b8a37c51d6889a90bc6f159db1edf1ebce17dc09baa6d2f0c0e7d6f219f",
    "edits": [
      {
        "offset": 2306,
        "before": "            <div className=\"flex min-h-screen items-center justify-center bg-slate-950 text-slate-100\">\n",
        "after": "            <div className=\"flex min-h-screen items-center justify-center nex-workspace-canvas\">\n"
      }
    ]
  },
  "packages/theme-system/src/operationalSharedPresentation.ts": {
    "beforeSha256": "4747cd8006386d579dee8e8bd5301b44c1899eb1c155428b1af8a654e538c8e4",
    "edits": [
      {
        "offset": 810,
        "before": "",
        "after": "    // Shared infrastructure: file categories, release chrome, and native lightbox.\n    \".nex-op-file-media\": { color: css(\"--nex-color-core-ink\") },\n    \".nex-op-file-code\": { color: css(\"--nex-color-info\") },\n    \".nex-op-file-presentation\": { color: css(\"--nex-color-warning\") },\n    \".nex-op-release-version\": { backgroundColor: subtle, color: css(\"--nex-color-evolution-ink\") },\n    \".nex-op-release-lightbox::backdrop\": { backgroundColor: css(\"--nex-overlay-backdrop\") },\n    \".nex-op-release-shell-shadow\": { \"--tw-shadow-color\": css(\"--nex-overlay-backdrop\") },\n    \".nex-op-release-shell-ring\": { \"--tw-ring-color\": border },\n    \".nex-fd-button.nex-op-release-action:enabled:hover\": { backgroundColor: hover, color: text },\n    \".nex-op-user-series-negative\": { backgroundColor: css(\"--nex-color-chart-economic\") },\n    \".nex-op-user-series-positive\": { backgroundColor: css(\"--nex-color-core-ink\") },\n"
      }
    ]
  },
  "packages/ui-feedback/src/SplashProgressLoader.tsx": {
    "beforeSha256": "c2722b2e388f737c96ee713c2e9144170fe5097e7841eb9196ec43ed0daa9f79",
    "edits": [
      {
        "offset": 564,
        "before": "                className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-8 ${darkMode ? \"bg-neutral-900\" : \"bg-white\"\n",
        "after": "                className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-8 ${darkMode ? \"nex-op-pinned-dark nex-workspace-canvas\" : \"nex-op-pinned-light nex-workspace-canvas\"\n"
      },
      {
        "offset": 1581,
        "before": "                        <span className={darkMode ? \"text-neutral-300\" : \"text-neutral-600\"}>\n",
        "after": "                        <span className=\"nex-workspace-muted\">\n"
      },
      {
        "offset": 1712,
        "before": "                        <span className={darkMode ? \"text-white\" : \"text-neutral-900\"}>\n",
        "after": "                        <span className=\"nex-workspace-text\">\n"
      },
      {
        "offset": 1903,
        "before": "                        className={`h-2 w-full overflow-hidden rounded-full ${darkMode ? \"bg-neutral-800\" : \"bg-neutral-200\"\n                            }`}\n",
        "after": "                        className=\"h-2 w-full overflow-hidden rounded-full nex-op-progress-track\"\n"
      },
      {
        "offset": 2059,
        "before": "                            className=\"h-full rounded-full bg-blue-500\"\n",
        "after": "                            className=\"h-full rounded-full nex-op-progress-active\"\n"
      }
    ]
  }
};
// DS-01 Shared Operational Panels: approved additive rules, reversed before the original Shared Chrome insertion.
contracts["packages/theme-system/src/operationalSharedPresentation.ts"].edits.push(...[
  {
    "offset": 14190,
    "before": "",
    "after": "    // Explicit shared panel overrides retain FD and tooltip cascade precedence.\n    \".nex-op-product-report-tooltip-bg\": {\"backgroundColor\": \"var(--nex-color-surface-overlay) !important\"},\n    \".nex-op-product-report-tooltip-text\": {\"color\": \"var(--nex-color-text-primary) !important\"},\n    \".nex-fd-button.nex-op-shared-profile-info-button:enabled\": {\"color\": \"var(--nex-color-accent-ink)\"},\n    \".nex-fd-button.nex-op-shared-profile-info-button:enabled:hover\": {\"color\": \"var(--nex-color-text-primary)\"},\n    \".nex-fd-button.nex-op-shared-assignment-exit:enabled\": {\"borderColor\": \"var(--nex-color-accent)\"},\n    \".nex-fd-button.nex-op-shared-assignment-exit:enabled:hover\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\", \"borderColor\": \"var(--nex-color-accent)\", \"color\": \"var(--nex-color-accent-ink)\"},\n"
  },
  {
    "offset": 15030,
    "before": "",
    "after": "        // Customer and product panel presentation; shared token authority only.\n        \".nex-op-shared-accent-bg\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\"},\n        \".nex-op-shared-accent-hover:hover\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\"},\n        \".nex-op-shared-warning-hover:hover\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-warning-soft) 92%, var(--nex-color-warning) 8%)\"},\n        \".nex-op-shared-success-hover:hover\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-success-soft) 92%, var(--nex-color-success) 8%)\"},\n        \".nex-op-shared-success-text-hover:hover\": {\"color\": \"var(--nex-color-success)\"},\n        \".nex-op-shared-warning-ring\": {\"--tw-ring-color\": \"var(--nex-color-warning)\"},\n        \".nex-op-shared-media-control\": {\"backgroundColor\": \"var(--nex-color-surface-overlay)\", \"color\": \"var(--nex-color-text-primary)\"},\n        \".nex-op-shared-profile-glass-surface\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-surface) 20%, transparent)\"},\n        \".nex-op-shared-profile-glass\": {\"backgroundImage\": \"linear-gradient(to bottom, color-mix(in srgb, var(--nex-color-surface) 60%, transparent), color-mix(in srgb, var(--nex-color-surface) 10%, transparent), transparent)\", \"boxShadow\": \"0 12px 28px -18px var(--nex-overlay-backdrop)\"},\n"
  }
]);
// Financial & Operational Workflows: reverse only the exact additive style rules before historical verification.
const approvedFinancialStyleEdits = [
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
];
function stripFinancialStyles(body){
 for(const e of [...approvedFinancialStyleEdits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,"financial style addition drift");
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 return body;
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
function reverse(f,body){
 const c=contracts[f];body=require('./fd-operational-evolution-contract.cjs').undoOperational(f,body);body=undoAdaptive(f,body);
 if(f==="packages/theme-system/src/operationalSharedPresentation.ts")body=stripCommercialStyles(body);
 if(f==="packages/theme-system/src/operationalSharedPresentation.ts")body=stripFinancialStyles(body);
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved presentation edit at ${e.offset}`);
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 assert.equal(hash(body),c.beforeSha256,`${f}: non-presentation source drift`);
 return body;
}
function parse(f,body){const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true);assert.equal(src.parseDiagnostics.length,0,f);return src;}
function lum(hex){assert.match(hex,/^#[0-9a-f]{6}$/i);const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const renderer='apps/nex-legacy/src/components/MessageBox/ui/MaterialDesignContent/MaterialDesignContent.tsx';
function captureRenderer(makeCss){
 let definitions;const React={memo:f=>f,forwardRef:f=>f};
 load(renderer,{'react':React,'clsx':()=>'', '../../SnackbarContent':()=>null, '../../utils/styles':{ComponentClasses:{},makeStyles:defs=>{definitions=defs;return Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,makeCss?makeCss(v):k]));}}});
 assert.ok(definitions);return definitions;
}
const defs=captureRenderer();
const roleNames={default:'surface-overlay',success:'success',error:'danger',warning:'warning',info:'info'};
test('all approved shared source edits are exactly reversible, AST-valid and preserve original contracts',()=>{
 for(const f of Object.keys(contracts)){
  const body=read(f),before=reverse(f,body);parse(f,body);parse(f,before);
  assert.equal(reverse(f,body.replace(/\n/g,'\r\n')),before,f);
 }
});
test('mutation guards reject changes to hydration, financial signs, tour navigation, release publication and notification action',()=>{
 for(const [suffix,from,to] of [
 ['auth/AuthGate.tsx','hydrated?.token ? "authorized"','hydrated?.token ? "unauthorized"'],
 ['userPanel/UserPanelHost.tsx','p.y<0','p.y>0'],
 ['tour/components/Popover.tsx','onClick={onNext}','onClick={onPrev}'],
 ['release/components/ReleaseDetailsModal.tsx','onClick={handleToggle}','onClick={onClose}'],
 ['MaterialDesignContent.tsx','action = action(id)','action = action(0)'],
 ['SplashProgressLoader.tsx','Math.min(100, progress)','Math.min(90, progress)'],
 ['legacy/LegacyRoutesHost.tsx','Caricamento modulo...','Caricamento altro modulo...'],
 ['config/dist_avatars.ts','PDF Document','Other Document']]){
  const f=Object.keys(contracts).find(f=>f.endsWith(suffix));assert.ok(f,suffix);const s=read(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);
 }
});
test('three former MainTheme consumers have no facade import or direct call; release caller removes only unused palette prop',()=>{
 for(const suffix of ['ChangeEmaPass/index.tsx','release/index.tsx','reset-password/index.tsx']){
  const f=Object.keys(contracts).find(f=>f.endsWith(suffix)),src=parse(f,read(f));let calls=0,imports=0;
  function visit(n){if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='MainTheme')calls++;if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text.includes('settingsTheme'))imports++;ts.forEachChild(n,visit);}visit(src);assert.equal(calls,0);assert.equal(imports,0);
 }
 const card=Object.keys(contracts).find(f=>f.endsWith('release/components/ReleaseCard.tsx'));assert.doesNotMatch(read(card),/palette:/);
});
test('shared Goober renderer has order-independent variant roles and retains default/custom fallback, action, icons and class precedence',()=>{
 assert.equal(defs.root.backgroundColor,'var(--nex-snackbar-background, var(--nex-color-surface-overlay))');
 assert.equal(defs.root.color,'var(--nex-snackbar-foreground, var(--nex-color-text-primary))');
 for(const [variant,role] of Object.entries(roleNames)){
  assert.equal(defs[variant]['--nex-snackbar-background'],`var(--nex-color-${role})`);
  assert.equal(defs[variant]['--nex-snackbar-foreground'],`var(--nex-color-${variant==='default'?'text-primary':role+'-contrast'})`);
 }
 assert.equal(defs.root.padding,'var(--nex-fd-space-sm, 8px) var(--nex-fd-space-lg, 16px)');assert.equal(defs.root.borderRadius,'var(--nex-fd-panel-radius, 14px)');assert.equal(defs.root.boxShadow,'var(--nex-panel-shadow)');
 assert.match(read(renderer),/ComponentClasses.MuiContentVariant\(variant\)/);assert.match(read(renderer),/action = action\(id\)/);assert.match(require('./fluid-notification-contract.cjs').undoFluid(renderer,read(renderer)),/role="alert"/);
});
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`shared chrome ${mode}/${accent}: resolved tokens and contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
 const pairs=[['text-primary','bg-app'],['text-primary','surface-overlay'],['text-secondary','surface'],['text-muted','surface'],['text-muted','bg-app'],['accent-ink','surface'],['accent-contrast','accent'],['accent-contrast','accent-hover'],['warning','warning-soft'],['info','info-soft'],['danger','danger-soft'],['evolution-ink','surface-subtle'],['core-ink','surface'],['info','surface'],['danger','surface'],['success','surface'],['warning','surface']];
 for(const [variant,role] of Object.entries(roleNames))if(variant!=='default')pairs.push([role+'-contrast',role]);
 for(const [a,b] of pairs)assert.ok(ratio(v(a),v(b))>=4.5,`${mode}/${accent}: ${a}/${b} ${ratio(v(a),v(b))}`);
 for(const color of ['chart-economic','core-ink','accent'])assert.ok(ratio(v(color),v('disabled-bg'))>=3,`${color}/track`);
 const selectors=new Set([...Object.keys(styles),...Object.keys(getOperationalScopedStyles({mode,accent}))].flatMap(x=>x.match(/\.nex-(?:op|fd|workspace)-[\w-]+/g)||[]));
 for(const f of Object.keys(contracts).filter(f=>!f.includes('theme-system/src/'))){
  const body=require('./fluid-notification-contract.cjs').undoFluid(f,read(f),false);
  for(const name of new Set(body.match(/(?<![-\w])nex-(?:op|fd|workspace)-[\w-]+/g)||[]))assert.ok(selectors.has('.'+name),`${f}: ${name}`);
  for(const name of new Set(body.match(/--nex-fd-[\w-]+/g)||[]))assert.ok(Object.prototype.hasOwnProperty.call(fdEvolutionStyles[':root'],name),`${f}: ${name}`);
  for(const m of body.matchAll(/var\((--nex-color-[\w-]+)(?=[,)])/g))assert.ok(t[m[1]],`${f}: ${m[1]}`);
 }
 assert.equal(styles['.nex-op-user-series-negative'].backgroundColor,'var(--nex-color-chart-economic)');
 assert.equal(styles['.nex-op-user-series-positive'].backgroundColor,'var(--nex-color-core-ink)');
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared infrastructure selectors, native backdrop and FD hover precedence',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;
 const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:operationalSharedStyles}),React.createElement(GlobalStyles,{styles:workspacePresentationStyles}),React.createElement(GlobalStyles,{styles:getOperationalScopedStyles({mode:'light',accent:'core'})})));
 for(const s of ['.nex-op-release-lightbox::backdrop','.nex-fd-button.nex-op-release-action:enabled:hover','.nex-op-user-series-negative','.nex-op-pinned-light','.nex-op-pinned-dark','.nex-workspace-canvas'])assert.ok(markup.includes(s),s);
});
let gooberPath;try{gooberPath=require.resolve('goober');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real Goober serializes shared snackbar variants and custom properties',{skip:!gooberPath&&'Goober not installed in this runtime'},()=>{
 const {css,extractCss}=require(gooberPath);captureRenderer(css);const markup=extractCss();
 for(const key of ['--nex-snackbar-background','--nex-snackbar-foreground','var(--nex-color-success)','var(--nex-color-warning-contrast)','var(--nex-color-danger)','var(--nex-color-info)'])assert.ok(markup.includes(key),key);
});
