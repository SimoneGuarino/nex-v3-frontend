// Decorative, bounded 2D spring bodies in the artwork's SVG coordinate system.
// Independent from authentication, the number 3, and the optical displacement.
export type ElasticMode = "idle" | "email" | "password" | "connecting" | "error";
export type LetterBody = {
    x: number; y: number; vx: number; vy: number; angle: number; squash: number;
    homeX: number; homeY: number; tilt: number; radius: number; mass: number; spring: number; damping: number;
};
export type LetterDrag = { index: number; x: number; y: number };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const LETTERS = [
    { glyph: "N", path: "M-28 37 V-34 Q-28-43-22-35 L22 35 Q28 43 28 34 V-37", x: 100, y: 188, tilt: -11, radius: 48, mass: 1.15, spring: 26, damping: 5.8, width: 30 },
    { glyph: "E", path: "M29-37 H-20 Q-29-37-29-28 V28 Q-29 37-20 37 H29 M-29 0 H19", x: 210, y: 218, tilt: 8, radius: 47, mass: 1.35, spring: 19, damping: 5.3, width: 30 },
    { glyph: "X", path: "M-31-37 Q0-3 31 37 M31-37 Q0-3-31 37", x: 319, y: 184, tilt: -7, radius: 49, mass: .85, spring: 34, damping: 6.0, width: 30 },
] as const;
export function createLetterBodies(): LetterBody[] {
    return LETTERS.map(l => ({ x: l.x, y: l.y, homeX: l.x, homeY: l.y, tilt: l.tilt, radius: l.radius,
        mass: l.mass, spring: l.spring, damping: l.damping, vx: 0, vy: 0, angle: l.tilt, squash: 0 }));
}
export function releaseLetter(body: LetterBody, vx: number, vy: number) {
    const speed = Math.hypot(vx, vy), factor = speed > 720 ? 720 / speed : 1;
    body.vx = vx * factor; body.vy = vy * factor;
}
function constrain(b: LetterBody) {
    // Reserve the right-hand area for the original number 3.
    const minX = 53, maxX = 326, minY = 76, maxY = 354;
    if (b.x < minX || b.x > maxX) { b.x = clamp(b.x, minX, maxX); b.vx *= -.52; b.squash = .18; }
    if (b.y < minY || b.y > maxY) { b.y = clamp(b.y, minY, maxY); b.vy *= -.52; b.squash = .18; }
}
export function stepLetters(bodies: LetterBody[], dt: number, t: number, mode: ElasticMode, drag: LetterDrag | null) {
    dt = clamp(dt, 0, 1 / 60);
    bodies.forEach((b, i) => {
        let x = b.homeX + 3 * Math.sin(t * .85 + i * 2), y = b.homeY + 6 * Math.sin(t * (1.05 + i * .12) + i * 1.7);
        if (mode === "email") { x += 3; y -= 10 + i * 2; }
        if (mode === "password") { x = 210 + (i - 1) * 96; y = 206; }
        if (mode === "connecting") { x = 210 + (i - 1) * 103; y = 201; }
        if (mode === "error") y += 3 * Math.sin(t * 3 + i);
        const held = drag?.index === i;
        if (held && drag) { x = clamp(drag.x, 53, 326); y = clamp(drag.y, 76, 354); }
        const k = held ? 220 : b.spring, damping = held ? 25 : b.damping;
        b.vx = (b.vx + (x - b.x) * k * dt) * Math.exp(-damping * dt);
        b.vy = (b.vy + (y - b.y) * k * dt) * Math.exp(-damping * dt);
        b.x += b.vx * dt; b.y += b.vy * dt;
        const angle = (mode === "connecting" ? 0 : b.tilt) + clamp(b.vx * .045, -17, 17);
        b.angle += (angle - b.angle) * (1 - Math.exp(-dt * 12));
        b.squash += ((held ? .12 : 0) - b.squash) * (1 - Math.exp(-dt * 8));
        constrain(b);
    });
    // Resolve circle proxies with mass-weighted separation and restitution.
    for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y;
            const distance = Math.hypot(dx, dy), overlap = a.radius + b.radius - distance;
            if (overlap <= 0) continue;
            const nx = distance > 1e-5 ? dx / distance : 1, ny = distance > 1e-5 ? dy / distance : 0;
            const wa = drag?.index === i ? 0 : 1 / a.mass, wb = drag?.index === j ? 0 : 1 / b.mass, sum = wa + wb;
            if (!sum) continue;
            a.x -= nx * overlap * wa / sum; a.y -= ny * overlap * wa / sum;
            b.x += nx * overlap * wb / sum; b.y += ny * overlap * wb / sum;
            const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (relative < 0) {
                const impulse = -1.55 * relative / sum;
                a.vx -= impulse * nx * wa; a.vy -= impulse * ny * wa;
                b.vx += impulse * nx * wb; b.vy += impulse * ny * wb;
            }
            const compression = clamp(overlap * .008 + Math.max(0, -relative) * .00035, 0, .22);
            a.squash = Math.max(a.squash, compression); b.squash = Math.max(b.squash, compression);
        }
        bodies.forEach(constrain);
    }
}
export function letterTransform(b: LetterBody) {
    const stretch = clamp(Math.hypot(b.vx, b.vy) / 3000, 0, .18);
    const sx = 1 + b.squash - stretch * .35, sy = 1 - b.squash + stretch;
    return `translate(${b.x.toFixed(3)} ${b.y.toFixed(3)}) rotate(${b.angle.toFixed(3)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`;
}
