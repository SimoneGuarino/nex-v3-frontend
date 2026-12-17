"use strict";
const assert=require("node:assert/strict");
const file="apps/nex-legacy/src/layouts/quotazioni/components/main/DelegationManagerDialog.tsx";
const edits=[
  {
    "before": " *\n * Sicurezza: filtri, overlap e candidati lato FE migliorano l'esperienza ma NON sono enforcement. Orders valida\n * nuovamente principalType, capability, ruoli, intervalli, catene e concorrenza prima della persistenza.\n */\n\n",
    "after": " *\n * Sicurezza: filtri, overlap e candidati lato FE migliorano l'esperienza ma NON sono enforcement. Orders valida\n * nuovamente principalType, capability, appartenenze effettive, intervalli, catene e concorrenza prima della persistenza.\n */\n\n"
  },
  {
    "before": "\nimport { enqueueSnackbar } from \"components/MessageBox\";\nimport { useGeneralDataContext } from \"context/GeneralDataContext\";\nimport { FDDialog } from \"@nex/fd-ui\";\nimport { FDButton } from \"@nex/fd-ui\";\n",
    "after": "\nimport { enqueueSnackbar } from \"components/MessageBox\";\nimport { useUserContext } from \"context/UserContext\";\nimport { FDDialog } from \"@nex/fd-ui\";\nimport { FDButton } from \"@nex/fd-ui\";\n"
  },
  {
    "before": "}\n\nexport default function DelegationManagerDialog({\n    open,\n    onClose,\n",
    "after": "}\n\nexport default function DelegationManagerDialog(props: Props) {\n    const [userState] = useUserContext();\n    const details = userState?.details;\n    if (!details?.authz?.activeGroupId || !props.allowedPrincipalTypes?.length) return null;\n    return <DelegationManagerDialogContent\n        key={JSON.stringify([details._id, details.authz.tenant, details.authz.activeGroupId, props.allowedPrincipalTypes])}\n        {...props}\n    />;\n}\n\nfunction DelegationManagerDialogContent({\n    open,\n    onClose,\n"
  },
  {
    "before": "        preview: (delegate: string, principal: string) => `${delegate} potrà creare e lavorare solo le nuove Quotazioni nate durante questa sostituzione. Clienti, ownership e KPI resteranno attribuiti a ${principal}.`,\n    }, [isBuyerDelegation]);\n\n    // Per le deleghe Buyer riutilizziamo la stessa fonte canonica già usata\n    // dal resto del modulo Quotazioni per assegnazioni/avatar buyer. In questo\n    // modo il dialog non costruisce una seconda anagrafica potenzialmente divergente.\n    const { globalData } = useGeneralDataContext();\n\n    const abortRef = useRef<AbortController | null>(null);\n",
    "after": "        preview: (delegate: string, principal: string) => `${delegate} potrà creare e lavorare solo le nuove Quotazioni nate durante questa sostituzione. Clienti, ownership e KPI resteranno attribuiti a ${principal}.`,\n    }, [isBuyerDelegation]);\n\n    const abortRef = useRef<AbortController | null>(null);\n"
  },
  {
    "before": "        abortRef.current = controller;\n        setLoading(true);\n        try {\n            const response = await getQuotationDelegations(principalType, controller);\n            setDelegations(Array.isArray(response?.data) ? response.data : []);\n            setCandidates(Array.isArray(response?.candidates) ? response.candidates : []);\n",
    "after": "        abortRef.current = controller;\n        setLoading(true);\n        setCandidates([]);\n        setDelegations([]);\n        try {\n            const response = await getQuotationDelegations(principalType, controller);\n            if (controller.signal.aborted) return;\n            setDelegations(Array.isArray(response?.data) ? response.data : []);\n            setCandidates(Array.isArray(response?.candidates) ? response.candidates : []);\n"
  },
  {
    "before": "    }, [load, open, resetForm]);\n\n    const canonicalBuyerCandidates = useMemo<DelegationCandidate[]>(() => {\n        if (!isBuyerDelegation) return [];\n\n        const byUserId = new Map<string, DelegationCandidate>();\n        for (const buyer of globalData?.buyers ?? []) {\n            const userId = String(buyer?._id ?? \"\").trim();\n            const buyerCode = String(buyer?.codici?.buyer ?? \"\").trim().toUpperCase();\n            if (!userId || !buyerCode) continue;\n\n            const displayName = [buyer?.nome, buyer?.cognome].filter(Boolean).join(\" \").trim()\n                || String(buyer?.username ?? userId);\n\n            byUserId.set(userId, {\n                userId,\n                displayName,\n                username: buyer?.username ?? null,\n                code: buyerCode,\n                buyerCode,\n            });\n        }\n\n        return Array.from(byUserId.values())\n            .sort((a, b) => a.displayName.localeCompare(b.displayName, \"it\"));\n    }, [globalData?.buyers, isBuyerDelegation]);\n\n    /**\n     * Per BUYER l'anagrafica globale resta la fonte dei dati visuali, ma il set finale\n     * viene intersecato con i candidati validati da Orders. In questo modo UI e backend\n     * condividono esattamente la stessa definizione di \"Buyer operativo\" e non è possibile\n     * selezionare un utente che il server rifiuterà al submit.\n     */\n    const effectiveCandidates = useMemo<DelegationCandidate[]>(() => {\n        if (!isBuyerDelegation) return candidates;\n\n        const serverCandidateIds = new Set(candidates.map((candidate) => candidate.userId));\n        return canonicalBuyerCandidates.filter((candidate) => serverCandidateIds.has(candidate.userId));\n    }, [candidates, canonicalBuyerCandidates, isBuyerDelegation]);\n\n    /**\n",
    "after": "    }, [load, open, resetForm]);\n\n    // Orders is the sole authority for the candidate set and operative codes.\n    const effectiveCandidates = candidates;\n\n    /**\n"
  }
];
function undoDelegationChanges(f,source){
 let body=source.replace(/\r\n/g,"\n");
 if(f!==file)return body;
 for(const edit of [...edits].reverse()){
   assert.equal(body.split(edit.after).length-1,1,`${f}: delegation edit drift`);
   body=body.replace(edit.after,edit.before);
 }
 return body;
}
module.exports={file,undoDelegationChanges};
