// Only reverse the reviewed group-native changes for historical presentation fingerprints.
const assert = require("node:assert/strict");
const edits = {
  "apps/nex-legacy/src/layouts/quotazioni/pages/quotationDetails.tsx": [
    {
      "offset": 4449,
      "before": "import { CheckRole } from \"utils/checkRole\";\n",
      "after": "import { resolveQuotationDetailMode, canBuyerOperateDetailRow } from \"authz/policies/quotationDetailAccess\";\nimport { resolveQuotationTourPersona } from \"../tour/viewerPersona\";\n"
    },
    {
      "offset": 5362,
      "before": "import type { Role } from \"tour/types\";\n",
      "after": ""
    },
    {
      "offset": 5405,
      "before": "",
      "after": "import { useUserContext } from \"context/UserContext\";\n"
    },
    {
      "offset": 11327,
      "before": "const BuyerDelegationNotice: React.FC<{ row: any; userState: any }> = ({ row, userState }) => {\n    const isBuyerActor = userState?.details?.ruolo === CheckRole(2);\n",
      "after": "const BuyerDelegationNotice: React.FC<{ row: any; isBuyerActor: boolean }> = ({ row, isBuyerActor }) => {\n"
    },
    {
      "offset": 11590,
      "before": "        isBuyerActor && activeContext?.mode === \"DELEGATED\" && activeContext?.delegation\n",
      "after": "        isBuyerActor && activeContext?.canOperate === true && activeContext?.mode === \"DELEGATED\" && activeContext?.delegation\n"
    },
    {
      "offset": 15458,
      "before": "",
      "after": "    const [session] = useUserContext();\n    const details = session?.details;\n    // Unmount previous rows, draft inputs and in-flight work on authority changes.\n    const contextKey = JSON.stringify([details?._id, details?.authz?.tenant,\n        details?.authz?.activeGroupId, details?.authz?.caps]);\n    return <QuotationDetailsContext key={contextKey} />;\n}\n\nfunction QuotationDetailsContext() {\n"
    },
    {
      "offset": 22837,
      "before": "    const ruolo = (userState?.details?.ruolo as string) ?? \"\";\n    const { isCad, isBuyer, lockInteractions, shouldDisableTourSendNoteButton } =\n",
      "after": "    const actorMode = resolveQuotationDetailMode(isAuthzReady ? userState : null);\n    const isBuyer = actorMode === \"BUYER\";\n    const isAgent = actorMode === \"AGENT\";\n    const tourPersona = resolveQuotationTourPersona(cap => actorMode !== \"NONE\" && hasCap(cap));\n    const { isCad, lockInteractions, shouldDisableTourSendNoteButton } =\n"
    },
    {
      "offset": 23277,
      "before": "            role: ruolo,\n",
      "after": "            role: tourPersona,\n"
    },
    {
      "offset": 29191,
      "before": "            viewerRole: (userState?.details?.ruolo as string) ?? \"\",\n",
      "after": "            viewerRole: tourPersona,\n"
    },
    {
      "offset": 29269,
      "before": "    }, [quotationId, userState?.details?.ruolo, searchDebounced]);\n",
      "after": "    }, [quotationId, tourPersona, searchDebounced]);\n"
    },
    {
      "offset": 30990,
      "before": "        role: (userState?.details?.ruolo as Role) ?? \"Tester\",\n",
      "after": "        role: tourPersona,\n"
    },
    {
      "offset": 35800,
      "before": "    /**\n     * Compatibility adapter per il pannello prodotto legacy.\n     *\n     * `ProductsDetails` abilita storicamente le azioni Buyer confrontando\n     * `product.codice_buyer` con `userState.details.codici.buyer`.\n     * Per una riga delegata non alteriamo né il prodotto né il contesto utente\n     * globale: passiamo soltanto al pannello una view locale in cui il codice\n     * buyer operativo coincide con il titolare della riga, ma esclusivamente\n     * quando il backend ha restituito `buyerWorkContext.canOperate=true`.\n     *\n     * L'autorizzazione definitiva resta comunque server-side.\n     */\n    const productPanelUserState = useMemo(() => {\n        const buyerContext = (openProductQtsSettings as any)?.buyerWorkContext;\n        if (\n            !userState ||\n            userState?.details?.ruolo !== CheckRole(2) ||\n            buyerContext?.mode !== \"DELEGATED\" ||\n            buyerContext?.canOperate !== true\n        ) {\n            return userState;\n        }\n\n        const assignedBuyerCode = String(\n            buyerContext?.assignedBuyerCode ?? openProductQtsSettings?.codice_buyer ?? \"\"\n        ).trim();\n        if (!assignedBuyerCode) return userState;\n\n        return {\n            ...userState,\n            details: {\n                ...userState.details,\n                codici: {\n                    ...(userState.details?.codici ?? {}),\n                    buyer: assignedBuyerCode,\n                },\n            },\n        };\n    }, [openProductQtsSettings, userState]);\n",
      "after": "    // Il codice operativo e la delega sono autorizzazioni della riga, non ruoli utente.\n    const buyerCanOperate = canBuyerOperateDetailRow(\n        actorMode,\n        openProductQtsSettings,\n        currentBuyerCode,\n    );\n"
    },
    {
      "offset": 62723,
      "before": "                                    isAgent={(userState && userState?.details?.ruolo == CheckRole(3)) ?? false}\n",
      "after": "                                    isAgent={isAgent}\n"
    },
    {
      "offset": 76384,
      "before": "            <BuyerDelegationNotice row={openProductQtsSettings} userState={userState} />\n",
      "after": "            <BuyerDelegationNotice row={openProductQtsSettings} isBuyerActor={isBuyer} />\n"
    },
    {
      "offset": 76750,
      "before": "                isBuyer={(userState && userState?.details?.ruolo == CheckRole(2)) ?? false}\n                isAgent={(userState && userState?.details?.ruolo == CheckRole(3)) ?? false}\n                CheckAdminDev={CheckAdminDev}\n                /* Stato dell'utente */\n                userState={productPanelUserState}\n",
      "after": "                isBuyer={isBuyer}\n                isAgent={isAgent}\n                CheckAdminDev={actorMode === \"ADMIN\"}\n                buyerCanOperate={buyerCanOperate}\n"
    }
  ],
  "apps/nex-legacy/src/layouts/quotazioni/sidePanel/productsDetails.tsx": [
    {
      "offset": 1371,
      "before": "import { UserState } from \"types/UserContext\";\n",
      "after": "import { resolveQuotationProductActions } from \"authz/policies/quotationDetailAccess\";\n"
    },
    {
      "offset": 2813,
      "before": "    /** true se Buyer/Admin/Dev (CheckAdminDev) */\n",
      "after": "    /** Modalita Buyer del contesto attivo. */\n"
    },
    {
      "offset": 6559,
      "before": "    userState?: UserState | null;\n",
      "after": "    buyerCanOperate: boolean;\n"
    },
    {
      "offset": 111982,
      "before": "    userState,\n",
      "after": "    buyerCanOperate,\n"
    },
    {
      "offset": 121346,
      "before": "    /** Definisce lo stato di lock della quotazione quando la quotazione assume questi stati esplicitati */\n    const isQtsLockedState = ['OK', 'KO', 'VALIDAZIONE', 'BOZZA'].includes(qtsState ?? '');\n    const isBuyerFlowState =\n        stato === \"ATTESA_VALUTAZIONE\" ||\n        stato === \"CONTROPROPOSTA_RICHIESTA\" ||\n        stato === \"ATTESA_APPROVAZIONE\" ||\n        stato === \"CONTROPROPOSTA_INVIATA\";\n\n\n    /**\n     * Mostra le azioni del buyer quando:\n     - la quotazione è in uno stato di flusso buyer (ATTESA_VALUTAZIONE, CONTROPROPOSTA_RICHIESTA, ATTESA_APPROVAZIONE, CONTROPROPOSTA_INVIATA)\n     - l'utente è un buyer con lo stesso codice buyer o un admin/dev\n     - e non è in stato di blocco (es. APPROVATA, VALIDAZIONE, RIFIUTATA, BOZZA)\n     */\n    const showBuyerActions = !locked && !isAgent && (CheckAdminDev || (\n        (product && !!userState?.details?.codici?.buyer && product.codice_buyer === userState.details.codici.buyer && isBuyer)\n    )) && isBuyerFlowState && !isQtsLockedState;\n\n    const showAgentActions = (CheckAdminDev || isAgent) && !locked && !isBuyer && !isQtsLockedState;\n    const ruoloLabel = isBuyer ? \"Buyer / Admin / Dev\" : \"Commerciale\";\n",
      "after": "    const { showBuyerActions, showAgentActions, canWriteNote, modeLabel } = resolveQuotationProductActions({\n        isBuyer, isAgent, isAdmin: CheckAdminDev, buyerCanOperate,\n        locked: Boolean(locked), quotationState: qtsState, productState: stato,\n    });\n"
    },
    {
      "offset": 140399,
      "before": "                                        {/* chip ruolo */}\n",
      "after": "                                        {/* Modalita operativa corrente */}\n"
    },
    {
      "offset": 140891,
      "before": "                                                {ruoloLabel}\n",
      "after": "                                                {modeLabel}\n"
    },
    {
      "offset": 144957,
      "before": "                                        {((![\n",
      "after": "                                        {(canWriteNote && (![\n"
    },
    {
      "offset": 146371,
      "before": "                                                        Note per il commerciale (opzionale)\n",
      "after": "                                                        {isAgent ? \"Note per il buyer (opzionale)\" : \"Note per il commerciale (opzionale)\"}\n"
    }
  ]
};
function undoQuotationDetailAccess(f, source) {
    let result = source;
    for (const e of [...(edits[f] || [])].sort((a,b)=>b.offset-a.offset)) {
        assert.equal(result.slice(e.offset,e.offset+e.after.length),e.after,f+": reviewed detail access edit drift");
        result = result.slice(0,e.offset)+e.before+result.slice(e.offset+e.after.length);
    }
    return result;
}
module.exports={undoQuotationDetailAccess};
