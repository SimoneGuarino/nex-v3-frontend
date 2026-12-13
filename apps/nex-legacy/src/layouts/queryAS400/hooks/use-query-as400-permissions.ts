import { useMemo } from "react";
import { CheckAdminPermissions } from "utils/checkAdminPermissions";
import { getRolesOptionsFromEnv } from "utils";
import { getRolesMappedByIndex, type RoleOption } from "utils/ruoli";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseQueryAS400PermissionsReturn {
    userRole: string;
    permissions: any;
    isAdminDev: boolean;
    rolesOptions: RoleOption[];
    rolesMap: Record<string, string>;
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Deriva informazioni autorizzative e mapping ruoli per il modulo Query AS400.
 * @param userContext
 * @returns
 */
export function useQueryAS400Permissions(
    userContext: any
): UseQueryAS400PermissionsReturn {
    // ruolo utente normalizzato da possibili shape del contesto
    const userRole = useMemo(
        () =>
            String(
                userContext?.details?.ruolo ??
                userContext?.ruolo ??
                userContext?.role ??
                ""
            ).trim(),
        [userContext]
    );

    // payload permessi normalizzato dal contesto utente
    const permissions = useMemo(
        () => userContext?.permissions ?? userContext?.details?.permissions ?? {},
        [userContext]
    );

    // flag autorizzazione piena (admin/dev) per azioni ad-hoc e gestione query
    const isAdminDev = useMemo(() => {
        try {
            return CheckAdminPermissions({
                userRole,
                permissions,
                panelToCheck: "QueriesAS400",
                where: 0,
            });
        } catch {
            return false;
        }
    }, [permissions, userRole]);

    // opzioni ruoli disponibili da env (usate in tag visibilita)
    const rolesOptions = useMemo<RoleOption[]>(() => getRolesOptionsFromEnv(), []);
    // mapping role_id -> etichetta ruolo per rendering in UI
    const rolesMap = useMemo(
        () => getRolesMappedByIndex(rolesOptions),
        [rolesOptions]
    );

    return {
        userRole,
        permissions,
        isAdminDev,
        rolesOptions,
        rolesMap,
    };
}

export default useQueryAS400Permissions;
