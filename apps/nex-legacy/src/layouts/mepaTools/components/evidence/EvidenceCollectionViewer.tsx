import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiBookOpen, FiExternalLink, FiFileText, FiLayers } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { SidePanelShell } from "@nex/fd-ui";
import {
    SectionContainer,
    SectionHeader,
    SectionPill,
} from "components/UI/panels/customersPanel/components/sectionUi";
import {
    buildEvidenceCollectionViewModel,
    type MepaEvidenceRefLike,
} from "../../utils/evidenceCollection";
import { FDIconButton } from "@nex/fd-ui";

/**
 * Multi-source evidence affordance used for aggregate prose such as "Sintesi gara".
 * It deliberately does not fetch every chunk when the drawer opens: the metadata
 * already carried by evidenceRefs is sufficient to explain provenance. A single
 * indexed excerpt is loaded only when the user asks to inspect that evidence.
 */
export function EvidenceCollectionHint({
    evidenceRefs,
    title = "Fonti della sintesi",
}: {
    evidenceRefs?: MepaEvidenceRefLike[];
    title?: string;
}) {
    const [open, setOpen] = useState(false);
    const vm = useMemo(() => buildEvidenceCollectionViewModel(evidenceRefs), [evidenceRefs]);

    if (!vm.evidenceCount) return null;

    return (
        <>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-3 py-2 dark:border-blue-900/40 dark:bg-blue-950/20">
                <FiBookOpen className="shrink-0 text-blue-500" />
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-neutral-200">{title}</p>
                    <p className="text-[10px] text-slate-500 dark:text-neutral-400">
                        {vm.evidenceCount} {vm.evidenceCount === 1 ? "evidenza" : "evidenze"} · {vm.documentCount}{" "}
                        {vm.documentCount === 1 ? "documento" : "documenti"}
                    </p>
                </div>
                <FDIconButton
                    size="small"
                    icon={<FiExternalLink />}
                    onClick={() => setOpen(true)}
                />
            </div>

            <EvidenceCollectionDrawer
                open={open}
                evidenceRefs={evidenceRefs}
                onClose={() => setOpen(false)}
            />
        </>
    );
}

function EvidenceCollectionDrawer({
    open,
    evidenceRefs,
    onClose,
}: {
    open: boolean;
    evidenceRefs?: MepaEvidenceRefLike[];
    onClose: () => void;
}) {
    const vm = useMemo(() => buildEvidenceCollectionViewModel(evidenceRefs), [evidenceRefs]);

    const openEvidence = (chunkId: string) => {
        onClose();
        // Let this source collection panel exit before the global single-evidence
        // inspector opens, avoiding two side panels competing for the same surface.
        window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("nex:mepa:evidence:open", { detail: { chunkId } }));
        }, 0);
    };

    return (
        <AnimatePresence>
            {open ? (
                <>
                    <motion.div
                        className="fixed inset-0 z-[1490] bg-slate-950/25 backdrop-blur-[2px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        aria-hidden="true"
                    />
                    <div
                        className="fixed inset-0 z-[1500] flex justify-end pointer-events-none"
                        aria-modal="true"
                        role="dialog"
                        aria-label="Fonti utilizzate per la sintesi gara"
                    >
                        <div className="relative ml-auto h-full w-full max-w-xl pointer-events-auto sm:max-w-2xl">
                            <SidePanelShell
                                title="Fonti utilizzate per la sintesi"
                                onClose={onClose}
                                bodyClassName="bg-neutral-100/70 dark:bg-neutral-950/75"
                            >
                                <div className="space-y-4">
                                    <SectionContainer className="overflow-hidden bg-white/90 dark:bg-neutral-900/70">
                                        <SectionHeader
                                            title="Provenienza della sintesi"
                                            description={
                                                vm.evidenceCount > 1
                                                    ? "La sintesi combina più evidenze della gara: nessun singolo estratto rappresenta da solo l’intero testo."
                                                    : "La sintesi dispone di una sola evidenza nel run corrente: l’estratto è un supporto documentale, non una citazione dell’intero testo."
                                            }
                                            icon={<FiLayers className="text-sky-500" />}
                                            rightContent={
                                                <SectionPill tone="neutral">
                                                    {vm.evidenceCount} evidenze · {vm.documentCount} documenti
                                                </SectionPill>
                                            }
                                        />
                                        <div className="p-4 text-[12px] leading-5 text-neutral-600 dark:text-neutral-300">
                                            Apri una singola evidenza per verificare il passaggio documentale che ha contribuito alla sintesi.
                                        </div>
                                    </SectionContainer>

                                    {vm.groups.map((group) => (
                                        <SectionContainer
                                            key={group.key}
                                            className="overflow-hidden bg-white/90 dark:bg-neutral-900/70"
                                        >
                                            <SectionHeader
                                                title={group.documentTitle}
                                                description={group.documentType || "Documento della gara"}
                                                icon={<FiFileText className="text-sky-500" />}
                                                rightContent={
                                                    <SectionPill tone="neutral">
                                                        {group.items.length} {group.items.length === 1 ? "evidenza" : "evidenze"}
                                                    </SectionPill>
                                                }
                                            />
                                            <div className="space-y-3 p-4">
                                                {group.items.map((item, index) => (
                                                    <div
                                                        key={item.key}
                                                        className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/70 dark:bg-neutral-950/50"
                                                    >
                                                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                                                            <span>Evidenza {index + 1}</span>
                                                            {item.page ? <span>· Pagina {item.page}</span> : null}
                                                            {item.sectionTitle ? <span>· {item.sectionTitle}</span> : null}
                                                        </div>
                                                        <p className="mt-2 text-[12px] leading-5 text-neutral-700 dark:text-neutral-200">
                                                            {item.preview || "Estratto disponibile nel viewer documentale."}
                                                        </p>
                                                        <div className="mt-3 flex justify-end">
                                                            {item.chunkId ? (
                                                                <FDButton
                                                                    variant="outline"
                                                                    color="primary"
                                                                    size="small"
                                                                    rightIcon={<FiExternalLink />}
                                                                    onClick={() => openEvidence(item.chunkId as string)}
                                                                >
                                                                    Apri estratto
                                                                </FDButton>
                                                            ) : (
                                                                <span className="text-[10px] text-neutral-400">
                                                                    Estratto puntuale non disponibile
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </SectionContainer>
                                    ))}
                                </div>
                            </SidePanelShell>
                        </div>
                    </div>
                </>
            ) : null}
        </AnimatePresence>
    );
}
