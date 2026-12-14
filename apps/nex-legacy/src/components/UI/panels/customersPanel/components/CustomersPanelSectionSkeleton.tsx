import React from "react";

export const CustomersPanelSectionSkeleton: React.FC = () => (
    <div className="rounded-2xl border nex-op-section p-4">
        <div className="h-3 w-40 rounded nex-op-skeleton animate-pulse" />
        <div className="mt-4 space-y-2">
            <div className="h-2 w-full rounded nex-op-skeleton animate-pulse" />
            <div className="h-2 w-5/6 rounded nex-op-skeleton animate-pulse" />
        </div>
    </div>
);

