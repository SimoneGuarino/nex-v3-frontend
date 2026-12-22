export const CAPS = {
    /**
     * Platform / global runtime
     */
    GLOBAL_DATA_READ: "legacy.global_data.read",
    GLOBAL_DATA_AGENTS_READ: "legacy.global_data.agents.read",
    GLOBAL_DATA_BUYERS_READ: "legacy.global_data.buyers.read",
    USERS_ONLINE_VIEW: "legacy.users.online.view",

    /**
     * Customer search / fido shared lookup
     */
    CUSTOMERS_SEARCH_USE: "customers.search.use",
    CUSTOMERS_SEARCH_ALL: "customers.search.all",
    CUSTOMERS_SEARCH_OWN_AGENTS: "customers.search.own_agents",
    CUSTOMERS_FIDO_READ: "customers.fido.read",
    CUSTOMERS_FIDO_REQUEST_CREATE: "customers.fido.request.create",
    CUSTOMERS_FIDO_REQUEST_READ_ALL: "customers.fido.request.read.all",
    CUSTOMERS_FIDO_REQUEST_MANAGE: "customers.fido.request.manage",
    CUSTOMERS_FIDO_INDICATORS_EXPORT: "customers.fido.indicators.export",
    CUSTOMERS_FIDO_MAIL_SEND: "customers.fido.mail.send",
    CUSTOMER_NOTES_COMMERCIAL_WRITE: "customers.notes.commercial.write",
    CUSTOMER_NOTES_ADMIN_WRITE: "customers.notes.administrative.write",
    CUSTOMER_NOTES_MODERATE: "notes.moderate",
    CUSTOMER_NOTES_READ_ALL: "customers.notes.read.all",

    /**
     * Legacy context-specific customer search usage
     */
    //QUOTAZIONI_CUSTOMER_SEARCH_USE: "legacy.quotazioni.customer_search.use",
    CLIENTI_CUSTOMER_SEARCH_USE: "legacy.clienti.customer_search.use",
    ORDINI_CUSTOMER_SEARCH_USE: "legacy.ordini.customer_search.use",
    FATTURATI_CUSTOMER_SEARCH_USE: "legacy.fatturati.customer_search.use",
    TRACKINGS_CUSTOMER_SEARCH_USE: "legacy.trackings.customer_search.use",

    /**
     * AI / assistant
     */
    BUYER_ASSISTANT_USE: "legacy.buyer_assistant.use",
    BUYER_ASSISTANT_VIEW: "ui.panel.buyer_assistant.view",
    BUYER_ASSISTANT_BUYER_MODE: "legacy.buyer_assistant.buyer_mode",
    BUYER_ASSISTANT_GENERAL_MODE: "legacy.buyer_assistant.general_mode",

    /**
     * Clienti / situazione fidi
     */
    CLIENTI_SITUAZIONE_FIDI_MANAGE: "legacy.clienti.situazione_fidi.manage",

    /**
     * Fatturati
     */
    FATTURATI_IMPERSONATE: "legacy.fatturati.impersonate",
    FATTURATI_ADVANCED_VIEW: "legacy.fatturati.advanced_view",

    /**
     * Query AS400
     */
    QUERY_AS400_MANAGE: "legacy.query_as400.manage",

    /**
     * Sellout
     */
    SELLOUT_MANAGE: "legacy.sellout.manage",

    /**
     * SWOT
     */
    SWOT_PURCHASES_VIEW: "ui.panel.acquisti_swot.view",
    SWOT_MANAGE: "legacy.swot.manage",

    /**
     * Obiettivi / stocks
     */
    OBIETTIVI_COMMERCIALI_MANAGE: "legacy.obiettivi_commerciali.manage",
    OBIETTIVI_STOCKS_MANAGE: "legacy.obiettivi_stocks.manage",

    /**
     * Pagamenti
     */
    PAGAMENTI_ADMIN_FILTERS_VIEW: "legacy.pagamenti.admin_filters.view",

    /**
     * Quotazioni
     */
    QUOTAZIONI_VIEW: "ui.panel.quotazioni.view",
    QUOTAZIONI_AGENT_MODE: "legacy.quotazioni.agent_mode",
    QUOTAZIONI_BUYER_MODE: "legacy.quotazioni.buyer_mode",
    QUOTAZIONI_ADMIN_MODE: "legacy.quotazioni.admin_mode",
    QUOTAZIONI_DETAILS_MANAGE: "legacy.quotazioni.details.manage",
    QUOTAZIONI_PRICES_VIEW: "legacy.quotazioni.prices.view",
    QUOTAZIONI_LOOK_MODERATE: "quotazioni.look.moderate",

    /**
     * Ordini
     */
    TESIS_ORDER_VIEW: "ui.panel.ins_of_fb.view",
    TESIS_ORDER_INSERT: "legacy.tesis.ins_of_fb.insert",
    ORDINI_SBLOCCO_MANAGE: "legacy.ordini.sblocco.manage",
    ORDINI_FB_MANAGE: "legacy.ordini.fb.manage",
    ORDINI_FB_CNR_MANAGE: "legacy.ordini.fb_cnr.manage",

    /**
     * Marketing
     */
    MARKETING_MAILUP_GROUPS_MANAGE: "legacy.marketing.mailup.groups.manage",

    /**
     * Drive
     */
    DRIVE_BRANDS_MANAGE: "legacy.drive.brands.manage",

    /**
     * Contribuzione
     */
    CONTRIBUZIONE_VIEW: "ui.panel.contribuzione.view",
    CONTRIBUZIONE_BUYER_MODE: "legacy.contribuzione.buyer_mode",
    CONTRIBUZIONE_ADMIN_FILTERS_VIEW: "legacy.contribuzione.admin_filters.view",
    CONTRIBUZIONE_MANAGE: "legacy.contribuzione.manage",
    CONTRIBUZIONE_BUYER_IMPERSONATE: "legacy.contribuzione.buyer_impersonate",

    /**
     * Comparatore
     */
    COMPARATORE_VIEW: "ui.panel.comparatore.view",
    COMPARATORE_BUYER_MODE: "legacy.comparatore.buyer_mode",
    COMPARATORE_COMMENTS_MODERATE: "legacy.comparatore.comments.moderate",
    COMPARATORE_ADMIN_FILTERS_VIEW: "legacy.comparatore.admin_filters.view",
    COMPARATORE_BUYER_IMPERSONATE: "legacy.comparatore.buyer_impersonate",

    /** Functional capabilities imported from v2; grants remain server-owned. */
    WORKPLANE_VIEW: "logistics.workplane.view",
    WORKPLANE_CREATE: "logistics.workplane.create",
    WORKPLANE_ASSIGN: "logistics.workplane.assign",
    WORKPLANE_PROJECTS_MANAGE: "logistics.workplane.projects.manage",
    WORKPLANE_TASKS_MANAGE_VISIBLE: "logistics.workplane.tasks.manage.visible",
    WORKPLANE_REOPEN: "logistics.workplane.reopen",
    RUBRICA_EDIT: "legacy.registry.rubrica.edit",
    CUSTOMER_ANAGRAFICA_READ_ALL: "legacy.customers.read.all",
    LEGACY_CUSTOMERS_READ_ALL: "legacy.customers.read.all",
    LEGACY_CUSTOMERS_FIDO_READ_ALL: "legacy.customers.fido.read.all",
    LEGACY_CUSTOMERS_ORDERS_READ_ALL: "legacy.customers.orders.read.all",
    CUSTOMER_PROFILE_EXTERNAL_ASSIGNMENT_MANAGE_ALL: "customers.profile.external.assignment.manage.all",
    SHIPMENT_ADVANCED_AGENT_RESUME: "shipment.advanced.agent.resume",
    SHIPMENT_MANUAL_MONETARY_COMPLETE: "shipment.manual.monetary.complete",
    FATTURATI_MARGIN_MASK: "fatturati.margin.mask",
    MEPA_TENDERS_CREATE: "mepa.tenders.create",
    MEPA_TENDERS_EDIT_ALL: "mepa.tenders.editAll",
    MEPA_TENDERS_MANAGE_DELEGATIONS: "mepa.tenders.manageDelegations",
    MEPA_OBSERVABILITY_VIEW: "mepa.observability.view",
    MEPA_DEV_CANONICAL: "mepa.dev",
    MEPA_DEV: "legacy.tender_assistant.dev",
    QUOTAZIONI_MANAGER_AGENT: "legacy.quotazioni.manager.agent",
    QUOTAZIONI_MANAGER_BUYER: "legacy.quotazioni.manager.buyer",
    SINISTRI_COFACE_CREATE: "legacy.sinistri_coface.create",
    SINISTRI_COFACE_UPDATE: "legacy.sinistri_coface.update",
    SINISTRI_COFACE_DELETE: "legacy.sinistri_coface.delete",
    SINISTRI_COFACE_IMPORT: "legacy.sinistri_coface.import",
} as const;

export type Cap = typeof CAPS[keyof typeof CAPS];

/** Developer diagnostics require an explicit effective grant in every environment. */
export function resolveMepaDeveloperAccess(params: {
    isReady: boolean;
    hasCap: (cap: Cap | string) => boolean;
    runtimeMode?: string;
}): boolean {
    return params.isReady && (
        params.hasCap(CAPS.MEPA_DEV_CANONICAL) || params.hasCap(CAPS.MEPA_DEV)
    );
}

/** Observability has its own explicit grant; developer access does not imply it. */
export function resolveMepaObservabilityAccess(params: {
    isReady: boolean;
    hasCap: (cap: Cap | string) => boolean;
}): boolean {
    return params.isReady && params.hasCap(CAPS.MEPA_OBSERVABILITY_VIEW);
}
