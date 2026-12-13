import { useEffect, useRef, type PointerEvent } from "react";
import { createLetterBodies, LETTERS, letterTransform, releaseLetter, stepLetters, type ElasticMode } from "./elasticIdentityPhysics";

type Props = { id: string; mode: ElasticMode; reduced: boolean };
type Grab = { index: number; pointer: number; x: number; y: number; offsetX: number; offsetY: number;
    lastX: number; lastY: number; lastTime: number; vx: number; vy: number; node: SVGGElement };

export default function ElasticIdentity({ id, mode, reduced }: Props) {
    const bodies = useRef(createLetterBodies());
    const nodes = useRef<(SVGGElement | null)[]>([]);
    const grab = useRef<Grab | null>(null);
    const currentMode = useRef(mode);
    const fill = (name: string) => `url(#${id}-${name})`;

    function cancelGrab() {
        const active = grab.current;
        grab.current = null;
        if (!active) return;
        active.node.removeAttribute("data-grabbed");
        if (active.node.hasPointerCapture(active.pointer)) active.node.releasePointerCapture(active.pointer);
    }
    useEffect(() => {
        currentMode.current = mode;
        if (mode === "connecting") {
            cancelGrab();
            if (!reduced) bodies.current.forEach((b, i) => { b.vy -= 75 + i * 24; b.squash = .15; });
        }
    }, [mode, reduced]);

    useEffect(() => {
        let frame = 0, last = 0, elapsed = 0, carry = 0;
        function paint() {
            bodies.current.forEach((body, i) => nodes.current[i]?.setAttribute("transform", letterTransform(body)));
        }
        bodies.current = createLetterBodies(); paint();
        if (reduced) { cancelGrab(); return; }
        function tick(now: number) {
            const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
            last = now; carry += dt;
            while (carry >= 1 / 120) {
                elapsed += 1 / 120;
                stepLetters(bodies.current, 1 / 120, elapsed, currentMode.current, grab.current);
                carry -= 1 / 120;
            }
            paint(); frame = requestAnimationFrame(tick);
        }
        function visibility() {
            if (document.hidden) { cancelAnimationFrame(frame); frame = 0; cancelGrab(); last = carry = 0; }
            else if (!frame) frame = requestAnimationFrame(tick);
        }
        document.addEventListener("visibilitychange", visibility);
        visibility();
        return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", visibility); cancelGrab(); };
    }, [reduced]);

    function point(event: PointerEvent<SVGGElement>) {
        const svg = event.currentTarget.ownerSVGElement;
        const matrix = svg?.getScreenCTM();
        if (!svg || !matrix) return null;
        const p = svg.createSVGPoint(); p.x = event.clientX; p.y = event.clientY;
        return p.matrixTransform(matrix.inverse());
    }
    function down(event: PointerEvent<SVGGElement>, index: number) {
        // Do not trigger the number 3's existing press animation.
        event.stopPropagation();
        if (reduced || currentMode.current === "connecting" || grab.current || !event.isPrimary || event.button !== 0) return;
        const p = point(event); if (!p) return;
        const b = bodies.current[index], node = event.currentTarget;
        node.setPointerCapture(event.pointerId);
        node.setAttribute("data-grabbed", "true");
        grab.current = { index, pointer: event.pointerId, x: b.x, y: b.y, offsetX: b.x - p.x, offsetY: b.y - p.y,
            lastX: p.x, lastY: p.y, lastTime: event.timeStamp, vx: 0, vy: 0, node };
        b.vx = b.vy = 0; b.squash = .12;
    }
    function move(event: PointerEvent<SVGGElement>) {
        const active = grab.current;
        if (!active || active.pointer !== event.pointerId) return;
        event.stopPropagation();
        const p = point(event); if (!p) return;
        const dt = Math.max(.008, (event.timeStamp - active.lastTime) / 1000);
        active.vx = active.vx * .35 + (p.x - active.lastX) / dt * .65;
        active.vy = active.vy * .35 + (p.y - active.lastY) / dt * .65;
        active.x = p.x + active.offsetX; active.y = p.y + active.offsetY;
        active.lastX = p.x; active.lastY = p.y; active.lastTime = event.timeStamp;
    }
    function end(event: PointerEvent<SVGGElement>, toss: boolean) {
        const active = grab.current;
        if (!active || active.pointer !== event.pointerId) return;
        event.stopPropagation();
        const fresh = toss && event.timeStamp - active.lastTime < 100;
        releaseLetter(bodies.current[active.index], fresh ? active.vx : 0, fresh ? active.vy : 0);
        cancelGrab();
    }

    return (
        <g className="nel-elastic-identity" data-reduced={reduced ? "true" : "false"}>
            <defs>
                <linearGradient id={`${id}-elastic-0`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fbf6ff"/><stop offset=".24" stopColor="#beb2fa"/><stop offset=".52" stopColor="#8c7bd1"/><stop offset=".76" stopColor="#d8c8f6"/><stop offset="1" stopColor="#b4dce9"/></linearGradient>
                <linearGradient id={`${id}-elastic-1`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fff5fa"/><stop offset=".25" stopColor="#f3c8e4"/><stop offset=".54" stopColor="#ae96cf"/><stop offset=".8" stopColor="#e5b9df"/><stop offset="1" stopColor="#ded9ff"/></linearGradient>
                <linearGradient id={`${id}-elastic-2`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3ffff"/><stop offset=".24" stopColor="#c8e6f4"/><stop offset=".53" stopColor="#85b8d1"/><stop offset=".79" stopColor="#a7a5e3"/><stop offset="1" stopColor="#e4d8ff"/></linearGradient>
                <filter id={`${id}-elastic-gloss`} x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="2.6"/></filter>
            </defs>
            {LETTERS.map((letter, i) => (
                <g key={letter.glyph} ref={node => { nodes.current[i] = node; }} className="nel-elastic-letter" data-letter={letter.glyph}
                    transform={letterTransform(bodies.current[i])} onPointerDown={event => down(event, i)} onPointerMove={move}
                    onPointerUp={event => end(event, true)} onPointerCancel={event => end(event, false)} onLostPointerCapture={event => end(event, false)}>
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
                        <path d={letter.path} transform="translate(5 10)" stroke="#5d478a" strokeWidth={letter.width + 3} opacity=".17" filter={fill("shadow")}/>
                        <path d={letter.path} transform="translate(4 6)" stroke={fill("edge")} strokeWidth={letter.width} opacity=".82"/>
                        <path d={letter.path} stroke={fill(`elastic-${i}`)} strokeWidth={letter.width} opacity=".97"/>
                        <path d={letter.path} transform="translate(-4 -5)" stroke={fill("light")} strokeWidth="13" opacity=".58" filter={fill("elastic-gloss")}/>
                        <path d={letter.path} transform="translate(-7 -8)" stroke={fill("light")} strokeWidth="2.5" opacity=".65" filter={fill("elastic-gloss")}/>
                    </g>
                    <path d={letter.path} fill="none" stroke="transparent" strokeWidth={letter.width + 12} strokeLinecap="round" strokeLinejoin="round" pointerEvents="stroke"/>
                </g>
            ))}
        </g>
    );
}
