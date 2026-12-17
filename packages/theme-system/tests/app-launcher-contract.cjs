const assert = require("node:assert/strict");
const hash = s => require("node:crypto").createHash("sha256").update(s).digest("hex");
const contracts = {
  "packages/fd-ui/src/index.ts": {
    "before": "fd7ef09763b5e371c4c2e874578f96add3c2da89e6413afd12b2e84a548f1ccb",
    "after": "afb93011b8118cfe27282d020eb7719833ec8e0673773719c59e4c700cf8a101",
    "edits": [
      {
        "at": 44,
        "before": "",
        "after": "\nexport { default as FDAppLauncher, type FDAppLauncherProps } from \"./components/UI/menu/FDAppLauncher\";\n"
      }
    ]
  },
  "apps/shell/src/shell/ShellLayout.tsx": {
    "before": "891aac7daf4d1a28b822dbc29c1c12e2a4c297802b425758b0ee5ed535e85c96",
    "after": "90b1f1395162696ea1a8b0d371c6372db3d01a2d2db5af3eace474daf1254f16",
    "edits": [
      {
        "at": 16,
        "before": "import { FDButton, FDIconButton } from \"@nex/fd-ui\";\n",
        "after": "import { FDAppLauncher, FDIconButton } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 21,
        "before": "import { AiOutlineArrowLeft, AiOutlineMessage, AiOutlineSearch } from \"react-icons/ai\";\n",
        "after": "import { AiOutlineMessage, AiOutlineSearch } from \"react-icons/ai\";\n"
      },
      {
        "at": 27,
        "before": "const ReturnIcon = AiOutlineArrowLeft as React.FC<{ size?: number }>;\n",
        "after": ""
      },
      {
        "at": 110,
        "before": "                    <FDButton asMotion={false} type=\"button\" variant=\"ghost\" color=\"neutral\" size=\"sm\"\n                        icon={<ReturnIcon size={16} />} className=\"shrink-0 whitespace-nowrap\"\n                        title=\"Torna al workspace NEX\" onClick={requestReturnToNex}>\n                        Torna a NEX\n                    </FDButton>\n",
        "after": "                    <FDAppLauncher active=\"access\" onSwitch={requestReturnToNex} />\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/index.tsx": {
    "before": "abaaae9096183c056a34881188b49e2d6797ee3710d415c9084afcba4b92b666",
    "after": "e853e83f153c2bab5d001de061dd1f655657d163e40599caf3d75068197ff375",
    "edits": [
      {
        "at": 39,
        "before": "import { FDIconButton, FDButton, ContextMenu } from \"@nex/fd-ui\";\n",
        "after": "import { FDIconButton, FDButton, ContextMenu, FDAppLauncher } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 53,
        "before": "import { clearSession, getAnchorRectFromElement, navigateToApp, toggleGlobalPanel } from \"@nex/shared-platform\";\n",
        "after": "import { clearSession, getAnchorRectFromElement, navigateToApp, navigateToPath, toggleGlobalPanel } from \"@nex/shared-platform\";\n"
      },
      {
        "at": 58,
        "before": "",
        "after": "import { canLaunchAccessBuilder } from \"../Sidenav/appLauncherAccess\";\n"
      },
      {
        "at": 481,
        "before": "",
        "after": "                    <FDAppLauncher active=\"legacy\" onSwitch={canLaunchAccessBuilder(navigationRoutes) ? () => navigateToPath(\"/access-builder\") : undefined} />\n"
      }
    ]
  }
};
function undoAppLauncher(f, source, strict = true) {
    const s = source.replace(/\r\n/g, "\n"), c = contracts[f];
    if (!c || (!strict && hash(s) !== c.after)) return s;
    assert.equal(hash(s), c.after, f + " launcher postimage drift");
    const lines = s.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (const e of [...c.edits].reverse()) {
        const a = e.after.match(/[^\n]*\n|[^\n]+$/g) || [];
        assert.equal(lines.slice(e.at, e.at + a.length).join(""), e.after);
        lines.splice(e.at, a.length, ...(e.before.match(/[^\n]*\n|[^\n]+$/g) || []));
    }
    const result = lines.join("");
    assert.equal(hash(result), c.before, f + " launcher preimage drift");
    return result;
}
module.exports = { contracts, undoAppLauncher };
