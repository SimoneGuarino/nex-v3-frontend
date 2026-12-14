// release/components/ReleaseCard.tsx
import React from "react";
import type { ReleaseNote } from "../fetchdata/getReleaseNotes"; // path ok per il tuo repo
import { m } from "framer-motion";
import { FDBox } from "@nex/fd-ui";
import { MdOutlineKeyboardArrowRight } from "react-icons/md";

const ArrowRightIcon = MdOutlineKeyboardArrowRight as React.FC<React.SVGProps<SVGSVGElement>>;

function fmtDate(d: Date) {
    try { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }); }
    catch { return ""; }
}

const Tag: React.FC<{ fontSize?: "small" | "medium" | "large"; text: string }> = ({ fontSize = "small", text }) => (
    <span className={`px-3 py-0.5 border nex-op-border rounded-xl nex-op-muted
    ${fontSize === "small" ? "text-xs" : fontSize === "medium" ? "text-sm" : "text-base"}`}>
        {text}
    </span>
);

const ReleaseCard: React.FC<{
    note: ReleaseNote;
    onClick: () => void;
}> = ({ note, onClick }) => {
    const effDate = (note.dataUltimaModifica ?? note.dataCreazione) as Date;
    const cover = (note as any).coverUrl as string | undefined; // opzionale

    return (
        <m.div
            whileHover={{ y: -2, scale: 1.002 }}
            transition={{ duration: .25, ease: "easeOut" }}
            className="rounded-2xl p-1"
            style={{ willChange: "transform" }}
        >
            <FDBox
                variant="ghost"
                color="dark"
                className="flex gap-12 items-start w-full p-4 sm:p-6"
            >
                {/* rail sinistra */}
                <div className="flex flex-col items-start gap-2 min-w-[92px] pt-1">
                    <span className="text-sm nex-op-release-version font-bold px-4 py-0.5 rounded-lg">{`v${note.versione}`}</span>
                    <p className="mt-2 text-xs nex-op-secondary">
                        {fmtDate(effDate)}
                    </p>
                </div>

                {/* contenuto */}
                <div className="min-w-0">
                    {/* target/tag row */}
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <Tag fontSize="small" text={note.tags} />
                        {Array.isArray(note.targetUtenti) &&
                            note.targetUtenti.slice(0, 4).map((t, i) => <Tag key={i} fontSize="small" text={t} />)}
                        {Array.isArray(note.targetUtenti) && note.targetUtenti.length > 4 && (
                            <Tag fontSize="small" text={`+${note.targetUtenti.length - 4}`} />
                        )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-2xl font-medium leading-snug nex-op-text">
                            {note.titolo}
                        </h2>
                    </div>

                    {note.descrizione && (
                        <h3 className="mt-2 text-sm nex-op-muted leading-snug">
                            {note.descrizione}
                        </h3>
                    )}

                    {/* target/tag row */}
                    <div onClick={onClick} 
                    className="ml-auto mt-4 text-sm opacity-90 nex-op-accent nex-op-hover-text
                    font-medium cursor-pointer select-none">
                        Read more <ArrowRightIcon className="inline-block ml-1 mb-0.5 size-5" />
                    </div>

                    {/* cover opzionale */}
                    {cover && (
                        <div className="mt-4">
                            <div
                                className="rounded-xl overflow-hidden shadow-2xl"
                                style={{
                                    background:
                                        "var(--nex-gradient-signature)",
                                }}
                            >
                                <img
                                    src={cover}
                                    alt=""
                                    className="w-full h-auto block"
                                    loading="lazy"
                                    style={{ display: "block", transform: "translateZ(0)" }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </FDBox>
        </m.div>
    );
};

export default React.memo(ReleaseCard);