import { useEffect, useRef, useState, type RefObject } from "react";
import { FDBox, FDIconButton } from "@nex/fd-ui";
import { MdCenterFocusStrong } from "react-icons/md";
import { graphBounds, usableGraphViewport, type GraphNodeRect } from "../engine/canvas/semanticGraph";
import type { CanvasPoint } from "../model/types";

export function GraphMinimap({ nodes, regions = [], selected, viewport, pan, zoom, onCenter, onFit }: {
    nodes: GraphNodeRect[]; regions?: GraphNodeRect[]; selected: ReadonlySet<string>; viewport: RefObject<HTMLElement>;
    pan: CanvasPoint; zoom: number; onCenter: (point: CanvasPoint) => void; onFit: () => void;
}) {
    const [size, setSize] = useState({ x: 0, y: 0, width: 0, height: 0 });
    const svgRef = useRef<SVGSVGElement>(null);
    useEffect(() => {
        const element = viewport.current;
        if (!element) return;
        const update = () => setSize(usableGraphViewport(element));
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        const mutation = new MutationObserver(update);
        if (element.parentElement) mutation.observe(element.parentElement, { childList: true, attributes: true });
        return () => { observer.disconnect(); mutation.disconnect(); };
    }, [viewport]);
    const b = graphBounds([...regions, ...nodes]);
    const w = 176, h = 104;
    const scale = Math.min((w - 12) / b.width, (h - 12) / b.height);
    const ox = (w - b.width * scale) / 2, oy = (h - b.height * scale) / 2;
    return <FDBox asMotion={false} radius="xl" border pad="xs" className="ab-graph-minimap ab-chrome-surface" data-canvas-interactive="true" onPointerDown={event => event.stopPropagation()}>
        <div className="ab-minimap-header"><span>Minimappa · {nodes.length}</span><FDIconButton asMotion={false} size="small" variant="text" ariaLabel="Inquadra tutto" title="Inquadra tutto" icon={<MdCenterFocusStrong/>} onClick={onFit}/></div>
        <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} role="button" aria-label="Centra il canvas sulla minimappa; Invio inquadra tutto" tabIndex={0} className="ab-minimap-surface nex-access-focus" onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onFit(); } }} onClick={event => {
            if (!svgRef.current) return;
            const r = svgRef.current.getBoundingClientRect();
            const mx = (event.clientX - r.left) * w / r.width, my = (event.clientY - r.top) * h / r.height;
            onCenter({ x: b.x + (mx - ox) / scale, y: b.y + (my - oy) / scale });
        }}>
            {regions.map(r => <rect key={r.id} data-tone={r.tone} x={ox + (r.x - b.x) * scale} y={oy + (r.y - b.y) * scale} width={r.width * scale} height={r.height * scale} rx={2} className="ab-minimap-region"/>)}
            {nodes.map(n => <rect key={n.id} data-tone={n.tone ?? "group"} data-selected={selected.has(n.id)} x={ox + (n.x - b.x) * scale} y={oy + (n.y - b.y) * scale} width={Math.max(1,n.width * scale)} height={Math.max(1,n.height * scale)} rx={2} className="ab-minimap-node"/>)}
            {(nodes.length > 0 || regions.length > 0) && size.width > 0 && <rect className="ab-minimap-viewport" x={ox + ((size.x - pan.x) / zoom - b.x) * scale} y={oy + ((size.y - pan.y) / zoom - b.y) * scale} width={size.width / zoom * scale} height={size.height / zoom * scale} rx={2}/>}
        </svg>
    </FDBox>;
}
