import { useEffect, useRef, type RefObject } from "react";

const FILTER_PADDING = 96;

// A neutral displacement texture is 50% red/green. Encode the radial
// normal of a soft liquid lens, with a counter-wave at its outer edge.
export function liquidNormal(x: number, y: number): [number, number] {
    const r = Math.hypot(x, y);
    if (r >= 1 || r < 1e-6) return [128, 128];
    const wave = -.49 * Math.sin(Math.PI * r) * Math.cos(Math.PI * r * .88);
    return [Math.round(127.5 + 255 * wave * x / r), Math.round(127.5 + 255 * wave * y / r)];
}

function normalTexture(): string | null {
    const canvas = document.createElement("canvas");
    const size = 256;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const [r, g] = liquidNormal(2 * x / (size - 1) - 1, 2 * y / (size - 1) - 1);
            const i = (y * size + x) * 4;
            image.data[i] = r; image.data[i + 1] = g;
            image.data[i + 2] = 128;
            // Fade to the neutral plane before the texture's rectangular edge.
            // Transparent texels outside the circle must not displace pixels.
            const radius = Math.hypot(2 * x / (size - 1) - 1, 2 * y / (size - 1) - 1);
            const edge = Math.max(0, Math.min(1, (1 - radius) / .16));
            image.data[i + 3] = Math.round(255 * edge * edge * (3 - 2 * edge));
        }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
}

type Props = {
    id: string;
    reduced: boolean;
    surface: RefObject<HTMLElement>;
    field: RefObject<HTMLDivElement>;
    stage: RefObject<HTMLDivElement>;
};

// The two visual planes share one pointer position in screen space.
// Keep the labels/form outside these filters so their contrast and geometry
// never change. Native listeners and refs avoid React renders per frame.
export default function LiquidOptics({ id, reduced, surface, field, stage }: Props) {
    const defs = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const card = surface.current, background = field.current, sculpture = stage.current, svg = defs.current;
        if (!card || !background || !sculpture || !svg || reduced) return;
        const layers = [background, sculpture].map((node, i) => ({
            node,
            filter: svg.querySelector<SVGFilterElement>(`[data-plane="${i}"]`),
            neutral: svg.querySelector<SVGFEFloodElement>(`[data-neutral="${i}"]`),
            normal: svg.querySelector<SVGFECompositeElement>(`[data-composite="${i}"]`),
            image: svg.querySelector<SVGFEImageElement>(`[data-normal="${i}"]`),
            displacement: svg.querySelector<SVGFEDisplacementMapElement>(`[data-displace="${i}"]`),
            filterId: `${id}-liquid-${i}`,
        }));
        let texture: string | null = null;
        try { texture = normalTexture(); } catch { /* The static/lighting fallback stays visible. */ }
        if (texture) layers.forEach(({ image }) => image?.setAttribute("href", texture!));
        let frame = 0, last = 0, lastPaint = 0;
        let pointerX = 0, pointerY = 0, x = 0, y = 0;
        let strength = 0, target = 0, touchUntil = 0, touchStarted = 0, touch = false;
        let enabled = false;
        const padding = FILTER_PADDING;

        function disable() {
            for (const layer of layers) layer.node.style.removeProperty("filter");
            card!.style.removeProperty("--nel-lens-opacity");
            card!.style.removeProperty("--nel-x");
            card!.style.removeProperty("--nel-y");
            enabled = false;
        }
        function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
        function paint(now: number) {
            frame = 0;
            if (document.hidden) { strength = target = 0; touchUntil = 0; disable(); return; }
            // Avoid repainting two filtered surfaces at the display's maximum refresh rate.
            if (lastPaint && now - lastPaint < 25) { schedule(); return; }
            const dt = last ? Math.min(64, now - last) : 33;
            last = lastPaint = now;
            if (touchUntil && now >= touchUntil) { touchUntil = 0; target = 0; }
            const ease = 1 - Math.exp(-dt / 85);
            x += (pointerX - x) * ease; y += (pointerY - y) * ease;
            strength += (target - strength) * (1 - Math.exp(-dt / 125));
            if (strength < .012 && target === 0) { strength = 0; disable(); last = lastPaint = 0; return; }
            const bounds = card!.getBoundingClientRect();
            const baseSize = Math.min(touch ? 156 : 340, Math.max(100, Math.min(bounds.width, bounds.height) * (touch ? 1.05 : .48)));
            const size = baseSize * (touch ? .65 + .35 * Math.min(1, (now - touchStarted) / 420) : 1);
            const radius = size / 2;
            card!.style.setProperty("--nel-lens-x", `${x - bounds.left}px`);
            card!.style.setProperty("--nel-lens-y", `${y - bounds.top}px`);
            card!.style.setProperty("--nel-lens-size", `${size}px`);
            card!.style.setProperty("--nel-lens-opacity", strength.toFixed(3));
            // Fade the moving light back into its original position as the lens settles.
            const px = Math.max(0, Math.min(1, (x - bounds.left) / Math.max(1, bounds.width)));
            const py = Math.max(0, Math.min(1, (y - bounds.top) / Math.max(1, bounds.height)));
            card!.style.setProperty("--nel-x", `${(40 + (100 * px - 40) * strength).toFixed(2)}%`);
            card!.style.setProperty("--nel-y", `${(25 + (100 * py - 25) * strength).toFixed(2)}%`);
            if (texture) {
                for (const layer of layers) {
                    const rect = layer.node.getBoundingClientRect();
                    const lx = x - rect.left, ly = y - rect.top;
                    if (lx + radius < 0 || ly + radius < 0 || lx - radius > rect.width || ly - radius > rect.height) {
                        layer.node.style.removeProperty("filter");
                        continue;
                    }
                    const width = String(Math.ceil(rect.width + 2 * padding));
                    const height = String(Math.ceil(rect.height + 2 * padding));
                    // Keep the entire neutral map and output in the same coordinate
                    // space; do not inherit the moving feImage's smaller region.
                    for (const primitive of [layer.filter, layer.neutral, layer.normal, layer.displacement]) {
                        if (primitive?.getAttribute("width") !== width) primitive?.setAttribute("width", width);
                        if (primitive?.getAttribute("height") !== height) primitive?.setAttribute("height", height);
                    }
                    layer.image?.setAttribute("x", String(lx - radius));
                    layer.image?.setAttribute("y", String(ly - radius));
                    layer.image?.setAttribute("width", String(size));
                    layer.image?.setAttribute("height", String(size));
                    // This is a true pixel displacement, not just cursor parallax.
                    layer.displacement?.setAttribute("scale", String((touch ? 32 : 76) * strength));
                    layer.node.style.filter = `url(#${layer.filterId})`;
                }
            }
            enabled = true;
            if (touchUntil || Math.abs(target - strength) > .005 || Math.hypot(pointerX - x, pointerY - y) > .15) schedule();
        }
        function point(event: PointerEvent, tapped = false) {
            if (event.pointerType === "touch" && !tapped) return;
            touch = event.pointerType === "touch";
            pointerX = event.clientX; pointerY = event.clientY;
            if (!enabled) { x = pointerX; y = pointerY; }
            target = 1;
            touchStarted = touch ? performance.now() : 0;
            touchUntil = touch ? touchStarted + 420 : 0;
            schedule();
        }
        const move = (event: PointerEvent) => point(event);
        const down = (event: PointerEvent) => { if (event.isPrimary && event.button === 0) point(event, true); };
        const leave = () => { if (!touchUntil) { target = 0; schedule(); } };
        const cancel = () => { touchUntil = 0; target = 0; schedule(); };
        const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; touchUntil = 0; strength = target = 0; last = lastPaint = 0; disable(); } };
        const resize = () => { if (enabled) schedule(); };
        const scroll = () => { if (enabled) cancel(); };
        card.addEventListener("pointermove", move, { passive: true });
        card.addEventListener("pointerdown", down, { passive: true });
        card.addEventListener("pointerleave", leave, { passive: true });
        card.addEventListener("pointercancel", cancel, { passive: true });
        document.addEventListener("visibilitychange", visibility);
        window.addEventListener("scroll", scroll, { passive: true, capture: true });
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
        observer?.observe(card); observer?.observe(sculpture);
        return () => {
            cancelAnimationFrame(frame); observer?.disconnect();
            card.removeEventListener("pointermove", move); card.removeEventListener("pointerdown", down);
            card.removeEventListener("pointerleave", leave); card.removeEventListener("pointercancel", cancel);
            document.removeEventListener("visibilitychange", visibility);
            window.removeEventListener("scroll", scroll, true);
            disable();
        };
    }, [id, reduced, surface, field, stage]);

    return (
        <svg ref={defs} className="nel-optical-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
                {[0, 1].map((plane) => (
                    <filter key={plane} id={`${id}-liquid-${plane}`} data-plane={plane}
                        filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={-FILTER_PADDING} y={-FILTER_PADDING} width="1" height="1" colorInterpolationFilters="sRGB">
                        <feFlood data-neutral={plane} x={-FILTER_PADDING} y={-FILTER_PADDING} width="1" height="1" floodColor="#808080" floodOpacity="1" colorInterpolationFilters="sRGB" result="neutral" />
                        <feImage data-normal={plane} x="0" y="0" width="1" height="1" preserveAspectRatio="none" colorInterpolationFilters="sRGB" result="lens" />
                        <feComposite data-composite={plane} x={-FILTER_PADDING} y={-FILTER_PADDING} width="1" height="1" in="lens" in2="neutral" operator="over" colorInterpolationFilters="sRGB" result="normal" />
                        <feDisplacementMap data-displace={plane} x={-FILTER_PADDING} y={-FILTER_PADDING} width="1" height="1" in="SourceGraphic" in2="normal" scale="0" xChannelSelector="R" yChannelSelector="G" colorInterpolationFilters="sRGB" />
                    </filter>
                ))}
            </defs>
        </svg>
    );
}
