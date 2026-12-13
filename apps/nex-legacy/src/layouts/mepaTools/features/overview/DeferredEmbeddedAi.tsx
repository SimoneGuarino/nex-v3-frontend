import React from "react";
import { MepaEmbeddedAiHost } from "../../components/shared/MepaEmbeddedAiHost";
import type { MepaWorkspaceInteractionLock } from "../../utils/workspaceInteractionLock";

type DeferredEmbeddedAiProps = {
    tenderId: string;
    interactionLock?: MepaWorkspaceInteractionLock | null;
};

/**
 * Backward-compatible Overview wrapper around the shared page-docked MEPA AI.
 *
 * Overview keeps viewport-driven lazy mounting so dashboard cards remain cheap
 * during the first render; the dedicated Chat tab reuses the same host eagerly.
 */
export function DeferredEmbeddedAi({ tenderId, interactionLock = null }: DeferredEmbeddedAiProps) {
    return <MepaEmbeddedAiHost tenderId={tenderId} lazyMount interactionLock={interactionLock} />;
}
