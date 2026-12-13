import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
  getMepaTenderSubmissionWorkspace,
  updateMepaTenderSubmissionWorkspaceItem,
} from "../fetchData/mepaAi";
import type { MepaSubmissionWorkspace } from "../types";

type UseMepaSubmissionWorkspaceControllerParams = {
  abortController: MutableRefObject<AbortController | null>;
  tenderId?: string | null;
  setLoading: (loading: string | null) => void;
  refreshWorkspaceData: (tenderId?: string, options?: { force?: boolean }) => Promise<void> | void;
  onCanonicalWorkplanChanged?: () => Promise<void> | void;
};

/**
 * TFC.7 controller for the Submission Workspace.
 *
 * The hook owns only the read-model lifecycle. Persistence stays in the
 * Canonical Workplan stored by the Admin Dossier domain, so no client-side
 * parallel checklist is introduced.
 */
export function useMepaSubmissionWorkspaceController({
  abortController,
  tenderId,
  setLoading,
  refreshWorkspaceData,
  onCanonicalWorkplanChanged,
}: UseMepaSubmissionWorkspaceControllerParams) {
  const requestSeqRef = useRef(0);
  const [submissionWorkspace, setSubmissionWorkspace] = useState<MepaSubmissionWorkspace | null>(null);

  const resetSubmissionWorkspace = useCallback(() => {
    requestSeqRef.current += 1;
    setSubmissionWorkspace(null);
  }, []);

  useEffect(() => {
    resetSubmissionWorkspace();
  }, [tenderId, resetSubmissionWorkspace]);

  const loadSubmissionWorkspace = useCallback(async () => {
    if (!tenderId) return null;
    const requestSeq = ++requestSeqRef.current;
    try {
      setLoading("submission-workspace");
      const res = await getMepaTenderSubmissionWorkspace({ abortController, tenderId });
      const data = res?.data ?? null;
      if (requestSeq === requestSeqRef.current) setSubmissionWorkspace(data);
      return data;
    } catch (error: any) {
      console.error(error);
      const message =
        error?.payload?.error ??
        error?.body?.error ??
        error?.message ??
        "Submission Workspace non disponibile.";
      enqueueSnackbar?.(message, { variant: "warning" } as any);
      return null;
    } finally {
      if (requestSeq === requestSeqRef.current) setLoading(null);
    }
  }, [abortController, tenderId, setLoading]);

  const updateSubmissionWorkspaceItem = useCallback(
    async (
      itemId: string,
      patch: {
        expectedRevision: number;
        status?: "TO_PREPARE" | "IN_PROGRESS" | "TO_VERIFY" | "READY" | "NOT_APPLICABLE" | "BLOCKED";
        notes?: string | null;
        ownerRole?: string | null;
        applicability?: "APPLICABLE" | "TO_VERIFY" | "NOT_APPLICABLE";
        linkedFiles?: string[];
      }
    ) => {
      if (!tenderId || !itemId) return null;
      try {
        setLoading("submission-workspace-item");
        const res = await updateMepaTenderSubmissionWorkspaceItem({
          abortController,
          tenderId,
          itemId,
          patch,
        });
        const data = res?.data ?? null;
        setSubmissionWorkspace(data);
        enqueueSnackbar?.("Attività di submission aggiornata.", { variant: "success" } as any);
        await onCanonicalWorkplanChanged?.();
        await refreshWorkspaceData(tenderId, { force: true });
        return data;
      } catch (error: any) {
        console.error(error);
        const message =
          error?.payload?.error ??
          error?.body?.error ??
          error?.message ??
          "Aggiornamento Submission Workspace non riuscito.";
        enqueueSnackbar?.(message, { variant: "error" } as any);
        return null;
      } finally {
        setLoading(null);
      }
    },
    [abortController, tenderId, setLoading, onCanonicalWorkplanChanged, refreshWorkspaceData]
  );

  return {
    submissionWorkspace,
    loadSubmissionWorkspace,
    updateSubmissionWorkspaceItem,
    resetSubmissionWorkspace,
  };
}
