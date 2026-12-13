import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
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
    const id = useId().replace(/:/g, "");
    const reduced = useReducedMotion();
    const [position, setPosition] = useState(100);
    const [pressed, setPressed] = useState(false);
    const [playing, setPlaying] = useState(false);
    const progress = useMotionValue(1);
    const d = useTransform(progress, evolutionPath);
    const satellites = useTransform(progress, [0, .3, 1], [0, 0, 1]);
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const x = useSpring(rawX, { stiffness: 95, damping: 20 });
    const y = useSpring(rawY, { stiffness: 95, damping: 20 });
    const rotate = useTransform(x, [-18, 18], [-8, 8]);
    const activeAnimation = useRef<{ stop: () => void } | null>(null);
    const surface = useRef<HTMLElement>(null);
    const busy = mode === "connecting";
    const scale = mode === "password" ? .94 : busy ? 1.055 : mode === "email" ? 1.025 : 1;

    useEffect(() => {
        const unsubscribe = progress.on("change", (value) => setPosition(Math.round(value * 100)));
        return () => { unsubscribe(); activeAnimation.current?.stop(); };
    }, [progress]);

    useEffect(() => {
        if (mode === "idle" || mode === "error") return;
        activeAnimation.current?.stop();
        setPlaying(false);
        progress.set(1);
        setPosition(100);
    }, [mode, progress]);

    function setGeneration(value: number) {
        activeAnimation.current?.stop();
        setPlaying(false);
        progress.set(value / 100);
        setPosition(value);
    }

    function replay() {
        activeAnimation.current?.stop();
        if (reduced) { setGeneration(100); return; }
        progress.set(0);
        setPlaying(true);
        activeAnimation.current = animate(progress, 1, { duration: 2.4, ease: [0.4, 0, 0.2, 1], onComplete: () => setPlaying(false) });
    }

    function move(event: PointerEvent<HTMLElement>) {
        if (reduced) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - bounds.left) / bounds.width;
        const py = (event.clientY - bounds.top) / bounds.height;
        rawX.set((px - .5) * 36);
        rawY.set((py - .5) * 30);
        surface.current?.style.setProperty("--nel-x", `${px * 100}%`);
        surface.current?.style.setProperty("--nel-y", `${py * 100}%`);
    }

    function resetPointer() {
        rawX.set(0); rawY.set(0); setPressed(false);
        surface.current?.style.removeProperty("--nel-x");
        surface.current?.style.removeProperty("--nel-y");
    }

    const title = position < 20 ? "The foundation." : position < 95 ? "Always evolving." : captions[mode][0];
    const description = position < 95 ? "From structure to intelligence." : captions[mode][1];
    const fill = (name: string) => `url(#${id}-${name})`;

    return (
        <section ref={surface} className="nel-artwork" data-mode={mode} aria-label="NEX Evolution — identità visiva interattiva" onPointerMove={move} onPointerLeave={resetPointer}>
            <div className="nel-ambient" aria-hidden="true" />
            <div className="nel-art-header"><span>NEX / EVOLUTION</span><span className="nel-generation">{position < 5 ? "Generation 02" : position > 95 ? "Generation 03" : "02 → 03"}</span></div>
            <div className="nel-art-stage">
                <svg className="nel-sculpture" viewBox="0 0 480 430" aria-hidden="true" onPointerDown={(event) => {
                    if (reduced || event.button !== 0) return;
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
                    <ellipse cx="246" cy="391" rx="115" ry="13" fill="#544275" opacity=".15" filter={fill("shadow")} />
                    <g transform="translate(240 205)">
                        <motion.g style={{ x, y, rotate: reduced ? 0 : rotate }}>
                            <g className="nel-float">
                                <motion.g animate={{ scaleX: pressed ? 1.11 : scale, scaleY: pressed ? .91 : scale }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 180, damping: 16 }}>
                                    <motion.path d={d} transform="translate(12 18)" stroke="#7662ab" opacity=".23" strokeWidth="78" fill="none" strokeLinecap="round" strokeLinejoin="round" filter={fill("shadow")} />
                                    <motion.path d={d} transform="translate(10 12)" stroke={fill("edge")} strokeWidth="76" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                    <motion.path d={d} stroke={fill("surface")} strokeWidth="76" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                    <motion.path d={d} transform="translate(-7 -9)" stroke={fill("light")} strokeWidth="35" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".65" filter={fill("soft")} />
                                    <motion.path d={d} transform="translate(-15 -17)" stroke={fill("light")} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".75" filter={fill("soft")} />
                                </motion.g>
                            </g>
                        </motion.g>
                    </g>
                    <motion.g style={{ opacity: satellites }} fill={fill("pearl")} stroke="#fff" strokeOpacity=".6">
                        <circle className="nel-satellite nel-satellite-one" cx="93" cy="108" r="13"/>
                        <circle className="nel-satellite nel-satellite-two" cx="385" cy="285" r="21"/>
                        <circle cx="369" cy="74" r="5" opacity=".7"/>
                        <circle cx="94" cy="306" r="4" opacity=".65"/>
                    </motion.g>
                </svg>
            </div>
            <div className="nel-art-copy"><h2>{title}</h2><p>{description}</p></div>
            <div className="nel-art-controls">
                <div className="nel-timeline"><span>V2</span><input aria-label="Evoluzione da NEX v2 a NEX v3" type="range" min="0" max="100" value={position} onChange={(e) => setGeneration(Number(e.target.value))} disabled={busy}/><span>V3</span></div>
                <button className="nel-replay" type="button" onClick={replay} disabled={busy || playing}><span aria-hidden="true">↻</span> {playing ? "Evolution…" : "Evolution"}</button>
            </div>
        </section>
    );
}
