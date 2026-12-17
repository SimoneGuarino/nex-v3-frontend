"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto");
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/OkLinksSidePanel.tsx": {
    "beforeSha256": "0a9c7424b6910e9aa672842a436af4f4051f0c1e4986436d3faa2181fda362fb",
    "afterSha256": "6c9945c71eed8e15ded62e369842984670e876230ae057e7ee8055611a9d489f",
    "edits": [
      {
        "offset": 606,
        "before": "",
        "after": "import { resolveQuotationDetailMode } from \"authz/policies/quotationDetailAccess\";\n"
      },
      {
        "offset": 5642,
        "before": "    const [userContext] = useUserContext() as any;\n    const ruolo = userContext.details.ruolo as string;\n    const isCad = ruolo === \"Commerciale\" || ruolo === \"Admin\" || ruolo === \"Dev\";\n    const isBuyer = ruolo === \"Buyer\";\n",
        "after": "    const [userContext] = useUserContext();\n    const mode = resolveQuotationDetailMode(userContext);\n    const isCad = mode === \"AGENT\" || mode === \"ADMIN\";\n    const isBuyer = mode === \"BUYER\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/internalBar.tsx": {
    "beforeSha256": "4d2783e9e09774394a0fb0eacf1c19f550a8f2c1905014cd6aa325a7f50c28c4",
    "afterSha256": "b074c729a51753be6f53b00896b431482a1af0b4b80fbbd91b9b7dff4e26ef72",
    "edits": [
      {
        "offset": 833,
        "before": "",
        "after": "import { resolveQuotationDetailMode } from \"authz/policies/quotationDetailAccess\";\n"
      },
      {
        "offset": 2299,
        "before": "    const [userContext] = useUserContext() as any;\n    const ruolo = userContext.details.ruolo as string;\n    const isCad = ruolo === \"Commerciale\" || ruolo === \"Admin\" || ruolo === \"Dev\";\n    const isBuyer = ruolo === \"Buyer\";\n",
        "after": "    const [userContext] = useUserContext();\n    const mode = resolveQuotationDetailMode(userContext);\n    const isCad = mode === \"AGENT\" || mode === \"ADMIN\";\n    const isBuyer = mode === \"BUYER\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/main/TableSubObj.tsx": {
    "beforeSha256": "cf8d1a3ec998ca1cc50bd5818439524c4f14780ca1bd08ed37b846c61d89b737",
    "afterSha256": "b48c4fb41ec79e47f6c596997cddcf936b7279e6d154a7853a77f2eaa38349bf",
    "edits": [
      {
        "offset": 943,
        "before": "",
        "after": "import { resolveQuotationDetailMode } from \"authz/policies/quotationDetailAccess\";\n"
      },
      {
        "offset": 12179,
        "before": "    const [userContext] = useUserContext() as any;\n    const ruolo = userContext.details.ruolo as string;\n",
        "after": "    const [userContext] = useUserContext();\n    const mode = resolveQuotationDetailMode(userContext);\n"
      },
      {
        "offset": 12411,
        "before": "    const isCad = ruolo === \"Commerciale\" || ruolo === \"Admin\" || ruolo === \"Dev\";\n",
        "after": "    const isCad = mode === \"AGENT\" || mode === \"ADMIN\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/main/filters.tsx": {
    "beforeSha256": "90395ce40eae2a66bf9bc3c14054111c197ec1c18f89d049a4193b54a8188e85",
    "afterSha256": "c3a43a225b68c74cdd8c7f70da10f01dbc9c909705766748c3f59fcf1eb57e2c",
    "edits": [
      {
        "offset": 362,
        "before": "",
        "after": "import { resolveQuotationDetailMode } from \"authz/policies/quotationDetailAccess\";\n"
      },
      {
        "offset": 2773,
        "before": "    const [userContext] = useUserContext() as any;\n    const ruolo = userContext.details.ruolo as string;\n",
        "after": "    const [userContext] = useUserContext();\n    const mode = resolveQuotationDetailMode(userContext);\n"
      },
      {
        "offset": 3005,
        "before": "    const isCad = ruolo === \"Commerciale\" || ruolo === \"Admin\" || ruolo === \"Dev\";\n    const isBuyer = ruolo === \"Buyer\";\n",
        "after": "    const isCad = mode === \"AGENT\" || mode === \"ADMIN\";\n    const isBuyer = mode === \"BUYER\";\n"
      },
      {
        "offset": 10218,
        "before": "            {ruolo === \"Buyer\" ? (\n",
        "after": "            {mode === \"BUYER\" ? (\n"
      },
      {
        "offset": 11125,
        "before": "            ) : ruolo === \"Commerciale\" ? (\n",
        "after": "            ) : mode === \"AGENT\" ? (\n"
      },
      {
        "offset": 12090,
        "before": "            ) : (\n                // filtro commerciale e buyers per altri ruoli\n",
        "after": "            ) : mode === \"ADMIN\" ? (\n                // Entrambi i filtri per la modalit\u00e0 amministrativa\n"
      },
      {
        "offset": 14086,
        "before": "            )}\n",
        "after": "            ) : null}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/hook/useQuotation.ts": {
    "beforeSha256": "a3429a99546d561c5b291d00d3918ef427d69fe02dcde335b85444017c382e1e",
    "afterSha256": "6c5a0c9d8b7c293be8f17ff32ca4d8712f579610f611f0ad56a9e8e3e005eb79",
    "edits": [
      {
        "offset": 3381,
        "before": "     * Le cache Quotazioni sono module-scoped e sopravvivono al role switch.\n     * La chiave deve quindi includere almeno identit\u00e0 + ruolo attivo + versione AuthZ\n",
        "after": "     * Le cache Quotazioni sono module-scoped e sopravvivono al group switch.\n     * La chiave deve quindi includere almeno identit\u00e0 + gruppo attivo + versione AuthZ\n"
      },
      {
        "offset": 3994,
        "before": "        String(userState?.details?.ruolo ?? \"\"),\n",
        "after": ""
      },
      {
        "offset": 4167,
        "before": "",
        "after": "        [...(userState?.details?.codici?.ulterioriAgente ?? [])].sort(),\n"
      },
      {
        "offset": 12335,
        "before": "            // Cambiare ruolo/capability/codice operativo produce quindi un namespace\n",
        "after": "            // Cambiare gruppo/capability/codice operativo produce quindi un namespace\n"
      },
      {
        "offset": 14308,
        "before": "        // temporaneamente risultati appartenenti al ruolo precedente.\n",
        "after": "        // temporaneamente risultati appartenenti al gruppo precedente.\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/tour/mockQuotation.ts": {
    "beforeSha256": "ac2b64eabd29d0c74eb2e73c767b811966ffe1afd338dc97bcda4201f66449b3",
    "afterSha256": "eb8dec98a0660b34c081f2d5dbdcdeadc51efb4c64dfa5b285e814415b6ffe90",
    "edits": [
      {
        "offset": 562,
        "before": "import { getRolesMappedByIndex } from \"utils/ruoli/index\";\n",
        "after": ""
      },
      {
        "offset": 5586,
        "before": " * - ruolo testuale \"Buyer\"\n * - ruolo numerico che mappa a \"Buyer\" (da REACT_APP_ROLES)\n",
        "after": " * - persona tutorial \"Buyer\" derivata dai PEX\n"
      },
      {
        "offset": 5706,
        "before": "    const roleRaw = String(viewerRole ?? \"\").trim();\n    const roleNorm = roleRaw.toLowerCase();\n\n    if (roleNorm === \"buyer\" || roleNorm.includes(\"buyer\")) return true;\n\n    if (/^\\d+$/.test(roleRaw)) {\n        const label = String(getRolesMappedByIndex()[roleRaw] ?? \"\").trim().toLowerCase();\n        return label === \"buyer\" || label.includes(\"buyer\");\n    }\n\n    return false;\n",
        "after": "    return viewerRole === \"Buyer\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/tour/runtime.ts": {
    "beforeSha256": "134340b6f22695e949738e9a1fd4cfcf39717164d0cfe0a46779ccbed3fcd165",
    "afterSha256": "c0919bc53bedc1c973cd5d784607e9430842f85cf6f83890ffde02bba0e8d1cb",
    "edits": [
      {
        "offset": 278,
        "before": "import { getRolesMappedByIndex } from \"utils/ruoli/index\";\n",
        "after": ""
      },
      {
        "offset": 5320,
        "before": " * (Commerciale/Admin/Dev), anche quando il ruolo arriva come indice numerico.\n",
        "after": " * (Commerciale/Admin/Dev), usando esclusivamente la persona del tutorial derivata dai PEX.\n"
      },
      {
        "offset": 5628,
        "before": "    const roleRaw = String(viewerRole ?? \"\").trim();\n    const roleNorm = roleRaw.toLowerCase();\n\n    if (\n        roleNorm === \"commerciale\" ||\n        roleNorm === \"admin\" ||\n        roleNorm === \"dev\"\n    ) {\n        return true;\n    }\n\n    if (/^\\d+$/.test(roleRaw)) {\n        const mapped = String(getRolesMappedByIndex()[roleRaw] ?? \"\").trim().toLowerCase();\n        return mapped === \"commerciale\" || mapped === \"admin\" || mapped === \"dev\";\n    }\n\n    return false;\n",
        "after": "    return viewerRole === \"Commerciale\" || viewerRole === \"Admin\" || viewerRole === \"Dev\";\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/utils/quotationListState.ts": {
    "beforeSha256": "fce43ff8a00215bf70cb2a5a1f468c779b9726d6a4314714bda459e5bcad9d40",
    "afterSha256": "3cf501ce06b9c75c4b1ebe6c285c65b9c5b1ffcc6799675743d9a47ab157de01",
    "edits": [
      {
        "offset": 203,
        "before": "    ruolo?: unknown;\n",
        "after": "    authz?: { tenant?: unknown; activeGroupId?: unknown; caps?: unknown } | null;\n    codici?: { buyer?: unknown; agente?: unknown; ulterioriAgente?: unknown } | null;\n"
      },
      {
        "offset": 605,
        "before": " * Cambiando utente o ruolo, la workspace deve ripartire dallo stato iniziale.\n",
        "after": " * Cambiando identit\u00e0, tenant, gruppo, capability o codici operativi, la workspace deve ripartire dallo stato iniziale.\n"
      },
      {
        "offset": 805,
        "before": " * azzerare i filtri se il ruolo operativo resta invariato.\n",
        "after": " * azzerare i filtri se il perimetro operativo resta invariato.\n"
      },
      {
        "offset": 957,
        "before": "  return [String(userState?.details?._id ?? \"\"), String(userState?.details?.ruolo ?? \"\")].join(\"|\");\n",
        "after": "  const details = userState?.details;\n  const sorted = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === \"string\"))].sort() : [];\n  return JSON.stringify([\n    String(details?._id ?? \"\"),\n    String(details?.authz?.tenant ?? \"\"),\n    String(details?.authz?.activeGroupId ?? \"\"),\n    sorted(details?.authz?.caps),\n    String(details?.codici?.buyer ?? \"\"),\n    String(details?.codici?.agente ?? \"\"),\n    sorted(details?.codici?.ulterioriAgente),\n  ]);\n"
      }
    ]
  }
};
function undoQuotationResidual(f,source){
  let body=source.replace(/\r\n/g,"\n");
  const c=contracts[f];if(!c)return body;
  assert.equal(hash(body),c.afterSha256,f+": residual candidate drift");
  for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
    assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,f+": residual edit drift");
    body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
  }
  assert.equal(hash(body),c.beforeSha256,f+": residual preimage drift");
  return body;
}
module.exports={contracts,undoQuotationResidual};
