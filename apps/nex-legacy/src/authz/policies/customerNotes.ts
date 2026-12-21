import { CAPS } from "../caps";

const COMMERCIAL_TYPES = ["AUTO", "GENE", "CASH", "SILE", "TELE", "PROM", "PROF", "VISI"];

export function resolveCustomerNotesPermissions(hasCap: (cap: string) => boolean, ready: boolean) {
    const canRead = ready && (hasCap("ui.panel.clienti.view") || hasCap(CAPS.CUSTOMER_NOTES_READ_ALL));
    const moderate = canRead && hasCap(CAPS.CUSTOMER_NOTES_MODERATE);
    const commercial = canRead && (moderate || hasCap(CAPS.CUSTOMER_NOTES_COMMERCIAL_WRITE));
    const administrative = canRead && (moderate || hasCap(CAPS.CUSTOMER_NOTES_ADMIN_WRITE));
    return { moderate, commercial, administrative, canCreate: commercial || administrative };
}
type Permissions = ReturnType<typeof resolveCustomerNotesPermissions>;

export function canCreateCustomerNoteType(permissions: Permissions, code: unknown): boolean {
    const type = String(code ?? "").trim().toUpperCase();
    return type === "AMMI" ? permissions.administrative :
        permissions.commercial && COMMERCIAL_TYPES.includes(type);
}
export function canMutateCustomerNoteType(permissions: Permissions, code: unknown): boolean {
    return permissions.moderate || canCreateCustomerNoteType(permissions, code);
}
export function resolveCreateNoteType(permissions: Permissions, code: unknown): string | null {
    const type = String(code ?? "").trim().toUpperCase() || "GENE";
    return canCreateCustomerNoteType(permissions, type) ? type : null;
}
