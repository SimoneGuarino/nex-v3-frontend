/**
 * Permessi che influenzano il percorso del tour Sinistri COFACE.
 *
 * Li raccogliamo in un tipo dedicato per chiarire subito quali capability
 * hanno un impatto sul tour e per evitare boolean sparsi tra i builder.
 */
export type SinistriCofaceTourPermissions = {
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
};

/**
 * Config default completa usata dal registry globale del tour quando non ha
 * a disposizione il contesto runtime della pagina.
 */
export const DEFAULT_SINISTRI_COFACE_TOUR_PERMISSIONS: SinistriCofaceTourPermissions = {
    canCreate: true,
    canUpdate: true,
    canDelete: true,
};
