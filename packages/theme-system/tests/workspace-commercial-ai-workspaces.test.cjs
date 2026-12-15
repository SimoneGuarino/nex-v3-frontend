// NEX DS-01: Commercial & AI Workspaces — exact approved presentation deltas.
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
  "apps/nex-legacy/src/layouts/AI/Hero.tsx": {
    "beforeSha256": "693196f99929def39d35fe9d33fad843ac8c1d32dfc80e8cb8bdbf156ba06514",
    "edits": [
      {
        "offset": 1943,
        "before": "                    <p className=\"text-sm text-neutral-500 dark:text-neutral-300\">Felice di rivederti, {userContext.details.nome}</p>\n",
        "after": "                    <p className=\"text-sm nex-op-muted\">Felice di rivederti, {userContext.details.nome}</p>\n"
      },
      {
        "offset": 2153,
        "before": "                        <span className=\"text-black/80 dark:text-neutral-100\">Come posso aiutarti?</span>\n",
        "after": "                        <span className=\"nex-op-text\">Come posso aiutarti?</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/PromptInput.tsx": {
    "beforeSha256": "305134bc1903cfa8fe590ac8b696b44e4afd54ace20f4590c213f2e159ad5fdd",
    "edits": [
      {
        "offset": 3181,
        "before": "            className={`${embedded ? \"absolute bottom-4 left-0 right-0\" : \"fixed bottom-4\"} flex w-[-webkit-fill-available] flex-col items-center justify-center px-4 text-black sm:px-8 dark:text-white`}\n",
        "after": "            className={`${embedded ? \"absolute bottom-4 left-0 right-0\" : \"fixed bottom-4\"} flex w-[-webkit-fill-available] flex-col items-center justify-center px-4 nex-op-text sm:px-8`}\n"
      },
      {
        "offset": 3406,
        "before": "                <div className=\"relative flex w-full max-w-3xl items-center rounded-2xl border border-gray-200 bg-white/10 px-4 py-3 shadow-lg backdrop-blur-md dark:border-neutral-600\">\n",
        "after": "                <div className=\"relative flex w-full max-w-3xl items-center rounded-2xl border nex-op-border nex-op-panel-surface px-4 py-3 shadow-lg backdrop-blur-md\">\n"
      },
      {
        "offset": 3793,
        "before": "                        className=\"flex-grow bg-transparent py-2 text-sm text-black/80 outline-none placeholder:text-neutral-300/70 sm:text-base dark:text-white\"\n",
        "after": "                        className=\"flex-grow bg-transparent py-2 text-sm nex-op-text outline-none nex-op-collab-placeholder sm:text-base\"\n"
      },
      {
        "offset": 5819,
        "before": "            <span className=\"mt-2 text-xs text-gray-300 dark:text-gray-400\">\n",
        "after": "            <span className=\"mt-2 text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/Interaction.tsx": {
    "beforeSha256": "23d590a6a3b875b34ddd3ecb716181bbd68062e47c008b5db0c02ca37bf1854e",
    "edits": [
      {
        "offset": 2819,
        "before": "            className=\"flex items-start gap-3 text-xs text-neutral-500 dark:text-neutral-400 pt-2 pb-60\"\n",
        "after": "            className=\"flex items-start gap-3 text-xs nex-op-muted pt-2 pb-60\"\n"
      },
      {
        "offset": 3072,
        "before": "                className=\"mt-[2px] flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/80 shadow-sm\"\n",
        "after": "                className=\"mt-[2px] flex h-7 w-7 items-center justify-center rounded-full nex-op-panel-subtle border nex-op-border shadow-sm\"\n"
      },
      {
        "offset": 3349,
        "before": "                <PiBrainBoldIcon className=\"text-neutral-700 dark:text-neutral-200\" size={16} />\n",
        "after": "                <PiBrainBoldIcon className=\"nex-op-profile-evolution-text\" size={16} />\n"
      },
      {
        "offset": 3514,
        "before": "                <span className=\"text-[10px] uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500\">\n",
        "after": "                <span className=\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\">\n"
      },
      {
        "offset": 4095,
        "before": "                            className=\"text-[11px] leading-snug text-neutral-600 dark:text-neutral-300\"\n",
        "after": "                            className=\"text-[11px] leading-snug nex-op-secondary\"\n"
      },
      {
        "offset": 5627,
        "before": "        className=\"absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 border border-gray-300 bg-white shadow-md transition hover:shadow-lg dark:border-neutral-600 dark:bg-neutral-800\"\n",
        "after": "        className=\"absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 border nex-op-field-border nex-op-panel-surface shadow-md transition hover:shadow-lg\"\n"
      },
      {
        "offset": 7313,
        "before": "                className={`flex flex-col gap-1 max-w-[75%] w-fit text-black/80 dark:text-white ${msg.type === \"user\" ? \"ml-auto\" : \"mr-auto\"\n",
        "after": "                className={`flex flex-col gap-1 max-w-[75%] w-fit nex-op-text ${msg.type === \"user\" ? \"ml-auto\" : \"mr-auto\"\n"
      },
      {
        "offset": 7596,
        "before": "                        ? `py-3 px-4 bg-gray-200/30 dark:bg-neutral-700/40 border border-gray-200 dark:border-neutral-700`\n",
        "after": "                        ? `py-3 px-4 nex-op-panel-subtle border nex-op-border`\n"
      },
      {
        "offset": 7713,
        "before": "                            ? \"flex align-center gap-2 p-5 bg-red-100/50 dark:bg-red-800/20 border border-red-200 dark:border-red-800/50\"\n",
        "after": "                            ? \"flex align-center gap-2 p-5 nex-op-panel-danger-bg border nex-op-panel-danger-border\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/InteractionFooter.tsx": {
    "beforeSha256": "72ec43f9975025dc33a39d2fd5b1979425266298df84f8952b15f3c6b2e33004",
    "edits": [
      {
        "offset": 3734,
        "before": "                                        <AiFillPushpin className=\"text-blue-500\" />\n",
        "after": "                                        <AiFillPushpin className=\"nex-op-accent\" />\n"
      },
      {
        "offset": 4830,
        "before": "                        icon={<AiOutlineLike className=\"text-gray-300 dark:text-gray-600\" />}\n",
        "after": "                        icon={<AiOutlineLike className=\"nex-op-muted\" />}\n"
      },
      {
        "offset": 5169,
        "before": "                        icon={<AiOutlineDislike className=\"text-gray-300 dark:text-gray-600\" />}\n",
        "after": "                        icon={<AiOutlineDislike className=\"nex-op-muted\" />}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/PinnedMessageBox.tsx": {
    "beforeSha256": "9b040f71cbf2157e5b8b29801ed3e5d466015d52ef5c4a7241b41238e89735a2",
    "edits": [
      {
        "offset": 2102,
        "before": "            className={`fixed top-20 left-20 z-10 ${message.color ? `${message.color.main} ${message.color.type.text}` : 'bg-white dark:bg-neutral-900'}\n",
        "after": "            className={`fixed top-20 left-20 z-10 ${message.color ? `${message.color.main} ${message.color.type.text}` : 'nex-op-panel-surface'}\n"
      },
      {
        "offset": 4447,
        "before": "        <div className={`text-sm ${theme ? theme.type.text : 'text-black dark:text-white'} break-words overflow-hidden`}>\n",
        "after": "        <div className={`text-sm ${theme ? theme.type.text : 'nex-op-text'} break-words overflow-hidden`}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/RichMessage.tsx": {
    "beforeSha256": "dde08ea98e2038bd446aff5509bbccca76d3e8d0fccd6e482e560487e4c48d58",
    "edits": [
      {
        "offset": 2047,
        "before": "                <pre key={i} className=\"bg-gray-100 dark:bg-neutral-800 p-2 rounded\">\n",
        "after": "                <pre key={i} className=\"nex-op-panel-subtle p-2 rounded\">\n"
      },
      {
        "offset": 2471,
        "before": "      {isError && <InfoIcon size={20} className=\"text-red-400 inline-block mr-1\" />}\n",
        "after": "      {isError && <InfoIcon size={20} className=\"nex-op-danger inline-block mr-1\" />}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/module/TableRenderer.tsx": {
    "beforeSha256": "b5712dca7011ba46a4ea0228ff4823968b57c70da8580a7de6c66d72beda6dd5",
    "edits": [
      {
        "offset": 5446,
        "before": "            className=\"text-black dark:text-white bg-white dark:bg-neutral-700 rounded-md shadow-sm max-w-full w-fit\"\n",
        "after": "            className=\"nex-op-text nex-op-panel-surface rounded-md shadow-sm max-w-full w-fit\"\n"
      },
      {
        "offset": 5796,
        "before": "                    border: \"1px solid rgba(0,0,0,0.08)\",\n",
        "after": "                    border: \"1px solid var(--nex-color-border)\",\n"
      },
      {
        "offset": 6276,
        "before": "                        className=\"bg-gray-100 dark:bg-neutral-800\"\n",
        "after": "                        className=\"nex-op-panel-subtle\"\n"
      },
      {
        "offset": 6538,
        "before": "                                    className=\"border-b border-gray-300 dark:border-neutral-700 px-3 py-2 text-left align-top\"\n",
        "after": "                                    className=\"border-b nex-op-field-border px-3 py-2 text-left align-top\"\n"
      },
      {
        "offset": 7976,
        "before": "                                            ? \"bg-white dark:bg-neutral-700\"\n                                            : \"bg-gray-50 dark:bg-neutral-800\"\n",
        "after": "                                            ? \"nex-op-panel-surface\"\n                                            : \"nex-op-panel-subtle\"\n"
      },
      {
        "offset": 8466,
        "before": "                                            className=\"border-b border-gray-200 dark:border-neutral-600 px-3 py-2 align-top\"\n",
        "after": "                                            className=\"border-b nex-op-border px-3 py-2 align-top\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/module/markdown.tsx": {
    "beforeSha256": "a8997ebf8a73eb8e302ead39a090852cfd7ec3577ab16366466042dec76df248",
    "edits": [
      {
        "offset": 5409,
        "before": "      return <hr key={key} className=\"my-4 border-gray-300 dark:border-neutral-600\" />;\n",
        "after": "      return <hr key={key} className=\"my-4 nex-op-field-border\" />;\n"
      },
      {
        "offset": 6738,
        "before": "        <blockquote key={key} className=\"border-l-4 border-gray-300 dark:border-neutral-500 pl-4 italic opacity-80 my-2\">\n",
        "after": "        <blockquote key={key} className=\"border-l-4 nex-op-field-border pl-4 italic opacity-80 my-2\">\n"
      },
      {
        "offset": 6968,
        "before": "        <pre key={key} className=\"bg-gray-100 dark:bg-neutral-800 rounded-lg p-4 my-2 overflow-x-auto\">\n",
        "after": "        <pre key={key} className=\"nex-op-panel-subtle rounded-lg p-4 my-2 overflow-x-auto\">\n"
      },
      {
        "offset": 7371,
        "before": "          <table className=\"min-w-full border-collapse border border-gray-300 dark:border-neutral-600\">\n",
        "after": "          <table className=\"min-w-full border-collapse border nex-op-field-border\">\n"
      },
      {
        "offset": 7475,
        "before": "              <tr className=\"bg-gray-100 dark:bg-neutral-700\">\n",
        "after": "              <tr className=\"nex-op-panel-subtle\">\n"
      },
      {
        "offset": 7570,
        "before": "                  <th key={ci} className=\"border border-gray-300 dark:border-neutral-600 px-3 py-2 text-left font-semibold\">\n",
        "after": "                  <th key={ci} className=\"border nex-op-field-border px-3 py-2 text-left font-semibold\">\n"
      },
      {
        "offset": 7860,
        "before": "                <tr key={ri} className=\"even:bg-gray-50 dark:even:bg-neutral-800/50\">\n",
        "after": "                <tr key={ri} className=\"nex-op-commercial-zebra\">\n"
      },
      {
        "offset": 7969,
        "before": "                    <td key={ci} className=\"border border-gray-300 dark:border-neutral-600 px-3 py-2\">\n",
        "after": "                    <td key={ci} className=\"border nex-op-field-border px-3 py-2\">\n"
      },
      {
        "offset": 8653,
        "before": "    <code key={`code-${i}`} className=\"px-1.5 py-0.5 rounded bg-gray-200 dark:bg-neutral-700 font-mono text-sm\">\n",
        "after": "    <code key={`code-${i}`} className=\"px-1.5 py-0.5 rounded nex-op-panel-subtle font-mono text-sm\">\n"
      },
      {
        "offset": 10192,
        "before": "          className=\"mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-blue-200 bg-blue-50 px-1.5 align-super text-[10px] font-semibold leading-none text-blue-700 shadow-sm transition hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-200 dark:hover:bg-blue-500/25\"\n",
        "after": "          className=\"mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border nex-op-panel-info-border nex-op-panel-info-bg px-1.5 align-super text-[10px] font-semibold leading-none nex-op-info shadow-sm transition nex-op-commercial-info-hover\"\n"
      },
      {
        "offset": 10532,
        "before": "      <a key={`link-${i}`} href={href} target=\"_blank\" rel=\"noreferrer\" className=\"text-blue-600 dark:text-blue-400 underline hover:opacity-80\">\n",
        "after": "      <a key={`link-${i}`} href={href} target=\"_blank\" rel=\"noreferrer\" className=\"nex-op-info underline hover:opacity-80\">\n"
      },
      {
        "offset": 11054,
        "before": "        className=\"inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-blue-200 bg-blue-50 px-1.5 text-[10px] font-semibold leading-none text-blue-700 shadow-sm dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-200\"\n",
        "after": "        className=\"inline-flex h-5 min-w-5 items-center justify-center rounded-full border nex-op-panel-info-border nex-op-panel-info-bg px-1.5 text-[10px] font-semibold leading-none nex-op-info shadow-sm\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/header/index.tsx": {
    "beforeSha256": "72f2850c0dd2048da7e9144e16af0ca43438562dba1800eff47d6b3d1109194c",
    "edits": [
      {
        "offset": 3328,
        "before": "        <div className={`w-auto pr-3 pb-2 pt-4 pl-6 flex dark:text-white text-black text-sm ${(!showHero || isSettingsOpen) ? 'ml-12' : 'ml-0'} transition-margin duration-300 relative z-10`}>\n",
        "after": "        <div className={`w-auto pr-3 pb-2 pt-4 pl-6 flex nex-op-text text-sm ${(!showHero || isSettingsOpen) ? 'ml-12' : 'ml-0'} transition-margin duration-300 relative z-10`}>\n"
      },
      {
        "offset": 3977,
        "before": "                    <FDButton variant=\"ghost\" size=\"small\" className=\"!text-xs hover:!bg-gray-100 dark:hover:!bg-neutral-700 !px-1\"\n",
        "after": "                    <FDButton variant=\"ghost\" size=\"small\" className=\"!text-xs nex-op-commercial-important-hover !px-1\"\n"
      },
      {
        "offset": 5266,
        "before": "                className={`h-fit ml-auto z-10 transition-colors duration-200 ${isSettingsOpen ? 'text-blue-500 dark:text-blue-400' : ''}`}\n",
        "after": "                className={`h-fit ml-auto z-10 transition-colors duration-200 ${isSettingsOpen ? 'nex-op-accent' : ''}`}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/index.tsx": {
    "beforeSha256": "8481a2539a1e755781e79f4a1e461e10f2a351536e37ec63c6b30f2080b7c547",
    "edits": [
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
    ]
  },
  "apps/nex-legacy/src/layouts/AI/settings/index.tsx": {
    "beforeSha256": "a30eb3e8b47f5c05995083dec7f65ed82fc046ced73e332f94c5472bfd7c7ea3",
    "edits": [
      {
        "offset": 2536,
        "before": "                        bg-neutral-100 dark:bg-stone-900\n                        border-r border-neutral-200 dark:border-stone-800\n                        dark:text-white text-black w-[280px]`}\n",
        "after": "                        nex-op-panel-subtle\n                        border-r nex-op-border\n                        nex-op-text w-[280px]`}\n"
      },
      {
        "offset": 5378,
        "before": "                    className=\"absolute inset-0 z-30 flex bg-white dark:bg-zinc-800\"\n",
        "after": "                    className=\"absolute inset-0 z-30 flex nex-op-panel-surface\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/settings/panels/AboutSettings.tsx": {
    "beforeSha256": "ec185f921629270dfd9507510b56cd36a5f691fba73140b9b7ce119dbf47a420",
    "edits": [
      {
        "offset": 463,
        "before": "        <div className=\"p-4 bg-gray-100 dark:bg-neutral-700/50 rounded-lg\">\n",
        "after": "        <div className=\"p-4 nex-op-panel-subtle rounded-lg\">\n"
      },
      {
        "offset": 591,
        "before": "            {description && <p className=\"text-sm text-gray-600 dark:text-gray-300\">{description}</p>}\n",
        "after": "            {description && <p className=\"text-sm nex-op-secondary\">{description}</p>}\n"
      },
      {
        "offset": 1123,
        "before": "                <p className=\"text-sm text-gray-500 dark:text-gray-400\">\n",
        "after": "                <p className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 1471,
        "before": "                        <StarIcon size={32} className=\"text-blue-500\" />\n",
        "after": "                        <StarIcon size={32} className=\"nex-op-profile-evolution-text\" />\n"
      },
      {
        "offset": 1662,
        "before": "                            <p className=\"text-sm text-gray-500 dark:text-gray-400\">Versione 1.5.0</p>\n",
        "after": "                            <p className=\"text-sm nex-op-muted\">Versione 1.5.0</p>\n"
      },
      {
        "offset": 1803,
        "before": "                    <p className=\"text-sm text-gray-600 dark:text-gray-300\">\n",
        "after": "                    <p className=\"text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 2245,
        "before": "                    <a href=\"mailto:helpdesk@focelda.it\" className=\"text-sm text-blue-500 hover:underline\">\n",
        "after": "                    <a href=\"mailto:helpdesk@focelda.it\" className=\"text-sm nex-op-info hover:underline\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/settings/panels/PromptsSettings.tsx": {
    "beforeSha256": "8d323eebbc49b6320f4860348c9929c78033df1830ea725bd2a2d44af2a9d180",
    "edits": [
      {
        "offset": 3321,
        "before": "            className=\"bg-gray-100 dark:bg-neutral-700/50 rounded-lg overflow-hidden w-full min-w-0\"\n",
        "after": "            className=\"nex-op-panel-subtle rounded-lg overflow-hidden w-full min-w-0\"\n"
      },
      {
        "offset": 3534,
        "before": "                className=\"flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600/50 transition-colors min-w-0\"\n",
        "after": "                className=\"flex items-center gap-3 p-4 cursor-pointer nex-op-hover transition-colors min-w-0\"\n"
      },
      {
        "offset": 3658,
        "before": "                <div className=\"flex-shrink-0 w-8 h-8 flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 rounded-lg\">\n",
        "after": "                <div className=\"flex-shrink-0 w-8 h-8 flex items-center justify-center nex-op-panel-info-bg rounded-lg\">\n"
      },
      {
        "offset": 3993,
        "before": "                    <p className=\"text-sm text-gray-500 dark:text-gray-400 truncate\">\n",
        "after": "                    <p className=\"text-sm nex-op-muted truncate\">\n"
      },
      {
        "offset": 5138,
        "before": "                        className=\"border-t border-gray-200 dark:border-neutral-600 overflow-hidden min-w-0\"\n",
        "after": "                        className=\"border-t nex-op-border overflow-hidden min-w-0\"\n"
      },
      {
        "offset": 5304,
        "before": "                            <p className=\"text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider\">\n",
        "after": "                            <p className=\"text-xs font-medium nex-op-muted mb-2 uppercase tracking-wider\">\n"
      },
      {
        "offset": 5493,
        "before": "                            <div className=\"bg-white dark:bg-neutral-800 rounded-lg p-3 max-h-60 overflow-auto min-w-0 w-full\">\n",
        "after": "                            <div className=\"nex-op-panel-surface rounded-lg p-3 max-h-60 overflow-auto min-w-0 w-full\">\n"
      },
      {
        "offset": 15594,
        "before": "                    <p className=\"text-sm text-gray-500 dark:text-gray-400\">\n",
        "after": "                    <p className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 15829,
        "before": "            <div className=\"bg-gray-50 dark:bg-neutral-800/50 rounded-lg p-4\">\n",
        "after": "            <div className=\"nex-op-panel-subtle rounded-lg p-4\">\n"
      },
      {
        "offset": 16020,
        "before": "                    <div className=\"flex items-center gap-2 text-sm text-gray-500\">\n",
        "after": "                    <div className=\"flex items-center gap-2 text-sm nex-op-muted\">\n"
      },
      {
        "offset": 16295,
        "before": "                    <p className=\"text-sm text-gray-500\">Nessun agente disponibile</p>\n",
        "after": "                    <p className=\"text-sm nex-op-muted\">Nessun agente disponibile</p>\n"
      },
      {
        "offset": 17417,
        "before": "                        <p className=\"text-sm text-gray-500 dark:text-gray-400\">Caricamento prompts...</p>\n",
        "after": "                        <p className=\"text-sm nex-op-muted\">Caricamento prompts...</p>\n"
      },
      {
        "offset": 17791,
        "before": "                            <div className=\"w-12 h-12 flex items-center justify-center bg-red-100 dark:bg-red-900/30 rounded-full\">\n                                <span className=\"text-red-500 text-xl\">!</span>\n",
        "after": "                            <div className=\"w-12 h-12 flex items-center justify-center nex-op-panel-danger-bg rounded-full\">\n                                <span className=\"nex-op-danger text-xl\">!</span>\n"
      },
      {
        "offset": 18032,
        "before": "                            <p className=\"text-sm text-red-500\">{error}</p>\n",
        "after": "                            <p className=\"text-sm nex-op-danger\">{error}</p>\n"
      },
      {
        "offset": 18795,
        "before": "                            <div className=\"w-12 h-12 flex items-center justify-center bg-gray-100 dark:bg-neutral-700 rounded-full\">\n",
        "after": "                            <div className=\"w-12 h-12 flex items-center justify-center nex-op-panel-subtle rounded-full\">\n"
      },
      {
        "offset": 19009,
        "before": "                            <p className=\"text-sm text-gray-500 dark:text-gray-400\">Nessun prompt disponibile</p>\n",
        "after": "                            <p className=\"text-sm nex-op-muted\">Nessun prompt disponibile</p>\n"
      },
      {
        "offset": 21273,
        "before": "                <div className=\"pt-4 border-t border-gray-200 dark:border-neutral-700\">\n                    <p className=\"text-xs text-gray-400 dark:text-gray-500\">\n",
        "after": "                <div className=\"pt-4 border-t nex-op-border\">\n                    <p className=\"text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/settings/panels/components/EditPromptDialog.tsx": {
    "beforeSha256": "198d11954786cc3570a78156d16f9e316872418c37b8b48570fc1344c094f41c",
    "edits": [
      {
        "offset": 3358,
        "before": "                            <p className=\"text-xs text-gray-400 mt-1\">Agente pre-selezionato</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted mt-1\">Agente pre-selezionato</p>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/sideBar/index.tsx": {
    "beforeSha256": "2f6fab069eeea9bb145925553fe713f0fcadbdcd7c7f19582cf4bb424bdb67ef",
    "edits": [
      {
        "offset": 3595,
        "before": "                    className=\"absolute z-20 flex h-full w-[280px] flex-col gap-6 border-r border-neutral-200 bg-neutral-100 text-black dark:border-stone-800 dark:bg-stone-900 dark:text-white\"\n",
        "after": "                    className=\"absolute z-20 flex h-full w-[280px] flex-col gap-6 border-r nex-op-border nex-op-panel-subtle nex-op-text\"\n"
      },
      {
        "offset": 5766,
        "before": "                                                ? \"bg-neutral-200/60 dark:bg-neutral-800\"\n",
        "after": "                                                ? \"nex-op-commercial-selection-bg\"\n"
      },
      {
        "offset": 7762,
        "before": "                                                    className=\"h-fit hover:!bg-gray-200 dark:hover:!bg-neutral-700\"\n",
        "after": "                                                    className=\"h-fit nex-op-commercial-important-hover\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/BsgContent.tsx": {
    "beforeSha256": "918a480b21df8f489990bf99ff530d59cb0a35875764de37faeb333061444b48",
    "edits": [
      {
        "offset": 2659,
        "before": "            className=\"bg-gray-100 dark:bg-neutral-700/50 rounded-lg overflow-hidden w-full min-w-0\"\n",
        "after": "            className=\"nex-op-panel-subtle rounded-lg overflow-hidden w-full min-w-0\"\n"
      },
      {
        "offset": 2861,
        "before": "                className=\"flex items-center gap-2 p-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600/50 transition-colors min-w-0\"\n",
        "after": "                className=\"flex items-center gap-2 p-4 cursor-pointer nex-op-hover transition-colors min-w-0\"\n"
      },
      {
        "offset": 2985,
        "before": "                <div className=\"flex-shrink-0 w-8 h-8 flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 rounded-lg\">\n",
        "after": "                <div className=\"flex-shrink-0 w-8 h-8 flex items-center justify-center nex-op-panel-info-bg rounded-lg\">\n"
      },
      {
        "offset": 3323,
        "before": "                    <p className=\"text-sm text-gray-500 dark:text-gray-400 truncate\">\n",
        "after": "                    <p className=\"text-sm nex-op-muted truncate\">\n"
      },
      {
        "offset": 4402,
        "before": "                        className=\"border-t border-gray-200 dark:border-neutral-600 overflow-hidden min-w-0\"\n",
        "after": "                        className=\"border-t nex-op-border overflow-hidden min-w-0\"\n"
      },
      {
        "offset": 4568,
        "before": "                            <p className=\"text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider\">\n",
        "after": "                            <p className=\"text-xs font-medium nex-op-muted mb-2 uppercase tracking-wider\">\n"
      },
      {
        "offset": 4754,
        "before": "                            <div className=\"bg-white dark:bg-neutral-800 rounded-lg p-3 max-h-80 overflow-auto min-w-0 w-full\">\n",
        "after": "                            <div className=\"nex-op-panel-surface rounded-lg p-3 max-h-80 overflow-auto min-w-0 w-full\">\n"
      },
      {
        "offset": 5872,
        "before": "                <span className=\"text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide\">\n",
        "after": "                <span className=\"text-sm font-semibold nex-op-secondary uppercase tracking-wide\">\n"
      },
      {
        "offset": 6023,
        "before": "                <span className=\"text-xs text-gray-400 dark:text-gray-500\">\n",
        "after": "                <span className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 12488,
        "before": "                    <span className=\"text-sm text-gray-500 dark:text-gray-400\">\n",
        "after": "                    <span className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 14016,
        "before": "                    <div className=\"animate-spin w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full\" />\n",
        "after": "                    <div className=\"animate-spin w-6 h-6 border-2 nex-op-commercial-spinner border-t-transparent rounded-full\" />\n"
      },
      {
        "offset": 14210,
        "before": "                <div className=\"flex items-center justify-center py-10 text-gray-400 dark:text-gray-500 text-sm\">\n",
        "after": "                <div className=\"flex items-center justify-center py-10 nex-op-muted text-sm\">\n"
      },
      {
        "offset": 14432,
        "before": "                    <div className=\"flex items-center justify-center py-10 text-gray-400 dark:text-gray-500 text-sm\">\n",
        "after": "                    <div className=\"flex items-center justify-center py-10 nex-op-muted text-sm\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/BsgEditDialog.tsx": {
    "beforeSha256": "ba3ac3124ae20f0fe5d4355874c1441b504d34a4a41e60766e04eea80fb283c9",
    "edits": [
      {
        "offset": 3959,
        "before": "                            Codice Fornitore <span className=\"text-red-500\">*</span>\n",
        "after": "                            Codice Fornitore <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 4826,
        "before": "                            <p className=\"text-xs text-gray-400 mt-1\">Non modificabile in modifica</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted mt-1\">Non modificabile in modifica</p>\n"
      },
      {
        "offset": 5071,
        "before": "                            Tipologia <span className=\"text-red-500\">*</span>\n",
        "after": "                            Tipologia <span className=\"nex-op-danger\">*</span>\n"
      },
      {
        "offset": 5701,
        "before": "                            <p className=\"text-xs text-gray-400 mt-1\">Non modificabile in modifica</p>\n",
        "after": "                            <p className=\"text-xs nex-op-muted mt-1\">Non modificabile in modifica</p>\n"
      },
      {
        "offset": 5961,
        "before": "                        Testo BSG (Markdown) <span className=\"text-red-500\">*</span>\n",
        "after": "                        Testo BSG (Markdown) <span className=\"nex-op-danger\">*</span>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/QueueListDialog.tsx": {
    "beforeSha256": "77a75817a7a527ddabbf5adf81b91147d0ca8d9f7397111c35e5a782b3535bf5",
    "edits": [
      {
        "offset": 3875,
        "before": "                                <span className={`flex items-center justify-center aspect-square w-[1.5rem] h-[1.5rem] rounded-full text-sm text-neutral-600 font-semibold ${index === 0 ? \"bg-green-400\" : \"bg-yellow-400\"}`}>{`${index + 1}`}</span>\n",
        "after": "                                <span className={`flex items-center justify-center aspect-square w-[1.5rem] h-[1.5rem] rounded-full text-sm font-semibold ${index === 0 ? \"nex-op-pill-ok\" : \"nex-op-pill-warn\"}`}>{`${index + 1}`}</span>\n"
      },
      {
        "offset": 5039,
        "before": "                            <div className=\"flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-300\">\n",
        "after": "                            <div className=\"flex items-center justify-center gap-2 text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/TablePanel.tsx": {
    "beforeSha256": "222ef5174e59bff7c72c1a972436ee9f3d057e06d69e7e51035f49e0caa9fc90",
    "edits": [
      {
        "offset": 3650,
        "before": "            <span className=\"text-black dark:text-white\">{s}</span>\n",
        "after": "            <span className=\"nex-op-text\">{s}</span>\n"
      },
      {
        "offset": 7806,
        "before": "                <div className=\"h-full w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                <div className=\"h-full w-full nex-op-skeleton rounded animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/Topbar.tsx": {
    "beforeSha256": "4c6206960e0b3a429f33d9e87f775a30622da49933a1f9f96734a95dc4258698",
    "edits": [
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
    ]
  },
  "apps/nex-legacy/src/layouts/compare/components/ExportConfrontatore/index.tsx": {
    "beforeSha256": "b47c0ddd230b5ef97247c81b49c2033d7d7f3b817c0d4bcd6071e413dc579017",
    "edits": [
      {
        "offset": 5555,
        "before": "        ${darkMode ? \"text-white\" : \"text-[#555]\"}\n",
        "after": "        nex-op-secondary\n"
      },
      {
        "offset": 5855,
        "before": "                    <p className=\"text-sm italic border-2 border-dashed border-blue-500 bg-blue-100 text-blue-800 rounded-md px-4 py-2\">\n",
        "after": "                    <p className=\"text-sm italic border-2 border-dashed nex-op-panel-info-border nex-op-panel-info-bg nex-op-info rounded-md px-4 py-2\">\n"
      },
      {
        "offset": 9104,
        "before": "                                  ${darkMode ? \"text-white\" : \"text-[#555]\"}\n",
        "after": "                                  nex-op-secondary\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/filter/Search/hintbox/hintBox.tsx": {
    "beforeSha256": "8dcf7b92a71e23c7080cca28ecbd436bb7fa262e008bc1a42ca4f81e11fe6010",
    "edits": [
      {
        "offset": 1232,
        "before": "    const labelColor = \"!text-gray-500 dark:!text-gray-400\";\n    const valueColor = \"!text-gray-800 dark:!text-gray-300\";\n",
        "after": "    const labelColor = \"nex-op-commercial-important-muted\";\n    const valueColor = \"nex-op-commercial-important-text\";\n"
      },
      {
        "offset": 2099,
        "before": "        hover:bg-gray-50 dark:hover:bg-white/5\n",
        "after": "        nex-op-hover\n"
      },
      {
        "offset": 2146,
        "before": "        focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 rounded\n",
        "after": "        focus:outline-none focus-visible:ring-2 nex-op-finance-focus rounded\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/filter/Search/searchHere.tsx": {
    "beforeSha256": "d8b35360c4543878c69430e87a794db0568e8318b8de54b4a6f6d15767f9920e",
    "edits": [
      {
        "offset": 1612,
        "before": "        <div className=\"w-5 h-5 border-2 border-gray-300 border-t-gray-700 dark:border-gray-500 dark:border-t-white rounded-full animate-spin !mt-2\" />\n",
        "after": "        <div className=\"w-5 h-5 border-2 nex-op-menu-spinner rounded-full animate-spin !mt-2\" />\n"
      },
      {
        "offset": 1889,
        "before": "                <div className=\"w-[70px] h-[70px] rounded-md bg-gray-200 dark:bg-neutral-700 animate-pulse\" />\n",
        "after": "                <div className=\"w-[70px] h-[70px] rounded-md nex-op-skeleton animate-pulse\" />\n"
      },
      {
        "offset": 2045,
        "before": "                    <div className=\"h-6 w-3/4 bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                    <div className=\"h-6 w-3/4 nex-op-skeleton rounded animate-pulse\" />\n"
      },
      {
        "offset": 2194,
        "before": "                        <div className=\"h-4 w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                        <div className=\"h-4 w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                        <div className=\"h-4 w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                        <div className=\"h-4 w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                        <div className=\"h-4 w-full nex-op-skeleton rounded animate-pulse\" />\n                        <div className=\"h-4 w-full nex-op-skeleton rounded animate-pulse\" />\n                        <div className=\"h-4 w-full nex-op-skeleton rounded animate-pulse\" />\n                        <div className=\"h-4 w-full nex-op-skeleton rounded animate-pulse\" />\n"
      },
      {
        "offset": 6928,
        "before": "        <FDBox key={index} style={elmSelected == index ? { backgroundColor: \"#badfff\" } : undefined}\n",
        "after": "        <FDBox key={index} style={elmSelected == index ? { backgroundColor: \"var(--nex-color-accent-soft)\" } : undefined}\n"
      },
      {
        "offset": 10732,
        "before": "                <SearchOutlinedIcon sx={{ color: \"#9f9f9f\" }} className=\"shrink-0\" />\n",
        "after": "                <SearchOutlinedIcon sx={{ color: \"var(--nex-color-text-muted)\" }} className=\"shrink-0\" />\n"
      },
      {
        "offset": 12466,
        "before": "                          border border-gray-200 dark:border-neutral-700\n",
        "after": "                          border nex-op-border\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/index.tsx": {
    "beforeSha256": "ce5c3db2c5c928bd33324b71eba62c72c58daea98f23033b71556b0e48d086db",
    "edits": [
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
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/Chart.tsx": {
    "beforeSha256": "4824cf111e94cc1cf38900ea834d2fc5904df660a8745d6b5cf8976c06e655f7",
    "edits": [
      {
        "offset": 1687,
        "before": "    const lineColor = positive ? '#22c55e' : '#ef4444';\n",
        "after": "    const lineColor = positive ? 'var(--nex-color-success)' : 'var(--nex-color-danger)';\n"
      },
      {
        "offset": 1944,
        "before": "                    <h3 className=\"text-lg font-medium text-gray-800 dark:text-gray-300\">{productName}</h3>\n                    <div className=\"text-2xl font-semibold text-gray-900 dark:text-gray-100\">\n",
        "after": "                    <h3 className=\"text-lg font-medium nex-op-text\">{productName}</h3>\n                    <div className=\"text-2xl font-semibold nex-op-text\">\n"
      },
      {
        "offset": 2307,
        "before": "                        <span className={`inline-block !px-2 !py-0.5 rounded-full text-xs font-medium ${positive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'\n",
        "after": "                        <span className={`inline-block !px-2 !py-0.5 rounded-full text-xs font-medium ${positive ? 'nex-op-panel-success-bg nex-op-panel-success-text' : 'nex-op-panel-danger-bg nex-op-danger'\n"
      },
      {
        "offset": 2643,
        "before": "                        <span className=\"ml-2 text-sm text-gray-500\">vs {days} giorni fa</span>\n",
        "after": "                        <span className=\"ml-2 text-sm nex-op-muted\">vs {days} giorni fa</span>\n"
      },
      {
        "offset": 3196,
        "before": "                                ? '!bg-gray-500 !text-white'\n                                : '!bg-white dark:!bg-neutral-800 !text-neutral-700'\n",
        "after": "                                ? 'nex-op-commercial-segment-active'\n                                : 'nex-op-commercial-segment-idle'\n"
      },
      {
        "offset": 3940,
        "before": "                            ? '!bg-gray-500 !text-white'\n                            : '!bg-white dark:!bg-neutral-800 !text-neutral-700'\n",
        "after": "                            ? 'nex-op-commercial-segment-active'\n                            : 'nex-op-commercial-segment-idle'\n"
      },
      {
        "offset": 4994,
        "before": "                            tick={{ fontSize: 12, fill: '#4B5563' }}\n",
        "after": "                            tick={{ fontSize: 12, fill: 'var(--nex-color-text-secondary)' }}\n"
      },
      {
        "offset": 5391,
        "before": "                            tick={{ fill: '#4B5563' }}\n",
        "after": "                            tick={{ fill: 'var(--nex-color-text-secondary)' }}\n"
      },
      {
        "offset": 6053,
        "before": "                                    <div className=\"bg-gray-900 text-white text-sm rounded-lg !p-2 pointer-events-none\">\n",
        "after": "                                    <div className=\"nex-op-profile-tooltip nex-op-text text-sm rounded-lg !p-2 pointer-events-none\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/components/DistributorSwitcher.tsx": {
    "beforeSha256": "9b5ad67bff5838490d6d0ae3f339019b2604f81c1264d59ba0111060ba413146",
    "edits": [
      {
        "offset": 1084,
        "before": "                    <li {...props} className=\"flex items-center !space-x-2 !py-2 hover:bg-gray-100 dark:hover:bg-neutral-800\">\n",
        "after": "                    <li {...props} className=\"flex items-center !space-x-2 !py-2 nex-op-hover\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/components/EnhancedStatCard.tsx": {
    "beforeSha256": "2b3354d45c720aec07878109f3933c4fc6b0aa6a125f25417b5799d7302c00d7",
    "edits": [
      {
        "offset": 605,
        "before": "        <span className={`inline-block text-xs font-medium ${positive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'\n",
        "after": "        <span className={`inline-block text-xs font-medium ${positive ? 'nex-op-panel-success-bg nex-op-panel-success-text' : 'nex-op-panel-danger-bg nex-op-danger'\n"
      },
      {
        "offset": 902,
        "before": "        <Box component=\"div\"  className=\"flex items-center !space-x-1 text-gray-500 text-xs\">\n",
        "after": "        <Box component=\"div\"  className=\"flex items-center !space-x-1 nex-op-muted text-xs\">\n"
      },
      {
        "offset": 3560,
        "before": "            className=\"relative border-l-4 max-w-sm dark:!bg-neutral-800 rounded-xl shadow hover:shadow-md transition-shadow !p-6\"\n",
        "after": "            className=\"relative border-l-4 max-w-sm nex-op-commercial-card rounded-xl shadow hover:shadow-md transition-shadow !p-6\"\n"
      },
      {
        "offset": 3821,
        "before": "                    <MDTypography variant=\"subtitle2\" className=\"uppercase text-gray-700 font-medium\">\n",
        "after": "                    <MDTypography variant=\"subtitle2\" className=\"uppercase nex-op-commercial-mui-secondary font-medium\">\n"
      },
      {
        "offset": 4258,
        "before": "                        <InfoOutlinedIcon fontSize=\"small\" className=\"text-gray-400 hover:text-gray-600\" />\n",
        "after": "                        <InfoOutlinedIcon fontSize=\"small\" className=\"nex-op-muted nex-op-hover-text\" />\n"
      },
      {
        "offset": 4702,
        "before": "                            ? 'text-gray-800'\n",
        "after": "                            ? 'nex-op-text'\n"
      },
      {
        "offset": 4785,
        "before": "                                ? 'text-green-600'\n                                : 'text-red-600'\n",
        "after": "                                ? 'nex-op-panel-success-text'\n                                : 'nex-op-danger'\n"
      },
      {
        "offset": 5492,
        "before": "                            ? <Typography variant=\"caption\" className=\"text-gray-500\">{subtitle}</Typography>\n",
        "after": "                            ? <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">{subtitle}</Typography>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/components/PriceVariation.tsx": {
    "beforeSha256": "43e02bdc0d2ebaa46dec240850161c88f9d6602abfbb2f617566224fcbaf7412",
    "edits": [
      {
        "offset": 1287,
        "before": "                        <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                        <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      },
      {
        "offset": 2586,
        "before": "                    <Divider sx={{ backgroundColor: '#000', width: '100%', height: '1px' }} />\n",
        "after": "                    <Divider sx={{ backgroundColor: 'var(--nex-color-border)', width: '100%', height: '1px' }} />\n"
      },
      {
        "offset": 2836,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500 uppercase\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted uppercase\">\n"
      },
      {
        "offset": 3022,
        "before": "                            <Typography variant=\"h6\" className=\"font-semibold text-gray-800\">\n",
        "after": "                            <Typography variant=\"h6\" className=\"font-semibold nex-op-commercial-mui-text\">\n"
      },
      {
        "offset": 3220,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      },
      {
        "offset": 3520,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500 uppercase\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted uppercase\">\n"
      },
      {
        "offset": 3705,
        "before": "                            <Typography variant=\"h6\" className=\"font-semibold text-gray-800\">\n",
        "after": "                            <Typography variant=\"h6\" className=\"font-semibold nex-op-commercial-mui-text\">\n"
      },
      {
        "offset": 3902,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/components/StatCard.tsx": {
    "beforeSha256": "87c13bca304c5bce0bc5136659586eed4cbfd7919168aee424f53d5bd4a7d891",
    "edits": [
      {
        "offset": 622,
        "before": "    <Card className=\"border-l-4 mx-auto w-full dark:!bg-neutral-800\" sx={{ borderColor }}>\n",
        "after": "    <Card className=\"border-l-4 mx-auto w-full nex-op-commercial-card\" sx={{ borderColor }}>\n"
      },
      {
        "offset": 980,
        "before": "            ? 'text-gray-800'\n",
        "after": "            ? 'nex-op-text'\n"
      },
      {
        "offset": 1031,
        "before": "              ? 'text-green-600'\n              : 'text-red-600'\n",
        "after": "              ? 'nex-op-panel-success-text'\n              : 'nex-op-danger'\n"
      },
      {
        "offset": 1194,
        "before": "          <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "          <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/components/StockVariation.tsx": {
    "beforeSha256": "d126eed13b392df09ad6dbb1f8d0d70c41b745af84d72fb86229d8b32e1a753d",
    "edits": [
      {
        "offset": 1288,
        "before": "                        <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                        <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      },
      {
        "offset": 2479,
        "before": "                    <Divider sx={{ backgroundColor: '#000', width: '100%', height: '1px' }} />\n",
        "after": "                    <Divider sx={{ backgroundColor: 'var(--nex-color-border)', width: '100%', height: '1px' }} />\n"
      },
      {
        "offset": 2729,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500 uppercase\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted uppercase\">\n"
      },
      {
        "offset": 2915,
        "before": "                            <Typography variant=\"h6\" className=\"font-semibold text-gray-800\">\n",
        "after": "                            <Typography variant=\"h6\" className=\"font-semibold nex-op-commercial-mui-text\">\n"
      },
      {
        "offset": 3121,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      },
      {
        "offset": 3421,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500 uppercase\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted uppercase\">\n"
      },
      {
        "offset": 3606,
        "before": "                            <Typography variant=\"h6\" className=\"font-semibold text-gray-800\">\n",
        "after": "                            <Typography variant=\"h6\" className=\"font-semibold nex-op-commercial-mui-text\">\n"
      },
      {
        "offset": 3811,
        "before": "                            <Typography variant=\"caption\" className=\"text-gray-500\">\n",
        "after": "                            <Typography variant=\"caption\" className=\"nex-op-commercial-mui-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/distVariations/index.tsx": {
    "beforeSha256": "5aee9b28868b3cfaa22433fd75ca062bbf6aca3bca04bfb5ac10b741ab9c9371",
    "edits": [
      {
        "offset": 3350,
        "before": "        <Card className=\"w-11/12 h-[90vh] max-w-6xl p-4 bg-gray-50 dark:bg-gray-900 rounded-xl shadow-md overflow-hidden\" data-tour=\"comp-variaz-2\">\n",
        "after": "        <Card className=\"w-11/12 h-[90vh] max-w-6xl p-4 nex-op-commercial-card-subtle rounded-xl shadow-md overflow-hidden\" data-tour=\"comp-variaz-2\">\n"
      },
      {
        "offset": 4852,
        "before": "                    <div className=\"!w-px h-full !mx-4 bg-neutral-300 dark:!bg-neutral-600\" />\n",
        "after": "                    <div className=\"!w-px h-full !mx-4 nex-op-finance-divider\" />\n"
      },
      {
        "offset": 5510,
        "before": "            <div className=\"w-full h-px bg-neutral-300 dark:!bg-neutral-600 !my-4\" />\n",
        "after": "            <div className=\"w-full h-px nex-op-finance-divider !my-4\" />\n"
      },
      {
        "offset": 5712,
        "before": "                <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n                <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n                <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n",
        "after": "                <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n                <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n                <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n"
      },
      {
        "offset": 6005,
        "before": "                    <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n                    <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n",
        "after": "                    <div className=\"h-40 nex-op-skeleton rounded-md\" />\n                    <div className=\"h-40 nex-op-skeleton rounded-md\" />\n"
      },
      {
        "offset": 6172,
        "before": "                <div className=\"h-86 col-span-3 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n",
        "after": "                <div className=\"h-86 col-span-3 nex-op-skeleton rounded-md\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/index.tsx": {
    "beforeSha256": "c598ac10e5db653e4129ec92363286d57be592c8d353e38fe4b432d17f4cd378",
    "edits": [
      {
        "offset": 8696,
        "before": "                    { key: 'Variance', type: 'button', title: 'Variazioni Prezzo & Stock Fornitori', ariaLabel: 'escludi', icon: <GoGraphIcon />, funcAction: IteamInspectVariation, onHoverColor: '#9797976b', dataTour: \"comp-variaz\" },\n",
        "after": "                    { key: 'Variance', type: 'button', title: 'Variazioni Prezzo & Stock Fornitori', ariaLabel: 'escludi', icon: <GoGraphIcon />, funcAction: IteamInspectVariation, onHoverColor: 'var(--nex-color-hover)', dataTour: \"comp-variaz\" },\n"
      },
      {
        "offset": 12058,
        "before": "                color: { prop: ['Prezzo', 'PrezzoListino'], type: 'lowest', cond: '>=', exclude: [0, null, undefined], true: '#ff62621f', false: '#9bc3ff29' },\n",
        "after": "                color: { prop: ['Prezzo', 'PrezzoListino'], type: 'lowest', cond: '>=', exclude: [0, null, undefined], true: 'var(--nex-color-danger-soft)', false: 'var(--nex-color-info-soft)' },\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/tag/index.tsx": {
    "beforeSha256": "e5cd1eca2e3cf984494a69e73e9b2c2c1b9d67510f85fe2c44074b840847cda5",
    "edits": [
      {
        "offset": 3035,
        "before": "    \"text-[11px] sm:text-xs font-medium text-neutral-700 dark:text-neutral-300\";\n",
        "after": "    \"text-[11px] sm:text-xs font-medium nex-op-secondary\";\n"
      },
      {
        "offset": 3122,
        "before": "    \"bg-yellow-400 dark:bg-yellow-400/80 !text-black min-h-8 max-w-full shrink-0 items-center gap-1.5 px-1 py-0.5 sm:px-2.5 flex flex-row\";\n",
        "after": "    \"nex-op-commercial-filter-tag min-h-8 max-w-full shrink-0 items-center gap-1.5 px-1 py-0.5 sm:px-2.5 flex flex-row\";\n"
      },
      {
        "offset": 4687,
        "before": "                <span className=\"inline-flex shrink-0 text-sm sm:text-base text-neutral-800\">\n",
        "after": "                <span className=\"inline-flex shrink-0 text-sm sm:text-base nex-op-warning\">\n"
      },
      {
        "offset": 5032,
        "before": "                <span className=\"inline-flex shrink-0 text-sm sm:text-base text-neutral-800\">\n",
        "after": "                <span className=\"inline-flex shrink-0 text-sm sm:text-base nex-op-warning\">\n"
      },
      {
        "offset": 5229,
        "before": "                icon={<HiOutlineXMarkIcon className=\"text-red-900\" />}\n",
        "after": "                icon={<HiOutlineXMarkIcon className=\"nex-op-commercial-tag-remove\" />}\n"
      },
      {
        "offset": 5485,
        "before": "                className=\"hover:bg-white/20 dark:hover:bg-white/20\"\n",
        "after": "                className=\"nex-op-commercial-tag-hover\"\n"
      },
      {
        "offset": 11541,
        "before": "                    <span className=\"text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400\">\n",
        "after": "                    <span className=\"text-[11px] sm:text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/ProductCards.tsx": {
    "beforeSha256": "8ce30cfa256e20e8675943f400bc5e3ced96d9838c2d63fcf6ec69d3559ad992",
    "edits": [
      {
        "offset": 5821,
        "before": "            className=\"w-full flex flex-col gap-2 bg-white dark:bg-neutral-900/60 dark:border dark:border-white/10 dark:shadow-xl shadow-sm h-full\"\n",
        "after": "            className=\"w-full flex flex-col gap-2 nex-op-commercial-product-card dark:border nex-op-border dark:shadow-xl shadow-sm h-full\"\n"
      },
      {
        "offset": 6849,
        "before": "                            <span className=\"min-w-0 text-sm leading-4 font-semibold text-neutral-600 dark:text-neutral-400 truncate\">\n",
        "after": "                            <span className=\"min-w-0 text-sm leading-4 font-semibold nex-op-secondary truncate\">\n"
      },
      {
        "offset": 8414,
        "before": "                    <p className=\"text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 min-h-8\">\n",
        "after": "                    <p className=\"text-xs nex-op-secondary line-clamp-2 min-h-8\">\n"
      },
      {
        "offset": 8673,
        "before": "            <div className=\"w-full min-h-9 flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400\">\n",
        "after": "            <div className=\"w-full min-h-9 flex items-center justify-between gap-2 text-xs nex-op-secondary\">\n"
      },
      {
        "offset": 8929,
        "before": "                        <strong className=\"text-neutral-900 dark:text-neutral-100 tabular-nums\">\n",
        "after": "                        <strong className=\"nex-op-text tabular-nums\">\n"
      },
      {
        "offset": 9251,
        "before": "                        <strong className=\"text-neutral-900 dark:text-neutral-100 tabular-nums\">\n",
        "after": "                        <strong className=\"nex-op-text tabular-nums\">\n"
      },
      {
        "offset": 10685,
        "before": "                className={`mt-auto pt-2 border-t border-neutral-200 dark:border-neutral-800 w-full flex flex-col justify-between ${showPromoRow ? \"h-[125px]\" : \"h-[105px]\"}`}\n",
        "after": "                className={`mt-auto pt-2 border-t nex-op-border w-full flex flex-col justify-between ${showPromoRow ? \"h-[125px]\" : \"h-[105px]\"}`}\n"
      },
      {
        "offset": 10923,
        "before": "                <div className=\"h-7 w-full flex items-center justify-between gap-2 pl-2 rounded-md bg-neutral-100 dark:bg-neutral-800\">\n",
        "after": "                <div className=\"h-7 w-full flex items-center justify-between gap-2 pl-2 rounded-md nex-op-panel-subtle\">\n"
      },
      {
        "offset": 13224,
        "before": "                            <span className=\"h-5 flex items-center text-[11px] font-bold text-neutral-600 dark:text-neutral-400\">\n",
        "after": "                            <span className=\"h-5 flex items-center text-[11px] font-bold nex-op-secondary\">\n"
      },
      {
        "offset": 13703,
        "before": "                                                ? \"text-neutral-500 line-through decoration-1\"\n                                                : \"text-sky-800 dark:text-sky-200\"\n",
        "after": "                                                ? \"nex-op-muted line-through decoration-1\"\n                                                : \"nex-op-info\"\n"
      },
      {
        "offset": 14095,
        "before": "                                    <span className=\"text-sm font-semibold text-neutral-500\">Non disponibile</span>\n",
        "after": "                                    <span className=\"text-sm font-semibold nex-op-muted\">Non disponibile</span>\n"
      },
      {
        "offset": 14408,
        "before": "                        <span className=\"h-5 flex items-center text-[11px] font-bold text-neutral-600 dark:text-neutral-400\">\n",
        "after": "                        <span className=\"h-5 flex items-center text-[11px] font-bold nex-op-secondary\">\n"
      },
      {
        "offset": 14923,
        "before": "                                            <span className=\"min-w-0 truncate text-[12px] tabular-nums text-neutral-500 line-through decoration-1\">\n",
        "after": "                                            <span className=\"min-w-0 truncate text-[12px] tabular-nums nex-op-muted line-through decoration-1\">\n"
      },
      {
        "offset": 15238,
        "before": "                                        <span className=\"shrink-0 text-[14px] font-bold tabular-nums text-red-600 dark:text-red-400\">\n",
        "after": "                                        <span className=\"shrink-0 text-[14px] font-bold tabular-nums nex-op-warning\">\n"
      },
      {
        "offset": 15575,
        "before": "                                    <span className=\"truncate text-[14px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400\">\n",
        "after": "                                    <span className=\"truncate text-[14px] font-bold tabular-nums nex-op-panel-success-text\">\n"
      },
      {
        "offset": 15850,
        "before": "                                    <span className=\"text-sm font-semibold text-neutral-500\">Non disponibile</span>\n",
        "after": "                                    <span className=\"text-sm font-semibold nex-op-muted\">Non disponibile</span>\n"
      },
      {
        "offset": 16336,
        "before": "                            <div className=\"h-5 w-full flex items-center justify-between gap-2 px-2 rounded-md bg-amber-200 text-amber-900 dark:bg-amber-300 dark:text-amber-950 text-[11px] font-semibold\">\n",
        "after": "                            <div className=\"h-5 w-full flex items-center justify-between gap-2 px-2 rounded-md nex-op-panel-warning-bg nex-op-warning text-[11px] font-semibold\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/ProductDetailsPanel.tsx": {
    "beforeSha256": "694ea992c39e380bafd1607f193fdc32ee338186c52647d53ab3b048ef103d50",
    "edits": [
      {
        "offset": 6784,
        "before": "                                    <span className=\"inline-flex rounded-md bg-sky-100 px-2 py-1 text-xs font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200\">\n",
        "after": "                                    <span className=\"inline-flex rounded-md nex-op-panel-info-bg px-2 py-1 text-xs font-semibold nex-op-info\">\n"
      },
      {
        "offset": 9718,
        "before": "                                        <span className=\"mb-0.5 text-xs font-bold text-sky-500\">\n",
        "after": "                                        <span className=\"mb-0.5 text-xs font-bold nex-op-accent\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/ProductImage.tsx": {
    "beforeSha256": "3c58e153a1040593c73781d20e2ed68b8bb7ad7fe1200f6435f198394f67de5c",
    "edits": [
      {
        "offset": 1266,
        "before": "      \"flex h-full w-full items-center justify-center rounded-md text-neutral-400 dark:text-neutral-500 bg-neutral-50 dark:bg-neutral-800/50\",\n",
        "after": "      \"flex h-full w-full items-center justify-center rounded-md nex-op-muted nex-op-panel-subtle\",\n"
      },
      {
        "offset": 1634,
        "before": "      \"flex h-14 w-14 items-center justify-center rounded-md bg-neutral-50 text-neutral-400 dark:bg-neutral-800/50 dark:text-neutral-500\",\n",
        "after": "      \"flex h-14 w-14 items-center justify-center rounded-md nex-op-panel-subtle nex-op-muted\",\n"
      },
      {
        "offset": 5336,
        "before": "                  <span className=\"text-sm font-normal text-neutral-600 dark:text-neutral-400\">\n",
        "after": "                  <span className=\"text-sm font-normal nex-op-secondary\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/ProductTable.tsx": {
    "beforeSha256": "ad69800d483580d1929e4fd1acb292d68405e6c78bbde97ca8e75a440e3dd6d2",
    "edits": [
      {
        "offset": 7542,
        "before": "            className=\"h-3.5 max-w-[160px] truncate text-[11px] font-semibold leading-[14px] text-amber-900 dark:text-amber-200\"\n",
        "after": "            className=\"h-3.5 max-w-[160px] truncate text-[11px] font-semibold leading-[14px] nex-op-warning\"\n"
      },
      {
        "offset": 7915,
        "before": "                <span className=\"text-xs text-neutral-500 line-through decoration-1\">\n",
        "after": "                <span className=\"text-xs nex-op-muted line-through decoration-1\">\n"
      },
      {
        "offset": 8091,
        "before": "              <span className=\"text-sm font-bold text-red-700 dark:text-red-400\">\n",
        "after": "              <span className=\"text-sm font-bold nex-op-warning\">\n"
      },
      {
        "offset": 8307,
        "before": "            <span className=\"text-sm font-bold text-emerald-700 dark:text-emerald-400\">\n",
        "after": "            <span className=\"text-sm font-bold nex-op-panel-success-text\">\n"
      },
      {
        "offset": 8467,
        "before": "            <span className=\"text-xs text-neutral-500\">Prezzo non disponibile</span>\n",
        "after": "            <span className=\"text-xs nex-op-muted\">Prezzo non disponibile</span>\n"
      },
      {
        "offset": 8611,
        "before": "          <span className=\"h-3.5 text-[11px] leading-[14px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "          <span className=\"h-3.5 text-[11px] leading-[14px] nex-op-muted\">\n"
      },
      {
        "offset": 9375,
        "before": "      <span className=\"mx-auto flex w-[100px] justify-end whitespace-nowrap text-xs text-neutral-500\">\n",
        "after": "      <span className=\"mx-auto flex w-[100px] justify-end whitespace-nowrap text-xs nex-op-muted\">\n"
      },
      {
        "offset": 9667,
        "before": "          ? \"text-sm text-neutral-500 line-through decoration-1\"\n          : \"text-sm font-bold text-sky-800 dark:text-sky-200\"\n",
        "after": "          ? \"text-sm nex-op-muted line-through decoration-1\"\n          : \"text-sm font-bold nex-op-info\"\n"
      },
      {
        "offset": 10514,
        "before": "        <span className=\"h-3.5 text-[11px] leading-[14px] text-neutral-500 dark:text-neutral-400\">\n",
        "after": "        <span className=\"h-3.5 text-[11px] leading-[14px] nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/StepListContent.tsx": {
    "beforeSha256": "e4fc57a1b684c1537bd89c57dbb6df24a67376c4ba4f4b88af4b7d551f27310f",
    "edits": [
      {
        "offset": 4501,
        "before": "                  ? \"text-neutral-800 dark:text-neutral-200\"\n                  : \"text-neutral-500\"\n",
        "after": "                  ? \"nex-op-text\"\n                  : \"nex-op-muted\"\n"
      },
      {
        "offset": 5136,
        "before": "                  ? \"text-neutral-800 dark:text-neutral-200\"\n                  : \"text-neutral-500\"\n",
        "after": "                  ? \"nex-op-text\"\n                  : \"nex-op-muted\"\n"
      },
      {
        "offset": 7241,
        "before": "          <div className=\"text-sm text-neutral-500 px-2 mt-4 mb-2 flex items-center gap-2\">\n            <div className=\"w-5 h-5 border-2 border-gray-300 border-t-gray-700 dark:border-gray-500 dark:border-t-white rounded-full animate-spin\" />\n",
        "after": "          <div className=\"text-sm nex-op-muted px-2 mt-4 mb-2 flex items-center gap-2\">\n            <div className=\"w-5 h-5 border-2 nex-op-menu-spinner rounded-full animate-spin\" />\n"
      },
      {
        "offset": 7508,
        "before": "        {!!detailsError && <div className=\"text-sm text-red-600 px-2\">{detailsError}</div>}\n",
        "after": "        {!!detailsError && <div className=\"text-sm nex-op-danger px-2\">{detailsError}</div>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/StepPeriodContent.tsx": {
    "beforeSha256": "6de01ec7e761f241d75fab15872f1144b4f45d02fdd8493be148543c093f8325",
    "edits": [
      {
        "offset": 3218,
        "before": "            <div className=\"text-sm text-neutral-500 py-3\">\n",
        "after": "            <div className=\"text-sm nex-op-muted py-3\">\n"
      },
      {
        "offset": 6625,
        "before": "              {!!error && <div className=\"text-sm text-red-600 px-1\">{error}</div>}\n",
        "after": "              {!!error && <div className=\"text-sm nex-op-danger px-1\">{error}</div>}\n"
      },
      {
        "offset": 7364,
        "before": "                    className={`text-sm font-medium ${promoOnlyAvailable ? \"text-neutral-800 dark:text-neutral-200\" : \"text-neutral-500\"}`}\n",
        "after": "                    className={`text-sm font-medium ${promoOnlyAvailable ? \"nex-op-text\" : \"nex-op-muted\"}`}\n"
      },
      {
        "offset": 9094,
        "before": "          <div className=\"text-sm text-red-600 px-1\">{warehouseError}</div>\n",
        "after": "          <div className=\"text-sm nex-op-danger px-1\">{warehouseError}</div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/WarehouseAvailabilityDialog.tsx": {
    "beforeSha256": "a69562d4e7bb71167a499a15d481deaeed94cef58192849eac422645f8ccc6bb",
    "edits": [
      {
        "offset": 6607,
        "before": "                    <div className=\"text-sm text-neutral-600 dark:text-neutral-300\">\n",
        "after": "                    <div className=\"text-sm nex-op-secondary\">\n"
      },
      {
        "offset": 7013,
        "before": "                        <div className=\"rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden\" >\n",
        "after": "                        <div className=\"rounded-lg border nex-op-border overflow-hidden\" >\n"
      },
      {
        "offset": 7892,
        "before": "                            <div className=\"text-sm text-neutral-500\">\n",
        "after": "                            <div className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 8102,
        "before": "                            <div className=\"rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden\">\n",
        "after": "                            <div className=\"rounded-lg border nex-op-border overflow-hidden\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/WarehouseSearchPanel.tsx": {
    "beforeSha256": "df11d51915901052b08039fe1f998764d11d55d5a86fbcea8a53340e11b70ca8",
    "edits": [
      {
        "offset": 6575,
        "before": "                    <div className=\"text-sm text-neutral-500\">\n",
        "after": "                    <div className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 11932,
        "before": "                    <div className=\"text-sm text-red-600\" role=\"alert\" aria-live=\"polite\">\n",
        "after": "                    <div className=\"text-sm nex-op-danger\" role=\"alert\" aria-live=\"polite\">\n"
      },
      {
        "offset": 13922,
        "before": "                                className={`text-sm font-medium ${!onlyAvailable ? \"text-neutral-500\" : \"text-neutral-800 dark:text-neutral-200\"}`}\n",
        "after": "                                className={`text-sm font-medium ${!onlyAvailable ? \"nex-op-muted\" : \"nex-op-text\"}`}\n"
      },
      {
        "offset": 15288,
        "before": "                                className={`text-sm font-medium ${!onlyOnPromo ? \"text-neutral-500\" : \"text-neutral-800 dark:text-neutral-200\"}`}\n",
        "after": "                                className={`text-sm font-medium ${!onlyOnPromo ? \"nex-op-muted\" : \"nex-op-text\"}`}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/listiniPromo/index.tsx": {
    "beforeSha256": "1f4bde18863b38c568a22a2bb256c32a4fd13b3fd40bb186715512bc3cee0ffa",
    "edits": [
      {
        "offset": 80927,
        "before": "                                    <div className=\"text-sm text-neutral-500\">\n",
        "after": "                                    <div className=\"text-sm nex-op-muted\">\n"
      },
      {
        "offset": 81762,
        "before": "                                                    ? \"text-neutral-800 dark:text-neutral-200\"\n                                                    : \"text-neutral-500\"\n",
        "after": "                                                    ? \"nex-op-text\"\n                                                    : \"nex-op-muted\"\n"
      },
      {
        "offset": 84359,
        "before": "                                                    ? \"text-neutral-900 dark:text-neutral-200\"\n                                                    : \"text-neutral-500\"\n",
        "after": "                                                    ? \"nex-op-text\"\n                                                    : \"nex-op-muted\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/ExpirationModal.tsx": {
    "beforeSha256": "5b88da71bca7445834be4f65486602e27e9d674b55e9a1737c9dc30cf7f6a7ba",
    "edits": [
      {
        "offset": 783,
        "before": "                    className=\"fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]\"\n",
        "after": "                    className=\"fixed inset-0 nex-op-portfolio-backdrop flex items-center justify-center z-[9999]\"\n"
      },
      {
        "offset": 1039,
        "before": "                        className=\"bg-white dark:bg-neutral-900 rounded-lg !p-6 w-11/12 max-w-xl text-gray-700 dark:text-gray-300\"\n",
        "after": "                        className=\"nex-op-panel-surface rounded-lg !p-6 w-11/12 max-w-xl nex-op-secondary\"\n"
      },
      {
        "offset": 2474,
        "before": "                                    className=\"w-full border rounded !p-2 bg-white dark:bg-neutral-800 text-sm cursor-pointer\"\n",
        "after": "                                    className=\"w-full border rounded !p-2 nex-op-panel-surface text-sm cursor-pointer\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/ObjectiveDialog.tsx": {
    "beforeSha256": "8b82d9ef3d91eca3f1617d0c73a892b19f4d224606fb056b42f5fe33a1051c92",
    "edits": [
      {
        "offset": 1886,
        "before": "        <svg className=\"w-10 h-10 text-blue-500\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n",
        "after": "        <svg className=\"w-10 h-10 nex-op-info\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n"
      },
      {
        "offset": 2216,
        "before": "        <svg className=\"w-10 h-10 text-green-500\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n",
        "after": "        <svg className=\"w-10 h-10 nex-op-panel-success-text\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n"
      },
      {
        "offset": 2557,
        "before": "        <svg className=\"w-10 h-10 text-purple-500\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n",
        "after": "        <svg className=\"w-10 h-10 nex-op-accent\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"2\" viewBox=\"0 0 24 24\">\n"
      },
      {
        "offset": 7380,
        "before": "                    <p className=\"text-sm font-semibold mb-2 text-gray-300 dark:text-gray-600\">{elements.label}</p>\n",
        "after": "                    <p className=\"text-sm font-semibold mb-2 nex-op-muted\">{elements.label}</p>\n"
      },
      {
        "offset": 8684,
        "before": "            <div className=\"flex flex-col gap-4 !p-8 bg-white dark:bg-neutral-900 rounded-lg shadow-lg w-full max-w-2xl h-auto max-h-[90vh] overflow-y-auto\">\n                <p className=\"flex flex-col gap-2 text-gray-800 dark:text-gray-200\">\n",
        "after": "            <div className=\"flex flex-col gap-4 !p-8 nex-op-panel-surface rounded-lg shadow-lg w-full max-w-2xl h-auto max-h-[90vh] overflow-y-auto\">\n                <p className=\"flex flex-col gap-2 nex-op-text\">\n"
      },
      {
        "offset": 8985,
        "before": "                    <span className=\"text-sm text-gray-500 ml-2\">Seleziona i filtri per l'obiettivo</span>\n",
        "after": "                    <span className=\"text-sm nex-op-muted ml-2\">Seleziona i filtri per l'obiettivo</span>\n"
      },
      {
        "offset": 9274,
        "before": "                            className=\"text-xl font-bold !mb-4 text-gray-800 dark:text-gray-200\"\n",
        "after": "                            className=\"text-xl font-bold !mb-4 nex-op-text\"\n"
      },
      {
        "offset": 10255,
        "before": "                                    className=\"flex flex-col items-center bg-gray-100 dark:bg-neutral-800 rounded-xl !p-6 shadow-md transition duration-500 ease-in-out hover:scale-105\"\n",
        "after": "                                    className=\"flex flex-col items-center nex-op-panel-subtle rounded-xl !p-6 shadow-md transition duration-500 ease-in-out hover:scale-105\"\n"
      },
      {
        "offset": 10687,
        "before": "                                    <span className=\"font-semibold text-lg !mb-2 text-gray-700 dark:text-gray-100 text-center\">\n",
        "after": "                                    <span className=\"font-semibold text-lg !mb-2 nex-op-secondary text-center\">\n"
      },
      {
        "offset": 10896,
        "before": "                                    <span className=\"text-sm text-gray-500 dark:text-gray-300 text-center\">\n",
        "after": "                                    <span className=\"text-sm nex-op-muted text-center\">\n"
      },
      {
        "offset": 11255,
        "before": "                        className=\"text-xl font-bold text-gray-800 dark:text-gray-200\"\n",
        "after": "                        className=\"text-xl font-bold nex-op-text\"\n"
      },
      {
        "offset": 11758,
        "before": "                        <p className=\"text-sm font-semibold text-gray-800 dark:text-gray-200\">Obiettivo</p>\n",
        "after": "                        <p className=\"text-sm font-semibold nex-op-text\">Obiettivo</p>\n"
      },
      {
        "offset": 12411,
        "before": "                        {errors.target && <span className=\"text-red-500 text-sm\">{errors.target}</span>}\n",
        "after": "                        {errors.target && <span className=\"nex-op-danger text-sm\">{errors.target}</span>}\n"
      },
      {
        "offset": 12661,
        "before": "                        <p className=\"text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2\">\n",
        "after": "                        <p className=\"text-sm font-semibold nex-op-text mb-2\">\n"
      },
      {
        "offset": 15331,
        "before": "                        <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n                        <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n                        <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1\" />\n",
        "after": "                        <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n                        <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n                        <div className=\"h-40 nex-op-skeleton rounded-md col-span-1\" />\n"
      },
      {
        "offset": 15656,
        "before": "                            <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n                            <div className=\"h-40 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n",
        "after": "                            <div className=\"h-40 nex-op-skeleton rounded-md\" />\n                            <div className=\"h-40 nex-op-skeleton rounded-md\" />\n"
      },
      {
        "offset": 15847,
        "before": "                        <div className=\"col-span-3 h-20 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n",
        "after": "                        <div className=\"col-span-3 h-20 nex-op-skeleton rounded-md\" />\n"
      },
      {
        "offset": 16010,
        "before": "                            <div className=\"h-15 w-32 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n                            <div className=\"h-15 w-32 bg-gray-200 dark:bg-neutral-700 rounded-md\" />\n",
        "after": "                            <div className=\"h-15 w-32 nex-op-skeleton rounded-md\" />\n                            <div className=\"h-15 w-32 nex-op-skeleton rounded-md\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/QuarterStatsChart.tsx": {
    "beforeSha256": "3cafd795b543a95d05a98c9857d1c845c1bea50c80e5ed29a9ed3d8c62e95192",
    "edits": [
      {
        "offset": 2472,
        "before": "            <div className=\"rounded-sm bg-white dark:bg-neutral-900 !p-2 shadow-md text-xs text-gray-800 dark:text-gray-100\">\n",
        "after": "            <div className=\"rounded-sm nex-op-panel-surface !p-2 shadow-md text-xs nex-op-text\">\n"
      },
      {
        "offset": 2749,
        "before": "                        <span style={{ color: (entry.color as string) ?? '#000' }}>\n",
        "after": "                        <span style={{ color: (entry.color as string) ?? 'var(--nex-color-text-primary)' }}>\n"
      },
      {
        "offset": 3306,
        "before": "    if(loadStatus.overview) return <div className=\"h-full lg:w-1/4 sm:w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />;\n",
        "after": "    if(loadStatus.overview) return <div className=\"h-full lg:w-1/4 sm:w-full nex-op-skeleton rounded animate-pulse\" />;\n"
      },
      {
        "offset": 3686,
        "before": "            className=\"flex flex-col gap-4 lg:w-1/4 sm:w-full h-full rounded-2xl bg-white dark:bg-neutral-900 !p-4 md:!p-6 shadow-md overflow-hidden\"\n",
        "after": "            className=\"flex flex-col gap-4 lg:w-1/4 sm:w-full h-full rounded-2xl nex-op-panel-surface !p-4 md:!p-6 shadow-md overflow-hidden\"\n"
      },
      {
        "offset": 3838,
        "before": "            <h2 className=\"text-xl font-semibold text-gray-800 dark:text-gray-100\">\n",
        "after": "            <h2 className=\"text-xl font-semibold nex-op-text\">\n"
      },
      {
        "offset": 4110,
        "before": "                    <CartesianGrid strokeDasharray=\"3 3\" />\n                    <XAxis dataKey=\"name\" />\n                    <YAxis />\n",
        "after": "                    <CartesianGrid stroke=\"var(--nex-color-border)\" strokeDasharray=\"3 3\" />\n                    <XAxis dataKey=\"name\" tick={{ fill: \"var(--nex-color-text-secondary)\" }} />\n                    <YAxis tick={{ fill: \"var(--nex-color-text-secondary)\" }} />\n"
      },
      {
        "offset": 4578,
        "before": "                        stroke=\"#16a34a\"\n",
        "after": "                        stroke=\"var(--nex-color-success)\"\n"
      },
      {
        "offset": 4938,
        "before": "                        stroke=\"#3b82f6\"\n",
        "after": "                        stroke=\"var(--nex-color-info)\"\n"
      },
      {
        "offset": 5545,
        "before": "                        className=\"rounded-lg !p-4 bg-gray-50 dark:bg-neutral-800 transition-all\"\n",
        "after": "                        className=\"rounded-lg !p-4 nex-op-panel-subtle transition-all\"\n"
      },
      {
        "offset": 5654,
        "before": "                        <div className=\"text-sm font-medium text-gray-600 dark:text-gray-300 !mb-1\">{q.name}</div>\n                        <div className=\"text-xs font-medium text-gray-700 dark:text-gray-100 !mb-2\">\n",
        "after": "                        <div className=\"text-sm font-medium nex-op-secondary !mb-1\">{q.name}</div>\n                        <div className=\"text-xs font-medium nex-op-secondary !mb-2\">\n"
      },
      {
        "offset": 5988,
        "before": "                                    ${q.StatoEsteso.includes('Superato') ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-800/20 dark:text-emerald-400' :\n                                        q.StatoEsteso.includes('Raggiunto') ? 'bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-400' :\n                                            q.StatoEsteso.includes('Fallito') ? 'bg-red-100 text-red-800 dark:bg-red-800/20 dark:text-red-400' :\n                                                q.StatoEsteso.includes('In Corso') ? 'bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-400' :\n                                                    q.StatoEsteso.includes('Non Iniziato') ? 'bg-gray-200 text-gray-700 dark:bg-gray-700/40 dark:text-gray-200' :\n                                                        'bg-gray-300 text-gray-700 dark:bg-gray-600 dark:text-gray-100'\n",
        "after": "                                    ${q.StatoEsteso.includes('Superato') ? 'nex-op-commercial-exceeded' :\n                                        q.StatoEsteso.includes('Raggiunto') ? 'nex-op-panel-success-bg nex-op-panel-success-text' :\n                                            q.StatoEsteso.includes('Fallito') ? 'nex-op-panel-danger-bg nex-op-danger' :\n                                                q.StatoEsteso.includes('In Corso') ? 'nex-op-panel-info-bg nex-op-info' :\n                                                    q.StatoEsteso.includes('Non Iniziato') ? 'nex-op-panel-subtle nex-op-secondary' :\n                                                        'nex-op-commercial-neutral-strong nex-op-secondary'\n"
      },
      {
        "offset": 6896,
        "before": "                        <div className=\"text-xs text-gray-500 dark:text-gray-400 !mb-2\">Percentuale Raggiunto</div>\n                        <div className=\"w-full h-2 bg-gray-200 dark:bg-neutral-700 rounded-full overflow-hidden\">\n",
        "after": "                        <div className=\"text-xs nex-op-muted !mb-2\">Percentuale Raggiunto</div>\n                        <div className=\"w-full h-2 nex-op-progress-track rounded-full overflow-hidden\">\n"
      },
      {
        "offset": 7129,
        "before": "                                className=\"h-full bg-green-500 transition-all duration-500\"\n",
        "after": "                                className=\"h-full nex-op-progress-success transition-all duration-500\"\n"
      },
      {
        "offset": 7365,
        "before": "                        <div className=\"text-right text-xs font-semibold !mt-1 text-gray-700 dark:text-gray-100\">\n",
        "after": "                        <div className=\"text-right text-xs font-semibold !mt-1 nex-op-secondary\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/overview.tsx": {
    "beforeSha256": "4779a04ee783b92f0024b2c29d75a58cc024b3753febc529dc2ab682bfc86d2b",
    "edits": [
      {
        "offset": 3217,
        "before": "            bg-white dark:bg-neutral-900 \n            border-neutral-200 dark:border-neutral-800 \n            hover:bg-gray-50 dark:hover:bg-gray-700 \n",
        "after": "            nex-op-panel-surface\n            nex-op-border\n            nex-op-hover\n"
      },
      {
        "offset": 3638,
        "before": "                    <span className=\"font-semibold text-gray-800 dark:text-gray-300 text-sm truncate\">\n",
        "after": "                    <span className=\"font-semibold nex-op-text text-sm truncate\">\n"
      },
      {
        "offset": 3788,
        "before": "                    <span className=\"text-xs text-gray-500\">\n",
        "after": "                    <span className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 6451,
        "before": "        <div className=\"relative flex flex-col justify-between !p-6 h-48 bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "        <div className=\"relative flex flex-col justify-between !p-6 h-48 nex-op-skeleton rounded animate-pulse\" />\n"
      },
      {
        "offset": 6703,
        "before": "            bg-white dark:bg-neutral-900 border rounded-2xl \n            ${(isOver && !disabledDrag) ? 'border-2 border-dashed border-blue-500 bg-blue-50/30 dark:border-yellow-500 overflow-hidden'\n                    : 'border-neutral-200 dark:border-neutral-800'}\n",
        "after": "            nex-op-panel-surface border rounded-2xl\n            ${(isOver && !disabledDrag) ? 'border-2 border-dashed nex-op-commercial-selection-border nex-op-commercial-selection-bg overflow-hidden'\n                    : 'nex-op-border'}\n"
      },
      {
        "offset": 7351,
        "before": "                    <div className=\"flex items-center gap-1 text-gray-500 dark:text-gray-400 text-xs\">\n",
        "after": "                    <div className=\"flex items-center gap-1 nex-op-muted text-xs\">\n"
      },
      {
        "offset": 9382,
        "before": "                    <time dateTime={quarter.data_inizio} className=\"text-xs text-gray-500 dark:text-gray-400 block !mb-4\" data-tooltip-id='general-swot-tooltip' data-tooltip-content='Date di inizio e fine del trimestre Personalizzato'>\n",
        "after": "                    <time dateTime={quarter.data_inizio} className=\"text-xs nex-op-muted block !mb-4\" data-tooltip-id='general-swot-tooltip' data-tooltip-content='Date di inizio e fine del trimestre Personalizzato'>\n"
      },
      {
        "offset": 10219,
        "before": "                    <p className=\"text-center text-gray-500 text-sm font\">Nessun contratto</p>\n",
        "after": "                    <p className=\"text-center nex-op-muted text-sm font\">Nessun contratto</p>\n"
      },
      {
        "offset": 10564,
        "before": "                    <span className={`!px-4 !py-2 bg-blue-600/80 dark:bg-yellow-700/30 text-white rounded`}>\n",
        "after": "                    <span className={`!px-4 !py-2 nex-op-portfolio-action nex-op-portfolio-action-text rounded`}>\n"
      },
      {
        "offset": 25780,
        "before": "                <div className=\"h-full w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                <div className=\"h-full w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                <div className=\"h-full w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n                <div className=\"h-full w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "                <div className=\"h-full w-full nex-op-skeleton rounded animate-pulse\" />\n                <div className=\"h-full w-full nex-op-skeleton rounded animate-pulse\" />\n                <div className=\"h-full w-full nex-op-skeleton rounded animate-pulse\" />\n                <div className=\"h-full w-full nex-op-skeleton rounded animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/topBar.tsx": {
    "beforeSha256": "5a182f515394060b1fafce9be3009b8783545a8012b66f0dd80547b3f14d6e4a",
    "edits": [
      {
        "offset": 7192,
        "before": "                        <span className=\"!mx-2 border-l h-10 w-1 border-gray-300 dark:border-gray-700\" />\n",
        "after": "                        <span className=\"!mx-2 border-l h-10 w-1 nex-op-field-border\" />\n"
      },
      {
        "offset": 8365,
        "before": "                                    bgcolor: \"#EDE7F6\",\n                                    color: \"#7C7B87\",\n",
        "after": "                                    bgcolor: \"var(--nex-color-accent-soft)\",\n                                    color: \"var(--nex-color-accent-ink)\",\n"
      },
      {
        "offset": 8967,
        "before": "                                        bgcolor: \"#e0d9f0\",\n",
        "after": "                                        bgcolor: \"var(--nex-color-hover)\",\n"
      },
      {
        "offset": 11285,
        "before": "                            {loadStatus.users ? <div className=\"h-full w-[150px] bg-gray-200 dark:bg-neutral-700 rounded-md col-span-1 !p-6 animate-pulse\" />\n",
        "after": "                            {loadStatus.users ? <div className=\"h-full w-[150px] nex-op-skeleton rounded-md col-span-1 !p-6 animate-pulse\" />\n"
      },
      {
        "offset": 11829,
        "before": "                                            <span className='bg-gray-300 dark:bg-gray-800 text-gray-700 dark:text-gray-300 !w-8 !h-8 !text-sm rounded-full flex items-center justify-center'>\n",
        "after": "                                            <span className='nex-op-panel-subtle nex-op-secondary !w-8 !h-8 !text-sm rounded-full flex items-center justify-center'>\n"
      },
      {
        "offset": 12147,
        "before": "                                            <p className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                                            <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 12445,
        "before": "                                            <div className=\"w-5 h-5 border-2 border-gray-300 border-t-gray-700 dark:border-gray-500 dark:border-t-white rounded-full animate-spin\" />\n                                            : <p className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                                            <div className=\"w-5 h-5 border-2 nex-op-menu-spinner rounded-full animate-spin\" />\n                                            : <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 14565,
        "before": "                                        <p className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                                        <p className=\"text-xs nex-op-muted\">\n"
      },
      {
        "offset": 15275,
        "before": "                                            <span className='bg-gray-300 dark:bg-gray-800 text-gray-700 dark:text-gray-300 !w-8 !h-8 !text-sm rounded-full flex items-center justify-center'>\n",
        "after": "                                            <span className='nex-op-panel-subtle nex-op-secondary !w-8 !h-8 !text-sm rounded-full flex items-center justify-center'>\n"
      },
      {
        "offset": 15584,
        "before": "                                            <p className=\"text-xs text-gray-500 dark:text-gray-400\">\n",
        "after": "                                            <p className=\"text-xs nex-op-muted\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/ui/TableSubObj.tsx": {
    "beforeSha256": "42b6b29291b02ec1dbe4d070667c085470795c6b0e2742af4723e6a2fc6b9e27",
    "edits": [
      {
        "offset": 2575,
        "before": "                { key: 'View', type: 'button', title: 'Vedi in dettaglio', ariaLabel: 'escludi', icon: icon_view(), funcAction: handleChangeOverviewData, onHoverColor: '#b7b7b76b' },\n",
        "after": "                { key: 'View', type: 'button', title: 'Vedi in dettaglio', ariaLabel: 'escludi', icon: icon_view(), funcAction: handleChangeOverviewData, onHoverColor: 'var(--nex-color-hover)' },\n"
      },
      {
        "offset": 6214,
        "before": "                        className=\"border border-gray-300 dark:border-gray-600 rounded px-2 py-1\"\n",
        "after": "                        className=\"border nex-op-field-border rounded px-2 py-1\"\n"
      },
      {
        "offset": 6830,
        "before": "                        className=\"border border-gray-300 dark:border-gray-600 rounded px-2 py-1\"\n",
        "after": "                        className=\"border nex-op-field-border rounded px-2 py-1\"\n"
      },
      {
        "offset": 7448,
        "before": "                        className=\"border border-gray-300 dark:border-gray-600 rounded px-2 py-1\"\n",
        "after": "                        className=\"border nex-op-field-border rounded px-2 py-1\"\n"
      },
      {
        "offset": 8073,
        "before": "                        className=\"border border-gray-300 dark:border-gray-600 rounded px-2 py-1\"\n",
        "after": "                        className=\"border nex-op-field-border rounded px-2 py-1\"\n"
      },
      {
        "offset": 8979,
        "before": "        </div> : <div className=\"min-h-[600px] lg:w-3/4 sm:w-full bg-gray-200 dark:bg-neutral-700 rounded animate-pulse\" />\n",
        "after": "        </div> : <div className=\"min-h-[600px] lg:w-3/4 sm:w-full nex-op-skeleton rounded animate-pulse\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/components/virtualizedCategory.js": {
    "beforeSha256": "996f2febd551e3b450408d37663a91eaa8a40e90c76367081952921c42a0624a",
    "edits": [
      {
        "offset": 624,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": "\n"
      },
      {
        "offset": 3803,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 7082,
        "before": "                        darkMode ? palette.grey[900] : palette.grey[400]\n                        : darkMode ? palette.grey[800] : palette.grey[200]}`, borderRadius: 2,\n",
        "after": "                        'var(--nex-color-accent-soft)'\n                        : 'var(--nex-color-surface-subtle)'}`, borderRadius: 2,\n"
      },
      {
        "offset": 7218,
        "before": "                    \"& .MuiOutlinedInput-root .MuiChip-root\": { backgroundColor: `${!darkMode && palette.grey[300]}`, color: `${!darkMode && \"#000\"}` },\n                    \"& .MuiOutlinedInput-root .MuiChip-root svg\": { color: `${!darkMode && palette.grey[500]}` }\n",
        "after": "                    \"& .MuiOutlinedInput-root .MuiChip-root\": { backgroundColor: `var(--nex-color-surface-elevated)`, color: `var(--nex-color-text-primary)` },\n                    \"& .MuiOutlinedInput-root .MuiChip-root svg\": { color: `var(--nex-color-text-secondary)` }\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/swot/index.tsx": {
    "beforeSha256": "ae44ead19c3a1dc1beee228992edee8e27a74fc44a26c1d4c47bf941885c5427",
    "edits": [
      {
        "offset": 96,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": "\n"
      },
      {
        "offset": 3412,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 7939,
        "before": "            100: `${darkMode ? palette.grey[900] : palette.grey[100]}`,\n            200: `${darkMode ? palette.grey[800] : palette.grey[200]}`,\n",
        "after": "            100: `var(--nex-color-surface-subtle)`,\n            200: `var(--nex-color-surface-elevated)`,\n"
      },
      {
        "offset": 8056,
        "before": "        icon: `${darkMode ? palette.common.white : palette.grey[900]}`,\n",
        "after": "        icon: `var(--nex-color-text-primary)`,\n"
      },
      {
        "offset": 8121,
        "before": "            default: \"text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-neutral-900 hover:bg-gray-300 dark:hover:bg-gray-700\",\n            active: \"text-gray-800 dark:text-gray-200 bg-gray-300 dark:bg-neutral-800 hover:bg-gray-400 dark:hover:bg-neutral-700\",\n",
        "after": "            default: \"nex-op-muted nex-op-panel-subtle nex-op-hover\",\n            active: \"nex-op-accent nex-op-commercial-selection-bg nex-op-commercial-selection-hover\",\n"
      }
    ]
  },
  "packages/theme-system/src/operationalSharedPresentation.ts": {
    "beforeSha256": "07af76fe26bf3e3ec4ce2934f99bdcc8796d5f2547a47ff48ae9d14265080e4b",
    "edits": [
      {
        "offset": 810,
        "before": "",
        "after": "    // Commercial & AI: explicit presentation overrides, using the same semantic authority.\n    \".nex-op-commercial-important-hover:hover, .nex-fd-button.nex-op-commercial-important-hover:enabled:hover\": { backgroundColor: `${hover} !important` },\n    \".nex-op-commercial-important-muted\": { color: `${muted} !important` },\n    \".nex-op-commercial-important-text\": { color: `${text} !important` },\n    \".nex-op-commercial-segment-active, .nex-op-commercial-segment-active:hover, .nex-op-commercial-segment-active:active\": { backgroundColor: `${css(\"--nex-color-accent\")} !important`, color: `${css(\"--nex-color-accent-contrast\")} !important` },\n    \".nex-op-commercial-segment-idle\": { backgroundColor: `${surface} !important`, color: `${text} !important` },\n    \".nex-op-commercial-card\": { backgroundColor: `${surface} !important` },\n    \".nex-op-commercial-card-subtle\": { backgroundColor: subtle },\n    \".nex-fd-box.nex-op-commercial-product-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border },\n    \".MuiTypography-root.nex-op-commercial-mui-muted, .nex-op-commercial-mui-muted\": { color: muted },\n    \".MuiTypography-root.nex-op-commercial-mui-text, .nex-op-commercial-mui-text\": { color: text },\n    \".MuiTypography-root.nex-op-commercial-mui-secondary, .nex-op-commercial-mui-secondary\": { color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-commercial-selection-bg\": { backgroundColor: css(\"--nex-color-accent-soft\") },\n    \".nex-op-commercial-selection-hover:hover\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-color-accent-soft\")} 90%, ${accent})`, color: css(\"--nex-color-accent-ink\") },\n    \".nex-op-commercial-selection-border\": { borderColor: accent },\n    \".nex-op-commercial-filter-tag, .nex-fd-box.nex-op-commercial-filter-tag\": { backgroundColor: css(\"--nex-color-warning-soft\"), backgroundImage: \"none\", color: css(\"--nex-color-warning\") },\n    \".nex-op-commercial-tag-remove\": { color: css(\"--nex-color-danger\") },\n    \".nex-fd-button.nex-op-commercial-tag-hover:enabled:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-info-hover:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-zebra:nth-child(even)\": { backgroundColor: subtle },\n    \".nex-op-commercial-spinner\": { borderColor: accent, borderTopColor: \"transparent\" },\n    \".nex-op-commercial-danger-marker\": { backgroundColor: css(\"--nex-color-danger-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-danger\")}` },\n    \".nex-op-commercial-info-marker\": { backgroundColor: css(\"--nex-color-info-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-info\")}` },\n    \".nex-op-commercial-exceeded\": { backgroundColor: css(\"--nex-color-success\"), color: css(\"--nex-color-success-contrast\") },\n    \".nex-op-commercial-neutral-strong\": { backgroundColor: css(\"--nex-color-surface-elevated\") },\n"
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
// Commercial & AI: reverse the exact approved additive rules before historical verification.
const approvedCommercialStyleEdits = [
  {
    "offset": 810,
    "before": "",
    "after": "    // Commercial & AI: explicit presentation overrides, using the same semantic authority.\n    \".nex-op-commercial-important-hover:hover, .nex-fd-button.nex-op-commercial-important-hover:enabled:hover\": { backgroundColor: `${hover} !important` },\n    \".nex-op-commercial-important-muted\": { color: `${muted} !important` },\n    \".nex-op-commercial-important-text\": { color: `${text} !important` },\n    \".nex-op-commercial-segment-active, .nex-op-commercial-segment-active:hover, .nex-op-commercial-segment-active:active\": { backgroundColor: `${css(\"--nex-color-accent\")} !important`, color: `${css(\"--nex-color-accent-contrast\")} !important` },\n    \".nex-op-commercial-segment-idle\": { backgroundColor: `${surface} !important`, color: `${text} !important` },\n    \".nex-op-commercial-card\": { backgroundColor: `${surface} !important` },\n    \".nex-op-commercial-card-subtle\": { backgroundColor: subtle },\n    \".nex-fd-box.nex-op-commercial-product-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border },\n    \".MuiTypography-root.nex-op-commercial-mui-muted, .nex-op-commercial-mui-muted\": { color: muted },\n    \".MuiTypography-root.nex-op-commercial-mui-text, .nex-op-commercial-mui-text\": { color: text },\n    \".MuiTypography-root.nex-op-commercial-mui-secondary, .nex-op-commercial-mui-secondary\": { color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-commercial-selection-bg\": { backgroundColor: css(\"--nex-color-accent-soft\") },\n    \".nex-op-commercial-selection-hover:hover\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-color-accent-soft\")} 90%, ${accent})`, color: css(\"--nex-color-accent-ink\") },\n    \".nex-op-commercial-selection-border\": { borderColor: accent },\n    \".nex-op-commercial-filter-tag, .nex-fd-box.nex-op-commercial-filter-tag\": { backgroundColor: css(\"--nex-color-warning-soft\"), backgroundImage: \"none\", color: css(\"--nex-color-warning\") },\n    \".nex-op-commercial-tag-remove\": { color: css(\"--nex-color-danger\") },\n    \".nex-fd-button.nex-op-commercial-tag-hover:enabled:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-info-hover:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-zebra:nth-child(even)\": { backgroundColor: subtle },\n    \".nex-op-commercial-spinner\": { borderColor: accent, borderTopColor: \"transparent\" },\n    \".nex-op-commercial-danger-marker\": { backgroundColor: css(\"--nex-color-danger-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-danger\")}` },\n    \".nex-op-commercial-info-marker\": { backgroundColor: css(\"--nex-color-info-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-info\")}` },\n    \".nex-op-commercial-exceeded\": { backgroundColor: css(\"--nex-color-success\"), color: css(\"--nex-color-success-contrast\") },\n    \".nex-op-commercial-neutral-strong\": { backgroundColor: css(\"--nex-color-surface-elevated\") },\n"
  }
];
function stripCommercialStyles(body){
 for(const e of [...approvedCommercialStyleEdits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,"commercial style addition drift");
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 return body;
}
// Documents & Tools: reverse only the exact additive shared rules.
const documentsStyleAddition="    // Documents and tools: scoped FD overrides, adaptive preview chrome and SQL tokens.\n    \".nex-op-doc-card, .nex-fd-box.nex-op-doc-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border, color: text },\n    \".nex-op-doc-card.nex-op-doc-hover:hover, .nex-fd-box.nex-op-doc-card.nex-op-doc-hover:hover\": { backgroundColor: hover },\n    \".nex-op-doc-card.nex-op-doc-selected, .nex-fd-box.nex-op-doc-card.nex-op-doc-selected\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-op-doc-sticky\": { backgroundColor: `color-mix(in srgb, ${surface} 95%, transparent)` },\n    \".nex-op-doc-avatar\": { backgroundColor: subtle, color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-doc-preview-gradient\": { \"--tw-gradient-stops\": `${css(\"--nex-color-disabled-bg\")}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${css(\"--nex-color-disabled-bg\")}, ${subtle})` },\n    \".nex-op-doc-folder-gradient\": { \"--tw-gradient-stops\": `${surface}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${surface}, ${subtle})` },\n    \".nex-op-doc-overlay-message\": { backgroundColor: surface, color: text },\n    \".nex-op-doc-overlay-error\": { backgroundColor: css(\"--nex-color-danger-soft\"), color: css(\"--nex-color-danger\") },\n    \".nex-op-doc-tool-icon\": { backgroundColor: css(\"--nex-color-accent-soft\"), color: css(\"--nex-color-accent-ink\") },\n    \".nex-fd-button.nex-op-doc-query-token:enabled\": { backgroundColor: css(\"--nex-color-info-soft\"), color: css(\"--nex-color-info\"), borderColor: css(\"--nex-color-info\"), backgroundImage: \"none\" },\n    \".nex-fd-button.nex-op-doc-query-token:enabled:hover\": { backgroundColor: hover, color: css(\"--nex-color-info\") },\n    \".nex-op-doc-control-border, .nex-fd-button.nex-op-doc-control-border, .nex-fd-icon-button.nex-op-doc-control-border\": { borderColor: border },\n    \".nex-fd-box.nex-op-doc-box-muted\": { color: muted },\n    \".nex-op-doc-responsive-border\": { borderRightColor: border },\n";
function stripDocumentsStyles(body){const index=body.indexOf(documentsStyleAddition);assert.ok(index>=0,"documents style addition drift");assert.equal(body.indexOf(documentsStyleAddition,index+1),-1);return body.slice(0,index)+body.slice(index+documentsStyleAddition.length);}
const {undoInline}=require('./inline-presentation-contract.cjs');
function reverse(f,s){s=undoInline(f,s);const c=contracts[f];if(f===styleFile)s=stripDocumentsStyles(s);for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved presentation edit at ${e.offset}`);s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}assert.equal(hash(s),c.beforeSha256,`${f}: non-presentation drift`);return s;}
function mainThemeCalls(ast){let n=0;function visit(node){if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&node.expression.text==='MainTheme')n++;ts.forEachChild(node,visit);}visit(ast);return n;}
function matches(s,re){return [...s.matchAll(re)].map(m=>m[0]);}
const file=suffix=>{const f=Object.keys(contracts).find(f=>f.endsWith(suffix));assert.ok(f,suffix);return f;};

test('all 49 audited commercial and AI files plus Compare legend consumer retain exact preimages, structural matches and no MainTheme or fixed color utilities',()=>{
 let count=0,calls=0;for(const f of Object.keys(contracts)){const s=read(f),before=reverse(f,s);const a=parse(f,s),b=parse(f,before);assert.equal(reverse(f,s.replace(/\n/g,'\r\n')),before,f);
  if(f===styleFile)continue;
  count+=matches(before,colorOccurrence).length;calls+=mainThemeCalls(b);assert.equal(matches(s,colorOccurrence).length,0,f);assert.equal(mainThemeCalls(a),0,f);assert.doesNotMatch(s,/from\s+["']assets\/settingsTheme(?:\.tsx)?["']/);
  assert.deepEqual(matches(require('./functional-motion-contract.cjs').undoFunctionalMotion(f,s),structural),matches(before,structural),`${f}: structural matches`);
 }
 assert.equal(Object.keys(contracts).length,51);assert.equal(count,623);assert.equal(calls,2);
});
test('commercial and AI mutation guards reject changes to evidence, authorization, price predicates, callbacks and geometry',()=>{
 const mutations=[['AI/chat/module/markdown.tsx','href.startsWith("nex-mepa-evidence:")','href.startsWith("https:")'],['AI/sideBar/index.tsx','{canManageConversation && (','{!canManageConversation && ('],['buyerAssistant/components/QueueListDialog.tsx','index === 0','index === 1'],['compare/virtualziedTable/index.tsx',"cond: '>=', exclude: [0, null, undefined]","cond: '>', exclude: [0, null, undefined]"],['listiniPromo/components/ProductCards.tsx','{hasActivePromoPrice ? (','{!hasActivePromoPrice ? ('],['swot/components/overview.tsx','isOver && !disabledDrag','isOver && disabledDrag'],['swot/components/QuarterStatsChart.tsx','dataKey="Target"','dataKey="Valore"'],['AI/PromptInput.tsx','max-w-3xl','max-w-2xl']];
 for(const [suffix,from,to] of mutations){const f=file(suffix),s=read(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);}
});
test('pinned message color customization and Buyer Assistant flag data catalog retain exact contracts',()=>{
 const pinned=read(file('PinnedMessageBox.tsx')),flags=read(file('buyerAssistant/components/TablePanel.tsx'));
 assert.match(pinned,/message\.color \? `\$\{message\.color\.main\} \$\{message\.color\.type\.text\}`/);assert.match(pinned,/theme \? theme\.type\.text/);assert.match(pinned,/theme && theme\.type\.subtitle/);
 const get=s=>s.slice(s.indexOf('const getDotColor ='),s.indexOf('const color = getDotColor(s)'));assert.equal(get(flags),get(reverse(file('buyerAssistant/components/TablePanel.tsx'),flags)));
 assert.match(flags,/case "7": return "#ffffff"/);assert.match(flags,/border: color === "#ffffff" \? "1px solid var\(--nex-color-border-strong\)" : undefined/);
});
test('Compare legend, cell predicates, chart series and selected controls retain aligned semantic roles',()=>{
 const legend=read(file('layouts/compare/index.tsx')),table=read(file('compare/virtualziedTable/index.tsx')),chart=read(file('distVariations/Chart.tsx'));
 assert.match(legend,/nex-op-commercial-danger-marker/);assert.match(legend,/nex-op-commercial-info-marker/);
 assert.match(table,/cond: '>=', exclude: \[0, null, undefined\], true: 'var\(--nex-color-danger-soft\)', false: 'var\(--nex-color-info-soft\)'/);
 for(const tone of ['danger','info'])assert.equal(styles['.nex-op-commercial-'+tone+'-marker'].backgroundColor,'var(--nex-color-'+tone+'-soft)');
 assert.match(chart,/const lineColor = positive \? 'var\(--nex-color-success\)' : 'var\(--nex-color-danger\)'/);assert.match(chart,/stroke=\{lineColor\}/);assert.match(chart,/stopColor=\{lineColor\}/);
 assert.equal((chart.match(/nex-op-commercial-segment-active/g)||[]).length,2);assert.equal((chart.match(/nex-op-commercial-segment-idle/g)||[]).length,2);
});
test('SWOT statuses and Listini promo price roles preserve taxonomy and FD surface override',()=>{
 const q=read(file('swot/components/QuarterStatsChart.tsx')),cards=read(file('listiniPromo/components/ProductCards.tsx')),table=read(file('listiniPromo/components/ProductTable.tsx')),swot=read(file('layouts/swot/index.tsx'));
 assert.match(q,/includes\('Superato'\) \? 'nex-op-commercial-exceeded'/);assert.match(q,/includes\('Raggiunto'\) \? 'nex-op-panel-success-bg nex-op-panel-success-text'/);assert.match(q,/includes\('Fallito'\) \? 'nex-op-panel-danger-bg nex-op-danger'/);assert.match(q,/includes\('In Corso'\) \? 'nex-op-panel-info-bg nex-op-info'/);
 assert.match(cards,/nex-op-commercial-product-card/);assert.match(cards,/font-bold tabular-nums nex-op-warning">\s*\{formatPrice\(promoPrice\)\}/);assert.match(table,/font-bold nex-op-warning">\s*\{formatPrice\(product.selectedPromoPrice/);assert.match(swot,/active: "nex-op-accent nex-op-commercial-selection-bg nex-op-commercial-selection-hover"/);
 assert.equal(styles['.nex-fd-box.nex-op-commercial-product-card'].backgroundImage,'none');
});
function lum(rgb){const x=typeof rgb==='string'?[1,3,5].map(i=>parseInt(rgb.slice(i,i+2),16)):rgb;assert.equal(x.length,3);const a=x.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const blend=(a,b,p)=>rgb(a).map((v,i)=>v*p+rgb(b)[i]*(1-p));
const selectorNames=new Set(Object.keys(styles).flatMap(x=>x.match(/\.nex-op-[\w-]+/g)||[]));
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`commercial and AI ${mode}/${accent}: surfaces, citations, price roles, status and selected contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const x=t['--nex-color-'+k];assert.match(x,/^#[0-9a-f]{6}$/i,k);return x;};
 for(const bg of ['surface','surface-subtle','surface-overlay','bg-app','accent-soft','hover'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const tone of ['warning','success','danger','info']){assert.ok(ratio(v(tone),v(tone+'-soft'))>=4.5,tone);assert.ok(ratio(v(tone),v(tone+'-contrast'))>=4.5,tone);assert.ok(ratio(v(tone),v('surface'))>=4.5,tone+'/surface');}
 assert.ok(ratio(v('info'),v('hover'))>=4.5,'citation hover');assert.ok(ratio(v('danger'),v('warning-soft'))>=3,'tag remove');assert.ok(ratio(v('danger'),v('hover'))>=3,'tag hover');assert.ok(ratio(v('evolution-ink'),v('surface-subtle'))>=3,'AI glyph');
 assert.ok(ratio(v('accent-contrast'),v('accent'))>=4.5);assert.ok(ratio(v('accent-ink'),blend(v('accent-soft'),v('accent'),.90))>=4.5,'selected hover');assert.ok(ratio(v('focus-ring'),v('surface'))>=3);assert.ok(ratio(v('border-strong'),v('surface'))>=3);
 for(const [f,c] of Object.entries(contracts)){if(f===styleFile)continue;for(const e of c.edits){const old=new Set(e.before.match(/\bnex-op-[\w-]+/g)||[]);for(const name of new Set(e.after.match(/\bnex-op-[\w-]+/g)||[]))if(!old.has(name))assert.ok(selectorNames.has('.'+name),`${f}: ${name}`);for(const m of e.after.matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${f}: ${m[1]}`);}}
 for(const [s,p] of Object.entries(styles)){if(!s.includes('nex-op-commercial-'))continue;for(const value of Object.values(p))for(const m of String(value).matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${s}: ${m[1]}`);}
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits commercial segment, FD card, filter chip, citations and AI hover styles',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-commercial-segment-active:hover','.nex-fd-box.nex-op-commercial-product-card','.nex-fd-box.nex-op-commercial-filter-tag','.nex-op-commercial-info-hover:hover','.nex-op-commercial-important-hover:hover','var(--nex-color-accent-soft)'])assert.ok(markup.includes(s),s);
});
