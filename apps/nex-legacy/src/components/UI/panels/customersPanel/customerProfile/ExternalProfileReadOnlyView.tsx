import React from "react";

import { SectionBlock } from "../components/sectionUi";
import type { CustomerProfileExternalContent } from "./types";
import { ProfileReadOnlyField } from "./ProfileReadOnlyField";

/**
 * La scheda EXTERNAL contiene il contesto generale; le visite commerciali sono
 * entità autonome e vengono visualizzate dal relativo pannello timeline.
 */
export const ExternalProfileReadOnlyView: React.FC<{
    profile: CustomerProfileExternalContent;
    action?: React.ReactNode;
}> = ({ profile, action }) => (
    <SectionBlock title="Contesto generale">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <ProfileReadOnlyField
                label="Nota generale"
                value={profile.general.note}
                multiline
                className="flex-1"
            />
            {action && <div className="flex shrink-0 justify-end">{action}</div>}
        </div>
    </SectionBlock>
);
