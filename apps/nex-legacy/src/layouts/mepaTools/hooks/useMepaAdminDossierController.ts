import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
  activateMepaCompanyProfileVersion,
  createMepaCompanyProfileVersion,
  createMepaTenderAdminDossierItem,
  deleteMepaTenderAdminDossierItem,
  exportMepaTenderAdminDossier,
  generateMepaTenderAdminDossier,
  getMepaCompanyProfileActive,
  getMepaTenderAdminDossier,
  listMepaCompanyProfileVersions,
  runMepaTenderAdminFinalCheck,
  updateMepaTenderAdminDossierItem,
} from "../fetchData/mepaAi";
import type { MepaAdminDossierItemStatus, MepaCompanyProfileVersion, MepaTenderAdminDossier } from "../types";

type UseMepaAdminDossierControllerParams = {
  abortController: MutableRefObject<AbortController | null>;
  tenderId?: string | null;
  setLoading: (loading: string | null) => void;
  refreshWorkspaceData: (tenderId?: string, options?: { force?: boolean }) => Promise<void> | void;
};

function downloadTextFile(
  fileName: string,
  content: string,
  mimeType = "text/markdown;charset=utf-8"
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Owns the AI administrative dossier lifecycle.
 *
 * This is the operational layer that turns Renato-style Word checklists into
 * NEX-governed adempimenti: generated synthesis, document checklist, final
 * checks, status updates and export. The hook keeps API side effects outside UI
 * components and guards against stale responses when users switch tender.
 */
export function useMepaAdminDossierController({
  abortController,
  tenderId,
  setLoading,
  refreshWorkspaceData,
}: UseMepaAdminDossierControllerParams) {
  const requestSeqRef = useRef(0);
  const [adminDossier, setAdminDossier] = useState<MepaTenderAdminDossier | null>(null);
  const [companyProfile, setCompanyProfile] = useState<MepaCompanyProfileVersion | null>(null);
  const [companyProfileVersions, setCompanyProfileVersions] = useState<MepaCompanyProfileVersion[]>([]);

  const resetAdminDossier = useCallback(() => {
    requestSeqRef.current += 1;
    setAdminDossier(null);
    setCompanyProfile(null);
    setCompanyProfileVersions([]);
  }, []);

  useEffect(() => {
    resetAdminDossier();
  }, [tenderId, resetAdminDossier]);

  const loadAdminDossier = useCallback(async () => {
    if (!tenderId) return;
    const requestSeq = ++requestSeqRef.current;
    try {
      setLoading("admin-dossier");
      const res = await getMepaTenderAdminDossier({ abortController, tenderId });
      if (requestSeq === requestSeqRef.current) setAdminDossier(res?.data ?? null);
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Fascicolo amministrativo non disponibile.", { variant: "warning" } as any);
    } finally {
      if (requestSeq === requestSeqRef.current) setLoading(null);
    }
  }, [abortController, tenderId, setLoading]);

  const generateAdminDossier = useCallback(
    async (forceRebuild = true) => {
      if (!tenderId) return;
      try {
        setLoading("admin-dossier-generate");
        const res = await generateMepaTenderAdminDossier({
          abortController,
          tenderId,
          forceRebuild,
        });
        const generated = res?.data ?? null;
        setAdminDossier(generated);

        // The generation endpoint may do heavy AI work before persisting the final
        // dossier. Reload the saved document immediately so the UI reflects the
        // canonical Mongo state, metadata and validation computed server-side.
        try {
          const reloaded = await getMepaTenderAdminDossier({ abortController, tenderId });
          setAdminDossier(reloaded?.data ?? generated);
        } catch (reloadError) {
          console.warn("Impossibile ricaricare il fascicolo dopo la generazione", reloadError);
        }

        enqueueSnackbar?.("Fascicolo amministrativo generato dall'AI.", {
          variant: "success",
        } as any);
        await refreshWorkspaceData(tenderId, { force: true });
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Generazione fascicolo amministrativo non riuscita.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
      } finally {
        setLoading(null);
      }
    },
    [abortController, tenderId, setLoading, refreshWorkspaceData]
  );

  const updateAdminDossierItem = useCallback(
    async (
      itemId: string,
      patch: {
        expectedRevision?: number;
        title?: string | null;
        description?: string | null;
        status?: MepaAdminDossierItemStatus;
        notes?: string | null;
        ownerRole?: string | null;
        applicability?: string;
        dueAt?: string | null;
        linkedFiles?: Array<Record<string, any>>;
      }
    ) => {
      if (!tenderId || !itemId) return;
      try {
        setLoading("admin-dossier-item");
        const res = await updateMepaTenderAdminDossierItem({
          abortController,
          tenderId,
          itemId,
          patch,
        });
        setAdminDossier(res?.data ?? null);
        enqueueSnackbar?.("Attività aggiornata.", { variant: "success" } as any);
        await refreshWorkspaceData(tenderId, { force: true });
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Aggiornamento adempimento non riuscito.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
      } finally {
        setLoading(null);
      }
    },
    [abortController, tenderId, setLoading, refreshWorkspaceData]
  );

  const createAdminDossierItem = useCallback(
    async (item: {
      title: string;
      description?: string | null;
      domain: "GENERAL" | "ADMINISTRATIVE" | "TECHNICAL" | "PRODUCT" | "SOURCING" | "ECONOMIC" | "SERVICE_DELIVERY" | "SLA_KPI";
      mandatoryLevel: "MANDATORY" | "CONDITIONAL" | "OPTIONAL";
      decisionRelevance: "GO_NO_GO_INPUT" | "OPERATIONAL_ONLY";
      ownerRole?: string | null;
      notes?: string | null;
    }) => {
      if (!tenderId) return false;
      try {
        setLoading("admin-dossier-item-create");
        const res = await createMepaTenderAdminDossierItem({
          abortController,
          tenderId,
          item,
        });
        setAdminDossier(res?.data ?? null);
        enqueueSnackbar?.("Attività aggiunta alla Checklist Gara.", { variant: "success" } as any);
        await refreshWorkspaceData(tenderId, { force: true });
        return true;
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Creazione attività non riuscita.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
        return false;
      } finally {
        setLoading(null);
      }
    },
    [abortController, tenderId, setLoading, refreshWorkspaceData]
  );


  const deleteAdminDossierItem = useCallback(
    async (itemId: string, expectedRevision?: number) => {
      if (!tenderId || !itemId) return false;
      try {
        setLoading("admin-dossier-item-delete");
        const res = await deleteMepaTenderAdminDossierItem({
          abortController,
          tenderId,
          itemId,
          expectedRevision,
        });
        setAdminDossier(res?.data ?? null);
        enqueueSnackbar?.("Attività rimossa dalla Checklist Gara.", { variant: "success" } as any);
        await refreshWorkspaceData(tenderId, { force: true });
        return true;
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Eliminazione attività non riuscita.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
        return false;
      } finally {
        setLoading(null);
      }
    },
    [abortController, tenderId, setLoading, refreshWorkspaceData]
  );

  const runAdminFinalCheck = useCallback(async () => {
    if (!tenderId) return;
    try {
      setLoading("admin-dossier-final-check");
      const res = await runMepaTenderAdminFinalCheck({ abortController, tenderId });
      setAdminDossier(res?.data ?? null);
      const ready = Boolean(res?.data?.validation?.readyForValidation);
      enqueueSnackbar?.(
        ready
          ? "Controllo finale positivo: pratica pronta per validazione."
          : "Controllo finale completato: restano adempimenti da chiudere.",
        { variant: ready ? "success" : "warning" } as any
      );
      await refreshWorkspaceData(tenderId, { force: true });
    } catch (error: any) {
      console.error(error);
      const message =
        error?.payload?.error ??
        error?.body?.error ??
        error?.message ??
        "Controllo finale adempimenti non riuscito.";
      enqueueSnackbar?.(message, { variant: "error" } as any);
    } finally {
      setLoading(null);
    }
  }, [abortController, tenderId, setLoading, refreshWorkspaceData]);


  const loadCompanyProfile = useCallback(async () => {
    const requestSeq = requestSeqRef.current;
    try {
      const [active, versions] = await Promise.all([
        getMepaCompanyProfileActive({ abortController, companyKey: "FOCELDA" }),
        listMepaCompanyProfileVersions({
          abortController,
          companyKey: "FOCELDA",
          includeArchived: true,
        }),
      ]);
      if (requestSeq === requestSeqRef.current) {
        setCompanyProfile(active?.data ?? null);
        setCompanyProfileVersions(versions?.data ?? []);
      }
    } catch (error) {
      console.error(error);
      enqueueSnackbar?.("Profilo aziendale Focelda non disponibile.", { variant: "warning" } as any);
    }
  }, [abortController]);

  const saveCompanyProfileVersion = useCallback(
    async (params: { profile: Record<string, any>; changeReason?: string | null; activate?: boolean }) => {
      try {
        setLoading("company-profile-save");
        const res = await createMepaCompanyProfileVersion({
          abortController,
          companyKey: "FOCELDA",
          profile: params.profile,
          changeReason: params.changeReason ?? null,
          activate: params.activate ?? true,
        });
        setCompanyProfile(res?.data ?? null);
        await loadCompanyProfile();
        enqueueSnackbar?.(
          params.activate
            ? "Nuova versione profilo Focelda salvata e attivata."
            : "Nuova versione bozza del profilo Focelda salvata.",
          { variant: "success" } as any
        );
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Salvataggio profilo aziendale non riuscito.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
      } finally {
        setLoading(null);
      }
    },
    [abortController, setLoading, loadCompanyProfile]
  );

  const activateCompanyProfile = useCallback(
    async (profileId: string) => {
      if (!profileId) return;
      try {
        setLoading("company-profile-activate");
        const res = await activateMepaCompanyProfileVersion({
          abortController,
          companyKey: "FOCELDA",
          profileId,
        });
        setCompanyProfile(res?.data ?? null);
        await loadCompanyProfile();
        enqueueSnackbar?.("Versione profilo Focelda attivata.", { variant: "success" } as any);
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Attivazione profilo aziendale non riuscita.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
      } finally {
        setLoading(null);
      }
    },
    [abortController, setLoading, loadCompanyProfile]
  );

  const exportAdminDossier = useCallback(async () => {
    if (!tenderId) return;
    try {
      setLoading("admin-dossier-export");
      const res = await exportMepaTenderAdminDossier({ abortController, tenderId });
      if (res?.data?.content) {
        downloadTextFile(
          res.data.fileName || "fascicolo_amministrativo_gara.md",
          res.data.content,
          res.data.mimeType
        );
        enqueueSnackbar?.("Export fascicolo amministrativo generato.", {
          variant: "success",
        } as any);
      }
    } catch (error: any) {
      console.error(error);
      const message =
        error?.payload?.error ??
        error?.body?.error ??
        error?.message ??
        "Export fascicolo amministrativo non riuscito.";
      enqueueSnackbar?.(message, { variant: "error" } as any);
    } finally {
      setLoading(null);
    }
  }, [abortController, tenderId, setLoading]);

  return {
    adminDossier,
    companyProfile,
    companyProfileVersions,
    resetAdminDossier,
    loadAdminDossier,
    loadCompanyProfile,
    saveCompanyProfileVersion,
    activateCompanyProfile,
    generateAdminDossier,
    createAdminDossierItem,
    updateAdminDossierItem,
    deleteAdminDossierItem,
    runAdminFinalCheck,
    exportAdminDossier,
  };
}
