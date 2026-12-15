// NEX DS-01: Documents & Tools — exact approved presentation deltas.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const theme='packages/theme-system/src/';
function load(f){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports});return exports;}
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
const {operationalSharedStyles}=load(theme+'operationalSharedPresentation.ts');
const {fdPresentationStyles}=load(theme+'fdPresentation.ts');
const styles={...operationalSharedStyles,...operationalSharedStyles['@layer components'],...fdPresentationStyles};
const styleFile=theme+'operationalSharedPresentation.ts';
const contracts = {
  "apps/nex-legacy/src/layouts/documentiPDF/components/DocumentCard.tsx": {
    "beforeSha256": "31be039996e9a361ac4d56832d4735688c633588ad03666816533d7410eece71",
    "edits": [
      {
        "offset": 1440,
        "before": "            className={`w-full h-full flex flex-col gap-3 transition cursor-pointer dark:border dark:border-white/10 bg-white dark:bg-neutral-900/60 dark:shadow-xl backdrop-blur-sm\n                ${selected ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}\n",
        "after": "            className={`w-full h-full flex flex-col gap-3 transition cursor-pointer dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm\n                ${selected ? 'ring-2 nex-op-doc-selected' : 'nex-op-doc-hover'}`}\n"
      },
      {
        "offset": 1935,
        "before": "            <div className=\"flex items-center text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "            <div className=\"flex items-center text-xs nex-op-muted\">\n"
      },
      {
        "offset": 2534,
        "before": "                        <span key={u.id} className=\"inline-flex items-center justify-center w-6 h-6 rounded-full bg-neutral-200 dark:bg-neutral-700 text-[10px]\">\n",
        "after": "                        <span key={u.id} className=\"inline-flex items-center justify-center w-6 h-6 rounded-full nex-op-doc-avatar text-[10px]\">\n"
      },
      {
        "offset": 3146,
        "before": "                        icon={item.favorite ? <MdStarIcon className=\"w-4 h-4 text-amber-500\" /> : <MdStarBorderIcon className=\"w-4 h-4\" />}\n",
        "after": "                        icon={item.favorite ? <MdStarIcon className=\"w-4 h-4 nex-op-warning\" /> : <MdStarBorderIcon className=\"w-4 h-4\" />}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/DocumentRow.tsx": {
    "beforeSha256": "0e5f2a492050a71efe29b3e3eae5a32ad42ccc367a32449d98aaebb3ab1a5f13",
    "edits": [
      {
        "offset": 1056,
        "before": "        dark:border dark:border-white/10 bg-white dark:bg-neutral-900/60 dark:shadow-xl backdrop-blur-sm\n        ${selected ? 'bg-blue-50 dark:bg-blue-900/30 ring-2 ring-blue-500' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}\n",
        "after": "        dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm\n        ${selected ? 'ring-2 nex-op-doc-selected' : 'nex-op-doc-hover'}`}\n"
      },
      {
        "offset": 1265,
        "before": "            <div className=\"w-8 h-8 rounded-lg bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center shrink-0\">\n                <MdPictureAsPdfIcon className=\"w-5 h-5 text-neutral-600\" />\n",
        "after": "            <div className=\"w-8 h-8 rounded-lg nex-op-doc-avatar flex items-center justify-center shrink-0\">\n                <MdPictureAsPdfIcon className=\"w-5 h-5 nex-op-secondary\" />\n"
      },
      {
        "offset": 1895,
        "before": "                <div className=\"text-xs text-neutral-500 truncate\">\n",
        "after": "                <div className=\"text-xs nex-op-muted truncate\">\n"
      },
      {
        "offset": 2182,
        "before": "                    <span key={u.id} className=\"inline-flex items-center justify-center w-6 h-6 rounded-full bg-neutral-200 dark:bg-neutral-700 text-[10px]\">\n",
        "after": "                    <span key={u.id} className=\"inline-flex items-center justify-center w-6 h-6 rounded-full nex-op-doc-avatar text-[10px]\">\n"
      },
      {
        "offset": 2633,
        "before": "                    icon={item.favorite ? <MdStarIcon className=\"w-4 h-4 text-amber-500\" /> : <MdStarBorderIcon className=\"w-4 h-4\" />}\n",
        "after": "                    icon={item.favorite ? <MdStarIcon className=\"w-4 h-4 nex-op-warning\" /> : <MdStarBorderIcon className=\"w-4 h-4\" />}\n"
      },
      {
        "offset": 2789,
        "before": "                <div className=\"text-xs text-neutral-500 w-24 text-right\">{dateLabel}</div>\n",
        "after": "                <div className=\"text-xs nex-op-muted w-24 text-right\">{dateLabel}</div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/DocumentsSearch.tsx": {
    "beforeSha256": "968fa10dcde24176aae919b7943372bffeb1f5ee9863d1dea0ff0152a15e1445",
    "edits": [
      {
        "offset": 2677,
        "before": "                    iconLeft: d.icon ?? <MdFilePresentIcon className=\"text-blue-500\" />,\n",
        "after": "                    iconLeft: d.icon ?? <MdFilePresentIcon className=\"nex-op-info\" />,\n"
      },
      {
        "offset": 4753,
        "before": "                    <select className=\"px-3 py-2 text-xs rounded-lg bg-neutral-100 dark:bg-neutral-800\"\n",
        "after": "                    <select className=\"px-3 py-2 text-xs rounded-lg nex-op-finance-field\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/DocumentsVirtualView.tsx": {
    "beforeSha256": "3fa9a956ff4469e60d2d148da591b539b1b6cd1901eb5ea6439ee7181c594d36",
    "edits": [
      {
        "offset": 13069,
        "before": "                            className=\"w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300\"\n",
        "after": "                            className=\"w-full px-4 py-2 text-xs font-medium nex-op-secondary\"\n"
      },
      {
        "offset": 14904,
        "before": "                        <div className=\"w-full py-3 text-center text-xs text-neutral-500\">\n",
        "after": "                        <div className=\"w-full py-3 text-center text-xs nex-op-muted\">\n"
      },
      {
        "offset": 16103,
        "before": "                        <div className=\"w-full py-3 text-center text-xs text-neutral-500\">\n",
        "after": "                        <div className=\"w-full py-3 text-center text-xs nex-op-muted\">\n"
      },
      {
        "offset": 19062,
        "before": "                            className=\"absolute left-0 w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300\"\n",
        "after": "                            className=\"absolute left-0 w-full px-4 py-2 text-xs font-medium nex-op-secondary\"\n"
      },
      {
        "offset": 24018,
        "before": "                    {showLoadMoreFeedback && <div className=\"w-full py-3 text-center text-xs text-neutral-500\">Carico altri documenti...</div>}\n",
        "after": "                    {showLoadMoreFeedback && <div className=\"w-full py-3 text-center text-xs nex-op-muted\">Carico altri documenti...</div>}\n"
      },
      {
        "offset": 26636,
        "before": "                    {showLoadMoreFeedback && <div className=\"w-full py-3 text-center text-xs text-neutral-500\">Carico altri documenti...</div>}\n",
        "after": "                    {showLoadMoreFeedback && <div className=\"w-full py-3 text-center text-xs nex-op-muted\">Carico altri documenti...</div>}\n"
      },
      {
        "offset": 29327,
        "before": "                                className=\"absolute left-0 top-0 w-full px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 bg-white/80 dark:bg-neutral-900/80\"\n",
        "after": "                                className=\"absolute left-0 top-0 w-full px-4 py-2 text-xs font-medium nex-op-secondary nex-op-doc-sticky\"\n"
      },
      {
        "offset": 30643,
        "before": "                    <p className=\"w-full py-3 text-center text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                    <p className=\"w-full py-3 text-center text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/EmptyState.tsx": {
    "beforeSha256": "af898148249b2f9751e53527a37854aaed7d7526fcb04c3054b1075ba7c1f776",
    "edits": [
      {
        "offset": 437,
        "before": "      <p className=\"text-sm text-neutral-600 dark:text-neutral-400\">{text}</p>\n",
        "after": "      <p className=\"text-sm nex-op-secondary\">{text}</p>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/LoadingState.tsx": {
    "beforeSha256": "f0a6b42674e3b44ef9e186bbddeb1a35fc4f0aa7f81ceb6e4736450a47d0f070",
    "edits": [
      {
        "offset": 112,
        "before": "                animate-pulse px-4 bg-neutral-200 dark:bg-neutral-700\" />\n",
        "after": "                animate-pulse px-4 nex-op-skeleton\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/PdfViewer.tsx": {
    "beforeSha256": "89fc3997a4aa40841db6afc0764f42aac7d868ce5d4c68d848ea40422786a50b",
    "edits": [
      {
        "offset": 1851,
        "before": "                    <div className=\"w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1\" />\n",
        "after": "                    <div className=\"w-px h-5 nex-op-finance-divider mx-1\" />\n"
      },
      {
        "offset": 2802,
        "before": "                    <div className=\"w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1\" />\n",
        "after": "                    <div className=\"w-px h-5 nex-op-finance-divider mx-1\" />\n"
      },
      {
        "offset": 3925,
        "before": "                    className=\"fixed inset-0 z-[10] bg-black/60 backdrop-blur-sm w-full h-full p-4 flex flex-col gap-4\"\n",
        "after": "                    className=\"fixed inset-0 z-[10] nex-op-finance-scrim backdrop-blur-sm w-full h-full p-4 flex flex-col gap-4\"\n"
      },
      {
        "offset": 4384,
        "before": "                        <div className=\"text-center mt-20 opacity-70 text-white/80\">Caricamento PDF…</div>\n",
        "after": "                        <div className=\"text-center mt-20 nex-op-doc-overlay-message\">Caricamento PDF…</div>\n"
      },
      {
        "offset": 4516,
        "before": "                    {error && <div className=\"text-center mt-20 text-red-300\">{error}</div>}\n",
        "after": "                    {error && <div className=\"text-center mt-20 nex-op-doc-overlay-error\">{error}</div>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/TopBar.tsx": {
    "beforeSha256": "d5895140523ee4be3ece40f68bbf701399b872fdea550662f4d9da701bf96168",
    "edits": [
      {
        "offset": 3318,
        "before": "        <FDBox radius='xl' className=\"dark:border dark:border-white/10 bg-white dark:bg-neutral-900/60 dark:shadow-xl backdrop-blur-sm\">\n",
        "after": "        <FDBox radius='xl' className=\"dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm\">\n"
      },
      {
        "offset": 3551,
        "before": "                <div className={`px-4 flex flex-wrap ${selectionCount > 0 ? 'justify-center md:justify-between' : 'justify-between'} items-center gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-3`}>\n",
        "after": "                <div className={`px-4 flex flex-wrap ${selectionCount > 0 ? 'justify-center md:justify-between' : 'justify-between'} items-center gap-3 border-b nex-op-border pb-3`}>\n"
      },
      {
        "offset": 3907,
        "before": "                            <HiOutlineClipboardDocumentIcon size={22} className='inline mr-1 text-neutral-500' />\n",
        "after": "                            <HiOutlineClipboardDocumentIcon size={22} className='inline mr-1 nex-op-muted' />\n"
      },
      {
        "offset": 10828,
        "before": "                                        className=\"text-xs text-sky-500 ml-1 font-bold\">({chips.length})</span>\n",
        "after": "                                        className=\"text-xs nex-op-accent ml-1 font-bold\">({chips.length})</span>\n"
      },
      {
        "offset": 11279,
        "before": "                                size='small' className='border border-neutral-200 dark:border-neutral-800'\n",
        "after": "                                size='small' className='border nex-op-doc-control-border'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/document/DocPreview.tsx": {
    "beforeSha256": "c34d2cfd1ed84c8c189b1b4743e1665f7190808170d16b547ead75bbe3fd16b7",
    "edits": [
      {
        "offset": 1496,
        "before": "                className=\"relative w-full h-full overflow-hidden rounded-xl bg-gray-100 dark:bg-neutral-800/70 border border-neutral-200/60 dark:border-neutral-800\"\n",
        "after": "                className=\"relative w-full h-full overflow-hidden rounded-xl nex-op-panel-subtle border nex-op-border\"\n"
      },
      {
        "offset": 1669,
        "before": "                    <div className=\"absolute inset-0 animate-pulse bg-gradient-to-br from-neutral-200/40 to-neutral-300/30 dark:from-neutral-700/30 dark:to-neutral-800/30\" />\n",
        "after": "                    <div className=\"absolute inset-0 animate-pulse bg-gradient-to-br nex-op-doc-preview-gradient\" />\n"
      },
      {
        "offset": 2344,
        "before": "                    <div className=\"absolute inset-0 flex flex-col items-center justify-center text-neutral-400 text-xs gap-2\">\n                        <VscPreviewIcon size={28} className=\"text-neutral-300 dark:text-neutral-700\" />\n",
        "after": "                    <div className=\"absolute inset-0 flex flex-col items-center justify-center nex-op-muted text-xs gap-2\">\n                        <VscPreviewIcon size={28} className=\"nex-op-secondary\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/hooks/useDocuments.ts": {
    "beforeSha256": "6ebebfdab165cb970b6163d4f6224ed889c288ace328fbfdc40e1199e8fb1872",
    "edits": [
      {
        "offset": 21312,
        "before": "            icon: createElement(MdPersonOutlineIcon, { className: \"text-blue-500\" }),\n",
        "after": "            icon: createElement(MdPersonOutlineIcon, { className: \"nex-op-info\" }),\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/ItemBoxStyled.js": {
    "beforeSha256": "6dbc8963840426ce6f2d613437fb94ab1776bf09cc3f3c457831ff23de54734b",
    "edits": [
      {
        "offset": 369,
        "before": "import { useMaterialUIController } from 'context/index';\nimport { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1166,
        "before": "    const [controller] = useMaterialUIController();\n    const { darkMode } = controller;\n    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3161,
        "before": "                        '#f1ce2059'\n                        : darkMode ? palette.grey[900] : palette.grey[200]}`, '&:hover': {\n                            backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`\n",
        "after": "                        'var(--nex-color-warning-soft)'\n                        : 'var(--nex-color-surface-subtle)'}`, '&:hover': {\n                            backgroundColor: \"var(--nex-color-hover)\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/actionsBar/index.js": {
    "beforeSha256": "9276c7edc83fe114422c46de207dd4720762a030de1f6b18d47eefd70135e1b3",
    "edits": [
      {
        "offset": 334,
        "before": "import { useMaterialUIController } from 'context/index';\nimport { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 622,
        "before": "    const [controller] = useMaterialUIController();\n    const { darkMode } = controller;\n    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1191,
        "before": "                elmToReturn = <LoadingButton sx={{ padding: 0, width: 25, height: 25, minWidth: 25, color: '#666b72' }}\n",
        "after": "                elmToReturn = <LoadingButton sx={{ padding: 0, width: 25, height: 25, minWidth: 25, color: \"var(--nex-color-text-secondary)\" }}\n"
      },
      {
        "offset": 2305,
        "before": "            {genIconButton('annulla selezione', 'IconButton', icon_close({ color: `${darkMode ? palette.white.main : ''}` }),\n",
        "after": "            {genIconButton('annulla selezione', 'IconButton', icon_close({ color: \"var(--nex-color-text-secondary)\" }),\n"
      },
      {
        "offset": 2761,
        "before": "                sx={{ height: 28, m: 0.5, backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />\n",
        "after": "                sx={{ height: 28, m: 0.5, backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 2914,
        "before": "                icon_fileDownload({ width: 'inherit', height: 'inherit', color: `${darkMode ? palette.white.main : ''}` }),\n",
        "after": "                icon_fileDownload({ width: 'inherit', height: 'inherit', color: \"var(--nex-color-text-secondary)\" }),\n"
      },
      {
        "offset": 3173,
        "before": "                icon_email({ width: 'inherit', height: 'inherit', color: `${darkMode ? palette.white.main : ''}` }),\n",
        "after": "                icon_email({ width: 'inherit', height: 'inherit', color: \"var(--nex-color-text-secondary)\" }),\n"
      },
      {
        "offset": 3438,
        "before": "                icon_delete({ width: 'inherit', height: 'inherit', color: `${darkMode ? palette.white.main : ''}` }),\n",
        "after": "                icon_delete({ width: 'inherit', height: 'inherit', color: \"var(--nex-color-text-secondary)\" }),\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/extraPanel/upload.tsx": {
    "beforeSha256": "03852d32c2ddab75e364327a36f4222eb47132e197c11c82af92333452585463",
    "edits": [
      {
        "offset": 490,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 795,
        "before": "import { useMaterialUIController } from 'context/index';\n",
        "after": ""
      },
      {
        "offset": 1816,
        "before": "    const [controller] = useMaterialUIController();\n    const { darkMode } = controller;\n    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4150,
        "before": "    return <Backdrop open={panelStatus} sx={{ color: '#fff', zIndex: (theme: any) => theme.zIndex.drawer + 1 }}>\n",
        "after": "    return <Backdrop open={panelStatus} sx={{ color: \"var(--nex-color-text-primary)\", zIndex: (theme: any) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 4369,
        "before": "            backgroundColor: darkMode ? palette.dark.main : '',\n",
        "after": "            backgroundColor: \"var(--nex-color-surface)\",\n"
      },
      {
        "offset": 8920,
        "before": "                                    backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`,\n",
        "after": "                                    backgroundColor: \"var(--nex-color-hover)\",\n"
      },
      {
        "offset": 9083,
        "before": "                                } : { cursor: 'no-drop', backgroundColor: palette.background.card, width: 150 }}\n",
        "after": "                                } : { cursor: 'no-drop', backgroundColor: \"var(--nex-color-disabled-bg)\", width: 150 }}\n"
      },
      {
        "offset": 10261,
        "before": "                                    backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}`,\n",
        "after": "                                    backgroundColor: \"var(--nex-color-hover)\",\n"
      },
      {
        "offset": 10424,
        "before": "                                } : { cursor: 'no-drop', backgroundColor: palette.background.card, width: 150 }}\n",
        "after": "                                } : { cursor: 'no-drop', backgroundColor: \"var(--nex-color-disabled-bg)\", width: 150 }}\n"
      },
      {
        "offset": 10844,
        "before": "            <Divider sx={{ backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}` }} />\n",
        "after": "            <Divider sx={{ backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 11947,
        "before": "                                    <Divider orientation='vertical' sx={{ backgroundColor: '#000', height: 20 }} />\n",
        "after": "                                    <Divider orientation='vertical' sx={{ backgroundColor: \"var(--nex-color-border)\", height: 20 }} />\n"
      },
      {
        "offset": 12368,
        "before": "                                        {icon_close({ color: loadStatus ? palette.grey[500] : palette.error.main })}\n",
        "after": "                                        {icon_close({ color: loadStatus ? \"var(--nex-color-disabled-text)\" : \"var(--nex-color-danger)\" })}\n"
      },
      {
        "offset": 12739,
        "before": "                    <Divider sx={{ backgroundColor: '#000' }} />\n",
        "after": "                    <Divider sx={{ backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 14198,
        "before": "                    sx={{ width: 200, color: '#fff' }}>\n",
        "after": "                    sx={{ width: 200, color: \"var(--nex-color-accent-contrast)\" }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/filters/index.js": {
    "beforeSha256": "e2407e2cd56cff26b1e5c76c6a3f288a4b2a439b6b4958dcba48963e0a910533",
    "edits": [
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
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/index.tsx": {
    "beforeSha256": "2464d06027c6a7b4b3a30a99b0cec4b86ffbac04f1e554913f0ccbbb70fabfd9",
    "edits": [
      {
        "offset": 975,
        "before": "import { useMaterialUIController } from 'context/index';\nimport { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1928,
        "before": "    const [controller] = useMaterialUIController();\n    const { darkMode } = controller;\n    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 25612,
        "before": "                                ? darkMode\n                                    ? palette.grey[800]\n                                    : palette.grey[300]\n                                : palette.grey[600]\n",
        "after": "                                ? \"var(--nex-color-disabled-text)\"\n                                : \"var(--nex-color-text-secondary)\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/movimenti/components/Topbar.tsx": {
    "beforeSha256": "ddcddbe6b8bc418a0b19974ae721e8cc17e7062bfd703a19fb697bec1b96703c",
    "edits": [
      {
        "offset": 13690,
        "before": "                            <span className=\"text-xs text-sky-500 ml-1 font-bold\">\n",
        "after": "                            <span className=\"text-xs nex-op-accent ml-1 font-bold\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/movimenti/index.tsx": {
    "beforeSha256": "1e48bd180da09689305f9bf8afd12d8a8aaa6279d91315f9f79b49a81413cadd",
    "edits": [
      {
        "offset": 8550,
        "before": "                            <p className=\"text-lg text-neutral-600 dark:text-neutral-400\">\n",
        "after": "                            <p className=\"text-lg nex-op-secondary\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/components/addItemForm.tsx": {
    "beforeSha256": "46b25cc7d8ff6af56ca3b87160b3d15c94be66dc96aaa617f95d74ea346cc958",
    "edits": [
      {
        "offset": 13153,
        "before": "                                    <span className='text-gray-500 text-md font-bold'>\n",
        "after": "                                    <span className='nex-op-muted text-md font-bold'>\n"
      },
      {
        "offset": 13942,
        "before": "                                    <span className='text-red-500 text-md font-bold'>\n",
        "after": "                                    <span className='nex-op-danger text-md font-bold'>\n"
      },
      {
        "offset": 14651,
        "before": "                                <span className='text-gray-500 text-md font-bold'>\n",
        "after": "                                <span className='nex-op-muted text-md font-bold'>\n"
      },
      {
        "offset": 15170,
        "before": "                                <span className='text-gray-500 text-md font-bold'>\n",
        "after": "                                <span className='nex-op-muted text-md font-bold'>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/components/chrono.tsx": {
    "beforeSha256": "a4a039b56cc27773270db15dc4bf7fafcaaad9170c6c87fdfcfe8e3da8f10d72",
    "edits": [
      {
        "offset": 5228,
        "before": "                        <p className=\"text-sm text-neutral-500 font-light text-center mt-2\">\n",
        "after": "                        <p className=\"text-sm nex-op-muted font-light text-center mt-2\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/pesiVolumi/components/subHeader.tsx": {
    "beforeSha256": "04a93677c1b3b8c2e2ad207c78bfe34808dc824efb3a8deb156a7b0457defc53",
    "edits": [
      {
        "offset": 2348,
        "before": "                                className=\"text-xs text-sky-500 ml-1 font-bold\">({chips.length})</span>\n",
        "after": "                                className=\"text-xs nex-op-accent ml-1 font-bold\">({chips.length})</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/procedure/components/FolderTable.tsx": {
    "beforeSha256": "0b925eb8f25437649cc3b5fa42f4be41cb97ae830e4e601cca65b78248251de7",
    "edits": [
      {
        "offset": 3438,
        "before": "                    <Icon className=\"text-xl shrink-0 text-neutral-500\" />\n",
        "after": "                    <Icon className=\"text-xl shrink-0 nex-op-muted\" />\n"
      },
      {
        "offset": 3595,
        "before": "                <span className=\"text-xs md:text-sm text-neutral-600 dark:text-neutral-300\" data-tour=\"procedure-data\">\n",
        "after": "                <span className=\"text-xs md:text-sm nex-op-secondary\" data-tour=\"procedure-data\">\n"
      },
      {
        "offset": 3870,
        "before": "                    <span className=\"text-xs text-neutral-600 dark:text-neutral-300\">{formatSizeMB(file.dimensione)}</span>\n",
        "after": "                    <span className=\"text-xs nex-op-secondary\">{formatSizeMB(file.dimensione)}</span>\n"
      },
      {
        "offset": 6562,
        "before": "                \"bg-gradient-to-br from-white/90 to-white/60 dark:from-neutral-900/80 dark:to-neutral-900/60\",\n                \"backdrop-blur supports-[backdrop-filter]:backdrop-blur border border-black/5 dark:border-white/10\",\n",
        "after": "                \"bg-gradient-to-br nex-op-doc-folder-gradient\",\n                \"backdrop-blur supports-[backdrop-filter]:backdrop-blur border nex-op-border\",\n"
      },
      {
        "offset": 6821,
        "before": "            <div className=\"w-full rounded-md p-3 mb-2 bg-neutral-200/50 dark:bg-neutral-800/50\">\n",
        "after": "            <div className=\"w-full rounded-md p-3 mb-2 nex-op-panel-subtle\">\n"
      },
      {
        "offset": 7566,
        "before": "                        <span className=\"text-xs text-neutral-600 dark:text-neutral-300\">\n",
        "after": "                        <span className=\"text-xs nex-op-secondary\">\n"
      },
      {
        "offset": 8242,
        "before": "                            className=\"text-xs px-2 py-1 rounded-md border border-black/10 dark:border-white/10\"\n",
        "after": "                            className=\"text-xs px-2 py-1 rounded-md border nex-op-panel-border-strong\"\n"
      },
      {
        "offset": 8585,
        "before": "                    className=\"divide-solid divide-neutral-200 dark:divide-neutral-800 divide-y px-2\"\n",
        "after": "                    className=\"divide-solid nex-op-workplane-divider divide-y px-2\"\n"
      },
      {
        "offset": 9905,
        "before": "                <div className=\"mt-2 text-xs text-red-600 dark:text-red-400\">\n",
        "after": "                <div className=\"mt-2 text-xs nex-op-danger\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/procedure/components/Preview.tsx": {
    "beforeSha256": "718ed3094502d6c8fb0fe0d8f4b7f00e901be948e6487f01a6109d37f4ccf897",
    "edits": [
      {
        "offset": 3816,
        "before": "        <div className=\"w-16 h-16 rounded-full border-4 border-neutral-300 border-t-neutral-500 animate-spin\" />\n",
        "after": "        <div className=\"w-16 h-16 rounded-full border-4 nex-op-menu-spinner animate-spin\" />\n"
      },
      {
        "offset": 4098,
        "before": "          <p className=\"text-sm text-neutral-700 dark:text-neutral-300\">{previewError}</p>\n          <p className=\"text-xs text-neutral-500\">\n",
        "after": "          <p className=\"text-sm nex-op-danger\">{previewError}</p>\n          <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 4379,
        "before": "      <div className=\"w-full h-full overflow-auto rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700\">\n        <pre className=\"whitespace-pre-wrap text-xs md:text-sm p-4 font-mono text-neutral-800 dark:text-neutral-200\">\n",
        "after": "      <div className=\"w-full h-full overflow-auto rounded-xl nex-op-panel-surface border nex-op-border\">\n        <pre className=\"whitespace-pre-wrap text-xs md:text-sm p-4 font-mono nex-op-text\">\n"
      },
      {
        "offset": 4777,
        "before": "          className=\"w-full h-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white\"\n",
        "after": "          className=\"w-full h-full rounded-xl border nex-op-border bg-white\"\n"
      },
      {
        "offset": 5074,
        "before": "            className=\"max-w-full max-h-full rounded-xl border border-neutral-200 dark:border-neutral-700 object-contain\"\n",
        "after": "            className=\"max-w-full max-h-full rounded-xl border nex-op-border object-contain\"\n"
      },
      {
        "offset": 5363,
        "before": "            <p className=\"text-sm text-neutral-700 dark:text-neutral-300\">Anteprima non disponibile.</p>\n            <p className=\"text-xs text-neutral-500\">\n",
        "after": "            <p className=\"text-sm nex-op-secondary\">Anteprima non disponibile.</p>\n            <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 5774,
        "before": "          <p className=\"text-sm text-neutral-700 dark:text-neutral-300\">Anteprima non disponibile.</p>\n          <p className=\"text-xs text-neutral-500\">\n",
        "after": "          <p className=\"text-sm nex-op-secondary\">Anteprima non disponibile.</p>\n          <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 6030,
        "before": "    <div className=\"fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm\" onClick={onClose}>\n",
        "after": "    <div className=\"fixed inset-0 z-50 flex items-center justify-center nex-op-finance-scrim backdrop-blur-sm\" onClick={onClose}>\n"
      },
      {
        "offset": 6171,
        "before": "        className=\"relative w-[95vw] max-w-8xl h-[80vh] bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-neutral-200 dark:border-neutral-700\"\n",
        "after": "        className=\"relative w-[95vw] max-w-8xl h-[80vh] nex-op-panel-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden border nex-op-border\"\n"
      },
      {
        "offset": 6411,
        "before": "          className=\"flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/60\"\n",
        "after": "          className=\"flex items-center justify-between px-4 py-3 border-b nex-op-border nex-op-panel-subtle\"\n"
      },
      {
        "offset": 6637,
        "before": "            <span className=\"text-xs uppercase tracking-wide text-neutral-500\">{categoria}</span>\n",
        "after": "            <span className=\"text-xs uppercase tracking-wide nex-op-muted\">{categoria}</span>\n"
      },
      {
        "offset": 6905,
        "before": "            <div className=\"flex flex-wrap gap-3 text-[11px] text-neutral-500\">\n",
        "after": "            <div className=\"flex flex-wrap gap-3 text-[11px] nex-op-muted\">\n"
      },
      {
        "offset": 7870,
        "before": "        <div className=\"flex-1 bg-neutral-100 dark:bg-neutral-900/80 p-4 overflow-y-auto\" data-tour=\"procedure-preview-contenuto\">\n          <div className=\"w-full h-full rounded-xl bg-white dark:bg-neutral-950 border border-dashed border-neutral-300 dark:border-neutral-700 overflow-hidden\">\n",
        "after": "        <div className=\"flex-1 nex-op-panel-subtle p-4 overflow-y-auto\" data-tour=\"procedure-preview-contenuto\">\n          <div className=\"w-full h-full rounded-xl nex-op-panel-surface border border-dashed nex-op-panel-border-strong overflow-hidden\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/procedure/index.tsx": {
    "beforeSha256": "55d3ada661bea539946ebaadef5c3e3ebe53013f604172fb7894aafe93d87787",
    "edits": [
      {
        "offset": 4219,
        "before": "                        <div className=\"h-1/3 w-full bg-gray-200 dark:bg-neutral-700 rounded-xl animate-pulse\" />\n                        <div className=\"h-1/3 w-full bg-gray-200 dark:bg-neutral-700 rounded-xl animate-pulse\" />\n                        <div className=\"h-1/3 w-full bg-gray-200 dark:bg-neutral-700 rounded-xl animate-pulse\" />\n",
        "after": "                        <div className=\"h-1/3 w-full nex-op-skeleton rounded-xl animate-pulse\" />\n                        <div className=\"h-1/3 w-full nex-op-skeleton rounded-xl animate-pulse\" />\n                        <div className=\"h-1/3 w-full nex-op-skeleton rounded-xl animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/BuilderTab/Metadatas.tsx": {
    "beforeSha256": "9f8049a29c01c132520249d204feefc704948a9797773e99c0130dad0869b208",
    "edits": [
      {
        "offset": 4735,
        "before": "                        <NoteIcon className=\"text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10\" />\n",
        "after": "                        <NoteIcon className=\"text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl nex-op-doc-tool-icon shadow-sm\" />\n"
      },
      {
        "offset": 4925,
        "before": "                            <h3 className=\"text-base font-bold tracking-tight text-slate-950 dark:text-white\">\n",
        "after": "                            <h3 className=\"text-base font-bold tracking-tight nex-op-text\">\n"
      },
      {
        "offset": 5098,
        "before": "                            <p className=\"text-xs text-slate-500 dark:text-slate-400\">\n",
        "after": "                            <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 8308,
        "before": "                            <BookmarkIcon className=\"text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10\" />\n",
        "after": "                            <BookmarkIcon className=\"text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl nex-op-doc-tool-icon shadow-sm\" />\n"
      },
      {
        "offset": 8510,
        "before": "                                <h3 className=\"text-base font-bold tracking-tight text-slate-950 dark:text-white\">\n",
        "after": "                                <h3 className=\"text-base font-bold tracking-tight nex-op-text\">\n"
      },
      {
        "offset": 8690,
        "before": "                                <p className=\"text-xs text-slate-500 dark:text-slate-400\">\n",
        "after": "                                <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 10525,
        "before": "                                    bg-blue-100/50 dark:bg-blue-800/10 text-blue-500 dark:text-blue-400\n                                    border border-blue-500 border-dashed\n",
        "after": "                                    nex-op-panel-info-bg nex-op-info\n                                    border nex-op-panel-info-border border-dashed\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/BuilderTab/Tag.tsx": {
    "beforeSha256": "88865892cb7faf2a35ce7a2b19449a7451ea55cb51480c746ae81aad39a5bc9f",
    "edits": [
      {
        "offset": 825,
        "before": "            className=\" bg-blue-100/50 dark:bg-blue-800/10 !text-blue-400 dark:text-blue-400 border border-blue-300 dark:border-blue-400\"\n",
        "after": "            className=\" nex-op-doc-query-token border\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/BuilderTab/TagsBar.tsx": {
    "beforeSha256": "30744348c35ecb0940c92f0b7e6d2cc019fafff3b4af3bf376eb863b72b59088",
    "edits": [
      {
        "offset": 1298,
        "before": "                    <span className=\"text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                    <span className=\"text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/SavedTab/EditQuery.tsx": {
    "beforeSha256": "b0961f667bae56b6f01b713d91c1601ecdb3051b764ec891c1f14da72813ef0c",
    "edits": [
      {
        "offset": 6825,
        "before": "            <div className=\"p-2 col-span-12 lg:col-span-8 lg:border-r lg:border-r-neutral-300 lg:dark:border-r-neutral-700 flex flex-col gap-2\">\n",
        "after": "            <div className=\"p-2 col-span-12 lg:col-span-8 lg:border-r nex-op-doc-responsive-border flex flex-col gap-2\">\n"
      },
      {
        "offset": 7720,
        "before": "                <div className=\"sticky top-0 flex items-center justify-between gap-1 pb-1 border-b border-b-neutral-300 dark:border-b-neutral-700\">\n",
        "after": "                <div className=\"sticky top-0 flex items-center justify-between gap-1 pb-1 border-b nex-op-border\">\n"
      },
      {
        "offset": 11786,
        "before": "                    <div className=\"p-4 text-sm text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                    <div className=\"p-4 text-sm nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/shared/ParamItem.tsx": {
    "beforeSha256": "bf40db45267dfd45a0c2d6e18bfe8a56effddde21f3cd3fe224b513523c75bd2",
    "edits": [
      {
        "offset": 8082,
        "before": "                    <span className=\"text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                    <span className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 8732,
        "before": "                        <div key={`${param.id}-select-option-${optionIdx}`} className=\"flex flex-col w-full gap-1 border border-neutral-200 rounded-xl p-2\">\n",
        "after": "                        <div key={`${param.id}-select-option-${optionIdx}`} className=\"flex flex-col w-full gap-1 border nex-op-border rounded-xl p-2\">\n"
      },
      {
        "offset": 10685,
        "before": "                                <span className=\"text-xs text-neutral-500\">Opzione {optionIdx + 1}</span>\n",
        "after": "                                <span className=\"text-xs nex-op-muted\">Opzione {optionIdx + 1}</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/shared/TopBar.tsx": {
    "beforeSha256": "9e11fb31b6d6e3957b1a127ea17ee80aa5978a4f0d66e887744d46acec857ec3",
    "edits": [
      {
        "offset": 1642,
        "before": "                <div className=\"p-2 rounded-xl bg-[#5442f5] flex items-center justify-center text-white\">\n",
        "after": "                <div className=\"p-2 rounded-xl nex-op-doc-tool-icon flex items-center justify-center\">\n"
      },
      {
        "offset": 2042,
        "before": "                        className={`text-sm font-medium ${!isEditor ? \"text-neutral-800 dark:text-neutral-200\" : \"text-neutral-500\"\n",
        "after": "                        className={`text-sm font-medium ${!isEditor ? \"nex-op-text\" : \"nex-op-muted\"\n"
      },
      {
        "offset": 2654,
        "before": "                            ? \"text-neutral-900 dark:text-neutral-200\"\n                            : \"text-neutral-500\"\n",
        "after": "                            ? \"nex-op-text\"\n                            : \"nex-op-muted\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/components/shared/results-viewer.tsx": {
    "beforeSha256": "84aaef2760a016f2709291e5e0b1482228674d3c2b2ee96f367f2a5457a4c173",
    "edits": [
      {
        "offset": 6376,
        "before": "                <FDBox variant=\"ghost\" className=\"p-3 text-sm text-neutral-500\">\n",
        "after": "                <FDBox variant=\"ghost\" className=\"p-3 text-sm nex-op-doc-box-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/queryAS400/index.tsx": {
    "beforeSha256": "68f38b7efe376492f496f158bebead97a31eb9632a68dd143447956c26107dc1",
    "edits": [
      {
        "offset": 22799,
        "before": "                                        <div className=\"p-2 rounded-xl bg-[#5442f5] flex items-center justify-center text-white\">\n",
        "after": "                                        <div className=\"p-2 rounded-xl nex-op-doc-tool-icon flex items-center justify-center\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/rubrica/components/RubricaEditDialog.tsx": {
    "beforeSha256": "a0895f9af6c81001d073d49792d8d214c7fa8c8869aceb9625557d473e9449cb",
    "edits": [
      {
        "offset": 8578,
        "before": "            titleIcon={<FiEdit3 className=\"text-sky-600\" />}\n",
        "after": "            titleIcon={<FiEdit3 className=\"nex-op-accent\" />}\n"
      },
      {
        "offset": 8796,
        "before": "                <div className=\"flex min-h-56 items-center justify-center text-sm text-neutral-500\">\n",
        "after": "                <div className=\"flex min-h-56 items-center justify-center text-sm nex-op-muted\">\n"
      },
      {
        "offset": 9121,
        "before": "                    <FiInfo className=\"text-2xl text-rose-500\" />\n                    <p className=\"max-w-md text-sm text-neutral-600 dark:text-neutral-300\">{loadError}</p>\n",
        "after": "                    <FiInfo className=\"text-2xl nex-op-danger\" />\n                    <p className=\"max-w-md text-sm nex-op-secondary\">{loadError}</p>\n"
      },
      {
        "offset": 9580,
        "before": "                    <div className=\"rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100\">\n",
        "after": "                    <div className=\"rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg p-4 text-sm nex-op-info\">\n"
      },
      {
        "offset": 10506,
        "before": "                                <span className=\"mt-0.5 text-neutral-500\">{section.icon}</span>\n",
        "after": "                                <span className=\"mt-0.5 nex-op-muted\">{section.icon}</span>\n"
      },
      {
        "offset": 10636,
        "before": "                                    <h3 className=\"text-sm font-semibold text-neutral-900 dark:text-neutral-100\">{section.title}</h3>\n                                    <p className=\"text-xs text-neutral-500 dark:text-neutral-400\">{section.description}</p>\n",
        "after": "                                    <h3 className=\"text-sm font-semibold nex-op-text\">{section.title}</h3>\n                                    <p className=\"text-xs nex-op-muted\">{section.description}</p>\n"
      },
      {
        "offset": 11511,
        "before": "                                        <div key={field} className=\"rounded-xl border border-neutral-200 p-3 dark:border-neutral-800\">\n",
        "after": "                                        <div key={field} className=\"rounded-xl border nex-op-border p-3\">\n"
      },
      {
        "offset": 13176,
        "before": "                                                                ? \"font-medium text-amber-600 dark:text-amber-300\"\n",
        "after": "                                                                ? \"font-medium nex-op-warning\"\n"
      },
      {
        "offset": 13350,
        "before": "                                                                    ? \"font-medium text-violet-600 dark:text-violet-300\"\n                                                                    : \"text-neutral-500\"\n",
        "after": "                                                                    ? \"font-medium nex-op-accent\"\n                                                                    : \"nex-op-muted\"\n"
      },
      {
        "offset": 13948,
        "before": "                                                        <p className=\"truncate text-neutral-400\" title={sourceLabel}>\n",
        "after": "                                                        <p className=\"truncate nex-op-muted\" title={sourceLabel}>\n"
      },
      {
        "offset": 14702,
        "before": "                                                        className=\"inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50 dark:hover:bg-neutral-800 dark:hover:text-neutral-100\"\n",
        "after": "                                                        className=\"inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 nex-op-muted transition nex-op-hover nex-op-hover-text disabled:opacity-50\"\n"
      },
      {
        "offset": 15737,
        "before": "                            <FiLock className=\"mt-0.5 text-neutral-500\" />\n",
        "after": "                            <FiLock className=\"mt-0.5 nex-op-muted\" />\n"
      },
      {
        "offset": 15842,
        "before": "                                <h3 className=\"text-sm font-semibold text-neutral-900 dark:text-neutral-100\">Codici operativi</h3>\n                                <p className=\"text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                                <h3 className=\"text-sm font-semibold nex-op-text\">Codici operativi</h3>\n                                <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 16824,
        "before": "                                <div key={label} className=\"rounded-lg bg-neutral-100 px-3 py-2 dark:bg-neutral-800/70\">\n                                    <p className=\"text-[10px] uppercase tracking-wide text-neutral-400\">{label}</p>\n                                    <p className=\"mt-1 truncate text-sm font-medium text-neutral-700 dark:text-neutral-200\">{value || \"—\"}</p>\n",
        "after": "                                <div key={label} className=\"rounded-lg nex-op-panel-subtle px-3 py-2\">\n                                    <p className=\"text-[10px] uppercase tracking-wide nex-op-muted\">{label}</p>\n                                    <p className=\"mt-1 truncate text-sm font-medium nex-op-secondary\">{value || \"—\"}</p>\n"
      },
      {
        "offset": 17294,
        "before": "                    <div className=\"sticky bottom-0 -mx-5 -mb-4 flex items-center justify-end gap-2 border-t border-neutral-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95\">\n",
        "after": "                    <div className=\"sticky bottom-0 -mx-5 -mb-4 flex items-center justify-end gap-2 border-t nex-op-border nex-op-doc-sticky px-5 py-4 backdrop-blur\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/rubrica/components/TopBar.tsx": {
    "beforeSha256": "4830fadc6a51f5be938affed411ebf3e00b1a13c7d047d7d55c8799d2b8c8b4c",
    "edits": [
      {
        "offset": 4745,
        "before": "                        className=\"border border-neutral-200 dark:border-neutral-800\"\n",
        "after": "                        className=\"border nex-op-doc-control-border\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/sellout/components/UploadPanel.tsx": {
    "beforeSha256": "b53a205a6ee84a99e7360113f09ed7c3bf09fed362ab604209a13425856f568a",
    "edits": [
      {
        "offset": 966,
        "before": "            className=\"fixed inset-0 z-[9999] flex items-center justify-center bg-black/40\"\n",
        "after": "            className=\"fixed inset-0 z-[9999] flex items-center justify-center nex-op-finance-scrim\"\n"
      },
      {
        "offset": 1251,
        "before": "                <FDBox radius=\"2xl\" pad=\"md\" className=\"bg-white dark:bg-neutral-900\">\n",
        "after": "                <FDBox radius=\"2xl\" pad=\"md\" className=\"nex-op-doc-card\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/trackings/components/TablePanel.tsx": {
    "beforeSha256": "a1401897d26fb792c5a8ac424ade879a10d5f2b6a98b2ac88013d7b8c9c353f0",
    "edits": [
      {
        "offset": 6716,
        "before": "                <div className=\"text-xs text-neutral-500 dark:text-neutral-400\" role=\"status\" aria-live=\"polite\">\n",
        "after": "                <div className=\"text-xs nex-op-muted\" role=\"status\" aria-live=\"polite\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/trackings/utils/helpers.tsx": {
    "beforeSha256": "a57895ae46de14427dde1a16c86d7a789e7c5e49ef9cd6350aabb86c704dd724",
    "edits": [
      {
        "offset": 7455,
        "before": "        return <span className=\"text-gray-400 dark:text-gray-500\">/</span>;\n",
        "after": "        return <span className=\"nex-op-muted\">/</span>;\n"
      }
    ]
  },
  "packages/theme-system/src/operationalSharedPresentation.ts": {
    "beforeSha256": "c0a071d00f2e22995a2046e3f666796b3ae6654c7d75c5ff4d78e48781391513",
    "edits": [
      {
        "offset": 810,
        "before": "",
        "after": "    // Documents and tools: scoped FD overrides, adaptive preview chrome and SQL tokens.\n    \".nex-op-doc-card, .nex-fd-box.nex-op-doc-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border, color: text },\n    \".nex-op-doc-card.nex-op-doc-hover:hover, .nex-fd-box.nex-op-doc-card.nex-op-doc-hover:hover\": { backgroundColor: hover },\n    \".nex-op-doc-card.nex-op-doc-selected, .nex-fd-box.nex-op-doc-card.nex-op-doc-selected\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-op-doc-sticky\": { backgroundColor: `color-mix(in srgb, ${surface} 95%, transparent)` },\n    \".nex-op-doc-avatar\": { backgroundColor: subtle, color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-doc-preview-gradient\": { \"--tw-gradient-stops\": `${css(\"--nex-color-disabled-bg\")}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${css(\"--nex-color-disabled-bg\")}, ${subtle})` },\n    \".nex-op-doc-folder-gradient\": { \"--tw-gradient-stops\": `${surface}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${surface}, ${subtle})` },\n    \".nex-op-doc-overlay-message\": { backgroundColor: surface, color: text },\n    \".nex-op-doc-overlay-error\": { backgroundColor: css(\"--nex-color-danger-soft\"), color: css(\"--nex-color-danger\") },\n    \".nex-op-doc-tool-icon\": { backgroundColor: css(\"--nex-color-accent-soft\"), color: css(\"--nex-color-accent-ink\") },\n    \".nex-fd-button.nex-op-doc-query-token:enabled\": { backgroundColor: css(\"--nex-color-info-soft\"), color: css(\"--nex-color-info\"), borderColor: css(\"--nex-color-info\"), backgroundImage: \"none\" },\n    \".nex-fd-button.nex-op-doc-query-token:enabled:hover\": { backgroundColor: hover, color: css(\"--nex-color-info\") },\n    \".nex-op-doc-control-border, .nex-fd-button.nex-op-doc-control-border, .nex-fd-icon-button.nex-op-doc-control-border\": { borderColor: border },\n    \".nex-fd-box.nex-op-doc-box-muted\": { color: muted },\n    \".nex-op-doc-responsive-border\": { borderRightColor: border },\n"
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
function reverse(f,s){s=require('./fd-rollout-contract.cjs').undoRollout(f,s);s=s.replace(/\r\n/g,'\n');const c=contracts[f];for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved presentation edit at ${e.offset}`);s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}assert.equal(hash(s),c.beforeSha256,`${f}: non-presentation drift`);return s;}
function mainThemeCalls(ast){let n=0;function visit(node){if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&node.expression.text==='MainTheme')n++;ts.forEachChild(node,visit);}visit(ast);return n;}
function matches(s,re){return [...s.matchAll(re)].map(m=>m[0]);}
const file=suffix=>{const f=Object.keys(contracts).find(f=>f.endsWith(suffix));assert.ok(f,suffix);return f;};

test('all 36 active documents and tools sources retain exact reversible preimages and structural utility order',()=>{
 let count=0,calls=0,residue=0;for(const f of Object.keys(contracts)){const s=read(f),before=reverse(f,s);const a=parse(f,s),b=parse(f,before);assert.equal(reverse(f,s.replace(/\n/g,'\r\n')),before,f);
  if(f===styleFile)continue;
  count+=matches(before,colorOccurrence).length;calls+=mainThemeCalls(b);const colors=matches(s,colorOccurrence);residue+=colors.length;
  if(f.endsWith('/documentiPDF/components/PdfViewer.tsx')||f.endsWith('/procedure/components/Preview.tsx'))assert.deepEqual(colors,['bg-white'],f);else assert.deepEqual(colors,[],f);
  assert.equal(mainThemeCalls(a),0,f);assert.doesNotMatch(s,/from\s+["']assets\/settingsTheme(?:\.tsx)?["']/);
  assert.deepEqual(matches(s,structural),matches(before,structural),`${f}: structural matches`);
 }
 assert.equal(Object.keys(contracts).length,37);assert.equal(count,255);assert.equal(calls,5);assert.equal(residue,2);
});
test('document mutation guards reject changes to selection, callbacks, accessibility, upload, SQL and geometry',()=>{
 const mutations=[['DocumentCard.tsx','e.ctrlKey || e.metaKey','e.ctrlKey && e.metaKey'],['DocumentRow.tsx','onSelect(e.ctrlKey || e.metaKey)','onSelect(false)'],['PdfViewer.tsx','window.open(viewerSrc, "_blank", "noopener,noreferrer")','window.open(viewerSrc)'],['PdfViewer.tsx','referrerPolicy="no-referrer"','referrerPolicy="origin"'],['drive/brandsDrive/extraPanel/upload.tsx','setSelectedFile((prev: any)','setSelectedFile((prev: string)'],['queryAS400/components/BuilderTab/Tag.tsx','onClick?.(paramName)','onClick?.("")'],['RubricaEditDialog.tsx','pendingReset ? "reset"','personalized ? "reset"'],['procedure/components/Preview.tsx','max-w-8xl','max-w-2xl']];
 for(const [suffix,from,to] of mutations){const f=file(suffix),s=read(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);}
});
test('document cards retain selected ring, favorite and independent hover, and fixed paper is limited to preview canvas',()=>{
 for(const suffix of ['DocumentCard.tsx','DocumentRow.tsx']){const s=read(file(suffix));assert.match(s,/selected \? 'ring-2 nex-op-doc-selected' : 'nex-op-doc-hover'/);assert.match(s,/item.favorite \? <MdStarIcon/);assert.match(s,/onToggleFavorite/);}
 const pdf=read(file('PdfViewer.tsx')),preview=read(file('procedure/components/Preview.tsx'));
 assert.match(pdf,/overflow-hidden bg-white">\s*\{\/\* No sandbox/);assert.match(pdf,/nex-op-doc-overlay-message/);assert.match(pdf,/nex-op-doc-overlay-error/);assert.match(preview,/bg-white"\s*[^]*?<\/|bg-white"/);
 assert.equal(styles['.nex-op-doc-card.nex-op-doc-selected, .nex-fd-box.nex-op-doc-card.nex-op-doc-selected']['--tw-ring-color'],'var(--nex-color-accent)');
 assert.equal(styles['.nex-fd-button.nex-op-doc-query-token:enabled'].backgroundImage,'none');
 assert.equal(styles['.nex-op-doc-responsive-border'].borderRightColor,'var(--nex-color-border)');
});
test('Drive evidence and disabled states retain their predicates; address overrides distinguish pending reset and personalized',()=>{
 const drive=read(file('ItemBoxStyled.js')),upload=read(file('drive/brandsDrive/extraPanel/upload.tsx')),rubrica=read(file('RubricaEditDialog.tsx'));
 assert.match(drive,/selectedFile\.includes\(index\).*var\(--nex-color-accent-soft\)/);assert.match(drive,/elm\.evidance \?\s*'var\(--nex-color-warning-soft\)'/);
 assert.match(upload,/loadStatus \? "var\(--nex-color-disabled-text\)" : "var\(--nex-color-danger\)"/);assert.match(upload,/filesToUpload: selectedFile/);
 assert.match(rubrica,/pendingReset\s*\? "font-medium nex-op-warning"\s*: personalized\s*\? "font-medium nex-op-accent"/);
});
function lum(rgb){const x=typeof rgb==='string'?[1,3,5].map(i=>parseInt(rgb.slice(i,i+2),16)):rgb;assert.equal(x.length,3);const a=x.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const blend=(a,b,p)=>rgb(a).map((v,i)=>v*p+rgb(b)[i]*(1-p));
const selectorNames=new Set(Object.keys(styles).flatMap(x=>x.match(/\.nex-op-[\w-]+/g)||[]));

for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`documents and tools ${mode}/${accent}: surfaces, document feedback, selected and query roles`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const x=t['--nex-color-'+k];assert.match(x,/^#[0-9a-f]{6}$/i,k);return x;};
 for(const bg of ['surface','surface-subtle','surface-overlay','bg-app','accent-soft','hover'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const tone of ['warning','danger','info']){assert.ok(ratio(v(tone),v(tone+'-soft'))>=4.5,tone);assert.ok(ratio(v(tone),v('surface'))>=4.5,tone+'/surface');}
 assert.ok(ratio(v('info'),v('hover'))>=4.5,'query token hover');assert.ok(ratio(v('accent-ink'),v('accent-soft'))>=4.5,'tool icon');assert.ok(ratio(v('accent-ink'),v('surface'))>=4.5,'personalized');assert.ok(ratio(v('focus-ring'),v('surface'))>=3);assert.ok(ratio(v('border-strong'),v('surface'))>=3);
 for(const [f,c] of Object.entries(contracts)){if(f===styleFile)continue;for(const e of c.edits){const old=new Set(e.before.match(/\bnex-op-[\w-]+/g)||[]);for(const name of new Set(e.after.match(/\bnex-op-[\w-]+/g)||[]))if(!old.has(name))assert.ok(selectorNames.has('.'+name),`${f}: ${name}`);for(const m of e.after.matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${f}: ${m[1]}`);}}
 for(const [s,p] of Object.entries(styles)){if(!s.includes('nex-op-doc-'))continue;for(const value of Object.values(p))for(const m of String(value).matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${s}: ${m[1]}`);}
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits document selection, query token, preview gradient and FD card overrides',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-fd-box.nex-op-doc-card','.nex-op-doc-card.nex-op-doc-selected','.nex-fd-button.nex-op-doc-query-token:enabled','.nex-op-doc-preview-gradient','.nex-op-doc-overlay-error','var(--nex-color-accent-soft)'])assert.ok(markup.includes(s),s);
});
