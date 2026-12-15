const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/WorkspaceScreen.tsx": {
    "before": "7b4395f0cdab2969588814fcdda64974723ae43b0697d451a9e780eedcbc16f3",
    "after": "b2cd4ba0636479e4a70870d4d66b4f6302d045f3560de2e21cf73302f1b821ea",
    "edits": [
      {
        "at": 115,
        "old": "                className=\"flex snap-x gap-1 overflow-x-auto rounded-[24px] border nex-op-border nex-op-panel-surface p-2 shadow-sm scrollbar-thin nex-op-timeline-scroll sm:flex-wrap\"\n",
        "new": "                className=\"nex-fd-evo-tablist flex snap-x gap-1 overflow-x-auto border nex-op-border nex-op-panel-surface p-2 shadow-sm scrollbar-thin nex-op-timeline-scroll sm:flex-wrap\"\n"
      },
      {
        "at": 128,
        "old": "                        radius=\"2xl\"\n",
        "new": "                        role=\"tab\"\n                        className=\"nex-fd-evo-tab\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderListScreen.tsx": {
    "before": "f8763b4005f3e7359dc8f5605b793ba3fa980ef0dfaf217065c7d7c80203a993",
    "after": "e710fe2fdc0dd508e450eda6dd141b97119574692ed04979145c1d5ca1759263",
    "edits": [
      {
        "at": 95,
        "old": "                    <div className=\"flex flex-wrap gap-2\" role=\"tablist\" aria-label=\"Visibilità gare\">\n",
        "new": "                    <div className=\"nex-fd-evo-tablist flex flex-wrap gap-2\" role=\"tablist\" aria-label=\"Visibilità gare\">\n"
      },
      {
        "at": 97,
        "old": "                            <button type=\"button\" role=\"tab\" key={option.key} aria-selected={view === option.key}\n",
        "new": "                            <FDButton asMotion={false} type=\"button\" role=\"tab\" key={option.key} aria-selected={view === option.key}\n"
      },
      {
        "at": 99,
        "old": "                                className={`rounded-xl px-4 py-2 text-sm font-semibold ${view === option.key ? 'nex-op-portfolio-action nex-op-portfolio-action-text' : 'border nex-op-border nex-op-secondary'}`}>{option.label}</button>)}\n",
        "new": "                                color={view === option.key ? \"primary\" : \"neutral\"}\n                                variant={view === option.key ? \"solid\" : \"outline\"}\n                                className=\"nex-fd-evo-tab\">{option.label}</FDButton>)}\n"
      },
      {
        "at": 145,
        "old": "                    <table className=\"w-full min-w-[1100px] border-collapse text-left text-sm\">\n",
        "new": "                    <table className=\"nex-fd-evo-native-table w-full min-w-[1100px] border-collapse text-left text-sm\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/ParticipationPortfolioPanel.tsx": {
    "before": "840fd5c1178672806db55215f323f35733557e9230260766f09d19056ecf5423",
    "after": "d281c06843afcefc5441d51f56298c79561b8bc6c754d98cd572a5b832f6c8fc",
    "edits": [
      {
        "at": 252,
        "old": "                <table className=\"w-full min-w-[980px] border-collapse text-left text-sm\">\n",
        "new": "                <table className=\"nex-fd-evo-native-table w-full min-w-[980px] border-collapse text-left text-sm\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/workplane/index.tsx": {
    "before": "424b72d00b90c4369435784858c7a35daa99db2ddfa54b227be8493a80342193",
    "after": "4c428075277f1193d15cf97a13bf4bfe74f9059311bf726200282ab0230ac794",
    "edits": [
      {
        "at": 253,
        "old": "                                <table className=\"w-full text-sm text-left\" aria-label=\"Pratiche Workplane\">\n",
        "new": "                                <table className=\"nex-fd-evo-native-table w-full text-sm text-left\" aria-label=\"Pratiche Workplane\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/shipmentCosts/components/TopBar.tsx": {
    "before": "7393397479c37cfe07e889162fd82b59d2a7415ea437a562f439d1052d0adeff",
    "after": "7fb24697fe1de28674679d9bdb9aac96761f2b8d15f19e2e473b66964d302e00",
    "edits": [
      {
        "at": 266,
        "old": "            <FDBox data-tour=\"shipment-topbar\" variant=\"gradient\" border={true} radius=\"md\" pad=\"sm\" className=\"sticky top-0 z-20 shrink-0 flex flex-col md:flex-row gap-2 md:justify-between md:items-center w-full\">\n",
        "new": "            <FDBox data-tour=\"shipment-topbar\" variant=\"gradient\" border={true} radius=\"md\" pad=\"sm\" className=\"nex-fd-evo-operational-toolbar sticky top-0 z-20 shrink-0 flex flex-col md:flex-row gap-2 md:justify-between md:items-center w-full\">\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/documentiPDF/components/TopBar.tsx": {
    "before": "468c449eb3da86a069484ecef8ee657dce6b82da0ce147575de44038deb18a2d",
    "after": "bab47496e81303817127bb2b3172a5fb0e4d193429737b33118bbc51b6c57ed4",
    "edits": [
      {
        "at": 82,
        "old": "        <FDBox radius='xl' className=\"dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm\">\n",
        "new": "        <FDBox radius='xl' className=\"nex-fd-evo-operational-toolbar dark:border nex-op-doc-card dark:shadow-xl backdrop-blur-sm\">\n"
      }
    ]
  },
  "apps/shell/src/panels/components/ChatPanel.tsx": {
    "before": "d5157c4165fdfa50bcffcb4e48cfe9b94de0ed8a8353846a46f7694a5dfb5145",
    "after": "575e69063fb143909e2b9e9b0ac3124d8cdaff3c5858e5660b13f9dae8dcfe15",
    "edits": [
      {
        "at": 3,
        "old": "",
        "new": "import { FDButton } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 85,
        "old": "        <input className=\"nex-workspace-field\" value={search} onChange={(e) => setSearch(e.target.value)} placeholder=\"Cerca utente...\" />\n",
        "new": "        <input className=\"nex-workspace-field nex-fd-evo-workspace-input\" value={search} onChange={(e) => setSearch(e.target.value)} placeholder=\"Cerca utente...\" />\n"
      },
      {
        "at": 108,
        "old": "          <input className=\"nex-workspace-field\" value={message} onChange={(e) => setMessage(e.target.value)} placeholder=\"Scrivi un messaggio...\" style={{ flex: 1 }} />\n          <button type=\"button\" className=\"nex-workspace-action nex-workspace-action-active\" onClick={handleSend} disabled={busy || !activeBlock}>Invia</button>\n",
        "new": "          <input className=\"nex-workspace-field nex-fd-evo-workspace-input\" value={message} onChange={(e) => setMessage(e.target.value)} placeholder=\"Scrivi un messaggio...\" style={{ flex: 1 }} />\n          <FDButton asMotion={false} type=\"button\" color=\"primary\" onClick={handleSend} disabled={busy || !activeBlock}>Invia</FDButton>\n"
      }
    ]
  },
  "apps/shell/src/panels/components/ProfilePanel.tsx": {
    "before": "bc8e0004f71431b708811c002f5c3670e2eb4b5f69816d8098d86698aa0b32c7",
    "after": "1465b2ea8e882fa76185cc6fc51945d2ccfdcba165d9d8b0cf6fd4f82180ef9e",
    "edits": [
      {
        "at": 1,
        "old": "",
        "new": "import { FDButton } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 18,
        "old": "                <button type=\"button\" className=\"nex-workspace-action\" onClick={() => closeGlobalPanel(\"profile-close\")}>Chiudi</button>\n                <button type=\"button\" className=\"nex-workspace-action nex-workspace-danger\" onClick={() => { clearSession(); window.location.assign('/login'); }}>Logout</button>\n",
        "new": "                <FDButton asMotion={false} type=\"button\" color=\"neutral\" variant=\"outline\" onClick={() => closeGlobalPanel(\"profile-close\")}>Chiudi</FDButton>\n                <FDButton asMotion={false} type=\"button\" color=\"error\" variant=\"soft\" onClick={() => { clearSession(); window.location.assign('/login'); }}>Logout</FDButton>\n"
      }
    ]
  },
  "apps/access-builder/src/App.tsx": {
    "before": "1421debd796f645a372a133e3582c3ef091b50b49945187824321dfc8d11fd60",
    "after": "546a3c2ba89493c245ade2ade9db96a09aaa04c4b4aa34ec563bf8f11ff9ea4c",
    "edits": [
      {
        "at": 2,
        "old": "import { FDBox, FDButton } from \"@nex/fd-ui\";\n",
        "new": "import { FDBox, FDButton, FDIconButton } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 555,
        "old": "        <button\n",
        "new": "        <FDButton\n            asMotion={false}\n"
      },
      {
        "at": 559,
        "old": "            className={cx(\n                \"inline-flex h-10 items-center gap-2 rounded-2xl border px-3 text-xs font-black uppercase tracking-[0.12em] transition\",\n                active\n                    ? \"nex-workspace-action nex-workspace-action-active shadow-lg\"\n                    : \"nex-workspace-action\",\n            )}\n",
        "new": "            color={active ? \"primary\" : \"neutral\"}\n            variant={active ? \"solid\" : \"outline\"}\n            aria-pressed={active}\n            icon={<span className=\"text-base\">{icon}</span>}\n"
      },
      {
        "at": 564,
        "old": "            <span className=\"text-base\">{icon}</span>\n            <span>{label}</span>\n        </button>\n",
        "new": "            {label}\n        </FDButton>\n"
      },
      {
        "at": 609,
        "old": "        <button\n",
        "new": "        <FDIconButton\n            asMotion={false}\n"
      },
      {
        "at": 614,
        "old": "            className={cx(\n                \"grid h-11 w-11 shrink-0 place-items-center rounded-2xl border text-lg transition\",\n                active\n                    ? \"nex-workspace-action nex-workspace-action-active shadow-lg\"\n                    : \"nex-workspace-action\",\n            )}\n            aria-label={label}\n",
        "new": "            variant={active ? \"primary\" : \"outline\"}\n            className=\"shrink-0\"\n            style={{ width: 44, height: 44 }}\n            ariaLabel={label}\n"
      },
      {
        "at": 619,
        "old": "        >\n            {icon}\n        </button>\n",
        "new": "            icon={icon}\n        />\n"
      },
      {
        "at": 667,
        "old": "                <button\n",
        "new": "                <FDIconButton\n                    asMotion={false}\n"
      },
      {
        "at": 671,
        "old": "                    className=\"grid h-9 w-9 shrink-0 place-items-center rounded-full border nex-workspace-action shadow-sm transition\"\n                    aria-label={`Chiudi ${title}`}\n                >\n                    <MdClose />\n                </button>\n",
        "new": "                    variant=\"outline\"\n                    className=\"shrink-0\"\n                    style={{ width: 36, height: 36 }}\n                    ariaLabel={`Chiudi ${title}`}\n                    icon={<MdClose />}\n                />\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionPresentation.ts": {
    "before": "9d9ebad29896ddbe3e8958cced22c52596bdfb7a35a1a5a4ac26fe5428944e42",
    "after": "291924f931e342147ef60de255aa87cc2b93a0b493e1e3b50c9f0e0535d9108a",
    "edits": [
      {
        "at": 107,
        "old": "",
        "new": "    // P05.6: native operational tables and actual consumer toolbars/tabs.\n    // Row and column geometry remain owned by the table; no layout engine changes.\n    \".nex-fd-evo-native-table > thead\": {\n        backgroundImage: v(\"material-satin\"), boxShadow: \"inset 0 -1px 0 var(--nex-color-border)\",\n    },\n    \".nex-fd-evo-native-table > thead th\": { fontSize: v(\"metadata-size\"), fontWeight: 600, letterSpacing: \".035em\", textTransform: \"none\" },\n    \".nex-fd-evo-native-table > tbody > tr\": { transition: `background-color ${timing}, box-shadow ${timing}` },\n    \".nex-fd-evo-native-table > tbody > tr:hover\": { boxShadow: \"inset 0 0 0 1px var(--nex-color-border-strong)\" },\n    \".nex-fd-evo-native-table > tbody > tr:focus-within\": { boxShadow: \"inset 3px 0 0 var(--nex-color-accent)\" },\n    \".nex-fd-evo-tablist\": { borderRadius: v(\"panel-radius\") },\n    \".nex-fd-evo-tab[aria-selected=true]\": { boxShadow: \"inset 0 -2px 0 currentColor\", fontWeight: 600 },\n    \".nex-fd-evo-operational-toolbar.nex-fd-box\": { borderRadius: v(\"panel-radius\"), backgroundImage: v(\"material-satin\") },\n    \".nex-fd-evo-workspace-input\": { minHeight: v(\"control-height\"), borderRadius: v(\"control-radius\"), fontSize: v(\"body-size\"), boxSizing: \"border-box\", transition },\n"
      },
      {
        "at": 124,
        "old": "",
        "new": "        \".nex-fd-evo-native-table > tbody > tr, .nex-fd-evo-workspace-input\": { transition: \"none !important\" },\n"
      }
    ]
  }
};
function undoRollout(f,s,strict=false) {
    s=require('./functional-motion-contract.cjs').undoFunctionalMotion(f,s,false);
    const e=contracts[f]; if(!e)return s;
    if(strict)assert.equal(hash(s),e.after,f+' P05.6 postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...e.edits].reverse()) {
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[];
        const o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        if(!strict && lines.slice(edit.at,edit.at+n.length).join('')!==edit.new)return s;
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,f+' P05.6 changed hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const old=lines.join(''); if(strict)assert.equal(hash(old),e.before,f+' P05.6 preimage drift'); return old;
}
module.exports={contracts,undoRollout};
