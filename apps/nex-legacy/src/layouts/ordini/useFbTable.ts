import { useCallback, useEffect, useRef, useState } from "react";
import { authenticatedFetch } from "@nex/shared-platform";
import { enqueueSnackbar } from "components/MessageBox";
import { createFbRequestSlot, emptyFbTable, fbReadRequest, parseFbTable } from "./fbReadContract";
import type { FbProgram } from "./fbReadContract";
import { useFbAccess } from "./useFbFilterOptions";

// Mounted only inside the ready, authorized session boundary.
export function useFbTable(program: FbProgram) {
    const { canView, canManage } = useFbAccess(program);
    const [dataContext, setDataContext] = useState(emptyFbTable);
    const [mainLoad, setMainLoad] = useState(true);
    const [err, setErr] = useState(false);
    const slot = useRef(createFbRequestSlot()).current;

    const load = useCallback(async (agent: string | null = null, filter: unknown = null) => {
        if (!canView) return;
        const controller = slot.begin();
        if (!controller) return;
        setErr(false);
        setMainLoad(true);
        const request = fbReadRequest(program, canManage, agent, filter);
        try {
            const response = await authenticatedFetch(import.meta.env.VITE_API_ORDER + request.path, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(request.body),
                signal: controller.signal,
            }, { source: "legacy-fb-table" });
            const data = parseFbTable(program, await response.json());
            if (slot.isCurrent(controller)) setDataContext(data);
        } catch (error) {
            if (!slot.isCurrent(controller)) return;
            setDataContext(emptyFbTable());
            setErr(true);
            enqueueSnackbar(error instanceof Error ? error.message : "Impossibile caricare gli ordini FB", {
                title: "Ops..", type: "error",
            });
        } finally {
            if (slot.isCurrent(controller)) {
                slot.finish(controller);
                setMainLoad(false);
            }
        }
    }, [program, canView, canManage, slot]);

    useEffect(() => {
        void load();
        return () => slot.cancel();
    }, [load, slot]);

    return { dataContext, setDataContext, mainLoad, err, load };
}
