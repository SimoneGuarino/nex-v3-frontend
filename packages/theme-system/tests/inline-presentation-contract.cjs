// Inline closure: exact approved source deltas, reversed before historical fingerprint checks.
const assert=require('node:assert/strict'), crypto=require('node:crypto');
const contracts={
  "apps/nex-legacy/src/components/FDSearch/hintbox/footer/index.tsx": {
    "beforeSha256": "33030a063f611e7681c45aabf7323ff90c20ba57a2e4925b6c5b3ea275f8647a",
    "edits": [
      {
        "offset": 426,
        "before": "  const iconsColor = \"#ebebeb\";\n",
        "after": "  const iconsColor = \"var(--nex-color-surface-subtle)\";\n"
      },
      {
        "offset": 715,
        "before": "        <KeyboardArrowUpIcon sx={{ backgroundColor: iconsColor, borderRadius: 1 }} />\n        <KeyboardArrowDownIcon sx={{ backgroundColor: iconsColor, borderRadius: 1 }} />\n",
        "after": "        <KeyboardArrowUpIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1 }} />\n        <KeyboardArrowDownIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1 }} />\n"
      },
      {
        "offset": 1161,
        "before": "        <KeyboardReturnIcon sx={{ backgroundColor: iconsColor, borderRadius: 1, padding: 0.2 }} />\n",
        "after": "        <KeyboardReturnIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1, padding: 0.2 }} />\n"
      },
      {
        "offset": 1493,
        "before": "        <CloseIcon sx={{ backgroundColor: iconsColor, borderRadius: 1, padding: 0.2 }} />\n",
        "after": "        <CloseIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1, padding: 0.2 }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/FDSearch/searchHere.tsx": {
    "beforeSha256": "6db862cd7804a3f03df9ab1012c872a7245508de32f07bf366934114575b5c12",
    "edits": [
      {
        "offset": 5872,
        "before": "            <Stack sx={{ width: '100%' }} style={elmSelected === index ? { backgroundColor: '#badfff' } : {}}>\n",
        "after": "            <Stack sx={{ width: '100%' }} style={elmSelected === index ? { backgroundColor: 'var(--nex-color-accent-soft)' } : {}}>\n"
      },
      {
        "offset": 8671,
        "before": "                <SearchOutlinedIcon sx={{ color: '#9f9f9f' }} />\n",
        "after": "                <SearchOutlinedIcon sx={{ color: 'var(--nex-color-text-muted)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/FoceldaLogo/index.js": {
    "beforeSha256": "64f89f7533976508671757139d866a691bd72cdb95d620b923fb3d4a156892b5",
    "edits": [
      {
        "offset": 2048,
        "before": "        backgroundColor: (background || '#ccc'),\n",
        "after": "        backgroundColor: (background || 'var(--nex-color-surface-subtle)'),\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/FoceldaLogo/index.tsx": {
    "beforeSha256": "103917b66d9ea1f49e6d73ccbb65b2df929ae9e4440ee92be76ba562ca45c774",
    "edits": [
      {
        "offset": 2172,
        "before": "        backgroundColor: background || '#ccc',\n",
        "after": "        backgroundColor: background || 'var(--nex-color-surface-subtle)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/NoData/index.tsx": {
    "beforeSha256": "fec06729e8a08b5e66a4d20e8c2d6a18778bf4939cf8fb264c10d87457455073",
    "edits": [
      {
        "offset": 1068,
        "before": "                        color: \"#9c9c9c\",\n",
        "after": "                        color: \"var(--nex-color-text-muted)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/Success/index.tsx": {
    "beforeSha256": "212eb914ea801eaecf04cb0fae6c1a5acea88d74117dd3e078ccfd6632b059f7",
    "edits": [
      {
        "offset": 602,
        "before": "            <Backdrop open={success} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 2 }}>\n",
        "after": "            <Backdrop open={success} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 2 }}>\n"
      },
      {
        "offset": 781,
        "before": "                        backgroundColor: '#fff',\n",
        "after": "                        backgroundColor: 'var(--nex-color-surface)',\n"
      },
      {
        "offset": 1554,
        "before": "                                sx={{ fontSize: '1.5em', color: '#c92020bd', ml: 'auto', textAlign: 'center' }}\n",
        "after": "                                sx={{ fontSize: '1.5em', color: 'var(--nex-color-text-secondary)', ml: 'auto', textAlign: 'center' }}\n"
      },
      {
        "offset": 1994,
        "before": "                                <DoneRoundedIcon sx={{ color: '#7ec143ad', width: '50%', height: '50%' }} />\n",
        "after": "                                <DoneRoundedIcon sx={{ color: 'var(--nex-color-success)', width: '50%', height: '50%' }} />\n"
      },
      {
        "offset": 2414,
        "before": "                                        border: '3px solid #7ec143ad',\n",
        "after": "                                        border: '3px solid var(--nex-color-success)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/userPanel/PerformanceComparison.tsx": {
    "beforeSha256": "a9871f2d4eb1c205fea07d5e84d195b0bb13d52d4ac68908750e9b3fb350976a",
    "edits": [
      {
        "offset": 711,
        "before": "        <div className=\"h-64 min-w-0\"><ResponsiveContainer width=\"100%\" height=\"100%\"><LineChart data={rows}><CartesianGrid strokeDasharray=\"3 3\"/><XAxis dataKey=\"index\" tickFormatter={(v:unknown)=>String(Number(v)+1)}/><YAxis tickFormatter={(v:unknown)=>displayNumber(Number(v),'currency')}/><Tooltip labelFormatter={(v:unknown)=>{const row=rows.find(r=>r.index===Number(v));return row?`Corrente: ${row.currentDate??'—'} · Precedente: ${row.previousDate??'—'}`:String(v);}} formatter={(v:unknown)=>displayNumber(typeof v==='number'?v:null,'currency')}/><Legend/><Line type=\"linear\" dataKey=\"current\" name=\"Periodo corrente\" stroke=\"#0ea5e9\" connectNulls={false} dot={{r:2}} isAnimationActive={false}/><Line type=\"linear\" dataKey=\"previous\" name=\"Periodo precedente\" stroke=\"#a78bfa\" connectNulls={false} dot={{r:2}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>\n",
        "after": "        <div className=\"h-64 min-w-0\"><ResponsiveContainer width=\"100%\" height=\"100%\"><LineChart data={rows}><CartesianGrid strokeDasharray=\"3 3\" stroke=\"var(--nex-color-border)\"/><XAxis tick={{fill:\"var(--nex-color-text-muted)\"}} dataKey=\"index\" tickFormatter={(v:unknown)=>String(Number(v)+1)}/><YAxis tick={{fill:\"var(--nex-color-text-muted)\"}} tickFormatter={(v:unknown)=>displayNumber(Number(v),'currency')}/><Tooltip contentStyle={{backgroundColor:\"var(--nex-color-surface-overlay)\",borderColor:\"var(--nex-color-border)\",color:\"var(--nex-color-text-primary)\"}} labelFormatter={(v:unknown)=>{const row=rows.find(r=>r.index===Number(v));return row?`Corrente: ${row.currentDate??'—'} · Precedente: ${row.previousDate??'—'}`:String(v);}} formatter={(v:unknown)=>displayNumber(typeof v==='number'?v:null,'currency')}/><Legend/><Line type=\"linear\" dataKey=\"current\" name=\"Periodo corrente\" stroke=\"var(--nex-color-info)\" connectNulls={false} dot={{r:2}} isAnimationActive={false}/><Line type=\"linear\" dataKey=\"previous\" name=\"Periodo precedente\" stroke=\"var(--nex-color-text-secondary)\" connectNulls={false} dot={{r:2}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/Virtualized/grid/tag/index.tsx": {
    "beforeSha256": "016ccacf6763438a75ec4e6219e68f2651732f9178f025a6b9beb55bc2d9ba81",
    "edits": [
      {
        "offset": 1266,
        "before": "    const style: React.CSSProperties = { color: '#000' };\n",
        "after": "    const style: React.CSSProperties = { color: 'var(--nex-color-accent-ink)' };\n"
      },
      {
        "offset": 1775,
        "before": "                        sx={{ backgroundColor: '#ffc107', borderRadius: 2, padding: '0 10px', height: 'fit-content' }}\n",
        "after": "                        sx={{ backgroundColor: 'var(--nex-color-accent-soft)', borderRadius: 2, padding: '0 10px', height: 'fit-content' }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/emojiError.js": {
    "beforeSha256": "62d38dd14a451373861ef2424f0f3d2213be4b887e93f0cd7e4ae7b19998c28c",
    "edits": [
      {
        "offset": 188,
        "before": "            <MDTypography component=\"div\" style={{color:\"#dadce0\", textAlign:\"center\", marginTop:\"0.3em\", font:\"200px/1.25 Google Sans,Helvetica Neue,sans-serif\"}}>{\"(o^^)o\"}</MDTypography>\n            <MDTypography component=\"div\" style={{color:\"#dadce0\", textAlign:\"center\", marginTop:\"2em\", fontSize: \"0.86em\", font:\"Google Sans,Helvetica Neue,sans-serif\"}}>Ops!, Sembra che ci sia stato un problema di connessione al Server, Riprova piu tardi</MDTypography>\n",
        "after": "            <MDTypography component=\"div\" style={{color:\"var(--nex-color-text-muted)\", textAlign:\"center\", marginTop:\"0.3em\", font:\"200px/1.25 Google Sans,Helvetica Neue,sans-serif\"}}>{\"(o^^)o\"}</MDTypography>\n            <MDTypography component=\"div\" style={{color:\"var(--nex-color-text-muted)\", textAlign:\"center\", marginTop:\"2em\", fontSize: \"0.86em\", font:\"Google Sans,Helvetica Neue,sans-serif\"}}>Ops!, Sembra che ci sia stato un problema di connessione al Server, Riprova piu tardi</MDTypography>\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Allert/index.tsx": {
    "beforeSha256": "0c4e7e0fd49c08653df6bf7f6a8d74f6da6aad5b4dd1ec8af3b8a9cde1e59233",
    "edits": [
      {
        "offset": 1077,
        "before": "            sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}\n",
        "after": "            sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}\n"
      },
      {
        "offset": 1469,
        "before": "                    <IconButton onClick={() => props.close(false)} aria-label=\"sendPost\" style={{ marginLeft: \"auto\", borderRadius: \"10px\", color: \"#7f55da\" }}>\n",
        "after": "                    <IconButton onClick={() => props.close(false)} aria-label=\"sendPost\" style={{ marginLeft: \"auto\", borderRadius: \"10px\", color: \"var(--nex-color-text-secondary)\" }}>\n"
      },
      {
        "offset": 2690,
        "before": "                                style={{ minWidth: \"2em\", margin: \"2px\", marginLeft: \"9px\", borderRadius: \"10px\", backgroundColor: \"#7f55da\", color: \"#fff\" }}\n",
        "after": "                                style={{ minWidth: \"2em\", margin: \"2px\", marginLeft: \"9px\", borderRadius: \"10px\", backgroundColor: \"var(--nex-color-accent)\", color: \"var(--nex-color-accent-contrast)\" }}\n"
      },
      {
        "offset": 3207,
        "before": "                            style={{ minWidth: \"2em\", margin: \"2px\", marginLeft: \"9px\", borderRadius: \"10px\", backgroundColor: \"#7f55da\", color: \"#fff\" }}\n",
        "after": "                            style={{ minWidth: \"2em\", margin: \"2px\", marginLeft: \"9px\", borderRadius: \"10px\", backgroundColor: \"var(--nex-color-accent)\", color: \"var(--nex-color-accent-contrast)\" }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Charts/ProgressCharts/index.tsx": {
    "beforeSha256": "5471221467933eea366ef9f37c1c2b2845b75299335003518c7eff94a3da16e0",
    "edits": [
      {
        "offset": 1084,
        "before": "            background: `conic-gradient(#5bbcb9 calc(${safePercent} * 1%), #ceedec 0%)`,\n",
        "after": "            background: `conic-gradient(var(--nex-color-core-ink) calc(${safePercent} * 1%), var(--nex-color-core-soft) 0%)`,\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/LayoutContainers/PageLayout/index.tsx": {
    "beforeSha256": "43713e21939c976a6e899d50643955c8ccb8a510516a271dfe5e3850b2400699",
    "edits": [
      {
        "offset": 815,
        "before": "      sx={{ overflowX: \"hidden\", backgroundColor: \"#f0f2f5\", position: \"relative\" }}\n",
        "after": "      sx={{ overflowX: \"hidden\", backgroundColor: \"var(--nex-color-bg-app)\", position: \"relative\" }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Virtualized/index.tsx": {
    "beforeSha256": "0282a6491017724a9ce7b89d9be2c6cdd69d5a82a5e6c8e6387ad0f40bc5a09f",
    "edits": [
      {
        "offset": 4214,
        "before": "                    color: \"#3d3c5d\",\n",
        "after": "                    color: \"var(--nex-color-text-secondary)\",\n"
      },
      {
        "offset": 4559,
        "before": "                    color: \"#3d3c5d\",\n",
        "after": "                    color: \"var(--nex-color-text-secondary)\",\n"
      },
      {
        "offset": 6032,
        "before": "              sx={{ color: \"#7239c9b5\" }}\n",
        "after": "              sx={{ color: \"var(--nex-color-accent-ink)\" }}\n"
      },
      {
        "offset": 6322,
        "before": "              sx={{ color: \"#cd5757\" }}\n",
        "after": "              sx={{ color: \"var(--nex-color-danger)\" }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/SuppliersSection.tsx": {
    "beforeSha256": "8648830f57cdc8dba960401e714cbf9ebe1cca92661ff8595cee6463fca911c2",
    "edits": [
      {
        "offset": 37983,
        "before": "                                                stroke=\"#e5e7eb\"\n",
        "after": "                                                stroke=\"var(--nex-color-border)\"\n"
      },
      {
        "offset": 38361,
        "before": "                                                tick={{ fontSize: 10, fill: \"#6b7280\" }}\n",
        "after": "                                                tick={{ fontSize: 10, fill: \"var(--nex-color-text-muted)\" }}\n"
      },
      {
        "offset": 38535,
        "before": "                                                axisLine={{ stroke: \"#e5e7eb\" }}\n",
        "after": "                                                axisLine={{ stroke: \"var(--nex-color-border)\" }}\n"
      },
      {
        "offset": 39388,
        "before": "                                                            fill: \"#6b7280\",\n",
        "after": "                                                            fill: \"var(--nex-color-text-muted)\",\n"
      },
      {
        "offset": 39851,
        "before": "                                                        ? { stroke: \"#e5e7eb\" }\n",
        "after": "                                                        ? { stroke: \"var(--nex-color-border)\" }\n"
      },
      {
        "offset": 40851,
        "before": "                                                            fill: \"#6b7280\",\n",
        "after": "                                                            fill: \"var(--nex-color-text-muted)\",\n"
      },
      {
        "offset": 41314,
        "before": "                                                        ? { stroke: \"#e5e7eb\" }\n",
        "after": "                                                        ? { stroke: \"var(--nex-color-border)\" }\n"
      },
      {
        "offset": 43831,
        "before": "                                                stroke=\"#f97316\"\n",
        "after": "                                                stroke=\"var(--nex-color-warning)\"\n"
      },
      {
        "offset": 44835,
        "before": "                                                stroke=\"#22c55e\"\n                                                fill=\"#22c55e33\"\n",
        "after": "                                                stroke=\"var(--nex-color-success)\"\n                                                fill=\"var(--nex-color-success-soft)\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/logs_oc_of/bar/filter.tsx": {
    "beforeSha256": "20d047d078444544318287ab1126081b0ebba41f3faae0f402dd816ac71474e0",
    "edits": [
      {
        "offset": 3424,
        "before": "                sx={{ height: '100%', width: '1px', backgroundColor: '#ccc' }} />\n",
        "after": "                sx={{ height: '100%', width: '1px', backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/administration/logs_oc_of/index.tsx": {
    "beforeSha256": "7bb20c0bf0617e0dc8a7da713b2fc8f5f299089fe1d9ad895a75b5800fd284a6",
    "edits": [
      {
        "offset": 5590,
        "before": "                    bg: '#ffdbdb',\n",
        "after": "                    bg: 'var(--nex-color-danger-soft)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/buyerAssistant/components/TablePanel.tsx": {
    "beforeSha256": "e2ad240967ffbc9e3665c1e37b14741d2080f271dbb05e684ef4f8a9bcbcd40a",
    "edits": [
      {
        "offset": 3533,
        "before": "                    border: color === \"#ffffff\" ? \"1px solid #bdbdbd\" : undefined,\n",
        "after": "                    border: color === \"#ffffff\" ? \"1px solid var(--nex-color-border-strong)\" : undefined,\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/components/ExportConfrontatore/ExportConfrontatoreRoot.tsx": {
    "beforeSha256": "68d5bda25133c7c899d4e24baf6944eb8db4c01e89e239d0e9f8029474e98e01",
    "edits": [
      {
        "offset": 675,
        "before": "        const bg = darkMode ? \"#1c1c1c\" : \"#fff\";\n",
        "after": "        const bg = \"var(--nex-color-surface-overlay)\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/components/ExportFortnitori/ExportFornitoriRoot.tsx": {
    "beforeSha256": "0c18caa7ecb6f9f44b3f6564942c4b83e558bd7263a1d299bcbdbce497f6c86e",
    "edits": [
      {
        "offset": 649,
        "before": "        const bg = darkMode ? \"#1c1c1c\" : \"#fff\";\n",
        "after": "        const bg = \"var(--nex-color-surface-overlay)\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/components/ExportFortnitori/index.tsx": {
    "beforeSha256": "bba022571c63933c887476db342ace1ca807404d0bc6814d29f60461d014084f",
    "edits": [
      {
        "offset": 1308,
        "before": "                color: darkMode ? \"#fff\" : \"#555\",\n",
        "after": "                color: \"var(--nex-color-text-secondary)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/filter/Search/hintbox/footer/index.tsx": {
    "beforeSha256": "18d4a312c51afa3aa83930802416576099510b350906dee544a30ec2f7cebffd",
    "edits": [
      {
        "offset": 685,
        "before": "export function Footer({ iconsColor = \"#ebebeb\" }: FooterProps) {\n",
        "after": "export function Footer({ iconsColor = \"var(--nex-color-surface-subtle)\" }: FooterProps) {\n"
      },
      {
        "offset": 1053,
        "before": "                <KeyboardArrowUpIcon sx={{ backgroundColor: iconsColor, borderRadius: 1 }} />\n                <KeyboardArrowDownIcon sx={{ backgroundColor: iconsColor, borderRadius: 1 }} />\n",
        "after": "                <KeyboardArrowUpIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1 }} />\n                <KeyboardArrowDownIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1 }} />\n"
      },
      {
        "offset": 1553,
        "before": "                <KeyboardReturnIcon sx={{ backgroundColor: iconsColor, borderRadius: 1, padding: 0.2 }} />\n",
        "after": "                <KeyboardReturnIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1, padding: 0.2 }} />\n"
      },
      {
        "offset": 1931,
        "before": "                <CloseIcon sx={{ backgroundColor: iconsColor, borderRadius: 1, padding: 0.2 }} />\n",
        "after": "                <CloseIcon sx={{ backgroundColor: iconsColor, color: \"var(--nex-color-text-secondary)\", borderRadius: 1, padding: 0.2 }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/fetchData/distList.ts": {
    "beforeSha256": "a0d5fc35b39102419d819d7def1831afb32b4bee6c01788900d6e544187facef",
    "edits": [
      {
        "offset": 4769,
        "before": "                        { key: 'Promo', type: 'promo', condition: [null, false, undefined], sx: { fontWeight: '600', fontSize: '11px !important', color: '#e1a12c' } },\n",
        "after": "                        { key: 'Promo', type: 'promo', condition: [null, false, undefined], sx: { fontWeight: '600', fontSize: '11px !important', color: 'var(--nex-color-chart-economic)' } },\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/editPanel.tsx": {
    "beforeSha256": "1f3e399f06f752b854dc36aee5de732cafa08b07e62192f341748112fdf31b0b",
    "edits": [
      {
        "offset": 3036,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#000', width: '1px', height: '100%' }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', width: '1px', height: '100%' }} />\n"
      },
      {
        "offset": 5371,
        "before": "    return <Backdrop open={statusMode} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "    return <Backdrop open={statusMode} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 6514,
        "before": "                <Divider sx={{ backgroundColor: '#000', width: '100%', height: '1px' }} />\n",
        "after": "                <Divider sx={{ backgroundColor: 'var(--nex-color-border)', width: '100%', height: '1px' }} />\n"
      },
      {
        "offset": 7170,
        "before": "                <MDButton variant='contained' color={`${darkMode ? 'primary' : 'secondary'}`} sx={{ color: '#fff', mt: 'auto' }}\n",
        "after": "                <MDButton variant='contained' color='primary' sx={{ color: 'var(--nex-color-accent-contrast)', mt: 'auto' }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/extraPanel/filtersBar.tsx": {
    "beforeSha256": "5f8940819ff1d77380f59fc582379f969d2e9fd25a8ce06b1d91847cc92104c6",
    "edits": [
      {
        "offset": 12461,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#7c7c7c', margin: 0, mr: 3 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', margin: 0, mr: 3 }} />\n"
      },
      {
        "offset": 12989,
        "before": "                <Divider orientation='vertical' sx={{ backgroundColor: '#7c7c7c' }} />\n",
        "after": "                <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/configuratore/obiettiviStocks/index.tsx": {
    "beforeSha256": "4723ab340b7e201970874f5bccc93f83398187c4b59010311571e9d5b34baf45",
    "edits": [
      {
        "offset": 1712,
        "before": "                backgroundColor: '#e9e9e9', fontSize: '0.7rem',\n",
        "after": "                backgroundColor: 'var(--nex-color-surface-subtle)', fontSize: '0.7rem',\n"
      },
      {
        "offset": 1971,
        "before": "            backgroundColor: '#e9e9e9', fontSize: '0.7rem',\n",
        "after": "            backgroundColor: 'var(--nex-color-surface-subtle)', fontSize: '0.7rem',\n"
      },
      {
        "offset": 7520,
        "before": "                    funcAction: EditConditionsOfItems, onHoverColor: '#efb530a3'\n",
        "after": "                    funcAction: EditConditionsOfItems, onHoverColor: 'var(--nex-color-accent-soft)'\n"
      },
      {
        "offset": 7766,
        "before": "                    funcAction: DeleteItem, onHoverColor: '#ff8080'\n",
        "after": "                    funcAction: DeleteItem, onHoverColor: 'var(--nex-color-danger-soft)'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/filters/admin/index.js": {
    "beforeSha256": "d75f9cb6da2e590fcf3a697324e38012317a3933d755900e03822358daa37bb0",
    "edits": [
      {
        "offset": 1486,
        "before": "                <Divider style={{ background: '#ccc', width: '100%' }} />\n",
        "after": "                <Divider style={{ background: 'var(--nex-color-border)', width: '100%' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/filters/index.js": {
    "beforeSha256": "f295dfe105789f3d980959dc24390f3a8a4f19ed702470e3365763ecbaf869ef",
    "edits": [
      {
        "offset": 3474,
        "before": "                    component = <Stack key={index} width='100%' color='#979797' gap={0.5}>\n",
        "after": "                    component = <Stack key={index} width='100%' color='var(--nex-color-text-muted)' gap={0.5}>\n"
      },
      {
        "offset": 5142,
        "before": "            <Divider sx={{backgroundColor: '#ccc', width: '100%'}}/>\n",
        "after": "            <Divider sx={{backgroundColor: 'var(--nex-color-border)', width: '100%'}}/>\n"
      },
      {
        "offset": 5604,
        "before": "            sx={{marginTop: 'auto', marginLeft: 'auto', color: '#fff', marginBottom: 2}}  variant=\"contained\">\n",
        "after": "            sx={{marginTop: 'auto', marginLeft: 'auto', color: 'var(--nex-color-accent-contrast)', marginBottom: 2}}  variant=\"contained\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/index.js": {
    "beforeSha256": "6faf6492ef01f56588abe60f997089a41da63ddb77427e0931bce15517a8b1f8",
    "edits": [
      {
        "offset": 6281,
        "before": "                                            sx={{ borderRadius: 3, width: '100%', bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n",
        "after": "                                            sx={{ borderRadius: 3, width: '100%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n"
      },
      {
        "offset": 6493,
        "before": "                                            sx={{ borderRadius: 3, width: '100%', bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n",
        "after": "                                            sx={{ borderRadius: 3, width: '100%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n"
      },
      {
        "offset": 6948,
        "before": "                                                sx={{ borderRadius: 3, width: '49.1%', bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n",
        "after": "                                                sx={{ borderRadius: 3, width: '49.1%', bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/settingsTable/index.js": {
    "beforeSha256": "7832de46f9e60ef4b26877672cce7c5b0d8ff45eb4f36aaeedff04cd72589246",
    "edits": [
      {
        "offset": 1323,
        "before": "                    filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',\n",
        "after": "                    filter: 'drop-shadow(0px 2px 8px var(--nex-overlay-backdrop))',\n"
      },
      {
        "offset": 2895,
        "before": "            <Divider sx={{ backgroundColor: '#000' }} />\n",
        "after": "            <Divider sx={{ backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 3631,
        "before": "            <Divider sx={{ backgroundColor: '#000' }} />\n",
        "after": "            <Divider sx={{ backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/BlockView_Card.js": {
    "beforeSha256": "9d97aa12ca30b7bacf9a6d24bb576b50f560bf13103f7c73d1e71459500a1e38",
    "edits": [
      {
        "offset": 3183,
        "before": "            : { backgroundColor: `${darkMode ? '#1c1c1c' : ''}`, \n",
        "after": "            : { backgroundColor: 'var(--nex-color-surface)',\n"
      },
      {
        "offset": 12059,
        "before": "                                sx={{ fontSize: '0.7rem', color: '#d7a01e', fontWeight: 400 }}>\n",
        "after": "                                sx={{ fontSize: '0.7rem', color: 'var(--nex-color-chart-economic)', fontWeight: 400 }}>\n"
      },
      {
        "offset": 12908,
        "before": "                                    fontWeight: 'bold', color: '#d7a01e'\n",
        "after": "                                    fontWeight: 'bold', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 13469,
        "before": "                                        sx={advicedPrice.result ? { color: '#fff', backgroundColor: '#7fc754' } : { color: '#fff', backgroundColor: '#c76f54' }}>\n",
        "after": "                                        sx={advicedPrice.result ? { color: 'var(--nex-color-success-contrast)', backgroundColor: 'var(--nex-color-success)' } : { color: 'var(--nex-color-danger-contrast)', backgroundColor: 'var(--nex-color-danger)' }}>\n"
      },
      {
        "offset": 15037,
        "before": "                                sx={{ fontSize: '0.65rem', color: '#d7a01e' }}>\n",
        "after": "                                sx={{ fontSize: '0.65rem', color: 'var(--nex-color-chart-economic)' }}>\n"
      },
      {
        "offset": 15403,
        "before": "                                    fontWeight: '400', alignSelf: 'flex-start', color: '#d7a01e'\n",
        "after": "                                    fontWeight: '400', alignSelf: 'flex-start', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 16081,
        "before": "                                    fontWeight: '400', alignSelf: 'flex-start', color: '#d7a01e'\n",
        "after": "                                    fontWeight: '400', alignSelf: 'flex-start', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 17229,
        "before": "                            color: \"#dda31e\",\n",
        "after": "                            color: \"var(--nex-color-chart-economic)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/TableView_Card.js": {
    "beforeSha256": "7ba473f9197730ea18c083a233ef8a1c84dfab59937eb1499e83230ea05aadfd",
    "edits": [
      {
        "offset": 3301,
        "before": "            : { backgroundColor: `${darkMode ? '#1c1c1c' : ''}`,\n",
        "after": "            : { backgroundColor: 'var(--nex-color-surface)',\n"
      },
      {
        "offset": 12041,
        "before": "                                        sx={{ fontSize: '0.7rem', color: '#d7a01e', fontWeight: 400 }}>\n",
        "after": "                                        sx={{ fontSize: '0.7rem', color: 'var(--nex-color-chart-economic)', fontWeight: 400 }}>\n"
      },
      {
        "offset": 12946,
        "before": "                                            fontWeight: 'bold', color: '#d7a01e'\n",
        "after": "                                            fontWeight: 'bold', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 13577,
        "before": "                                                sx={advicedPrice.result ? { color: '#fff', backgroundColor: '#7fc754' } : { color: '#fff', backgroundColor: '#c76f54' }}>\n",
        "after": "                                                sx={advicedPrice.result ? { color: 'var(--nex-color-success-contrast)', backgroundColor: 'var(--nex-color-success)' } : { color: 'var(--nex-color-danger-contrast)', backgroundColor: 'var(--nex-color-danger)' }}>\n"
      },
      {
        "offset": 15251,
        "before": "                                        sx={{ fontSize: '0.65rem', color: '#d7a01e' }}>\n",
        "after": "                                        sx={{ fontSize: '0.65rem', color: 'var(--nex-color-chart-economic)' }}>\n"
      },
      {
        "offset": 15657,
        "before": "                                            fontWeight: '400', alignSelf: 'flex-start', color: '#d7a01e'\n",
        "after": "                                            fontWeight: '400', alignSelf: 'flex-start', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 16399,
        "before": "                                            fontWeight: '400', alignSelf: 'flex-start', color: '#d7a01e'\n",
        "after": "                                            fontWeight: '400', alignSelf: 'flex-start', color: 'var(--nex-color-chart-economic)'\n"
      },
      {
        "offset": 18100,
        "before": "                                        color: \"#dda31e\",\n",
        "after": "                                        color: \"var(--nex-color-chart-economic)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/actionsBar/index.js": {
    "beforeSha256": "bd3947d3f0d3d9f6f1ce00bd22bdbfb2018916869781e9b986e5d17f22b34946",
    "edits": [
      {
        "offset": 1720,
        "before": "                elmToReturn = <LoadingButton sx={{ padding: 0, width: 25, height: 25, minWidth: 25, color: '#666b72' }}\n",
        "after": "                elmToReturn = <LoadingButton sx={{ padding: 0, width: 25, height: 25, minWidth: 25, color: 'var(--nex-color-text-secondary)' }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/extraBar/index.tsx": {
    "beforeSha256": "80e16ec6d26e1537f6087b55c9609c1776d4044688ba7bfb37b456ac4c2fe0c2",
    "edits": [
      {
        "offset": 2136,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#ccc', height: 25 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />\n"
      },
      {
        "offset": 2294,
        "before": "                    <IconButton sx={{ backgroundColor: `${sortFiltersIndex == 1 ? \"#0080001c\"\n                        : sortFiltersIndex == 2 && \"#ff00001c\"\n",
        "after": "                    <IconButton sx={{ backgroundColor: `${sortFiltersIndex == 1 ? \"var(--nex-color-success-soft)\"\n                        : sortFiltersIndex == 2 && \"var(--nex-color-danger-soft)\"\n"
      },
      {
        "offset": 2825,
        "before": "                    <IconButton sx={{ backgroundColor: `${promoFilterIndex == 1 ? \"#0080001c\"\n                        : promoFilterIndex == 2 && \"#ff00001c\"\n",
        "after": "                    <IconButton sx={{ backgroundColor: `${promoFilterIndex == 1 ? \"var(--nex-color-success-soft)\"\n                        : promoFilterIndex == 2 && \"var(--nex-color-danger-soft)\"\n"
      },
      {
        "offset": 3545,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#ccc', height: 25 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />\n"
      },
      {
        "offset": 3764,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#ccc', height: 25 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 25 }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/extraPanel/contributionP.tsx": {
    "beforeSha256": "eb59e610a2b78e2dd7cef5c358705f2d682e48a82ce44565877be961924befdb",
    "edits": [
      {
        "offset": 1209,
        "before": "        <Typography variant='subtitle2' color='#000' style={{ textAlign: 'center' }}>{text}</Typography>\n",
        "after": "        <Typography variant='subtitle2' color='var(--nex-color-text-primary)' style={{ textAlign: 'center' }}>{text}</Typography>\n"
      },
      {
        "offset": 1554,
        "before": "    const iconColor: string = '#3787a7';\n",
        "after": "    const iconColor: string = 'var(--nex-color-info)';\n"
      },
      {
        "offset": 1802,
        "before": "                    <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                    <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 2233,
        "before": "                sx={{ marginLeft: 'auto', background: '#9bbfd5', height: 'fit-content' }}>\n                {icon_delete({ color: '#efefef' })}\n",
        "after": "                sx={{ marginLeft: 'auto', background: 'var(--nex-color-danger-soft)', height: 'fit-content' }}>\n                {icon_delete({ color: 'var(--nex-color-danger)' })}\n"
      },
      {
        "offset": 2606,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 3359,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 3668,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 4030,
        "before": "        background: 'linear-gradient(161deg, #8dc6c9e8, #1e8ed9)',\n        display: 'flex', padding: 3, color: '#fff', gap: 1\n",
        "after": "        background: 'linear-gradient(161deg, var(--nex-color-info-soft), var(--nex-color-surface))',\n        display: 'flex', padding: 3, color: 'var(--nex-color-text-primary)', gap: 1\n"
      },
      {
        "offset": 4242,
        "before": "        <Divider sx={{ margin: 0, backgroundColor: '#057534' }} />\n",
        "after": "        <Divider sx={{ margin: 0, backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 4342,
        "before": "        <Divider sx={{ margin: 0, backgroundColor: '#057534' }} />\n",
        "after": "        <Divider sx={{ margin: 0, backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 4768,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 5146,
        "before": "                    sx={{ mr: 'auto', mt: 1, background: '#767676', height: 'fit-content' }}>\n                    {icon_delete({ color: '#efefef' })}\n",
        "after": "                    sx={{ mr: 'auto', mt: 1, background: 'var(--nex-color-danger-soft)', height: 'fit-content' }}>\n                    {icon_delete({ color: 'var(--nex-color-danger)' })}\n"
      },
      {
        "offset": 5436,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 5776,
        "before": "                <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "                <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 6130,
        "before": "            <Typography variant='subtitle2' color='#e5e5e5'>\n",
        "after": "            <Typography variant='subtitle2' color='var(--nex-color-text-secondary)'>\n"
      },
      {
        "offset": 6718,
        "before": "        minHeight: 100, background: 'linear-gradient(161deg, #646464e8, #3c3c3c)',\n        display: 'flex', padding: 3, color: '#fff', gap: 1, flexDirection: 'row'\n",
        "after": "        minHeight: 100, background: 'linear-gradient(161deg, var(--nex-color-surface-subtle), var(--nex-color-surface))',\n        display: 'flex', padding: 3, color: 'var(--nex-color-text-primary)', gap: 1, flexDirection: 'row'\n"
      },
      {
        "offset": 9203,
        "before": "            <IconButton sx={{ backgroundColor: '#ededed' }}\n",
        "after": "            <IconButton sx={{ backgroundColor: 'var(--nex-color-hover)' }}\n"
      },
      {
        "offset": 13889,
        "before": "    return <Backdrop open={status} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "    return <Backdrop open={status} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 14163,
        "before": "            backgroundColor: '#fff', position: 'inherit', right: 0, top: 0\n",
        "after": "            backgroundColor: 'var(--nex-color-surface-overlay)', position: 'inherit', right: 0, top: 0\n"
      },
      {
        "offset": 14411,
        "before": "                    {icon_saveMoney({ color: '#000', width: 30, height: 30 })}\n                    {icon_exchangeMoney({ color: '#000', width: 25, height: 25 })}\n",
        "after": "                    {icon_saveMoney({ color: 'var(--nex-color-text-primary)', width: 30, height: 30 })}\n                    {icon_exchangeMoney({ color: 'var(--nex-color-text-primary)', width: 25, height: 25 })}\n"
      },
      {
        "offset": 14649,
        "before": "                <Typography color='#000' sx={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Aggiungi Contribuzione</Typography>\n",
        "after": "                <Typography color='var(--nex-color-text-primary)' sx={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Aggiungi Contribuzione</Typography>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/extraPanel/dwdBOIMP.tsx": {
    "beforeSha256": "28a1d614bcc4727ca7cd2d4b7dca24b81df0258d999c4264d677a74bdbe235f5",
    "edits": [
      {
        "offset": 1850,
        "before": "        <Backdrop open={BOIMPPanelVisibility} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "        <Backdrop open={BOIMPPanelVisibility} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 2961,
        "before": "                <Divider sx={{ width: '100%', backgroundColor: '#ccc' }} />\n",
        "after": "                <Divider sx={{ width: '100%', backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/extraPanel/warehousesPanel.tsx": {
    "beforeSha256": "8083da7a1fde8b911a6c9ddba6be68b2f79124bbab16506dc82920abb3131f91",
    "edits": [
      {
        "offset": 956,
        "before": "    return <MDTypography sx={{ borderRadius: 4, backgroundColor: '#e9e9e9', p: '0 10px', fontSize: '0.75rem' }}>\n",
        "after": "    return <MDTypography sx={{ borderRadius: 4, backgroundColor: 'var(--nex-color-surface-subtle)', p: '0 10px', fontSize: '0.75rem' }}>\n"
      },
      {
        "offset": 1822,
        "before": "    return <Backdrop open={status} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "    return <Backdrop open={status} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 2718,
        "before": "                    <Divider orientation='vertical' sx={{ height: 40, backgroundColor: '#000' }} />\n",
        "after": "                    <Divider orientation='vertical' sx={{ height: 40, backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 3641,
        "before": "                    input={<OutlinedInput sx={{ height: 40, backgroundColor: '#fff' }} label=\"Lista\" />}\n",
        "after": "                    input={<OutlinedInput sx={{ height: 40, backgroundColor: 'var(--nex-color-surface)' }} label=\"Lista\" />}\n"
      },
      {
        "offset": 4234,
        "before": "                icon={icon_info({ color: '#327df7' })} close={false} />\n",
        "after": "                icon={icon_info({ color: 'var(--nex-color-info)' })} close={false} />\n"
      },
      {
        "offset": 4321,
        "before": "            <Divider sx={{ width: '100%', backgroundColor: '#000' }} />\n",
        "after": "            <Divider sx={{ width: '100%', backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 5148,
        "before": "                    <MDTypography sx={{ fontSize: '0.94rem', color: '#ccc', alignSelf: 'center', fontWeight: 'bold' }}>Nessun Magazzino trovato.</MDTypography>\n",
        "after": "                    <MDTypography sx={{ fontSize: '0.94rem', color: 'var(--nex-color-text-muted)', alignSelf: 'center', fontWeight: 'bold' }}>Nessun Magazzino trovato.</MDTypography>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/contribuzione/table/paramBar/index.js": {
    "beforeSha256": "982c6343c72abd7cddf4fc839b5c5d99e9b85b36c5c524d8fce4cb3e8b736712",
    "edits": [
      {
        "offset": 3868,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#ccc', height: 50 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 50 }} />\n"
      },
      {
        "offset": 4949,
        "before": "                    startAdornment: <Stack direction='row' sx={{ borderRight: '1px solid #ccc' }}>\n",
        "after": "                    startAdornment: <Stack direction='row' sx={{ borderRight: '1px solid var(--nex-color-border)' }}>\n"
      },
      {
        "offset": 6346,
        "before": "            <Divider orientation='vertical' sx={{ backgroundColor: '#ccc', height: 50 }} />\n",
        "after": "            <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 50 }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/drive/brandsDrive/VirtuosoGridVI.js": {
    "beforeSha256": "1bdb0d3074b4411abea2a5fea9b0beb4a79a3016c513a5c58f2c9836188817bf",
    "edits": [
      {
        "offset": 5565,
        "before": "                                        <Skeleton sx={{ width: '100%', height: 85, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} />\n",
        "after": "                                        <Skeleton sx={{ width: '100%', height: 85, bgcolor: 'var(--nex-color-disabled-bg)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/filters/index.js": {
    "beforeSha256": "cc61f8dbb754b9bb8b2b208c36da323287a01f82d3c2323991eeba5e57acaa66",
    "edits": [
      {
        "offset": 8706,
        "before": "                    <LoadingButton sx={{ padding: 0, width: 30, height: 30, minWidth: 30, color: '#666b72' }}\n",
        "after": "                    <LoadingButton sx={{ padding: 0, width: 30, height: 30, minWidth: 30, color: 'var(--nex-color-text-secondary)' }}\n"
      },
      {
        "offset": 10124,
        "before": "                                {icon_travelExplore({ color: '#9f9f9f', width: 30, height: 30 })}\n",
        "after": "                                {icon_travelExplore({ color: 'var(--nex-color-text-muted)', width: 30, height: 30 })}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/index.js": {
    "beforeSha256": "42a22fe399a99ea47be9639b315e64d0b9108dbb20d44d0984ab98b101334b24",
    "edits": [
      {
        "offset": 10012,
        "before": "                                            {BoxElement.divider && ((BoxElement?.part?.length - 1) != i && <Divider orientation={BoxElement.directionPart && \"vertical\"} sx={{ backgroundColor: '#ccc' }} style={BoxElement.directionPart ? { height: '100%' } : { width: '100%', height: 1 }} />)}\n",
        "after": "                                            {BoxElement.divider && ((BoxElement?.part?.length - 1) != i && <Divider orientation={BoxElement.directionPart && \"vertical\"} sx={{ backgroundColor: 'var(--nex-color-border)' }} style={BoxElement.directionPart ? { height: '100%' } : { width: '100%', height: 1 }} />)}\n"
      },
      {
        "offset": 11387,
        "before": "                                                {BoxElement.divider && ((BoxElement?.part?.length - 1) != i && <Divider orientation={BoxElement.directionPart && \"vertical\"} sx={{ backgroundColor: '#ccc' }} style={BoxElement.directionPart ? { height: '100%' } : { width: '100%', height: 1 }} />)}\n",
        "after": "                                                {BoxElement.divider && ((BoxElement?.part?.length - 1) != i && <Divider orientation={BoxElement.directionPart && \"vertical\"} sx={{ backgroundColor: 'var(--nex-color-border)' }} style={BoxElement.directionPart ? { height: '100%' } : { width: '100%', height: 1 }} />)}\n"
      },
      {
        "offset": 15913,
        "before": "                        <MDTypography component=\"h3\" style={{ color: '#363636', fontWeight: 300, fontSize: '0.67em' }}>\n",
        "after": "                        <MDTypography component=\"h3\" style={{ color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.67em' }}>\n"
      },
      {
        "offset": 22358,
        "before": "                        style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                        style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 22643,
        "before": "                        style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                        style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 22979,
        "before": "                    <MDTypography component=\"h3\" sx={e.labelsx ? e.labelsx : e.keysx} style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                    <MDTypography component=\"h3\" sx={e.labelsx ? e.labelsx : e.keysx} style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 23801,
        "before": "                                { color: '#3aac3a', backgroundColor: '#4bbf4b54' }\n                                : { color: '#be4949', backgroundColor: '#efb8b8' }\n",
        "after": "                                { color: 'var(--nex-color-success)', backgroundColor: 'var(--nex-color-success-soft)' }\n                                : { color: 'var(--nex-color-danger)', backgroundColor: 'var(--nex-color-danger-soft)' }\n"
      },
      {
        "offset": 24749,
        "before": "                    {e.desc && <MDTypography component=\"span\" sx={e.descsx ? e.descsx : e.keysx} style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                    {e.desc && <MDTypography component=\"span\" sx={e.descsx ? e.descsx : e.keysx} style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 25247,
        "before": "                    <MDTypography component=\"h3\" sx={e.labelsx} style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                    <MDTypography component=\"h3\" sx={e.labelsx} style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 26362,
        "before": "                    backgroundColor: '#cccccc3b',\n",
        "after": "                    backgroundColor: 'var(--nex-color-surface-subtle)',\n"
      },
      {
        "offset": 28649,
        "before": "                        <MDTypography component=\"h3\" sx={e.keysx} style={selectPositionData[e.values[0]] < 0 ? { color: '#bb3535' } : {}}>\n",
        "after": "                        <MDTypography component=\"h3\" sx={e.keysx} style={selectPositionData[e.values[0]] < 0 ? { color: 'var(--nex-color-danger)' } : {}}>\n"
      },
      {
        "offset": 29370,
        "before": "                    {e.desc && <MDTypography component=\"span\" sx={e.descsx ? e.descsx : e.keysx} style={{ color: '#929292', fontWeight: 300 }}>\n",
        "after": "                    {e.desc && <MDTypography component=\"span\" sx={e.descsx ? e.descsx : e.keysx} style={{ color: 'var(--nex-color-text-muted)', fontWeight: 300 }}>\n"
      },
      {
        "offset": 29819,
        "before": "                    { backgroundColor: \"#4bbf4b54\", color: \"#3aac3a\" } : { backgroundColor: \"#efb8b8\", color: \"#be4949\" }}>\n",
        "after": "                    { backgroundColor: \"var(--nex-color-success-soft)\", color: \"var(--nex-color-success)\" } : { backgroundColor: \"var(--nex-color-danger-soft)\", color: \"var(--nex-color-danger)\" }}>\n"
      },
      {
        "offset": 33187,
        "before": "                                            color: '#aeaeae', \n",
        "after": "                                            color: 'var(--nex-color-text-secondary)',\n"
      },
      {
        "offset": 33466,
        "before": "                                            backgroundColor: '#cccccc3b', \n",
        "after": "                                            backgroundColor: 'var(--nex-color-surface-subtle)',\n"
      },
      {
        "offset": 34210,
        "before": "                                                    backgroundColor: difFatturato > 0 ? \"#4bbf4b54\" : \"#efb8b8\",\n",
        "after": "                                                    backgroundColor: difFatturato > 0 ? \"var(--nex-color-success-soft)\" : \"var(--nex-color-danger-soft)\",\n"
      },
      {
        "offset": 34726,
        "before": "                                                    color: difFatturato > 0 ? \"#3aac3a\" : '#be4962',\n",
        "after": "                                                    color: difFatturato > 0 ? \"var(--nex-color-success)\" : 'var(--nex-color-danger)',\n"
      },
      {
        "offset": 36245,
        "before": "                                                fontSize: '0.74rem', color: '#9e9e9e'\n",
        "after": "                                                fontSize: '0.74rem', color: 'var(--nex-color-text-muted)'\n"
      },
      {
        "offset": 37200,
        "before": "                                            fontSize: '0.74rem', color: '#9e9e9e'\n",
        "after": "                                            fontSize: '0.74rem', color: 'var(--nex-color-text-muted)'\n"
      },
      {
        "offset": 42237,
        "before": "                    icon={icon_info({ color: '#cd8e00' })} sx={{ mt: 2 }}\n",
        "after": "                    icon={icon_info({ color: 'var(--nex-color-warning)' })} sx={{ mt: 2 }}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/main_structure_data.js": {
    "beforeSha256": "28904b4ce192d4a3c1b226328f7c95095be2526c5699161980c6678c8bc18a58",
    "edits": [
      {
        "offset": 2825,
        "before": "        { key: 'Email', block: 'profile', part: 0, sx: { color: '#ccc', fontSize: '0.75em' } },\n        { key: 'PecEmail', block: 'profile', part: 0, sx: { color: '#ccc', fontSize: '0.75em' } },\n",
        "after": "        { key: 'Email', block: 'profile', part: 0, sx: { color: 'var(--nex-color-text-muted)', fontSize: '0.75em' } },\n        { key: 'PecEmail', block: 'profile', part: 0, sx: { color: 'var(--nex-color-text-muted)', fontSize: '0.75em' } },\n"
      },
      {
        "offset": 3619,
        "before": "            labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "            labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 4205,
        "before": "            keysx: { fontWeight: 600, backgroundColor: '#f2f2f2', padding: '0 15px 0 15px', borderRadius: 3, fontSize: '0.85rem', color: '#7f7f7f' },\n",
        "after": "            keysx: { fontWeight: 600, backgroundColor: 'var(--nex-color-surface-subtle)', padding: '0 15px 0 15px', borderRadius: 3, fontSize: '0.85rem', color: 'var(--nex-color-text-secondary)' },\n"
      },
      {
        "offset": 5789,
        "before": "            labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "            labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 6575,
        "before": "            labelsx: { alignSelf: 'flex-end', fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "            labelsx: { alignSelf: 'flex-end', fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 8788,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 9114,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      },
      {
        "offset": 9516,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 9842,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      },
      {
        "offset": 10244,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 10570,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      },
      {
        "offset": 11054,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 11380,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      },
      {
        "offset": 11880,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 12206,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      },
      {
        "offset": 12706,
        "before": "                    labelsx: { alignSelf: 'flex-end', color: '#aeaeae', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: '#cccccc3b', padding: 0.7, borderRadius: 2 },\n",
        "after": "                    labelsx: { alignSelf: 'flex-end', color: 'var(--nex-color-text-secondary)', fontWeight: 300, fontSize: '0.76em', marginRight: 'auto', backgroundColor: 'var(--nex-color-surface-subtle)', padding: 0.7, borderRadius: 2 },\n"
      },
      {
        "offset": 13032,
        "before": "                    descsx: { fontSize: '0.74rem', color: '#9e9e9e' }\n",
        "after": "                    descsx: { fontSize: '0.74rem', color: 'var(--nex-color-text-muted)' }\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/requestFido/index.js": {
    "beforeSha256": "4b21398ce790c6a39176d69e454077cd2166d9bab8a1e494b6cfbe56daa8c668",
    "edits": [
      {
        "offset": 23136,
        "before": "                            <Stack direction='row' alignItems='center' mb={1} p={1} sx={{ backgroundColor: \"#f8f8f8\", borderRadius: \"5px\" }}>\n",
        "after": "                            <Stack direction='row' alignItems='center' mb={1} p={1} sx={{ backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: \"5px\" }}>\n"
      },
      {
        "offset": 23518,
        "before": "                                <IconButton aria-label=\"delete\" size=\"small\" sx={{ color: '#d63838' }} onClick={(() => AUIE_Actions(key, keyMother, 'remove', e))}>\n",
        "after": "                                <IconButton aria-label=\"delete\" size=\"small\" sx={{ color: 'var(--nex-color-danger)' }} onClick={(() => AUIE_Actions(key, keyMother, 'remove', e))}>\n"
      },
      {
        "offset": 25751,
        "before": "                            <Stack key={y} direction='row' alignItems='center' mb={1} p={1} sx={{ backgroundColor: \"#f8f8f8\", borderRadius: \"5px\" }}>\n",
        "after": "                            <Stack key={y} direction='row' alignItems='center' mb={1} p={1} sx={{ backgroundColor: \"var(--nex-color-surface-subtle)\", borderRadius: \"5px\" }}>\n"
      },
      {
        "offset": 26356,
        "before": "                                <IconButton aria-label=\"delete\" size=\"small\" sx={{ color: '#d63838' }} onClick={(() => AUIE_Actions(key, keyMother, 'remove', e))}>\n",
        "after": "                                <IconButton aria-label=\"delete\" size=\"small\" sx={{ color: 'var(--nex-color-danger)' }} onClick={(() => AUIE_Actions(key, keyMother, 'remove', e))}>\n"
      },
      {
        "offset": 28111,
        "before": "        <Stack direction='row' width='100%' height='100%' pb={3} alignItems='flex-end' flexBasis='10%' sx={{ boxShadow: '0rem -1rem 3rem 0rem rgb(0 0 0 / 10%)', borderTop: '1px solid #ccc' }} p={'10px 2em 10px'}>\n",
        "after": "        <Stack direction='row' width='100%' height='100%' pb={3} alignItems='flex-end' flexBasis='10%' sx={{ boxShadow: '0rem -1rem 3rem 0rem var(--nex-overlay-backdrop)', borderTop: '1px solid var(--nex-color-border)' }} p={'10px 2em 10px'}>\n"
      },
      {
        "offset": 28628,
        "before": "                    maxHeight: 40, '&:hover': { borderColor: '#2a76bd', }\n",
        "after": "                    maxHeight: 40, '&:hover': { borderColor: 'var(--nex-color-focus-ring)', }\n"
      },
      {
        "offset": 28960,
        "before": "                color='secondary'\n",
        "after": "                color='primary'\n"
      },
      {
        "offset": 29169,
        "before": "                    color: '#fff',\n",
        "after": "                    color: 'var(--nex-color-accent-contrast)',\n"
      },
      {
        "offset": 30377,
        "before": "                        style={{ fontWeight: \"400\", color: '#737373', fontSize: \"0.865rem\" }}\n",
        "after": "                        style={{ fontWeight: \"400\", color: 'var(--nex-color-text-muted)', fontSize: \"0.865rem\" }}\n"
      },
      {
        "offset": 30701,
        "before": "                        style={{ fontWeight: \"500\", color: '#e7b974', fontSize: \"0.80rem\", textTransform: 'uppercase' }}\n",
        "after": "                        style={{ fontWeight: \"500\", color: 'var(--nex-color-warning)', fontSize: \"0.80rem\", textTransform: 'uppercase' }}\n"
      },
      {
        "offset": 32377,
        "before": "                    <FoceldaLogo color='#fff' type='avatar' background='#635bff' />\n",
        "after": "                    <FoceldaLogo color='var(--nex-color-core-contrast)' type='avatar' background='var(--nex-color-core-action)' />\n"
      },
      {
        "offset": 33416,
        "before": "                                            border: '1px solid #b6d69d', backgroundColor: '#7cff0d14', color: '#7eb056',\n                                            '&:hover': { color: '#669e29', backgroundColor: '#396f0b5c', }\n",
        "after": "                                            border: '1px solid var(--nex-color-success)', backgroundColor: 'var(--nex-color-success-soft)', color: 'var(--nex-color-success)',\n                                            '&:hover': { color: 'var(--nex-color-success)', backgroundColor: 'var(--nex-color-success-soft)', }\n"
      },
      {
        "offset": 33955,
        "before": "                                            '&:hover': { color: `${darkMode ? '#d8d7de' : '#504c63'}`, backgroundColor: `${darkMode ? '#33333380' : ''}` }\n",
        "after": "                                            '&:hover': { color: 'var(--nex-color-text-secondary)', backgroundColor: 'var(--nex-color-hover)' }\n"
      },
      {
        "offset": 34242,
        "before": "                                        { marginTop: \"0.3em\", justifyContent: 'center', width: '100%', backgroundColor: '#ffc50029', color: '#d9b478' }\n",
        "after": "                                        { marginTop: \"0.3em\", justifyContent: 'center', width: '100%', backgroundColor: 'var(--nex-color-accent-soft)', color: 'var(--nex-color-accent-ink)' }\n"
      },
      {
        "offset": 34711,
        "before": "                                            {<CheckBoxOutlinedIcon sx={{ color: '#18872d', marginRight: 'auto' }} />}\n",
        "after": "                                            {<CheckBoxOutlinedIcon sx={{ color: 'var(--nex-color-success)', marginRight: 'auto' }} />}\n"
      },
      {
        "offset": 35135,
        "before": "                                <Divider orientation='vertical' sx={{ margin: 0, maxHeight: 20, width: 3, backgroundColor: '#9d9d9d', alignSelf: 'center' }} />}\n",
        "after": "                                <Divider orientation='vertical' sx={{ margin: 0, maxHeight: 20, width: 3, backgroundColor: 'var(--nex-color-border)', alignSelf: 'center' }} />}\n"
      },
      {
        "offset": 36295,
        "before": "                        background: `${darkMode ? '#2e2515' : '#ffe8ca'}`,\n",
        "after": "                        background: 'var(--nex-color-warning-soft)',\n"
      },
      {
        "offset": 37157,
        "before": "            sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}\n",
        "after": "            sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}\n"
      },
      {
        "offset": 38063,
        "before": "                        <IconButton data-tour=\"fido-request-panel-close\" aria-label=\"add\" size=\"medium\" sx={{ position: 'absolute', zIndex: 1, color: '#c74a4a' }} disabled={closeDisabled} onClick={() => handleClose()} >\n",
        "after": "                        <IconButton data-tour=\"fido-request-panel-close\" aria-label=\"add\" size=\"medium\" sx={{ position: 'absolute', zIndex: 1, color: 'var(--nex-color-text-secondary)' }} disabled={closeDisabled} onClick={() => handleClose()} >\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/statusRequestedFidi/fidoStatusCard.js": {
    "beforeSha256": "36607ea3a8219f9226168da258208e9cd5ad96b4742b7404b463c6cb092bc389",
    "edits": [
      {
        "offset": 6395,
        "before": "                                x_third_arr.push(<Stack key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: '#ccc' }} />\n",
        "after": "                                x_third_arr.push(<Stack key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 6877,
        "before": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: '#ccc' }} />\n",
        "after": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 7711,
        "before": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: '#ccc' }} />\n",
        "after": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 8534,
        "before": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: '#ccc' }} />\n",
        "after": "                                        ret = <Fragment key={mainKey + seckey}><Divider flexItem sx={{ height: \"2px\", backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 10857,
        "before": "                                boxShadow: \"0rem 0.25rem 0.375rem -0.0625rem rgba(0, 0, 0, 0.1), 0rem 0.125rem 0.25rem -0.0625rem rgba(0, 0, 0, 0.06)\",\n",
        "after": "                                boxShadow: \"0rem 0.25rem 0.375rem -0.0625rem var(--nex-overlay-backdrop), 0rem 0.125rem 0.25rem -0.0625rem var(--nex-overlay-backdrop)\",\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/customerProfile/style.js": {
    "beforeSha256": "974b63590ed5a7939d74bc6cd0fe523c8779f159ea3225a75c4ffb8c2d3353ec",
    "edits": [
      {
        "offset": 345,
        "before": "        '#c85b5b'\n",
        "after": "        'var(--nex-color-danger)'\n"
      },
      {
        "offset": 401,
        "before": "        '#d9863e'\n",
        "after": "        'var(--nex-color-rating-d)'\n"
      },
      {
        "offset": 459,
        "before": "        '#f1d033'\n",
        "after": "        'var(--nex-color-warning)'\n"
      },
      {
        "offset": 516,
        "before": "        '#b2df97'\n",
        "after": "        'var(--nex-color-rating-b)'\n"
      },
      {
        "offset": 574,
        "before": "        '#6bc732'\n    : '#ccc'\n",
        "after": "        'var(--nex-color-success)'\n    : 'var(--nex-color-border-strong)'\n"
      },
      {
        "offset": 680,
        "before": "            '#ffbbbb'\n",
        "after": "            'var(--nex-color-danger-soft)'\n"
      },
      {
        "offset": 748,
        "before": "            '#ffdfc4'\n",
        "after": "            'var(--nex-color-rating-d-soft)'\n"
      },
      {
        "offset": 819,
        "before": "            '#fff3bb'\n",
        "after": "            'var(--nex-color-warning-soft)'\n"
      },
      {
        "offset": 889,
        "before": "            '#e3ffd2'\n",
        "after": "            'var(--nex-color-rating-b-soft)'\n"
      },
      {
        "offset": 960,
        "before": "            '#cdffae'\n        : '#ccc'\n",
        "after": "            'var(--nex-color-success-soft)'\n        : 'var(--nex-color-surface-subtle)'\n"
      },
      {
        "offset": 2155,
        "before": "        '#c85b5b'\n",
        "after": "        'var(--nex-color-danger)'\n"
      },
      {
        "offset": 2211,
        "before": "        '#d9863e'\n",
        "after": "        'var(--nex-color-rating-d)'\n"
      },
      {
        "offset": 2269,
        "before": "        '#f1d033'\n",
        "after": "        'var(--nex-color-warning)'\n"
      },
      {
        "offset": 2326,
        "before": "        '#b2df97'\n",
        "after": "        'var(--nex-color-rating-b)'\n"
      },
      {
        "offset": 2384,
        "before": "        '#6bc732'\n    : '#ccc'\n",
        "after": "        'var(--nex-color-success)'\n    : 'var(--nex-color-border-strong)'\n"
      },
      {
        "offset": 2490,
        "before": "            '#ffbbbb'\n",
        "after": "            'var(--nex-color-danger-soft)'\n"
      },
      {
        "offset": 2558,
        "before": "            '#ffdfc4'\n",
        "after": "            'var(--nex-color-rating-d-soft)'\n"
      },
      {
        "offset": 2629,
        "before": "            '#fff3bb'\n",
        "after": "            'var(--nex-color-warning-soft)'\n"
      },
      {
        "offset": 2699,
        "before": "            '#e3ffd2'\n",
        "after": "            'var(--nex-color-rating-b-soft)'\n"
      },
      {
        "offset": 2770,
        "before": "            '#cdffae'\n        : '#ccc'\n",
        "after": "            'var(--nex-color-success-soft)'\n        : 'var(--nex-color-surface-subtle)'\n"
      },
      {
        "offset": 3663,
        "before": "            background: \"#aaddff\",\n",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/gestioneRichieste/components/ChronologyPanel.tsx": {
    "beforeSha256": "779a289f749fd4f8a06626c2a91a65e17c234eb473ca5936d6320fba22c9cede",
    "edits": [
      {
        "offset": 5687,
        "before": "        <Backdrop open={status} sx={{ color: \"#fff\", zIndex: (theme: any) => theme.zIndex.drawer + 1 }}>\n",
        "after": "        <Backdrop open={status} sx={{ color: \"var(--nex-color-text-primary)\", zIndex: (theme: any) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 7868,
        "before": "                    <Divider sx={{ width: \"100%\", backgroundColor: \"#ccc\" }} />\n",
        "after": "                    <Divider sx={{ width: \"100%\", backgroundColor: \"var(--nex-color-border)\" }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/fido/shared/generateFidoRequestStatusColor.ts": {
    "beforeSha256": "8db16b689c8e8677aaab60ae86b105a19446d3c8d61cc7456a653a44976fccaa",
    "edits": [
      {
        "offset": 359,
        "before": "      return { color: \"#9a9a9a\", backgroundColor: darkMode ? \"#cccccc26\" : \"#ccc\" };\n",
        "after": "      return { color: \"var(--nex-color-text-muted)\", backgroundColor: \"var(--nex-color-surface-subtle)\" };\n"
      },
      {
        "offset": 496,
        "before": "      return { color: \"#b9981f\", backgroundColor: darkMode ? \"#fdd85140\" : \"#fdd851\" };\n",
        "after": "      return { color: \"var(--nex-color-warning)\", backgroundColor: \"var(--nex-color-warning-soft)\" };\n"
      },
      {
        "offset": 623,
        "before": "      return { color: \"#689503\", backgroundColor: darkMode ? \"#9eff001c\" : \"#8de30045\" };\n",
        "after": "      return { color: \"var(--nex-color-success)\", backgroundColor: \"var(--nex-color-success-soft)\" };\n"
      },
      {
        "offset": 750,
        "before": "      return { color: \"#b94d1f\", backgroundColor: darkMode ? \"#ff280026\" : \"#ffbfb3\" };\n",
        "after": "      return { color: \"var(--nex-color-danger)\", backgroundColor: \"var(--nex-color-danger-soft)\" };\n"
      },
      {
        "offset": 863,
        "before": "      return { color: \"#9a9a9a\", backgroundColor: darkMode ? \"#cccccc26\" : \"#ccc\" };\n",
        "after": "      return { color: \"var(--nex-color-text-muted)\", backgroundColor: \"var(--nex-color-surface-subtle)\" };\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/logs/mailUpLogs/filters.tsx": {
    "beforeSha256": "901264e83873c2a6541aed5b2375dff98a299917fca5c9d341e5ba89ea7f1dd2",
    "edits": [
      {
        "offset": 3846,
        "before": "          <Divider orientation='vertical' sx={{ height: '100%', width: '1px', backgroundColor: '#ccc' }} />\n",
        "after": "          <Divider orientation='vertical' sx={{ height: '100%', width: '1px', backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 4557,
        "before": "            sx={{ height: '100%', width: '1px', backgroundColor: '#ccc' }} />\n",
        "after": "            sx={{ height: '100%', width: '1px', backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/logs/priceVariations/bar/filter.tsx": {
    "beforeSha256": "a4490764b58b77c3f015fcdaca4e03187c1eca521fbbd6079ea69d934d3024fc",
    "edits": [
      {
        "offset": 7206,
        "before": "                        sx={{ height: '100%', width: '1px', backgroundColor: '#ccc' }} />\n",
        "after": "                        sx={{ height: '100%', width: '1px', backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 8100,
        "before": "                        sx={{ height: '100%', width: '1px', backgroundColor: '#ccc' }} />\n",
        "after": "                        sx={{ height: '100%', width: '1px', backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/ordiniFB/index.tsx": {
    "beforeSha256": "a7404aa8ae12f30ac11bdcd0c61c30a522f0abd915cd363596fc67f70566149a",
    "edits": [
      {
        "offset": 6772,
        "before": "            {key: 'SendEmail', type: 'icons', title:'Sollecita tramite E-mail', ariaLabel:'send email', icon: <EmailIcon/>, funcAction: sendEmailFunc, onHoverColor: '#5a38f06b', sx:{alignSelf: 'center'}, condToShow:[\"e['Cod.Art'] === elm['Cod.Art']\", \"e.Prezzo === elm.Prezzo\"]},\n",
        "after": "            {key: 'SendEmail', type: 'icons', title:'Sollecita tramite E-mail', ariaLabel:'send email', icon: <EmailIcon/>, funcAction: sendEmailFunc, onHoverColor: 'var(--nex-color-accent-soft)', sx:{alignSelf: 'center'}, condToShow:[\"e['Cod.Art'] === elm['Cod.Art']\", \"e.Prezzo === elm.Prezzo\"]},\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/ordiniFBCNR/index.js": {
    "beforeSha256": "11aadb4c7e8b7716bb8a1c216a7ca4c9a1482ff5d734f4dfb9c45202785ecaf3",
    "edits": [
      {
        "offset": 8432,
        "before": "                            <MDBox display=\"flex\" paddingBottom=\"10px\" borderBottom=\"1px solid #ccc\" width=\"100%\">\n",
        "after": "                            <MDBox display=\"flex\" paddingBottom=\"10px\" borderBottom=\"1px solid var(--nex-color-border)\" width=\"100%\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/extraPanel/comments.tsx": {
    "beforeSha256": "34045507526743bef27691b3228fb40f0a332c808fe175a8966cfa79a6e82980",
    "edits": [
      {
        "offset": 786,
        "before": "    return <Stack height='100%' width='100%' color='#000' mt={1} gap={1}>\n",
        "after": "    return <Stack height='100%' width='100%' color='var(--nex-color-text-primary)' mt={1} gap={1}>\n"
      },
      {
        "offset": 1145,
        "before": "            {icon_time({ color: '#ccc' })}\n",
        "after": "            {icon_time({ color: 'var(--nex-color-text-muted)' })}\n"
      },
      {
        "offset": 3079,
        "before": "    return <Backdrop open={panelStatus} sx={{ color: '#fff', zIndex: (theme: any) => theme.zIndex.drawer + 2 }}>\n",
        "after": "    return <Backdrop open={panelStatus} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme: any) => theme.zIndex.drawer + 2 }}>\n"
      },
      {
        "offset": 4735,
        "before": "            <Divider sx={{ width: '100%', backgroundColor: '#000' }} />\n",
        "after": "            <Divider sx={{ width: '100%', backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/cartBar.tsx": {
    "beforeSha256": "c3966e7078b4bb5c3f6f6291040789f5b300cc6c5d50dc14dfc1199572259e64",
    "edits": [
      {
        "offset": 2517,
        "before": "                        <Divider orientation='vertical' sx={{ backgroundColor: '#000', height: 45 }} /></React.Fragment>}\n",
        "after": "                        <Divider orientation='vertical' sx={{ backgroundColor: 'var(--nex-color-border)', height: 45 }} /></React.Fragment>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/client.tsx": {
    "beforeSha256": "3855ac7bcc062293dc45caac4671daa7bf4c61a11becc4cc847d89030eab051a",
    "edits": [
      {
        "offset": 3074,
        "before": "                <Divider sx={{ backgroundColor: '#000' }} />\n",
        "after": "                <Divider sx={{ backgroundColor: 'var(--nex-color-border)' }} />\n"
      },
      {
        "offset": 7624,
        "before": "                width: '100%', bgcolor: `${darkMode ? '#1c1c1c' : ''}`\n",
        "after": "                width: '100%', bgcolor: 'var(--nex-color-disabled-bg)'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/components/blocks/fido.tsx": {
    "beforeSha256": "f9c672ebd8cbeed0c9610015fa163e0612ae8634def7861a016efdf27e0923f8",
    "edits": [
      {
        "offset": 1306,
        "before": "                    <Divider sx={{ backgroundColor: '#000' }} />\n",
        "after": "                    <Divider sx={{ backgroundColor: 'var(--nex-color-border)' }} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/customersOrdersTable.tsx": {
    "beforeSha256": "d6ca412d5adb7f8bd0e916d525dd4ba3df5b5d75e122b39acf81c182736d5c2c",
    "edits": [
      {
        "offset": 3302,
        "before": "                            '#ccc'\n",
        "after": "                            'var(--nex-color-disabled-text)'\n"
      },
      {
        "offset": 3569,
        "before": "                    funcAction: Search, onHoverColor: '#f038426b'\n",
        "after": "                    funcAction: Search, onHoverColor: 'var(--nex-color-accent-soft)'\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sbloccoOrdini/requests/index.tsx": {
    "beforeSha256": "31143a2f05d2f076c820420c0dc092823e9d266931e0a8901952429ee37327bb",
    "edits": [
      {
        "offset": 5978,
        "before": "            <Skeleton sx={{ borderRadius: 3, width: '100%', height: 250, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n            <Skeleton sx={{ borderRadius: 3, width: '100%', height: 250, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n",
        "after": "            <Skeleton sx={{ borderRadius: 3, width: '100%', height: 250, bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n            <Skeleton sx={{ borderRadius: 3, width: '100%', height: 250, bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n"
      },
      {
        "offset": 6269,
        "before": "        <Skeleton sx={{ borderRadius: 3, width: '100%', height: 400, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n        <Skeleton sx={{ borderRadius: 3, width: '100%', height: '100%', minHeight: 400, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n        <Skeleton sx={{ borderRadius: 3, width: '100%', height: 100, bgcolor: `${darkMode ? '#1c1c1c' : ''}` }} variant=\"rounded\" />\n",
        "after": "        <Skeleton sx={{ borderRadius: 3, width: '100%', height: 400, bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n        <Skeleton sx={{ borderRadius: 3, width: '100%', height: '100%', minHeight: 400, bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n        <Skeleton sx={{ borderRadius: 3, width: '100%', height: 100, bgcolor: 'var(--nex-color-disabled-bg)' }} variant=\"rounded\" />\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sendEmail/index.js": {
    "beforeSha256": "360460bce3bb82aa41186218ba384ed0a518b74ded0a7a4fc4fcf53593ad2f1b",
    "edits": [
      {
        "offset": 621,
        "before": "                {icon_reportProblem({ width: 30, height: 30, color: '#edb448' })}\n",
        "after": "                {icon_reportProblem({ width: 30, height: 30, color: 'var(--nex-color-warning)' })}\n"
      },
      {
        "offset": 898,
        "before": "                <IconButton onClick={() => setSendEmail(false)} sx={{ marginLeft: 'auto', borderBottom: '1px solid #ccc' }}>\n                    {icon_close({ color: '#d35a29' })}\n",
        "after": "                <IconButton onClick={() => setSendEmail(false)} sx={{ marginLeft: 'auto', borderBottom: '1px solid var(--nex-color-border)' }}>\n                    {icon_close({ color: 'var(--nex-color-text-secondary)' })}\n"
      },
      {
        "offset": 1389,
        "before": "                    border: '1px solid #ccc', padding: '0 20px', borderRadius: 3\n",
        "after": "                    border: '1px solid var(--nex-color-border)', padding: '0 20px', borderRadius: 3\n"
      },
      {
        "offset": 1781,
        "before": "        <Backdrop open={true} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "        <Backdrop open={true} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 2835,
        "before": "                            sx={{ color: '#fff', minWidth: 100 }}\n",
        "after": "                            sx={{ color: 'var(--nex-color-accent-contrast)', minWidth: 100 }}\n"
      },
      {
        "offset": 3194,
        "before": "                            {icon_delete({ color: '#7f7e7e' })}\n",
        "after": "                            {icon_delete({ color: 'var(--nex-color-text-secondary)' })}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/ordini/sendEmail/index.tsx": {
    "beforeSha256": "1f3a9dc1b74494c32ba733105e226bf0c6e0e59646066cfb38a3c5f14efd75c4",
    "edits": [
      {
        "offset": 899,
        "before": "                {icon_reportProblem({ width: 30, height: 30, color: '#edb448' })}\n",
        "after": "                {icon_reportProblem({ width: 30, height: 30, color: 'var(--nex-color-warning)' })}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/promozioni/index.tsx": {
    "beforeSha256": "49d07d8c9516db9295ed2834b7ee76c4d8769b65714fabbec2e2727f88392bb2",
    "edits": [
      {
        "offset": 2450,
        "before": "            bgcolor: `${darkMode ? '#1c1c1c' : ''}`, minHeight: 580\n",
        "after": "            bgcolor: 'var(--nex-color-disabled-bg)', minHeight: 580\n"
      },
      {
        "offset": 2883,
        "before": "            bgcolor: `${darkMode ? '#1c1c1c' : ''}`,\n",
        "after": "            bgcolor: 'var(--nex-color-disabled-bg)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/shipmentCosts/components/menus/TableOptionsMenu.tsx": {
    "beforeSha256": "fc5eadff286ea7a1756f3a1e93544a478c3576f39bd7f32ed68f39dd5b3ce364",
    "edits": [
      {
        "offset": 45608,
        "before": "                                                                color=\"purple\"\n",
        "after": "                                                                color=\"primary\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/shipmentCosts/components/sections/ManualMonetaryCompletionForm.tsx": {
    "beforeSha256": "996d4b5b664601f29cbd21a64a5d2a4cf286288501ee48d6cae9a238b82c4e12",
    "edits": [
      {
        "offset": 22362,
        "before": "                    <FDButton color=\"purple\" radius=\"md\" fullWidth loading={submitting} disabled={submitting} onClick={handleSubmit}>\n",
        "after": "                    <FDButton color=\"primary\" radius=\"md\" fullWidth loading={submitting} disabled={submitting} onClick={handleSubmit}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/extraPanel/groupedDetails.tsx": {
    "beforeSha256": "a880f33db3aea5ea06670b23eeb89f95127da25707178b5251cf00d8f76b667e",
    "edits": [
      {
        "offset": 3160,
        "before": "        <Divider sx={{ backgroundColor: '#000', width: '100%', height: '1px', margin: 0 }} />\n",
        "after": "        <Divider sx={{ backgroundColor: 'var(--nex-color-border)', width: '100%', height: '1px', margin: 0 }} />\n"
      },
      {
        "offset": 4319,
        "before": "        border: \"1px solid #ccc\",    \n",
        "after": "        border: \"1px solid var(--nex-color-border)\",\n"
      },
      {
        "offset": 5189,
        "before": "                        <Divider orientation=\"vertical\" sx={{ backgroundColor: '#ccc' }} />}\n",
        "after": "                        <Divider orientation=\"vertical\" sx={{ backgroundColor: 'var(--nex-color-border)' }} />}\n"
      },
      {
        "offset": 5369,
        "before": "        <Divider sx={{ backgroundColor: '#ccc', width: '100%', margin: 0 }} />\n",
        "after": "        <Divider sx={{ backgroundColor: 'var(--nex-color-border)', width: '100%', margin: 0 }} />\n"
      },
      {
        "offset": 6602,
        "before": "    return <Backdrop open={statusMode} sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "    return <Backdrop open={statusMode} sx={{ color: 'var(--nex-color-text-primary)', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/filters/index.js": {
    "beforeSha256": "c7ee895e0c27c3d368163ebe9124356896709e0fe8d6f722371ee5cd6510cbad",
    "edits": [
      {
        "offset": 2947,
        "before": "        <Backdrop open={filterStatus} sx={{ color: '#fff', justifyContent: 'flex-end', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n",
        "after": "        <Backdrop open={filterStatus} sx={{ color: 'var(--nex-color-text-primary)', justifyContent: 'flex-end', zIndex: (theme) => theme.zIndex.drawer + 1 }}>\n"
      },
      {
        "offset": 3348,
        "before": "                    maxWidth: '400px', position: 'relative', boxShadow: '0 1rem 6rem rgba(0, 0, 0, 0.1)',\n",
        "after": "                    maxWidth: '400px', position: 'relative', boxShadow: '0 1rem 6rem var(--nex-overlay-backdrop)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/stocks/targetStocks/index.tsx": {
    "beforeSha256": "0becaeea6ab315083c41e2d03b46dc46d0f746dfddb7b712d9f21a8ee425353d",
    "edits": [
      {
        "offset": 2594,
        "before": "            bgcolor: `${darkMode ? '#1c1c1c' : ''}`, minHeight: 580\n",
        "after": "            bgcolor: 'var(--nex-color-disabled-bg)', minHeight: 580\n"
      },
      {
        "offset": 3027,
        "before": "            bgcolor: `${darkMode ? '#1c1c1c' : ''}`,\n",
        "after": "            bgcolor: 'var(--nex-color-disabled-bg)',\n"
      },
      {
        "offset": 5595,
        "before": "                    funcAction: BridgeOpenDetails, onHoverColor: '#efb530a3'\n",
        "after": "                    funcAction: BridgeOpenDetails, onHoverColor: 'var(--nex-color-accent-soft)'\n"
      },
      {
        "offset": 7392,
        "before": "                true: '#62a1ff1f', false: null\n",
        "after": "                true: 'var(--nex-color-accent-soft)', false: null\n"
      },
      {
        "offset": 7777,
        "before": "                true: '#62a1ff1f', false: null\n",
        "after": "                true: 'var(--nex-color-accent-soft)', false: null\n"
      },
      {
        "offset": 8162,
        "before": "                true: '#62a1ff1f', false: null\n",
        "after": "                true: 'var(--nex-color-accent-soft)', false: null\n"
      },
      {
        "offset": 8547,
        "before": "                true: '#62a1ff1f', false: null\n",
        "after": "                true: 'var(--nex-color-accent-soft)', false: null\n"
      }
    ]
  },
  "apps/nex-legacy/src/minLoader.js": {
    "beforeSha256": "d9ce98f1b4b5e45d6560af4544964e123a34002400b45f0e10397f295d5163ae",
    "edits": [
      {
        "offset": 422,
        "before": "            <CircularProgress style={{ color: color ? color : \"#b1b1b1\", width: \"inherit\", height: \"inherit\"}} />\n",
        "after": "            <CircularProgress style={{ color: color ? color : \"var(--nex-color-text-muted)\", width: \"inherit\", height: \"inherit\"}} />\n"
      }
    ]
  },
  "packages/theme-system/src/tokens.ts": {
    "beforeSha256": "81d918822e82c0196e197473ee21844ed417060dcb4ae4db22ba63416349ab5e",
    "edits": [
      {
        "offset": 1945,
        "before": "",
        "after": "    \"--nex-color-rating-d\": \"#A14920\",\n    \"--nex-color-rating-d-soft\": \"#FBE9DD\",\n    \"--nex-color-rating-b\": \"#427A35\",\n    \"--nex-color-rating-b-soft\": \"#EAF3E1\",\n"
      },
      {
        "offset": 3775,
        "before": "",
        "after": "    \"--nex-color-rating-d\": \"#F5B181\",\n    \"--nex-color-rating-d-soft\": \"#472D24\",\n    \"--nex-color-rating-b\": \"#A7D77F\",\n    \"--nex-color-rating-b-soft\": \"#293D25\",\n"
      }
    ]
  },
  "packages/ui-feedback/src/spinner.tsx": {
    "beforeSha256": "431910befe338049627bdb442fd0c34c9a2c3e6d8a3eb254c96b6b9f510931b4",
    "edits": [
      {
        "offset": 159,
        "before": "const Spinner: React.FC<SpinnerProps> = ({ size = 50, color = \"#3498db\", className = \"\" }) => (\n",
        "after": "const Spinner: React.FC<SpinnerProps> = ({ size = 50, color = \"var(--nex-color-accent)\", className = \"\" }) => (\n"
      }
    ]
  }
};
function undoInline(f,s){
 s=require('./fd-operational-evolution-contract.cjs').undoOperational(f,s); const c=contracts[f];if(!c)return s;
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,`${f}: approved inline delta drift at ${e.offset}`);
  s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);
 }
 assert.equal(crypto.createHash('sha256').update(s).digest('hex'),c.beforeSha256,`${f}: inline preimage drift`);
 return s;
}
module.exports={contracts,undoInline};
