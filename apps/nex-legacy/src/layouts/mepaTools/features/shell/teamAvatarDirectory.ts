/**
 * Display-only user metadata already available in the NEX client.
 * The portfolio M3 remains the only source of tender membership and visibility.
 * No user directory entry grants access to a tender or becomes an assignment.
 */
export type TeamAvatarProfile = {
    userId: string;
    nome: string;
    cognome: string;
    displayName: string;
    avatar?: string;
    cover?: string;
    bio?: string;
};

export type TeamAvatarDirectory = ReadonlyMap<string, TeamAvatarProfile>;

export type TeamAvatarDirectorySources = {
    agents?: readonly unknown[];
    buyers?: readonly unknown[];
    usersOnline?: readonly unknown[];
    currentUser?: unknown;
};

type UserLike = {
    _id?: unknown;
    id?: unknown;
    nome?: unknown;
    cognome?: unknown;
    immagini?: unknown;
    biografia?: unknown;
    userId?: unknown;
    avatar?: unknown;
    cover?: unknown;
    bio?: unknown;
};

const validId = /^[a-f0-9]{24}$/i;
const stringValue = (value: unknown): string => typeof value === 'string' ? value.trim() : '';

function parseProfile(value: unknown): TeamAvatarProfile | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    const user = value as UserLike;
    const userId = stringValue(user._id ?? user.id ?? user.userId).toLowerCase();
    if (!validId.test(userId)) return null;

    const nome = stringValue(user.nome);
    const cognome = stringValue(user.cognome);
    const immagini = user.immagini && typeof user.immagini === 'object' && !Array.isArray(user.immagini)
        ? user.immagini as Record<string, unknown> : {};

    return {
        userId,
        nome,
        cognome,
        displayName: [nome, cognome].filter(Boolean).join(' '),
        avatar: stringValue(user.avatar ?? immagini.avatar) || undefined,
        cover: stringValue(user.cover ?? immagini.cover) || undefined,
        bio: stringValue(user.bio ?? user.biografia) || undefined,
    };
}

/** Merge cached records without letting a thin/partial record erase richer metadata. */
export function buildTenderAvatarDirectory(sources: TeamAvatarDirectorySources, serverProfiles?: Readonly<Record<string, unknown>>): TeamAvatarDirectory {
    const records = new Map<string, TeamAvatarProfile>();
    const add = (candidate: unknown): void => {
        const incoming = parseProfile(candidate);
        if (!incoming) return;
        const previous = records.get(incoming.userId);
        if (!previous) {
            records.set(incoming.userId, incoming);
            return;
        }
        const nome = incoming.nome || previous.nome;
        const cognome = incoming.cognome || previous.cognome;
        records.set(incoming.userId, {
            userId: incoming.userId,
            nome,
            cognome,
            displayName: [nome, cognome].filter(Boolean).join(' '),
            avatar: incoming.avatar || previous.avatar,
            cover: incoming.cover || previous.cover,
            bio: incoming.bio || previous.bio,
        });
    };
    for (const user of sources.agents ?? []) add(user);
    for (const user of sources.buyers ?? []) add(user);
    for (const user of sources.usersOnline ?? []) add(user);
    add(sources.currentUser);
    // Server profiles are fetched only for authorized tender members, including colleagues
    // not present in agents/buyers/usersOnline caches. Do not mutate canonical membership.
    for (const candidate of Object.values(serverProfiles ?? {})) add(candidate);
    return records;
}

/** Never render a raw MongoDB identifier as a person name. */
export function tenderAvatarLabel(id: string | null | undefined, directory: TeamAvatarDirectory): string {
    if (!id) return 'Non assegnato';
    return directory.get(id.toLowerCase())?.displayName || 'Profilo non disponibile';
}

export function tenderVisibleParticipants(ids: readonly string[], limit = 3): { visible: string[]; extra: number } {
    const unique = Array.from(new Set(ids.filter(id => typeof id === 'string' && validId.test(id)).map(id => id.toLowerCase())));
    const safeLimit = Math.max(0, Math.min(6, Math.floor(limit)));
    return { visible: unique.slice(0, safeLimit), extra: Math.max(0, unique.length - safeLimit) };
}
