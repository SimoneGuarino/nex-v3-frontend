const assert=require('node:assert/strict'), crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const contracts={
  "apps/shell/src/shell/ShellLayout.tsx": {
    "beforeSha256": "b361e0b1f9f7aaf6bf0df78c8dad16452774cee75801b19733e75554d8e601b3",
    "afterSha256": "9582a9bea12730d6864fb85a821e4d8deefb4d2577190a401a3b8f397eac462a",
    "edits": [
      {
        "offset": 282,
        "before": "",
        "after": "    requestCommandCenter,\n"
      },
      {
        "offset": 696,
        "before": "import { AiOutlineMessage } from \"react-icons/ai\";\n",
        "after": "import { AiOutlineMessage, AiOutlineSearch } from \"react-icons/ai\";\n"
      },
      {
        "offset": 1029,
        "before": "",
        "after": "const CommandSearchIcon = AiOutlineSearch as React.FC<{ size?: number }>;\n"
      },
      {
        "offset": 4572,
        "before": "",
        "after": "                <FDIconButton asMotion={false} variant=\"text\" icon={<CommandSearchIcon size={20} />} ariaLabel=\"Apri Command Center (Ctrl+K)\" aria-keyshortcuts=\"Control+K Meta+K\" title=\"Command Center · Ctrl+K\" onClick={requestCommandCenter} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/index.tsx": {
    "beforeSha256": "9d4a75b915c2991c67e82b7ce1aacfe163670900b8526cd1c9f6308a58a5d267",
    "afterSha256": "c75cf8c46da198f641e3df1b8dcd67844b819bce0a24e8b746dc627f1808d5d7",
    "edits": [
      {
        "offset": 411,
        "before": "import { AiOutlineMessage, AiOutlineUser } from \"react-icons/ai\";\n",
        "after": "import { AiOutlineMessage, AiOutlineUser, AiOutlineSearch } from \"react-icons/ai\";\n"
      },
      {
        "offset": 1874,
        "before": "import { clearSession, getAnchorRectFromElement, navigateToApp, toggleGlobalPanel } from \"@nex/shared-platform\";\n",
        "after": "import { clearSession, getAnchorRectFromElement, navigateToApp, toggleGlobalPanel, requestCommandCenter } from \"@nex/shared-platform\";\n"
      },
      {
        "offset": 2462,
        "before": "",
        "after": "const CommandSearchIcon = AiOutlineSearch as React.FC<{ size?: number }>;\n"
      },
      {
        "offset": 20107,
        "before": "",
        "after": "                    <FDIconButton asMotion={false} variant=\"text\" icon={<CommandSearchIcon size={20} />} ariaLabel=\"Apri Command Center (Ctrl+K)\" aria-keyshortcuts=\"Control+K Meta+K\" title=\"Command Center · Ctrl+K\" onClick={requestCommandCenter} />\n"
      }
    ]
  },
  "apps/shell/src/shell/App.tsx": {
    "beforeSha256": "89e86eb0146052a9602b6ebf7465543b30fdbabfc2381c97b973df37cf7c9a7f",
    "afterSha256": "6c298c63ac2371768acdc1f987e4c90ad81045b7ca7cb8e9aa051c95a37aef29",
    "edits": [
      {
        "offset": 632,
        "before": "",
        "after": "import CommandCenter from \"../commands/CommandCenter\";\n"
      },
      {
        "offset": 1541,
        "before": "",
        "after": "                            <CommandCenter />\n"
      }
    ]
  },
  "apps/nex-legacy/src/App.tsx": {
    "beforeSha256": "8a644eba4f1e908337adad773df1d844b2aaaab4bf8bacad9cbaaacc746d8237",
    "afterSha256": "7bdbc07eb2db5802ac863934e7bdee553710e498685edf9f21a2976610d3fa21",
    "edits": [
      {
        "offset": 824,
        "before": "",
        "after": "import LegacyCommandSource from \"runtime/navigation/LegacyCommandSource\";\n"
      },
      {
        "offset": 3695,
        "before": "",
        "after": "                <LegacyCommandSource\n                    token={userContext?.token}\n                    details={userContext?.details}\n                    routes={effectiveRoutes}\n                    ready={navigationRuntimeManaged && !navigationRuntime.loading && !navigationRuntime.error && !navigationRuntime.failedClosed}\n                />\n"
      }
    ]
  },
  "packages/shared-platform/src/index.ts": {
    "beforeSha256": "cab4b47bbd5d2fc9e5fa22804ecbad716dbb7b430ef90f62f63c67226c4040dd",
    "afterSha256": "60aefc62b294c0fb058acbf4ba89121e53d7baa41cf37b8028b12a4fa7646e78",
    "edits": [
      {
        "offset": 260,
        "before": "",
        "after": "export * from \"./commandCenter\";\n"
      }
    ]
  }
};
function undoCommandCenter(f,source) {
 const c=contracts[f];
 if(!c) return source.replace(/\r\n/g,'\n');
 // ac2d2fa: reverse only the exact consolidated Presence Foundation delta.
 if(f==='apps/nex-legacy/src/App.tsx') {
  source=source.replace(/\r\n/g,'\n');
  if(hash(source)==='0c7b8b35913f7bb1e668d71b94d6b3c6761ce4e44196ef1eb9d258972beb9290') {
   const edits=[
    ['const { upsertIncomingMessageFromSocket, setOverviewMessage,','const { setUsersOnline, upsertIncomingMessageFromSocket, setOverviewMessage,'],
    ['                setGSettingsMode={setGSettingsMode}\n                upsertIncomingMessageFromSocket=', '                setGSettingsMode={setGSettingsMode}\n                setUsersOnline={setUsersOnline}\n                upsertIncomingMessageFromSocket=']
   ];
   for(const [current,previous] of edits) {
    assert.equal(source.split(current).length,2,`${f}: Presence delta mismatch`);
    source=source.replace(current,previous);
   }
   assert.equal(hash(source),c.afterSha256,`${f}: Presence preimage drift`);
  }
 }
 const body=require('./navigation-refinement-contract.cjs').undoNavigationRefinement(f,require('./access-builder-return-contract.cjs').undoAccessBuilderReturn(f,source,false),false);
 assert.equal(hash(body),c.afterSha256,`${f}: P06 candidate drift`);
 let result=body;
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(result.slice(e.offset,e.offset+e.after.length),e.after,`${f}: P06 edit mismatch`);
  result=result.slice(0,e.offset)+e.before+result.slice(e.offset+e.after.length);
 }
 assert.equal(hash(result),c.beforeSha256,`${f}: P06 preimage drift`);
 return result;
}
module.exports={contracts,undoCommandCenter};
