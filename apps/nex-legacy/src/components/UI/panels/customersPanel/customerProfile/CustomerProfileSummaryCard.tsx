import React from "react";
import { SectionActionButton, SectionContainer, SectionHeader } from "../components/sectionUi";
import { getCustomerProfileSummary } from "./api";
import { ProfilazioneNex } from "../sections/ProfilazioneNex";
import { readProfileOverview, type ProfileOverview } from "./summaryOverview";

type Props = {
    customerCode: string;
    detailsOpen: boolean;
    onOpen: () => void;
    onOpenInterview: () => void;
};

/** Independent Registry read; the parent remounts on customer/authorization context changes. */
export const CustomerProfileSummaryCard: React.FC<Props> = ({ customerCode, detailsOpen, onOpen, onOpenInterview }) => {
    const [state, setState] = React.useState<{ code: string; overview: ProfileOverview } | null>(null);
    const [revision, retry] = React.useReducer((value: number) => value + 1, 0);
    React.useEffect(() => {
        if (!customerCode || detailsOpen) return;
        const controller = new AbortController();
        setState({ code: customerCode, overview: { status: "loading" } });
        readProfileOverview(customerCode, controller, getCustomerProfileSummary)
            .then(overview => { if (!controller.signal.aborted) setState({ code: customerCode, overview }); })
            .catch(() => { if (!controller.signal.aborted) setState({ code: customerCode, overview: { status: "error" } }); });
        // Closing the detail revalidates the summary, including direct interview mutations.
        return () => controller.abort();
    }, [customerCode, detailsOpen, revision]);

    const overview: ProfileOverview = state?.code === customerCode ? state.overview : { status: "loading" };
    if (!customerCode || overview.status === "denied") return null;
    if (overview.status === "ready") return (
        <ProfilazioneNex mode="summary" customerCode={customerCode} profile={null} options={null}
            summary={overview.summary} onOpenDetails={onOpen} onOpenInterview={onOpenInterview} />
    );
    return (
        <SectionContainer className="min-w-0" dataTour="scheda-cliente-profilazione-nex">
            <SectionHeader title="Profilazione NEX" description="Profilazione commerciale strutturata e tracciata" />
            <div className="space-y-3 p-4">
                {overview.status === "loading" ? (
                    <p role="status" className="text-xs nex-op-muted">Caricamento riepilogo profilazione...</p>
                ) : overview.status === "error" ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p role="status" className="text-xs nex-op-secondary">Riepilogo temporaneamente non disponibile.</p>
                        <SectionActionButton onClick={retry}>Riprova</SectionActionButton>
                    </div>
                ) : null}
                <SectionActionButton className="w-full" onClick={onOpen}>Apri profilazione</SectionActionButton>
            </div>
        </SectionContainer>
    );
};
