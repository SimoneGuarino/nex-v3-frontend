"use strict";
// Exact inverse of GN-01.2b KPI edits, only for older presentation contracts.
// Other changes remain visible to the original fingerprint/attribute tests.
const assert=require("node:assert/strict");
const contracts = {
  "apps/nex-legacy/src/layouts/quotazioni/components/StatsPanel.tsx": {
    "beforeSha256": "41da756ec8ab7fa97d2ef9b101d5e7a8467a40936fa2aa4a3e08536b09c2e59c",
    "afterSha256": "3ae3ca5e71512aff617faa29712ac3ac3e9d7a22de7568eb16615b3b29be68c8",
    "edits": [
      {
        "before": "\ninterface StatsPanelProps {\n    userDetails?: any;\n\n    /**\n",
        "after": "\ninterface StatsPanelProps {\n    userId: string;\n    mode: \"ADMIN\" | \"AGENT\" | \"BUYER\";\n\n    /**\n"
      },
      {
        "before": "}\n\nexport function StatsPanel({ userDetails, filters }: StatsPanelProps) {\n    const mese = getMonthName();\n\n    const userKey: string | undefined = userDetails?.id ?? userDetails?._id;\n    const ruolo: string = String(userDetails?.ruolo ?? \"\").trim();\n\n    const [isStatsPanelCollapsed, setIsStatsPanelCollapsed] = useState<boolean>(false);\n",
        "after": "}\n\nexport function StatsPanel({ userId, mode, filters }: StatsPanelProps) {\n    const mese = getMonthName();\n\n    const userKey = userId;\n\n    const [isStatsPanelCollapsed, setIsStatsPanelCollapsed] = useState<boolean>(false);\n"
      },
      {
        "before": "\n    const resolvedTopOperatorView = useMemo<\"agent\" | \"buyer\">(() => {\n        if (ruolo === \"Buyer\") return \"agent\";\n        return showAgent ? \"agent\" : \"buyer\";\n    }, [ruolo, showAgent]);\n\n    // 1) KPI quotazioni\n",
        "after": "\n    const resolvedTopOperatorView = useMemo<\"agent\" | \"buyer\">(() => {\n        if (mode === \"BUYER\") return \"agent\";\n        if (mode === \"AGENT\") return \"buyer\";\n        return showAgent ? \"agent\" : \"buyer\";\n    }, [mode, showAgent]);\n\n    // 1) KPI quotazioni\n"
      },
      {
        "before": "                        <PannelloTopOperator\n                            mese={mese}\n                            userDetails={userDetails}\n                            showAgent={showAgent}\n                            onToggleAgent={toggleAgentView}\n                            showChart={showTopChart}\n",
        "after": "                        <PannelloTopOperator\n                            mese={mese}\n                            canSwitch={mode === \"ADMIN\"}\n                            showAgent={resolvedTopOperatorView === \"agent\"}\n                            onToggleAgent={toggleAgentView}\n                            showChart={showTopChart}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/PannelloTopOperator.tsx": {
    "beforeSha256": "01964fa884a6bfcb111b57daa008989ef833ad3d6777b34bfc90b50187ed3cf9",
    "afterSha256": "4be88936576b4333bf8b6ac9cb0a35f030cd7d7128ee93faab77e2c1bb12c802",
    "edits": [
      {
        "before": "interface PannelloTopOperatorProps {\n    mese: string;\n    userDetails?: any;\n    showAgent: boolean;\n    onToggleAgent: () => void;\n",
        "after": "interface PannelloTopOperatorProps {\n    mese: string;\n    canSwitch: boolean;\n    showAgent: boolean;\n    onToggleAgent: () => void;\n"
      },
      {
        "before": "export function PannelloTopOperator({\n    mese,\n    userDetails,\n    showAgent,\n    onToggleAgent,\n",
        "after": "export function PannelloTopOperator({\n    mese,\n    canSwitch,\n    showAgent,\n    onToggleAgent,\n"
      },
      {
        "before": "}: PannelloTopOperatorProps) {\n    const [topN, setTopN] = useState<number>(10);\n\n    const canSwitch =\n        userDetails?.ruolo === \"Dev\" ||\n        userDetails?.ruolo === \"Admin\" ||\n        userDetails?.ruolo === \"Amministrativo\";\n\n    const totalValue = Number(kpi?.totalValue ?? 0);\n",
        "after": "}: PannelloTopOperatorProps) {\n    const [topN, setTopN] = useState<number>(10);\n\n    const totalValue = Number(kpi?.totalValue ?? 0);\n"
      },
      {
        "before": "                <h1 className=\"text-sm\">\n                    {\" \"}\n                    {userDetails?.ruolo === \"Buyer\"\n                        ? `Top Agent (${mese})`\n                        : userDetails?.ruolo === \"Commerciale\"\n                            ? `${showAgent ? \"Top Agent\" : \"Top Buyer\"} (${mese})`\n                            : `${showAgent ? \"Top Agent\" : \"Top Buyer\"} (${mese})`}\n                </h1>\n\n",
        "after": "                <h1 className=\"text-sm\">\n                    {\" \"}\n                    {`${showAgent ? \"Top Agent\" : \"Top Buyer\"} (${mese})`}\n                </h1>\n\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx": {
    "beforeSha256": "2b5075e06372c6bb82fe92c266ef598d76f07bdc22e7a324f8af0408146a7926",
    "afterSha256": "aa1eb612bf53c8affcee7a8d1cda75e73be6e44cb6687030636c1330ee440deb",
    "edits": [
      {
        "before": "    const isBuyerMode = isAuthzReady && hasCap(CAPS.QUOTAZIONI_BUYER_MODE);\n    const isAgent = isAdminDevLifecycle || isCommercialRole;\n    const tourPersona = resolveQuotationTourPersona(hasCap);\n    const isAgentManager = isCommercialRole && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);\n",
        "after": "    const isBuyerMode = isAuthzReady && hasCap(CAPS.QUOTAZIONI_BUYER_MODE);\n    const isAgent = isAdminDevLifecycle || isCommercialRole;\n    const kpiMode = isAdminDevLifecycle ? \"ADMIN\" : isCommercialRole ? \"AGENT\" : isBuyerMode ? \"BUYER\" : null;\n    const tourPersona = resolveQuotationTourPersona(hasCap);\n    const isAgentManager = isCommercialRole && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);\n"
      },
      {
        "before": "                    <div className={view === \"main\" ? \"contents\" : \"hidden\"}>\n                        <>\n                            {visibilityMode === \"OPERATIONAL\" && (\n                                <StatsPanel userDetails={userDetails} filters={statsFilters} />\n                            )}\n\n",
        "after": "                    <div className={view === \"main\" ? \"contents\" : \"hidden\"}>\n                        <>\n                            {visibilityMode === \"OPERATIONAL\" && kpiMode && userDetails?.authz?.activeGroupId && (\n                                <StatsPanel\n                                    key={JSON.stringify([actorId, userDetails.authz.activeGroupId, kpiMode, userDetails.authz.version, userDetails.authz.caps])}\n                                    userId={actorId}\n                                    mode={kpiMode}\n                                    filters={statsFilters}\n                                />\n                            )}\n\n"
      }
    ]
  }
};
function undoQuotationKpiChanges(f,source){
  let body=source.replace(/\r\n/g,"\n");
  for(const edit of [...(contracts[f]?.edits ?? [])].reverse()){
    assert.equal(body.split(edit.after).length-1,1,`${f}: KPI edit drift`);
    body=body.replace(edit.after,edit.before);
  }
  return body;
}
module.exports={contracts,undoQuotationKpiChanges};
