import type { UserSummary } from "../model/types";

export type IdentityPresence = "online" | "offline" | "unknown" | "disabled";
export function onlineIdentityIds(entries: readonly unknown[]): Set<string> {
    return new Set(entries.flatMap(entry => {
        if (!entry || typeof entry !== "object") return [];
        const id = (entry as { _id?: unknown })._id;
        return typeof id === "string" && id.length ? [id] : [];
    }));
}
export function identityPresence(user: UserSummary, available: boolean, ids: ReadonlySet<string>): IdentityPresence {
    return user.disabilitato ? "disabled" : !available ? "unknown" : ids.has(user._id) ? "online" : "offline";
}
export function groupOnlineFirst<T extends { user: UserSummary }>(rows: readonly T[], ids: ReadonlySet<string>): T[] {
    const online = (row: T) => !row.user.disabilitato && ids.has(row.user._id);
    return [...rows.filter(online), ...rows.filter(row => !online(row))];
}

/** World-space geometry shared by the canvas, minimap and camera. */
export function identityPresenceLayout(users: readonly UserSummary[], available: boolean, ids: ReadonlySet<string>) {
    const order: IdentityPresence[] = available ? ["online", "offline", "disabled"] : ["unknown", "disabled"];
    const buckets = new Map(order.map(tone => [tone, [] as UserSummary[]]));
    for (const user of users) buckets.get(identityPresence(user, available, ids))!.push(user);
    const columns = Math.max(1, Math.ceil(Math.sqrt(users.length * 0.65)));
    const width = 264, height = 116, gap = 28, padding = 24, header = 52, regionGap = 40;
    const regionWidth = padding * 2 + columns * width + (columns - 1) * gap;
    const regions: { id: string; tone: IdentityPresence; count: number; x: number; y: number; width: number; height: number }[] = [];
    const byId = new Map<string, { id: string; tone: IdentityPresence; x: number; y: number; width: number; height: number }>();
    let y = 0;
    for (const tone of order) {
        const members = buckets.get(tone)!;
        const rows = Math.ceil(members.length / columns);
        const regionHeight = header + padding + (rows ? rows * height + (rows - 1) * gap : 0);
        regions.push({ id: `presence-${tone}`, tone, count: members.length, x: 0, y, width: regionWidth, height: regionHeight });
        members.forEach((user, i) => byId.set(user._id, {
            id: user._id, tone,
            x: padding + (i % columns) * (width + gap),
            y: y + header + Math.floor(i / columns) * (height + gap),
            width, height,
        }));
        y += regionHeight + regionGap;
    }
    // Render order follows the directory sort, independent of spatial grouping.
    return { regions, nodes: users.map(user => byId.get(user._id)!) };
}
