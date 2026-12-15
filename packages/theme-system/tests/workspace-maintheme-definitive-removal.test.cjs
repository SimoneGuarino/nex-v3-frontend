// NEX DS-01: MainTheme definitive removal; exact reversible presentation deltas.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const retirementHistory=require('./administration-retirement-history.json');
function readHistorical(f){const s=read(f),entry=retirementHistory.replaced[f];if(!entry)return s;assert.equal(crypto.createHash('sha256').update(s).digest('hex'),entry.afterSha256,f+' approved retirement successor');return entry.before;}
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function load(f,dependencies={}){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.hasOwn(dependencies,n),n);return dependencies[n];}});return exports;}
const theme='packages/theme-system/src/';
const tokens=load(theme+'tokens.ts'),{getSemanticThemeTokens}=tokens;
const contracts = {
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/tabs/TabVI.js": {
    "beforeSha256": "e841bc03776a38398e0be0514a32c5a5251f1d5665840515837c9517fbb31503",
    "edits": [
      {
        "offset": 452,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 662,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2117,
        "before": "                    style={{ ...style, paddingTop: 2, border: 'none', margin: 0, padding: 0, borderBottom: `1px solid ${`${darkMode ? palette.grey[700] : palette.grey[500]}`}` }}\n                    sx={value == index ? { backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}` }\n                            : { '&:hover': { backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}` } }}>\n",
        "after": "                    style={{ ...style, paddingTop: 2, border: 'none', margin: 0, padding: 0, borderBottom: `1px solid var(--nex-color-border)` }}\n                    sx={value == index ? { backgroundColor: \"var(--nex-color-accent-soft)\" }\n                            : { '&:hover': { backgroundColor: \"var(--nex-color-hover)\" } }}>\n"
      },
      {
        "offset": 2598,
        "before": "                                <MDTypography component=\"h4\" style={{ fontWeight: \"400\", textAlign: \"center\", color: \"#ccc\" }}>{dataRow.dayOfWeek.slice(0, 3)}</MDTypography>\n",
        "after": "                                <MDTypography component=\"h4\" style={{ fontWeight: \"400\", textAlign: \"center\", color: \"var(--nex-color-text-secondary)\" }}>{dataRow.dayOfWeek.slice(0, 3)}</MDTypography>\n"
      },
      {
        "offset": 3227,
        "before": "                            <Divider orientation=\"vertical\" variant=\"middle\" flexItem style={{ background: '#ccc', height: 80, alignSelf: 'center' }} />\n",
        "after": "                            <Divider orientation=\"vertical\" variant=\"middle\" flexItem style={{ background: \"var(--nex-color-border)\", height: 80, alignSelf: 'center' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/createAccount/index.js": {
    "beforeSha256": "f005f932f31002a5420eb3b0d2cd746da2d76bef8956749f943dd9d855c4eb9e",
    "edits": [
      {
        "offset": 544,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 923,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2293,
        "before": "                            sx={{ m: 0.8, ml: 1, flex: 1, fontSize: '0.9rem', color: `${darkMode ? palette.white.main : palette.black.main}`}}\n",
        "after": "                            sx={{ m: 0.8, ml: 1, flex: 1, fontSize: '0.9rem', color: \"var(--nex-color-text-primary)\"}}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/extraPanel/permissions.tsx": {
    "beforeSha256": "851a9bc01fde459ec8a1fc481687a016b611a56da89a9d1d31fc93ce1dda46a1",
    "edits": [
      {
        "offset": 539,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 3691,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4509,
        "before": "        sx={cardActived ? { backgroundColor: `${darkMode ? '#484848' : palette.grey[200]}` } \n        : { backgroundColor: `${darkMode ? '#2d2d2d' : palette.grey[300]}` }}>\n",
        "after": "        sx={cardActived ? { backgroundColor: \"var(--nex-color-surface-elevated)\" }\n        : { backgroundColor: \"var(--nex-color-surface-subtle)\" }}>\n"
      },
      {
        "offset": 5022,
        "before": "                    {baseData[e.key].Focelda.status && <Tag text='Focelda' color={`${darkMode ? \"\" : palette.grey[300]}`} />}\n                    {baseData[e.key].IOT.status && <Tag text='IOT' color={`${darkMode ? \"\" : palette.grey[300]}`} />}\n",
        "after": "                    {baseData[e.key].Focelda.status && <Tag text='Focelda' color={\"var(--nex-color-surface-subtle)\"} />}\n                    {baseData[e.key].IOT.status && <Tag text='IOT' color={\"var(--nex-color-surface-subtle)\"} />}\n"
      },
      {
        "offset": 5491,
        "before": "            darkMode ? palette.grey[900] : palette.grey[400] \n        : darkMode ? palette.grey[900] : palette.grey[500] }` }}>\n",
        "after": "            \"var(--nex-color-border)\"\n        : \"var(--nex-color-border-strong)\" }` }}>\n"
      },
      {
        "offset": 5976,
        "before": "                <Stack p={2} borderRadius={5} mb={2} sx={{ backgroundColor: palette.primary.light }}>\n",
        "after": "                <Stack p={2} borderRadius={5} mb={2} sx={{ backgroundColor: \"var(--nex-color-accent-soft)\" }}>\n"
      },
      {
        "offset": 7303,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/filter/hintBlock.tsx": {
    "beforeSha256": "f698e191d36b018a63fc9e6155d276e2a242e669141193ae8742d60e06b29534",
    "edits": [
      {
        "offset": 154,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 733,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 763,
        "before": "        padding: 0.67, borderRadius: 2, color: '#fff !important', fontWeight: '600 !important', fontSize: '0.8rem',\n",
        "after": "        padding: 0.67, borderRadius: 2, fontWeight: '600 !important', fontSize: '0.8rem',\n"
      },
      {
        "offset": 1260,
        "before": "                <MDTypography variant='body2' sx={{fontSize: '1em', color: palette.grey[500]}}>{username}</MDTypography>\n",
        "after": "                <MDTypography variant='body2' sx={{fontSize: '1em', color: \"var(--nex-color-text-muted)\"}}>{username}</MDTypography>\n"
      },
      {
        "offset": 1496,
        "before": "                <MDTypography sx={{...style, backgroundColor: \n                `${stato.codice == 'Online' ? '#55ae59' : '#8f9091'}`}}>{stato.codice}</MDTypography>\n                {(role && role.length > 0) && <Tag text={role[0]} color={darkMode ? palette.grey[800] : palette.grey[300]}/>}\n",
        "after": "                <MDTypography sx={{...style,\n                backgroundColor: stato.codice == 'Online' ? \"var(--nex-color-success-soft)\" : \"var(--nex-color-surface-subtle)\",\n                color: stato.codice == 'Online' ? \"var(--nex-color-success)\" : \"var(--nex-color-text-secondary)\"}}>{stato.codice}</MDTypography>\n                {(role && role.length > 0) && <Tag text={role[0]} color={\"var(--nex-color-surface-subtle)\"}/>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/filter/search.tsx": {
    "beforeSha256": "0014775b1508cdab688544569f08f2446f09dbb0859e53557ac3ca665fb076d4",
    "edits": [
      {
        "offset": 293,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 803,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4292,
        "before": "                    color: `${darkMode ? palette.grey[400] : palette.grey[800]}`\n",
        "after": "                    color: \"var(--nex-color-text-primary)\"\n"
      },
      {
        "offset": 5288,
        "before": "            backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[100]}`}}>\n",
        "after": "            backgroundColor: \"var(--nex-color-surface-overlay)\"}}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/itemBoxStyled.js": {
    "beforeSha256": "e5f5be5c3703c833a5aba2943451078e12180ef0ce1aa2550db557048ee7f219",
    "edits": [
      {
        "offset": 571,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 877,
        "before": "            color: '#fff',\n",
        "after": "            color: \"var(--nex-color-danger-contrast)\",\n"
      },
      {
        "offset": 970,
        "before": "                backgroundColor: theme.palette.mode === 'dark' ? '#65C466 !important' : '#cd8282 !important',\n",
        "after": "                backgroundColor: \"var(--nex-color-danger) !important\",\n"
      },
      {
        "offset": 1273,
        "before": "        backgroundColor: theme.palette.mode === 'light' ? '#abcb9a' : '#39393D',\n",
        "after": "        backgroundColor: \"var(--nex-color-border-strong)\",\n"
      },
      {
        "offset": 2196,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2942,
        "before": "                !banStatus ? { opacity: 0.5, filter: 'grayscale(1)', backgroundColor: '#4f69b41f' }\n                    : { backgroundColor: '#e7e9ecì' }\n                : banStatus && { backgroundColor: palette.error.main }}\n",
        "after": "                !banStatus ? { opacity: 0.5, filter: 'grayscale(1)', backgroundColor: \"var(--nex-color-surface-subtle)\" }\n                    : { backgroundColor: \"var(--nex-color-danger-soft)\" }\n                : { backgroundColor: banStatus ? \"var(--nex-color-danger-soft)\" : \"var(--nex-color-surface-subtle)\" }}\n"
      },
      {
        "offset": 3278,
        "before": "                display: 'flex', minWidth: 400, width: '100%', borderRadius: 20, backgroundColor: '#4f69b41f',\n",
        "after": "                display: 'flex', minWidth: 400, width: '100%', borderRadius: 20,\n"
      },
      {
        "offset": 6109,
        "before": "            sx={{ opacity: 0.5, filter: 'grayscale(1)', backgroundColor: '#4f69b41f', '&:hover': { backgroundColor: '#ccc' } }}\n",
        "after": "            sx={{ opacity: 0.5, filter: 'grayscale(1)', backgroundColor: \"var(--nex-color-surface-subtle)\", '&:hover': { backgroundColor: 'var(--nex-color-hover)' } }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/users/userManagement.js": {
    "beforeSha256": "168f43c6d061ff6ba881b828e656bef7f13418c9b7bf82571eb350c09b3b6937",
    "edits": [
      {
        "offset": 731,
        "before": "                <Divider sx={{ backgroundColor: \"#ccc\" }} />\n",
        "after": "                <Divider sx={{ backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 959,
        "before": "                        background: \"rgba(255,255,255,0.92)\",\n                        border: \"1px solid rgba(15,23,42,0.10)\",\n",
        "after": "                        background: \"var(--nex-color-surface)\",\n                        border: \"1px solid var(--nex-color-border)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviCommerciali/bar/main.tsx": {
    "beforeSha256": "aa24bb4f9724e932b58bd79d79064048438b569964b11576b6272b4e85882967",
    "edits": [
      {
        "offset": 513,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1875,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1877,
        "before": "    return <Stack sx={{ borderLeft: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }} width='50%' padding={2} gap={1}>\n",
        "after": "    return <Stack sx={{ borderLeft: `1px solid var(--nex-color-border)` }} width='50%' padding={2} gap={1}>\n"
      },
      {
        "offset": 2093,
        "before": "                {icon_search({ width: 45, height: 45, color: `${darkMode ? palette.grey[800] : palette.grey[300]}` })}\n",
        "after": "                {icon_search({ width: 45, height: 45, color: \"var(--nex-color-text-muted)\" })}\n"
      },
      {
        "offset": 3085,
        "before": "                    color: '#fff', \n                    \"&:Disabled\": {    color: `${darkMode ? palette.grey[600] : palette.grey[300]}`, backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[600]}`    } \n",
        "after": "                    color: \"var(--nex-color-evolution-contrast)\",\n                    \"&.Mui-disabled\": {    color: \"var(--nex-color-disabled-text)\", backgroundColor: \"var(--nex-color-disabled-bg)\"    }\n"
      },
      {
        "offset": 4416,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4663,
        "before": "            {icon_dateInvitation({ width: 45, height: 45, color: `${darkMode ? palette.grey[800] : palette.grey[300]}` })}\n",
        "after": "            {icon_dateInvitation({ width: 45, height: 45, color: \"var(--nex-color-text-muted)\" })}\n"
      },
      {
        "offset": 6015,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 8009,
        "before": "            sx={{ color: '#000', \"&:Disabled\": {    color: `${darkMode ? palette.grey[600] : palette.grey[300]}`, backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[600]}`    } }}>\n",
        "after": "            sx={{ color: \"var(--nex-color-info-contrast)\", \"&.Mui-disabled\": {    color: \"var(--nex-color-disabled-text)\", backgroundColor: \"var(--nex-color-disabled-bg)\"    } }}>\n"
      },
      {
        "offset": 9269,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 12489,
        "before": "        <Stack ref={containerRef} direction='row' justifyContent='space-around' sx={{ borderBottom: `${insertQuartersState ? \"1\" : \"0\"}px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }} >\n",
        "after": "        <Stack ref={containerRef} direction='row' justifyContent='space-around' sx={{ borderBottom: `${insertQuartersState ? \"1\" : \"0\"}px solid var(--nex-color-border)` }} >\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviCommerciali/bar/settings/brand.tsx": {
    "beforeSha256": "f0804b3f21aed38e660c790e76e8263e95808a7768d1dd668ec70f0c63076d6c",
    "edits": [
      {
        "offset": 147,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 2329,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3407,
        "before": "        borderRadius: 4, width: 'fit-content', backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[200]}`,\n",
        "after": "        borderRadius: 4, width: 'fit-content', backgroundColor: \"var(--nex-color-surface-subtle)\",\n"
      },
      {
        "offset": 4392,
        "before": "                : <Tag text={data.annuale == 0 ? \"Non Attivo\" : \"Attivo\"} color={darkMode ? palette.grey[700] : palette.grey[300]}/>}\n",
        "after": "                : <Tag text={data.annuale == 0 ? \"Non Attivo\" : \"Attivo\"} color={\"var(--nex-color-surface-elevated)\"}/>}\n"
      },
      {
        "offset": 8333,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 8938,
        "before": "    return <Stack gap={2} p={2} direction='row' sx={{ borderTop: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }}\n",
        "after": "    return <Stack gap={2} p={2} direction='row' sx={{ borderTop: `1px solid var(--nex-color-border)` }}\n"
      },
      {
        "offset": 9920,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 11877,
        "before": "                sx={{ color: '#000', \"&:Disabled\": { color: `${darkMode ? palette.grey[600] : palette.grey[300]}`, backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[600]}` } }}>\n",
        "after": "                sx={{ color: \"var(--nex-color-info-contrast)\", \"&.Mui-disabled\": { color: \"var(--nex-color-disabled-text)\", backgroundColor: \"var(--nex-color-disabled-bg)\" } }}>\n"
      },
      {
        "offset": 12700,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 15821,
        "before": "                                color: `${darkMode ? palette.grey[500] : palette.black.main}`,\n                                backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`\n",
        "after": "                                color: \"var(--nex-color-text-primary)\",\n                                backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      },
      {
        "offset": 16324,
        "before": "                    sx={{ width: '100%', backgroundColor: `${darkMode ? palette.dark.light : palette.grey[200]}`, borderRadius: 5 }}\n",
        "after": "                    sx={{ width: '100%', backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 5 }}\n"
      },
      {
        "offset": 17898,
        "before": "                                color: `${darkMode ? palette.grey[500] : palette.black.main}`,\n                                backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`\n",
        "after": "                                color: \"var(--nex-color-text-primary)\",\n                                backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      },
      {
        "offset": 18407,
        "before": "                    sx={{ width: '100%', backgroundColor: `${darkMode ? palette.dark.light : palette.grey[200]}`, borderRadius: 5 }}\n",
        "after": "                    sx={{ width: '100%', backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 5 }}\n"
      },
      {
        "offset": 20169,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 23880,
        "before": "        <Stack direction='row' sx={{ borderBottom: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }} >\n",
        "after": "        <Stack direction='row' sx={{ borderBottom: `1px solid var(--nex-color-border)` }} >\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviCommerciali/bar/settings/linea.tsx": {
    "beforeSha256": "d40cc927b4c85e75d980c615f31841daac4092b73ea31444bca9ef151bac58d9",
    "edits": [
      {
        "offset": 128,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1216,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1281,
        "before": "        sx={{ borderLeft: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}`, pl: 2 }}>\n",
        "after": "        sx={{ borderLeft: `1px solid var(--nex-color-border)`, pl: 2 }}>\n"
      },
      {
        "offset": 2605,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3262,
        "before": "        sx={{ borderTop: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }}>\n",
        "after": "        sx={{ borderTop: `1px solid var(--nex-color-border)` }}>\n"
      },
      {
        "offset": 3884,
        "before": "                    width: 'fit-content', color: '#fff',                     \n                    backgroundColor: `${darkMode ?\n                            checkActive ?\n                                palette.primary.main\n                                : palette.grey[800]\n                            : checkActive ?\n                                palette.secondary.main\n                        : palette.grey[400]}`,\n                    '&:Hover': {\n                        color: '#fff',\n                        backgroundColor: `${darkMode ?\n                        checkActive ?\n                            '#6180b5'\n                            : palette.grey[800]\n                        : checkActive ?\n                            '#395991'\n                            : palette.grey[500]}`\n",
        "after": "                    width: 'fit-content', color: checkActive ? \"var(--nex-color-accent-contrast)\" : \"var(--nex-color-text-primary)\",\n                    backgroundColor: checkActive ? \"var(--nex-color-accent)\" : \"var(--nex-color-surface-subtle)\",\n                    '&:hover': {\n                        color: checkActive ? \"var(--nex-color-accent-contrast)\" : \"var(--nex-color-text-primary)\",\n                        backgroundColor: checkActive ? \"var(--nex-color-accent-hover)\" : \"var(--nex-color-hover)\"\n"
      },
      {
        "offset": 4416,
        "before": "                    \"&:Focus\":{color: '#fff !important'}, height: 'fit-content'}} \n                    startIcon={checkActive ? icon_view({color: '#fff', alignSelf: 'center'}) : null} \n",
        "after": "                    \"&:focus-visible\": {outline: \"2px solid var(--nex-color-focus-ring)\"}, height: 'fit-content'}}\n                    startIcon={checkActive ? icon_view({color: \"var(--nex-color-accent-contrast)\", alignSelf: 'center'}) : null}\n"
      },
      {
        "offset": 5907,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 6861,
        "before": "                            color: `${darkMode ? palette.grey[500] : palette.black.main}`,\n                            backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`\n",
        "after": "                            color: \"var(--nex-color-text-primary)\",\n                            backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      },
      {
        "offset": 7327,
        "before": "                sx={{ width: '100%', backgroundColor: `${darkMode ? palette.dark.light : palette.grey[200]}`, borderRadius: 5 }}\n",
        "after": "                sx={{ width: '100%', backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 5 }}\n"
      },
      {
        "offset": 7655,
        "before": "        <Stack sx={{ ml: 'auto', minWidth: 100, borderLeft: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }}\n",
        "after": "        <Stack sx={{ ml: 'auto', minWidth: 100, borderLeft: `1px solid var(--nex-color-border)` }}\n"
      },
      {
        "offset": 7861,
        "before": "                sx={{ width: 'fit-content', backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}` }}\n",
        "after": "                sx={{ width: 'fit-content', backgroundColor: \"var(--nex-color-surface-subtle)\" }}\n"
      },
      {
        "offset": 9051,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 12102,
        "before": "        <Stack direction='row' sx={{ borderBottom: `1px solid ${darkMode ? palette.grey[800] : palette.grey[400]}` }} height='100%'>\n",
        "after": "        <Stack direction='row' sx={{ borderBottom: `1px solid var(--nex-color-border)` }} height='100%'>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviCommerciali/components/balanceQuarters.tsx": {
    "beforeSha256": "16a08c5eed3932e7842f53e3c108e01630241f2c35cd3341309430d9b6edb75e",
    "edits": [
      {
        "offset": 98,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1370,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1446,
        "before": "        <MDTypography variant='body1' fontSize='1.5rem' sx={{color: `${darkMode ? palette.grey[400] : ''}`}}>\n",
        "after": "        <MDTypography variant='body1' fontSize='1.5rem' sx={{color: \"var(--nex-color-text-primary)\"}}>\n"
      },
      {
        "offset": 1616,
        "before": "        <MDTypography variant='body2' fontSize='0.8rem' sx={{color: `${darkMode ? palette.grey[500] : ''}`}}>\n",
        "after": "        <MDTypography variant='body2' fontSize='0.8rem' sx={{color: \"var(--nex-color-text-secondary)\"}}>\n"
      },
      {
        "offset": 2145,
        "before": "                \"&.Mui-disabled\": {backgroundColor: `${disableSave ? darkMode ? palette.grey[900] : palette.grey[200] : ''}`\n",
        "after": "                \"&.Mui-disabled\": {backgroundColor: `${disableSave ? \"var(--nex-color-disabled-bg)\" : ''}`\n"
      },
      {
        "offset": 2464,
        "before": "                    `${darkMode ? palette.grey[700] : palette.grey[400]}` : \"var(--nex-color-accent-contrast)\"})}\n",
        "after": "                    \"var(--nex-color-disabled-text)\" : \"var(--nex-color-accent-contrast)\"})}\n"
      },
      {
        "offset": 2796,
        "before": "                \"&.Mui-disabled\": {backgroundColor: `${disableSave ? darkMode ? palette.grey[900] : palette.grey[200] : ''}`\n",
        "after": "                \"&.Mui-disabled\": {backgroundColor: `${disableSave ? \"var(--nex-color-disabled-bg)\" : ''}`\n"
      },
      {
        "offset": 3114,
        "before": "                    `${darkMode ? palette.grey[700] : palette.grey[400]}` : \"var(--nex-color-accent-contrast)\"})}\n",
        "after": "                    \"var(--nex-color-disabled-text)\" : \"var(--nex-color-accent-contrast)\"})}\n"
      },
      {
        "offset": 5747,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 7028,
        "before": "                    sx={{ backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[200]}`, borderRadius: 3 }}>\n",
        "after": "                    sx={{ backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 3 }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/management/VirtuosoGridVI.js": {
    "beforeSha256": "11f0f25839e370f6148bc67b946df0aa6e2713076d7a060cf33fd11f9510f941",
    "edits": [
      {
        "offset": 522,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 2045,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 6901,
        "before": "                        background: palette.background.default,\n",
        "after": "                        background: \"var(--nex-color-bg-app)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/management/extraPanel/chrono.tsx": {
    "beforeSha256": "7e0586bbfb48f7bc80db731064b6828a1258ea877eb362bffa7b23d74db0d7bb",
    "edits": [
      {
        "offset": 125,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 1104,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 1234,
        "before": "    return <Card key={index} sx={{ backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[300]}` }}>\n",
        "after": "    return <Card key={index} sx={{ backgroundColor: \"var(--nex-color-surface-subtle)\" }}>\n"
      },
      {
        "offset": 2029,
        "before": "            {details?.fido && <><Divider sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />\n",
        "after": "            {details?.fido && <><Divider sx={{ backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 2305,
        "before": "                    <Tag text={NumberToEuro({ convert: details.fido?.valore })} fontSize={'1rem'} color={`${darkMode ? palette.grey[600] : palette.grey[200]}`} />\n",
        "after": "                    <Tag text={NumberToEuro({ convert: details.fido?.valore })} fontSize={'1rem'} color={\"var(--nex-color-surface)\"} />\n"
      },
      {
        "offset": 2498,
        "before": "                    <Tag text={NumberToEuro({ convert: details.fido?.variazione })} fontSize={'1rem'} color={`${darkMode ? palette.grey[600] : palette.grey[200]}`} />\n",
        "after": "                    <Tag text={NumberToEuro({ convert: details.fido?.variazione })} fontSize={'1rem'} color={\"var(--nex-color-surface)\"} />\n"
      },
      {
        "offset": 2667,
        "before": "            <Divider sx={{ backgroundColor: `${darkMode ? palette.grey[300] : palette.grey[800]}` }} />\n",
        "after": "            <Divider sx={{ backgroundColor: \"var(--nex-color-border)\" }} />\n"
      },
      {
        "offset": 4154,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/management/filters/index.tsx": {
    "beforeSha256": "82a1ae77b8426234c3d17a906dc35fbbfc5fb2096cecac56d8414969bdf111c1",
    "edits": [
      {
        "offset": 489,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1273,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 10023,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,\n",
        "after": "                                backgroundColor: \"var(--nex-color-border-strong)\",\n"
      },
      {
        "offset": 10414,
        "before": "                                backgroundColor: `${darkMode ? palette.grey[500] : palette.black.main}`,\n",
        "after": "                                backgroundColor: \"var(--nex-color-border-strong)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/management/itemBoxStyled.js": {
    "beforeSha256": "8f14fd38d86d45a00a057e86aed0c30785fbaecd910c9ac6162c8538d44fc9bd",
    "edits": [
      {
        "offset": 157,
        "before": "import { MainTheme } from 'assets/settingsTheme';\n",
        "after": ""
      },
      {
        "offset": 1500,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2046,
        "before": "                <span style={{ height: '100%', backgroundColor: darkMode ? palette.grey[900] : palette.grey[400], width: 7, borderRadius: 8 }}></span>\n",
        "after": "                <span style={{ height: '100%', backgroundColor: \"var(--nex-color-border-strong)\", width: 7, borderRadius: 8 }}></span>\n"
      },
      {
        "offset": 3992,
        "before": "                                    color: `${darkMode ? palette.grey[500] : \"#6977ac\"}`\n",
        "after": "                                    color: \"var(--nex-color-text-secondary)\"\n"
      },
      {
        "offset": 6758,
        "before": "                            <MDTypography component=\"h3\" sx={{ color: `${darkMode ? palette.grey[500] : \"#6977ac\"}` }}\n",
        "after": "                            <MDTypography component=\"h3\" sx={{ color: \"var(--nex-color-text-secondary)\" }}\n"
      },
      {
        "offset": 7039,
        "before": "                            <MDTypography component=\"h3\" sx={{ color: `${darkMode ? palette.grey[500] : \"#6977ac\"}` }}\n",
        "after": "                            <MDTypography component=\"h3\" sx={{ color: \"var(--nex-color-text-secondary)\" }}\n"
      },
      {
        "offset": 7608,
        "before": "                                    backgroundColor: `${darkMode ? '#2125299e' : palette.grey[300]}`, padding: 1,\n                                    minWidth: 50, color: `${darkMode ? palette.grey[500] : \"#6977ac\"}`,\n",
        "after": "                                    backgroundColor: \"var(--nex-color-surface-subtle)\", padding: 1,\n                                    minWidth: 50, color: \"var(--nex-color-text-secondary)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/management/overview/Overview.js": {
    "beforeSha256": "8e768580e176eb81c7365692f1c32df62bb1b21f5e08fafcb22309b63c8ce969",
    "edits": [
      {
        "offset": 889,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 2246,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 3102,
        "before": "    const textColor = darkMode ? '#fff' : '#000';\n",
        "after": "    const textColor = \"var(--nex-color-text-primary)\";\n"
      },
      {
        "offset": 3215,
        "before": "    const reasumeBgColor = darkMode ? palette.grey[900] : '#d7edfb';;\n    const highlightsTextColor = '#edb062';\n    const iconsColor = darkMode ? '#fff' : '';\n",
        "after": "    const reasumeBgColor = \"var(--nex-color-surface-subtle)\";;\n    const highlightsTextColor = \"var(--nex-color-warning)\";\n    const iconsColor = \"var(--nex-color-text-secondary)\";\n"
      },
      {
        "offset": 26021,
        "before": "                    right: 10, height: '95%', zIndex: 1, backgroundColor: `${darkMode ? palette.grey[800] : '#fff'}`\n",
        "after": "                    right: 10, height: '95%', zIndex: 1, backgroundColor: \"var(--nex-color-surface-overlay)\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/marketing/anagrafica/index.tsx": {
    "beforeSha256": "100240eab3c836e39b1b92d7f69f101122e7fa9835a78337806d1b3026480048",
    "edits": [
      {
        "offset": 2974,
        "before": "  // const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 4448,
        "before": "  // const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 5999,
        "before": "  // const palette = MainTheme().palette;\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetAgents/extraPanel/viewDetails.tsx": {
    "beforeSha256": "f496c4cf4aa841853a0d299eee8144dc1874b78f4b039c1630e89bdc1285015e",
    "edits": [
      {
        "offset": 769,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 1848,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 2697,
        "before": "                backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[200]}`,\n                \"&:hover\": { backgroundColor: `${darkMode ? palette.grey[700] : palette.grey[300]}` }\n",
        "after": "                backgroundColor: \"var(--nex-color-surface-subtle)\",\n                \"&:hover\": { backgroundColor: \"var(--nex-color-hover)\" }\n"
      },
      {
        "offset": 3830,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 10940,
        "before": "                            color: `${darkMode ? palette.grey[500] : palette.black.main}`,\n                            backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`\n",
        "after": "                            color: \"var(--nex-color-text-primary)\",\n                            backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      },
      {
        "offset": 11406,
        "before": "                sx={{ width: 200, backgroundColor: `${darkMode ? palette.dark.light : palette.grey[200]}`, borderRadius: 5 }}\n",
        "after": "                sx={{ width: 200, backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 5 }}\n"
      },
      {
        "offset": 12022,
        "before": "                            color: `${darkMode ? palette.grey[500] : palette.black.main}`,\n                            backgroundColor: `${darkMode ? palette.grey[800] : palette.grey[400]}`\n",
        "after": "                            color: \"var(--nex-color-text-primary)\",\n                            backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      },
      {
        "offset": 12493,
        "before": "                sx={{ width: 200, backgroundColor: `${darkMode ? palette.dark.light : palette.grey[200]}`, borderRadius: 5 }}\n",
        "after": "                sx={{ width: 200, backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: 5 }}\n"
      },
      {
        "offset": 12615,
        "before": "            <MDButton sx={{ ml: 'auto', color: '#fff' }} variant=\"contained\" color={`${darkMode ? \"primary\" : \"secondary\"}`}\n",
        "after": "            <MDButton sx={{ ml: 'auto' }} variant=\"contained\" color=\"primary\"\n"
      },
      {
        "offset": 12734,
        "before": "                <span>{icon_search({ color: '#fff', mr: 1, mt: 0.5 })}</span>Cerca\n",
        "after": "                <span>{icon_search({ color: \"var(--nex-color-accent-contrast)\", mr: 1, mt: 0.5 })}</span>Cerca\n"
      },
      {
        "offset": 13389,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 13775,
        "before": "                    backgroundColor: `${darkMode ? palette.dark.main : palette.grey[200]}`,\n                    \"&:Hover\": { backgroundColor: `${darkMode ? palette.grey[900] : palette.grey[300]}` }\n",
        "after": "                    backgroundColor: \"var(--nex-color-surface-subtle)\",\n                    \"&:Hover\": { backgroundColor: \"var(--nex-color-hover)\" }\n"
      },
      {
        "offset": 14425,
        "before": "                            sx={{ backgroundColor: `${q_?.quarter == trimestre ? darkMode ? \"\" : palette.info.light : \"\"}`, borderRadius: 2 }}>\n",
        "after": "                            sx={{ backgroundColor: `${q_?.quarter == trimestre ? \"var(--nex-color-accent-soft)\" : \"\"}`, borderRadius: 2 }}>\n"
      },
      {
        "offset": 16726,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 17126,
        "before": "                        backgroundColor: `${darkMode ? palette.dark.main : palette.grey[200]}`\n",
        "after": "                        backgroundColor: \"var(--nex-color-surface-subtle)\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetAgents/index.tsx": {
    "beforeSha256": "79ed96918d040c6b4cdd30e44b810f06e51c8c315762a1b7b317fb584e8c7bfb",
    "edits": [
      {
        "offset": 1130,
        "before": "import { MainTheme } from \"assets/settingsTheme\";\n",
        "after": ""
      },
      {
        "offset": 3220,
        "before": "    const palette = MainTheme().palette;\n",
        "after": ""
      },
      {
        "offset": 7477,
        "before": "            secKey: 'q1', key: 'trimestri', label: 'Obiettivo Q1', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid ${darkMode ? palette.grey[800]: palette.grey[300]}` },\n",
        "after": "            secKey: 'q1', key: 'trimestri', label: 'Obiettivo Q1', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid var(--nex-color-border)` },\n"
      },
      {
        "offset": 8320,
        "before": "            secKey: 'q2', key: 'trimestri', label: 'Obiettivo Q2', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid ${darkMode ? palette.grey[800]: palette.grey[300]}` },\n",
        "after": "            secKey: 'q2', key: 'trimestri', label: 'Obiettivo Q2', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid var(--nex-color-border)` },\n"
      },
      {
        "offset": 9163,
        "before": "            secKey: 'q3', key: 'trimestri', label: 'Obiettivo Q3', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid ${darkMode ? palette.grey[800]: palette.grey[300]}` },\n",
        "after": "            secKey: 'q3', key: 'trimestri', label: 'Obiettivo Q3', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid var(--nex-color-border)` },\n"
      },
      {
        "offset": 10006,
        "before": "            secKey: 'q4', key: 'trimestri', label: 'Obiettivo Q4', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid ${darkMode ? palette.grey[800]: palette.grey[300]}` },\n",
        "after": "            secKey: 'q4', key: 'trimestri', label: 'Obiettivo Q4', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderLeft: `1px solid var(--nex-color-border)` },\n"
      },
      {
        "offset": 10452,
        "before": "            secKey: 'q4', key: 'fatturati', label: 'Fatturato Q4', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderRight: `1px solid ${darkMode ? palette.grey[800]: palette.grey[300]}` },\n",
        "after": "            secKey: 'q4', key: 'fatturati', label: 'Fatturato Q4', sort: true, sortType: \"Number\", type: 'eur', width: 150, sx: { alignItems: 'center', borderRight: `1px solid var(--nex-color-border)` },\n"
      }
    ]
  },
  "packages/theme-system/src/index.ts": {
    "beforeSha256": "f03985d6ca7684a7069f33dea5e2b0105865a1dcfda60daa98ce912312851f9f",
    "edits": [
      {
        "offset": 84,
        "before": "export { getLegacyConsumerPalette } from \"./legacyConsumerPalette\";\n",
        "after": ""
      }
    ]
  },
  "packages/theme-system/src/legacyMdPresentation.ts": {
    "beforeSha256": "956a3901d72c45ebde0233826e56bea8cc83129a62f3936ffd2d954af3e8bfb7",
    "edits": [
      {
        "offset": 77,
        "before": "import { getLegacyConsumerPalette } from \"./legacyConsumerPalette\";\n",
        "after": ""
      },
      {
        "offset": 376,
        "before": "const greys = getLegacyConsumerPalette({ mode: \"light\", accent: \"core\" }).grey;\n",
        "after": "// Historical explicit MD grey names retain their fixed light-to-dark polarity.\n// This is an input compatibility mapping, not a second application palette.\nconst greys = {\n    100: fixedLight[\"--nex-color-bg-app\"], 200: fixedLight[\"--nex-color-surface-subtle\"],\n    300: fixedLight[\"--nex-color-pressed\"], 400: fixedLight[\"--nex-color-border\"],\n    500: fixedDark[\"--nex-color-text-muted\"], 600: fixedLight[\"--nex-color-text-muted\"],\n    700: fixedLight[\"--nex-color-text-secondary\"], 800: fixedDark[\"--nex-color-surface-elevated\"],\n    900: fixedDark[\"--nex-color-bg-app\"],\n} as const;\n"
      }
    ]
  }
};
const removed = {
  "apps/nex-legacy/src/assets/settingsTheme.tsx": "2a5725aa1707092fd270cc41e6cac0890bcea6ddf1c953d9d8bba3114a5a7fff",
  "packages/theme-system/src/legacyConsumerPalette.ts": "7015eaf543f66e7ae2ca893d6504910f72eb472471509f656bea9e3d8703e0ff"
};
const retirement = {
  "apps/nex-legacy/src/examples/Navbars/components/release/components/ReleaseCard_v2.tsx": "e25953c57e6eb5fc4d9c4da68224a5f2a93958a0d9c44194f8995e02d48fdf4c",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Anagrafica.tsx": "144dfeb1ca1329cc7070d34347954b475fe386edac9645aebad74c656f23c998",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Backorders.tsx": "b85ff65cd2e6e123a528c85c8ed13e09d2a38237f4075f056196c671ca97599a",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Credit.tsx": "060044e97549debd31b7a8c7e5e1e3cfdcdfa5c0663523881056f3104996e0c1",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Fido.tsx": "9f3fdf8219ecb1665dcf2e4f07c2fd74acbf1335bffcc551a7c24761df0ac334",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Payments.tsx": "57e0ae543e67ac9295ea24097acf08e742da686ce40ed623e54ea0738dc0f8d4",
  "apps/nex-legacy/src/layouts/fido/management/VirtuosoGridVI.js": "11f0f25839e370f6148bc67b946df0aa6e2713076d7a060cf33fd11f9510f941",
  "apps/nex-legacy/src/layouts/fido/management/extraPanel/chrono.tsx": "7e0586bbfb48f7bc80db731064b6828a1258ea877eb362bffa7b23d74db0d7bb",
  "apps/nex-legacy/src/layouts/fido/management/extraPanel/note.tsx": "7f29ded93ca1f16aa7d5d756f3665054eeba6e0b39b99b240105e941e5e07b91",
  "apps/nex-legacy/src/layouts/fido/management/fetch/changeFieldValue.js": "81eb20c37e3b51caf807f630be538ef48bf29a6f80311c4ce2bc83bb76edc513",
  "apps/nex-legacy/src/layouts/fido/management/fetch/changeStatus.js": "d10afd3a1bc0c1b38ee8530907b2494021f60ec90ec4752bb92d2379a0128021",
  "apps/nex-legacy/src/layouts/fido/management/fetch/data.js": "96c9b3f6ce936956b7e9b5928822922915ae176b18aaa7a31f683f7374feee28",
  "apps/nex-legacy/src/layouts/fido/management/fetch/excel.ts": "27b90ce8ed8eecf146bb2908b14e99ca970e97cbc40b6c01872c6b2ba8f36d73",
  "apps/nex-legacy/src/layouts/fido/management/fetch/filters/parmsData.tsx": "fdea9b02465bcff15ab4d94e841aace0350e9523c3eb497e28e1ba159490245b",
  "apps/nex-legacy/src/layouts/fido/management/fetch/filters/search.tsx": "73bc0c4298af7ebead02fffd58e77af87a9c9f948e7dacc586ba4f615ae57b8f",
  "apps/nex-legacy/src/layouts/fido/management/fetch/takeRequest.js": "3a075db3f447b5bacefbc510b3e558a9f85d4bb42d6f6f725013f5a18bee55cb",
  "apps/nex-legacy/src/layouts/fido/management/filters/index.tsx": "82a1ae77b8426234c3d17a906dc35fbbfc5fb2096cecac56d8414969bdf111c1",
  "apps/nex-legacy/src/layouts/fido/management/index.tsx": "e5f3111b304975858ad0f771e135bfefbe5d8789f4ef25c725cd38beed1793d5",
  "apps/nex-legacy/src/layouts/fido/management/itemBoxStyled.js": "8f14fd38d86d45a00a057e86aed0c30785fbaecd910c9ac6162c8538d44fc9bd",
  "apps/nex-legacy/src/layouts/fido/management/overview/Overview.js": "8e768580e176eb81c7365692f1c32df62bb1b21f5e08fafcb22309b63c8ce969",
  "apps/nex-legacy/src/layouts/fido/management/overview/index.js": "2ade84fc29a4818f9b607b43b089f02b73854e0733d4e2104da3922f2dfca723",
  "apps/nex-legacy/src/layouts/compare/filter/virtualizedCategoryFilter.tsx": "50999507a6e6ef6aca389b16f0833f72b4d507e5d8a36a54ed964074a7301a9f",
  "apps/nex-legacy/src/layouts/queryAS400/components/results-viewer.tsx": "ca31ea58b6fe4720c15491367e140bd52a25aefdcdf115d2f8e1cca4bd8bda08",
  "apps/nex-legacy/src/layouts/administration/users/VirtuosoGridVI.js": "c9ae47e4766401f907d0b5c6e55cc0299c2b9c6afb1d86734f49befa7416b9fa",
  "apps/nex-legacy/src/layouts/administration/users/asignSingleItem.js": "5e65f2a61398e37af981970a6a453a56dd35a56c8141c0636cd67776f87b3683",
  "apps/nex-legacy/src/layouts/administration/users/changeRole/autocomplateRole.js": "056ef750c71d47620757b7ed39dc4b256bf7f0d60eaf34fe7854aef9b724f3c4",
  "apps/nex-legacy/src/layouts/administration/users/changeRole/fetch/actions/changeRoleAPI.js": "ffa990213f7486083e330a8a58fda4ad6812c961a0bd2a8cef18fd450876ce4d",
  "apps/nex-legacy/src/layouts/administration/users/changeRole/index.js": "263355a85cdfe90c08eb098423c1e5cceb467168cb1ac871a66491efe39740a3",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/index.js": "c54296b1932f694403234ca3d29b229ea35ce6ca189214b172100943854fc329",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/tabs/TabVI.js": "e841bc03776a38398e0be0514a32c5a5251f1d5665840515837c9517fbb31503",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/tabs/mainTab.js": "7ddeeebae853f4f3a5bac85fd050d4c8090dac250a657ec323974d947871aab3",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/tabs/tabPanel.js": "8ff3d8021be68d3830f55861c6822e602adab7541cdb02c8889f3b7842b6a8ab",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/tabs/virtualizedTable.js": "0e6e57170386883497bc61154cfc059bccf7ea3fcf2a44e13bcfd07baf4a6376",
  "apps/nex-legacy/src/layouts/administration/users/checkOperator/userLastAction.js": "766d84d94b30619d34ec8ce0b2ca4700eee229ab6663f23f3e5e134b321353f5",
  "apps/nex-legacy/src/layouts/administration/users/createAccount/index.js": "f005f932f31002a5420eb3b0d2cd746da2d76bef8956749f943dd9d855c4eb9e",
  "apps/nex-legacy/src/layouts/administration/users/extraPanel/permissions.tsx": "851a9bc01fde459ec8a1fc481687a016b611a56da89a9d1d31fc93ce1dda46a1",
  "apps/nex-legacy/src/layouts/administration/users/fetch/CheckOperator.ts": "407af32aff3569aae48ce7b12cc964a1122feb1fafc171febd8f7f76034ff83c",
  "apps/nex-legacy/src/layouts/administration/users/fetch/FindUsers.ts": "3c45901ce43b98807d9d9e4e581e20ebad741da030c79785a3fa25eae8c3eeed",
  "apps/nex-legacy/src/layouts/administration/users/fetch/actions/banAPI.js": "d966c51c83c52c5ca72dfe9da972829fca679ecbe98660f3684712fc2eb4dfc9",
  "apps/nex-legacy/src/layouts/administration/users/fetch/actions/createAccountAPI.js": "cf33a6d6ab0d6a06ae1aa1fcd5ed5a683e3bb5fd041e3444821ed6d90b6b0a2e",
  "apps/nex-legacy/src/layouts/administration/users/fetch/actions/permissions.ts": "db70bbd970081b24dd6e9b6f754979573143d6d636f74b0e2035014c7f649157",
  "apps/nex-legacy/src/layouts/administration/users/filter/FetchData/sendFilters.js": "baf247f0f20d75cd9b5a1e16f25184150702d46fa62427e1420f6ee05228be90",
  "apps/nex-legacy/src/layouts/administration/users/filter/FiltersVI.js": "9b21fd88dd65448ffc51af1afe3602b34cc6273a78f08239684632d4a91977b3",
  "apps/nex-legacy/src/layouts/administration/users/filter/SkeletonSearch.tsx": "f3e491244f9c16478dad333057cd86cddfe9eac428608c9c7c6c60f99cb08d99",
  "apps/nex-legacy/src/layouts/administration/users/filter/hintBlock.tsx": "f698e191d36b018a63fc9e6155d276e2a242e669141193ae8742d60e06b29534",
  "apps/nex-legacy/src/layouts/administration/users/filter/index.js": "d675e64057004c9383166a504a64ffbce9d5f956214b7c271609cfd69b9ec4c1",
  "apps/nex-legacy/src/layouts/administration/users/filter/search.tsx": "0014775b1508cdab688544569f08f2446f09dbb0859e53557ac3ca665fb076d4",
  "apps/nex-legacy/src/layouts/administration/users/filter/sklLoadHintItem.js": "010cf5c3c4ccac828d86391193e9042417fafa89517cc22c86ba6cdfd6ddada7",
  "apps/nex-legacy/src/layouts/administration/users/itemBoxStyled.js": "e5f5be5c3703c833a5aba2943451078e12180ef0ce1aa2550db557048ee7f219"
};
const registry = "apps/nex-legacy/src/runtime/navigation/legacyRouteRegistry.ts";
const registryHash = "ed2d77735670702d4a7093f2fef447b91d6dc4fc9928aa6b6cc4074d95296b78";

function reverse(f,s){s=s.replace(/\r\n/g,'\n');const c=contracts[f];assert.ok(c,f);for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved presentation delta drift`);s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}assert.equal(hash(s),c.beforeSha256,`${f}: historical fingerprint`);return s;}
function parse(f,s){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,/\.[jt]sx?$/.test(f)&&(/\.jsx?$|\.tsx$/.test(f))?ts.ScriptKind.TSX:ts.ScriptKind.TS);assert.equal(ast.parseDiagnostics.length,0,f);return ast;}
function calls(a){let n=0;function visit(x){if(ts.isCallExpression(x)&&ts.isIdentifier(x.expression)&&x.expression.text==='MainTheme')n++;ts.forEachChild(x,visit);}visit(a);return n;}
function refs(a){const refs=[];function visit(n){if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))refs.push(n.moduleSpecifier.text);if(ts.isCallExpression(n)&&((ts.isIdentifier(n.expression)&&n.expression.text==='require')||n.expression.kind===ts.SyntaxKind.ImportKeyword)&&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0]))refs.push(n.arguments[0].text);ts.forEachChild(n,visit);}visit(a);return refs;}
const file=suffix=>{const a=Object.keys(contracts).filter(f=>f.endsWith(suffix));assert.equal(a.length,1,suffix);return a[0];};
test('all 33 calls in 17 retained sources are removed, with exact reversible preimages and no new module wiring',()=>{
 let count=0,consumers=0;
 for(const f of Object.keys(contracts)){
  const current=require('./functional-motion-contract.cjs').undoFunctionalMotion(f,readHistorical(f));
  // P05 adds a single geometry export; retain the exact historical MainTheme delta.
  const suffix='export * from "./fdEvolutionTokens";\n';
  if(f==='packages/theme-system/src/index.ts')assert.ok(current.endsWith(suffix),f);
  const s=f==='packages/theme-system/src/index.ts'?current.slice(0,-suffix.length):current;
  const before=reverse(f,s),a=parse(f,s),b=parse(f,before),n=calls(b);
  count+=n;if(n)consumers++;assert.equal(calls(a),0,f);assert.equal(reverse(f,s.replace(/\n/g,'\r\n')),before,f);
  assert.deepEqual(refs(a),refs(b).filter(x=>!/(?:settingsTheme|legacyConsumerPalette)$/.test(x)),f);
  assert.doesNotMatch(s,/\b(?:MainTheme|settingsTheme|getLegacyConsumerPalette|legacyConsumerPalette)\b/,f);
  // Class values are not part of this removal; Tailwind geometry and class order stay exact.
  const classes=a=>{const out=[];function v(n){if(ts.isJsxAttribute(n)&&n.name.getText(a)==='className')out.push(n.initializer?.getText(a));ts.forEachChild(n,v);}v(a);return out;};
  assert.deepEqual(classes(a),classes(b),f);
 }
 assert.equal(count,33);assert.equal(consumers,17);assert.equal(Object.keys(removed).length,2);
 for(const f of Object.keys(removed))assert.equal(fs.existsSync(path.join(root,f)),false,f);
});
test('all 49 retirement candidates retained, untouched registry and historical fingerprints maintained',()=>{
 assert.equal(Object.keys(retirement).length,49);
 for(const [f,h] of Object.entries(retirement)){const s=readHistorical(f);assert.equal(hash(contracts[f]?reverse(f,s):s),h,f);}
 assert.equal(hash(readHistorical(registry)),registryHash);
});
test('mutation guards reject access, operational data, timer, selection and geometry changes',()=>{
 const mutations=[
 ['administration/users/itemBoxStyled.js','Ban_Callback(index, !banStatus, setBanStatus)','Ban_Callback(index, banStatus, setBanStatus)'],
 ['administration/users/checkOperator/tabs/TabVI.js','onClick={() => setValue(index)}','onClick={() => setValue(0)}'],
 ['administration/users/extraPanel/permissions.tsx','baseData[e.key].Focelda.status','baseData[e.key].IOT.status'],
 ['administration/users/userManagement.js','}, 450);','}, 0);'],
 ['administration/users/userManagement.js','"/access-builder"','"/legacy"'],
 ['fido/management/overview/Overview.js','ChangeFieldValue(userContext, abortController, data[rowSelected], editChanges)','ChangeFieldValue(userContext, abortController, data[0], editChanges)'],
 ['configuratore/obiettiviCommerciali/bar/settings/linea.tsx','setBrandIndexOnInspect(index)','setBrandIndexOnInspect(0)'],
 ['stocks/targetAgents/index.tsx','width: 150','width: 80'],
 ];for(const [suffix,from,to] of mutations){const f=file(suffix),s=readHistorical(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);}
});
test('redirect path and timeout, dormant selection and status contracts remain explicit',()=>{
 const red=readHistorical(file('administration/users/userManagement.js')); assert.match(red,/const ACCESS_BUILDER_ROUTE = "\/access-builder"/);assert.match(red,/window\.location\.assign\(ACCESS_BUILDER_ROUTE\)/);assert.match(red,/}, 450\);/);assert.match(red,/window\.clearTimeout\(timer\)/);assert.doesNotMatch(red,/#ccc|rgba\(/);
 const row=read(file('administration/users/itemBoxStyled.js'));assert.match(row,/defaultChecked=\{banStatus\}/);assert.match(row,/onChange=\{\(\) => Ban_Callback\(index, !banStatus, setBanStatus\)\}/);assert.match(row,/banStatus \? "var\(--nex-color-danger-soft\)"/);
 const hint=read(file('administration/users/filter/hintBlock.tsx'));assert.match(hint,/stato\.codice == 'Online' \? "var\(--nex-color-success-soft\)"/);assert.match(hint,/stato\.codice == 'Online' \? "var\(--nex-color-success\)"/);
 const line=read(file('configuratore/obiettiviCommerciali/bar/settings/linea.tsx'));assert.match(line,/checkActive \? "var\(--nex-color-accent\)"/);assert.match(line,/checkActive \? "var\(--nex-color-accent-hover\)"/);assert.match(line,/onClick=\{\(\) => setBrandIndexOnInspect\(index\)\}/);
 const target=read(file('stocks/targetAgents/extraPanel/viewDetails.tsx'));assert.match(target,/q_\?\.quarter == trimestre \? "var\(--nex-color-accent-soft\)"/);assert.match(target,/Boolean\(CheckAdminDev\)/);
});
function lum(hex){assert.match(hex,/^#[0-9a-f]{6}$/i);const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];}
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`MainTheme removal ${mode}/${accent}: all new tokens resolve and paired presentation contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const x=t['--nex-color-'+k];assert.ok(x,k);return x;};
 for(const c of Object.values(contracts))for(const e of c.edits)for(const m of e.after.matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],m[1]);
 for(const bg of ['surface','surface-subtle','surface-elevated','surface-overlay','bg-app','accent-soft','hover','danger-soft'])for(const fg of ['text-primary','text-secondary'])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const [fg,bg] of [['success','success-soft'],['danger','danger-soft'],['danger-contrast','danger'],['accent-contrast','accent'],['accent-contrast','accent-hover'],['info-contrast','info'],['evolution-contrast','brand-evolution'],['text-muted','surface-overlay']])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 assert.ok(ratio(v('focus-ring'),v('surface'))>=3);assert.ok(ratio(v('border-strong'),v('surface'))>=3);
});
