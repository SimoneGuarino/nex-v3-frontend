import React from "react";
import { FDSkeleton } from "@nex/fd-ui";

export const CustomersPanelSectionSkeleton: React.FC = () => (
    <div role="status" aria-label="Caricamento sezione cliente" className="rounded-2xl border nex-op-section p-4">
        <FDSkeleton shape="text" className="h-3 w-40" />
        <div className="mt-4 space-y-2">
            <FDSkeleton shape="text" className="h-2 w-full" />
            <FDSkeleton shape="text" className="h-2 w-5/6" />
        </div>
    </div>
);

