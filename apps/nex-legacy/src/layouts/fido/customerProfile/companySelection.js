// Backend omits unauthorised companies. Never derive identity from object order.
export function isFidoRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function hasIotFido(data) {
    const linked = data?.Anagrafica?.CodiceClienteIOT;
    return typeof linked === 'string' && linked.trim().length > 0 &&
        isFidoRecord(data?.Fidi?.IOT);
}

export function activeFidoIndex(data, requested) {
    return requested === 0 && hasIotFido(data) ? 0 : 1;
}

export function fidoCompanyKey(data, requested) {
    return activeFidoIndex(data, requested) === 0 ? 'IOT' : 'Focelda';
}

export function selectCompanyData(data, section, requested) {
    const company = fidoCompanyKey(data, requested);
    const value = data?.[section]?.[company];
    return isFidoRecord(value) ? value : null;
}

export function fidoAmount(value) {
    if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

export function fidoProgress(residual, total) {
    const a = fidoAmount(residual), b = fidoAmount(total);
    if (a === null || b === null || b <= 0) return null;
    const ratio = a / b * 100;
    return Number.isFinite(ratio) ? ratio : null;
}
