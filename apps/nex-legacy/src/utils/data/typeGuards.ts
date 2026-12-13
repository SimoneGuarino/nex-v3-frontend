/**
 * Lightweight runtime type guards used at application boundaries.
 *
 * This module replaces the legacy `vdck` helpers while preserving the
 * signatures currently used by the application. It intentionally has no
 * runtime dependencies and keeps the common validation path allocation-free.
 */

export type RuntimeTypeCode =
    | "s"
    | "string"
    | "n"
    | "number"
    | "a"
    | "array"
    | "o"
    | "object"
    | "b"
    | "boolean"
    | "f"
    | "function"
    | "u"
    | "undefined"
    | "null";

export interface RuntimeValidationOptions {
    /** Minimum length/size. `min` is supported as a forward-compatible alias. */
    minLength?: number;
    min?: number;
    /** Maximum length/size. `max` is supported as a forward-compatible alias. */
    maxLength?: number;
    max?: number;
    /** Trim strings before validating their length or regular expression. */
    trim?: boolean;
    /** Optional additional validation for strings. */
    regex?: RegExp;
    /** Restrict the property lookup to own properties. Defaults to false for legacy compatibility. */
    own?: boolean;
}

type TypeFromCode<T extends RuntimeTypeCode> =
    T extends "s" | "string" ? string
        : T extends "n" | "number" ? number
            : T extends "a" | "array" ? unknown[]
                : T extends "o" | "object" ? object
                    : T extends "b" | "boolean" ? boolean
                        : T extends "f" | "function" ? (...args: any[]) => unknown
                            : T extends "u" | "undefined" ? undefined
                                : T extends "null" ? null
                                    : never;

const hasOwn = Object.prototype.hasOwnProperty;

function isObjectLike(value: unknown): value is object {
    return (typeof value === "object" && value !== null) || typeof value === "function";
}

function normalizeBoundary(value: number | undefined, fallback: number): number {
    return typeof value === "number" && Number.isFinite(value) && value >= 0
        ? value
        : fallback;
}

function getSize(value: unknown): number | null {
    if (typeof value === "string" || Array.isArray(value)) return value.length;

    if (value instanceof Map || value instanceof Set) return value.size;
    if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return value.byteLength;

    if (typeof value === "object" && value !== null) return Object.keys(value).length;
    return null;
}

function respectsSize(value: unknown, options?: RuntimeValidationOptions): boolean {
    if (!options) return true;

    const min = normalizeBoundary(options.minLength ?? options.min, 0);
    const max = normalizeBoundary(options.maxLength ?? options.max, Number.POSITIVE_INFINITY);
    if (min === 0 && max === Number.POSITIVE_INFINITY) return true;
    if (max < min) return false;

    const size = getSize(value);
    return size !== null && size >= min && size <= max;
}

function isRuntimeType<T extends RuntimeTypeCode>(
    value: unknown,
    type: T,
    options?: RuntimeValidationOptions
): value is TypeFromCode<T> {
    switch (type) {
        case "s":
        case "string": {
            if (typeof value !== "string") return false;
            const candidate = options?.trim === false ? value : value.trim();
            if (options?.regex) {
                const previousLastIndex = options.regex.lastIndex;
                options.regex.lastIndex = 0;
                const matches = options.regex.test(candidate);
                options.regex.lastIndex = previousLastIndex;
                if (!matches) return false;
            }
            return respectsSize(candidate, options);
        }
        case "n":
        case "number":
            return typeof value === "number" && Number.isFinite(value);
        case "a":
        case "array":
            return Array.isArray(value) && respectsSize(value, options);
        case "o":
        case "object":
            return typeof value === "object"
                && value !== null
                && !Array.isArray(value)
                && respectsSize(value, options);
        case "b":
        case "boolean":
            return typeof value === "boolean";
        case "f":
        case "function":
            return typeof value === "function";
        case "u":
        case "undefined":
            return value === undefined;
        case "null":
            return value === null;
        default:
            return false;
    }
}

/**
 * Checks that a property exists and that its value matches the requested type.
 * Property lookup includes inherited properties by default to preserve the
 * behaviour expected by DOM/Event targets; pass `{ own: true }` when required.
 */
export function isKeyInObject<
    T,
    K extends PropertyKey,
    C extends RuntimeTypeCode
>(
    value: T,
    key: K,
    type: C,
    options?: RuntimeValidationOptions
): value is T & Record<K, TypeFromCode<C>> {
    if (!isObjectLike(value)) return false;

    const propertyExists = options?.own === true
        ? hasOwn.call(value, key)
        : key in value;

    if (!propertyExists) return false;
    return isRuntimeType((value as Record<PropertyKey, unknown>)[key], type, options);
}

/**
 * Legacy-compatible string guard.
 * The second parameter enables trimming before validation; the optional length
 * bounds are inclusive.
 */
export function isString(
    value: unknown,
    trim = false,
    minLength = 0,
    maxLength = Number.POSITIVE_INFINITY
): value is string {
    if (typeof value !== "string") return false;
    const candidate = trim ? value.trim() : value;
    const min = normalizeBoundary(minLength, 0);
    const max = normalizeBoundary(maxLength, Number.POSITIVE_INFINITY);
    return max >= min && candidate.length >= min && candidate.length <= max;
}

/** Returns true only for finite primitive numbers. */
export function isNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
}

/** Legacy-compatible array guard with inclusive length bounds. */
export function isArray<T = unknown>(
    value: unknown,
    minLength = 0,
    maxLength = Number.POSITIVE_INFINITY
): value is T[] {
    if (!Array.isArray(value)) return false;
    const min = normalizeBoundary(minLength, 0);
    const max = normalizeBoundary(maxLength, Number.POSITIVE_INFINITY);
    return max >= min && value.length >= min && value.length <= max;
}
