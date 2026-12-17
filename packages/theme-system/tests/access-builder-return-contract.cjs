// Exact reversible Shell chrome delta. Do not relax historical hashes.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const hash = s => crypto.createHash("sha256").update(s).digest("hex");
const contract = {
  "path": "apps/shell/src/shell/ShellLayout.tsx",
  "before": "9582a9bea12730d6864fb85a821e4d8deefb4d2577190a401a3b8f397eac462a",
  "after": "891aac7daf4d1a28b822dbc29c1c12e2a4c297802b425758b0ee5ed535e85c96",
  "edits": [
    {
      "at": 7,
      "before": "",
      "after": "    requestReturnToNex,\n"
    },
    {
      "at": 16,
      "before": "import { FDIconButton } from \"@nex/fd-ui\";\n",
      "after": "import { FDButton, FDIconButton } from \"@nex/fd-ui\";\n"
    },
    {
      "at": 21,
      "before": "import { AiOutlineMessage, AiOutlineSearch } from \"react-icons/ai\";\n",
      "after": "import { AiOutlineArrowLeft, AiOutlineMessage, AiOutlineSearch } from \"react-icons/ai\";\n"
    },
    {
      "at": 27,
      "before": "",
      "after": "const ReturnIcon = AiOutlineArrowLeft as React.FC<{ size?: number }>;\n"
    },
    {
      "at": 92,
      "before": "function ShellHeader({ chromeMode, label }: { chromeMode: ShellChromeMode; label: string }) {\n",
      "after": "function ShellHeader({ chromeMode, label, isAccessBuilder }: { chromeMode: ShellChromeMode; label: string; isAccessBuilder: boolean }) {\n"
    },
    {
      "at": 110,
      "before": "                <span className=\"nex-shell-adaptive-label\">{label}</span>\n",
      "after": "                {isAccessBuilder ? (\n                    <FDButton asMotion={false} type=\"button\" variant=\"ghost\" color=\"neutral\" size=\"sm\"\n                        icon={<ReturnIcon size={16} />} className=\"shrink-0 whitespace-nowrap\"\n                        title=\"Torna al workspace NEX\" onClick={requestReturnToNex}>\n                        Torna a NEX\n                    </FDButton>\n                ) : <span className=\"nex-shell-adaptive-label\">{label}</span>}\n"
    },
    {
      "at": 165,
      "before": "            {chromeMode !== \"hidden\" ? <ShellHeader chromeMode={chromeMode} label={activeMicrofrontend?.label ?? \"Workspace\"} /> : null}\n",
      "after": "            {chromeMode !== \"hidden\" ? <ShellHeader chromeMode={chromeMode} label={activeMicrofrontend?.label ?? \"Workspace\"} isAccessBuilder={activeMicrofrontend?.name === MICROFRONTENDS.access.name} /> : null}\n"
    }
  ]
};
function undoAccessBuilderReturn(f, source, strict = true) {
    const s = require("./app-launcher-contract.cjs").undoAppLauncher(f, source, false);
    if (f !== contract.path) return s;
    if (!strict && hash(s) === contract.before) return s;
    assert.equal(hash(s), contract.after, f + " Access Builder return postimage drift");
    const lines = s.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (const edit of [...contract.edits].reverse()) {
        const after = edit.after.match(/[^\n]*\n|[^\n]+$/g) || [];
        const before = edit.before.match(/[^\n]*\n|[^\n]+$/g) || [];
        assert.equal(lines.slice(edit.at, edit.at + after.length).join(""), edit.after);
        lines.splice(edit.at, after.length, ...before);
    }
    const result = lines.join("");
    assert.equal(hash(result), contract.before, f + " Access Builder return preimage drift");
    return result;
}
module.exports = { contract, undoAccessBuilderReturn };
