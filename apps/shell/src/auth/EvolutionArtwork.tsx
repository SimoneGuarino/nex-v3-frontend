import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import LiquidOptics from "./LiquidOptics";
import ElasticIdentity from "./ElasticIdentity";
import { useMotionValue, useReducedMotion, useSpring, useTransform, motion, animate } from "framer-motion";

export type EvolutionMode = "idle" | "email" | "password" | "connecting" | "error";

// Matching cubic segments make the generation transition a continuous morph.
const GENERATION_TWO = [-78,-88,-57,-142,63,-141,77,-83,93,-27,24,1,-17,40,-45,67,-80,91,-80,114,-30,114,30,114,80,114];
const GENERATION_THREE = [-78,-102,-44,-143,62,-141,77,-87,92,-33,34,-4,-12,-4,40,-8,97,28,76,80,56,132,-37,145,-78,100];

export function evolutionPath(progress: number): string {
    const t = Math.max(0, Math.min(1, progress));
    const p = GENERATION_TWO.map((value, i) => value + (GENERATION_THREE[i] - value) * t);
    return `M${p[0]} ${p[1]} C${p.slice(2,8).join(" ")} C${p.slice(8,14).join(" ")} C${p.slice(14,20).join(" ")} C${p.slice(20,26).join(" ")}`;
}

const captions: Record<EvolutionMode, [string, string]> = {
    idle: ["Beyond what\nwe were.", "A new generation. An evolving intelligence."],
    email: ["Evolution starts\nwith you.", "One identity. A connected workspace."],
    password: ["Private.\nBy design.", "Your identity comes first."],
    connecting: ["The next\nchapter.", "Connecting to your workspace."],
    error: ["Beyond what\nwe were.", "A new generation. An evolving intelligence."],
};

export default function EvolutionArtwork({ mode }: { mode: EvolutionMode }) {
    const id = `nel-${useId().replace(/:/g, "")}`;
    const reduced = useReducedMotion();
    const [pressed, setPressed] = useState(false);
    const progress = useMotionValue(reduced ? 1 : 0);
    const d = useTransform(progress, evolutionPath);
    const satellites = useTransform(progress, [0, .3, 1], [0, 0, 1]);
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const x = useSpring(rawX, { stiffness: 95, damping: 20 });
    const y = useSpring(rawY, { stiffness: 95, damping: 20 });
    const rotate = useTransform(x, [-18, 18], [-8, 8]);
    const activeAnimation = useRef<{ stop: () => void } | null>(null);
    const surface = useRef<HTMLElement>(null);
    const field = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const introComplete = useRef(false);
    const busy = mode === "connecting";
    const scale = mode === "password" ? .94 : busy ? 1.055 : mode === "email" ? 1.025 : 1;

    useEffect(() => {
        activeAnimation.current?.stop();
        if (reduced) {
            introComplete.current = true;
            progress.set(1);
            return;
        }
        if (mode === "idle" && !introComplete.current) {
            activeAnimation.current = animate(progress, 1, {
                duration: 1.7, ease: [0.4, 0, 0.2, 1],
                onComplete: () => { introComplete.current = true; },
            });
        } else {
            introComplete.current = true;
            activeAnimation.current = mode === "connecting"
                ? animate(progress, [progress.get(), .86, 1], { duration: .85, ease: [0.4, 0, 0.2, 1] })
                : animate(progress, 1, { duration: .32 });
        }
        return () => activeAnimation.current?.stop();
    }, [mode, progress, reduced]);

    function move(event: PointerEvent<HTMLElement>) {
        if (reduced || event.pointerType === "touch") return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - bounds.left) / bounds.width;
        const py = (event.clientY - bounds.top) / bounds.height;
        rawX.set((px - .5) * 36);
        rawY.set((py - .5) * 30);
    }

    function resetPointer() {
        rawX.set(0); rawY.set(0); setPressed(false);
    }

    const [title, description] = captions[mode];
    const fill = (name: string) => `url(#${id}-${name})`;

    return (
        <section ref={surface} className="nel-artwork" data-mode={mode} aria-label="NEX 3 Evolution — identità visiva interattiva" onPointerMove={move} onPointerLeave={resetPointer}>
            <LiquidOptics id={id} reduced={Boolean(reduced)} surface={surface} field={field} stage={stage} />
            <div ref={field} className="nel-optical-field" aria-hidden="true">
                <div className="nel-ambient" />
                {/* Curved light currents share the background optical plane, never the form. */}
                <svg className="nel-trails" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">
                    <defs>
                        <path id={`${id}-trail-a`} d="M-260 135 C-40 -80 155 -30 245 165 S210 475 430 470 S720 230 885 350 S1060 665 1300 490" />
                        <path id={`${id}-trail-b`} d="M-270 710 C-25 910 170 850 270 665 S515 500 650 650 S800 940 1045 790 S1160 560 1310 650" />
                        <path id={`${id}-trail-c`} d="M380 -240 C590 -65 870 -60 925 155 S680 430 850 540 S1080 510 1260 760" />
                        <filter id={`${id}-trail-halo`} x="-45%" y="-45%" width="190%" height="190%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="34" /></filter>
                        <filter id={`${id}-trail-soft`} x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="13" /></filter>
                        <linearGradient id={`${id}-trail-pigment`} x1="0" y1="0" x2="1" y2=".8">
                            <stop stopColor="var(--nel-trail-blue)"/><stop offset=".40" stopColor="var(--nel-trail-pink)"/><stop offset=".68" stopColor="var(--nel-trail-lilac)"/><stop offset="1" stopColor="var(--nel-trail-cyan)"/>
                        </linearGradient>
                        <linearGradient id={`${id}-trail-highlight`} x1="0" y1="0" x2="1" y2="1">
                            <stop stopColor="var(--nel-trail-pink)"/><stop offset=".36" stopColor="var(--nel-trail-pearl)"/><stop offset=".67" stopColor="var(--nel-trail-pink)"/><stop offset="1" stopColor="var(--nel-trail-cyan)"/>
                        </linearGradient>
                    </defs>
                    {(["a", "b", "c"] as const).map((trail) => (
                        <g key={trail} className={`nel-trail nel-trail--${trail}`} fill="none" strokeLinecap="round">
                            <use href={`#${id}-trail-${trail}`} stroke="var(--nel-trail-blue)" strokeWidth="180" opacity=".55" filter={fill("trail-halo")} />
                            <use href={`#${id}-trail-${trail}`} stroke={fill("trail-pigment")} strokeWidth="115" opacity=".92" filter={fill("trail-halo")} />
                            <use href={`#${id}-trail-${trail}`} stroke={fill("trail-highlight")} strokeWidth="34" opacity=".72" filter={fill("trail-soft")} />
                        </g>
                    ))}
                </svg>
                <div className="nel-optical-film" />
            </div>
            <div className="nel-liquid-lens" aria-hidden="true" />
            <div className="nel-art-header"><span>NEX / EVOLUTION</span><span className="nel-generation">Generation 03</span></div>
            <div ref={stage} className="nel-art-stage">
                <svg className="nel-sculpture" viewBox="0 0 720 430" aria-hidden="true" onPointerDown={(event) => {
                    if (reduced || event.button !== 0 || event.pointerType === "touch") return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setPressed(true);
                }} onPointerUp={() => setPressed(false)} onPointerCancel={() => setPressed(false)} onLostPointerCapture={() => setPressed(false)}>
                    <defs>
                        <linearGradient id={`${id}-surface`} x1="0" y1="0" x2="1" y2="1">
                            <stop stopColor="#fbf6ff"/><stop offset=".18" stopColor="#aaa0fa"/><stop offset=".38" stopColor="#f9d5ea"/><stop offset=".55" stopColor="#8c80d7"/><stop offset=".77" stopColor="#a6dbe8"/><stop offset="1" stopColor="#f1e2ff"/>
                        </linearGradient>
                        <linearGradient id={`${id}-edge`} x1=".2" y1="0" x2=".8" y2="1"><stop stopColor="#e5d6ff"/><stop offset=".45" stopColor="#7767b0"/><stop offset="1" stopColor="#95a7d0"/></linearGradient>
                        <linearGradient id={`${id}-light`} x1="0" y1="0" x2=".7" y2="1"><stop stopColor="#fff"/><stop offset=".4" stopColor="#fff" stopOpacity=".10"/><stop offset=".7" stopColor="#fff" stopOpacity=".72"/><stop offset="1" stopColor="#fff" stopOpacity=".03"/></linearGradient>
                        <radialGradient id={`${id}-pearl`} cx=".25" cy=".18" r=".85"><stop stopColor="#fff"/><stop offset=".28" stopColor="#e5d7ff"/><stop offset=".67" stopColor="#a69ad8"/><stop offset="1" stopColor="#a7d8e6"/></radialGradient>
                        <filter id={`${id}-shadow`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="13"/></filter>
                        <filter id={`${id}-soft`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
                    </defs>
                    <ElasticIdentity id={id} mode={mode} reduced={Boolean(reduced)} />
                    <ellipse cx="510" cy="391" rx="115" ry="13" fill="#544275" opacity=".15" filter={fill("shadow")} />
                    <g transform="translate(504 205)">
                        <motion.g style={{ x, y, rotate: reduced ? 0 : rotate }}>
                            <g className="nel-float">
                                <motion.g animate={{ scaleX: pressed ? 1.11 : scale, scaleY: pressed ? .91 : scale }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 180, damping: 16 }}>
                                    <motion.path d={d} transform="translate(12 18)" stroke="#7662ab" opacity=".23" strokeWidth="78" fill="none" strokeLinecap="round" strokeLinejoin="round" filter={fill("shadow")} />
                                    <motion.path d={d} transform="translate(10 12)" stroke={fill("edge")} opacity=".72" strokeWidth="76" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                    <motion.path d={d} stroke={fill("surface")} strokeWidth="76" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".91" />
                                    <motion.path d={d} transform="translate(-7 -9)" stroke={fill("light")} strokeWidth="35" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".65" filter={fill("soft")} />
                                    <motion.path d={d} transform="translate(-15 -17)" stroke={fill("light")} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".75" filter={fill("soft")} />
                                </motion.g>
                            </g>
                        </motion.g>
                    </g>
                    <motion.g style={{ opacity: satellites }} fill={fill("pearl")} stroke="#fff" strokeOpacity=".6">
                        <circle className="nel-satellite nel-satellite-one" cx="357" cy="78" r="13" opacity=".88"/>
                        <circle className="nel-satellite nel-satellite-two" cx="649" cy="285" r="21" opacity=".88"/>
                        <circle cx="633" cy="74" r="5" opacity=".7"/>
                        <circle cx="358" cy="306" r="4" opacity=".65"/>
                    </motion.g>
                </svg>
            </div>
            <div className="nel-art-copy"><h2>{title}</h2><p>{description}</p></div>
        </section>
    );
}
