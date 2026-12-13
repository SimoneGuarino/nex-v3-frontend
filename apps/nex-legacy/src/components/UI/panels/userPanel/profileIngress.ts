/** Only explicit, mutually consistent Mongo user identifiers may open a profile.
 * Business codes, names and unverified aliases are not user identifiers.
 */
export function profileObjectId(...values: unknown[]): string | undefined {
    let id: string | undefined;
    for (const value of values) {
        if (value === undefined || value === null || value === '') continue;
        if (typeof value !== 'string' || !/^[a-f0-9]{24}$/i.test(value)) return undefined;
        const normalized = value.toLowerCase();
        if (id && id !== normalized) return undefined;
        id = normalized;
    }
    return id;
}

/** A projected profile must explicitly belong to the requested person. */
export function projectedProfileId(expected: unknown, projected: unknown): string | undefined {
    const id = profileObjectId(expected);
    return id && profileObjectId(projected) === id ? id : undefined;
}
