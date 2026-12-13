import React from "react";
import { EmptyState } from "../../components/shared/EmptyState";
import type { WorkspaceSnapshot, WorkspaceTab } from "../../domain/workspace.types";
import { PrequalificationOverview } from "./PrequalificationOverview";
import { Panel } from "layouts/mepaTools/components/shared/Panel";
import {
    FiSearch,
} from "react-icons/fi";

type Props = {
    snapshot?: WorkspaceSnapshot | null;
    setActiveTab?: (tab: WorkspaceTab) => void;
};

function PrequalificationTabComponent({ snapshot, setActiveTab }: Props) {
    const projection = snapshot?.prequalification ?? null;

    if (!projection) {
        return (
            <EmptyState text="Prequalifica non ancora disponibile. La valutazione Vale la pena? viene costruita dal workspace dopo la conclusione della pipeline automatica." />
        );
    }

    return (
        <div className="space-y-4">
            <Panel
                title="Vale la pena?"
                onHoverTitle="La valutazione Vale la pena? viene costruita dal workspace dopo la conclusione della pipeline automatica."
                icon={<FiSearch />}
            >
                <PrequalificationOverview
                    projection={projection}
                    onOpenWorkplan={() => setActiveTab?.("adminDossier")}
                    onOpenProducts={() => setActiveTab?.("products")}
                    onOpenDocuments={() => setActiveTab?.("documents")}
                />
            </Panel>
        </div>
    );
}

export const PrequalificationTab = React.memo(PrequalificationTabComponent);
export default PrequalificationTab;
