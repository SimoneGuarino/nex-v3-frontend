import type {
    MepaParticipationAssessmentVerdict,
    MepaParticipationCompanyCapabilityMatchStatus,
    MepaParticipationEconomicCostCategory,
    MepaParticipationEconomicFeasibilityStatus,
    MepaParticipationExclusionImpact,
    MepaParticipationGateStatus,
    MepaParticipationPreScreeningConsequence,
    MepaParticipationRequirementStatus,
    MepaParticipationTechnicalFeasibilityStatus,
} from "../../types";

export type ParticipationTone = "emerald" | "amber" | "red" | "slate" | "blue";

export function participationVerdictLabel(
    verdict?: MepaParticipationAssessmentVerdict | string | null,
) {
    switch (String(verdict ?? "")) {
        case "INVESTIGATE":
            return "Approfondire";
        case "INVESTIGATE_WITH_REVIEW":
            return "Approfondire con riserve";
        case "DO_NOT_INVEST":
            return "Non approfondire";
        default:
            return "Dati insufficienti";
    }
}

export function participationVerdictTone(
    verdict?: MepaParticipationAssessmentVerdict | string | null,
): ParticipationTone {
    switch (String(verdict ?? "")) {
        case "INVESTIGATE":
            return "emerald";
        case "INVESTIGATE_WITH_REVIEW":
            return "amber";
        case "DO_NOT_INVEST":
            return "red";
        default:
            return "slate";
    }
}

export function participationGateLabel(status?: MepaParticipationGateStatus | string | null) {
    switch (String(status ?? "")) {
        case "PASS":
            return "Verificato";
        case "REVIEW":
            return "Da approfondire";
        case "FAIL":
            return "Bloccante";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Non valutato";
    }
}

export function participationGateTone(
    status?: MepaParticipationGateStatus | string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "PASS":
            return "emerald";
        case "REVIEW":
            return "amber";
        case "FAIL":
            return "red";
        case "NOT_APPLICABLE":
            return "slate";
        default:
            return "slate";
    }
}

export function participationRequirementLabel(
    status?: MepaParticipationRequirementStatus | string | null,
) {
    switch (String(status ?? "")) {
        case "SATISFIED":
            return "Soddisfatto";
        case "REVIEW_REQUIRED":
            return "Da approfondire";
        case "NOT_SATISFIED":
            return "Non soddisfatto";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Non verificato";
    }
}

export function participationRequirementTone(
    status?: MepaParticipationRequirementStatus | string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "SATISFIED":
            return "emerald";
        case "REVIEW_REQUIRED":
            return "amber";
        case "NOT_SATISFIED":
            return "red";
        case "NOT_APPLICABLE":
            return "slate";
        default:
            return "slate";
    }
}

export function participationCapabilityMatchLabel(
    status?: MepaParticipationCompanyCapabilityMatchStatus | string | null,
) {
    switch (String(status ?? "")) {
        case "MATCHED":
            return "Riscontro aziendale";
        case "PARTIAL_MATCH":
            return "Riscontro parziale";
        case "NOT_MATCHED":
            return "Non riscontrato";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Evidenza insufficiente";
    }
}

export function participationCapabilityMatchTone(
    status?: MepaParticipationCompanyCapabilityMatchStatus | string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "MATCHED":
            return "emerald";
        case "PARTIAL_MATCH":
            return "amber";
        case "NOT_MATCHED":
            return "red";
        case "NOT_APPLICABLE":
            return "slate";
        default:
            return "slate";
    }
}


export function participationApplicabilityLabel(
    applicability?: string | null,
) {
    switch (String(applicability ?? "")) {
        case "APPLICABLE":
            return "Applicabile";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Applicabilità da confermare";
    }
}

export function participationApplicabilityTone(
    applicability?: string | null,
): ParticipationTone {
    switch (String(applicability ?? "")) {
        case "APPLICABLE":
            return "blue";
        case "NOT_APPLICABLE":
            return "slate";
        default:
            return "amber";
    }
}

export function participationExclusionImpactLabel(
    impact?: MepaParticipationExclusionImpact | string | null,
) {
    switch (String(impact ?? "")) {
        case "AUTOMATIC_EXCLUSION":
            return "Esclusione confermata";
        case "POTENTIAL_EXCLUSION":
            return "Possibile causa di esclusione";
        case "NON_EXCLUSION":
            return "Non è causa di esclusione";
        case "NOT_APPLICABLE":
            return "Esclusione non applicabile";
        default:
            return "Impatto da verificare";
    }
}

export function participationExclusionImpactTone(
    impact?: MepaParticipationExclusionImpact | string | null,
): ParticipationTone {
    switch (String(impact ?? "")) {
        case "AUTOMATIC_EXCLUSION":
            return "red";
        case "POTENTIAL_EXCLUSION":
            return "amber";
        case "NON_EXCLUSION":
            return "emerald";
        default:
            return "slate";
    }
}

export function participationConsequenceLabel(
    consequence?: MepaParticipationPreScreeningConsequence | string | null,
) {
    switch (String(consequence ?? "")) {
        case "BLOCK_INVESTMENT":
            return "Blocca l'approfondimento";
        case "REVIEW_BEFORE_INVESTMENT":
            return "Verificare prima di decidere";
        case "TRACK_FOR_SUBMISSION":
            return "Attività per la presentazione";
        case "TRACK_FOR_DEEP_REVIEW":
            return "Da approfondire nella Checklist gara";
        case "TRACK_POST_AWARD":
            return "Adempimento post-aggiudicazione";
        case "IGNORE_FOR_PRE_SCREENING":
            return "Fuori dal pre-screening";
        default:
            return "Trattamento non classificato";
    }
}

export function participationTechnicalFeasibilityLabel(
    status?: MepaParticipationTechnicalFeasibilityStatus | string | null,
) {
    switch (String(status ?? "")) {
        case "FEASIBLE":
            return "Fattibilità riscontrata";
        case "FEASIBLE_WITH_REVIEW":
            return "Fattibile con verifica";
        case "NOT_FEASIBLE":
            return "Non fattibile";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Evidenza tecnica insufficiente";
    }
}

export function participationTechnicalFeasibilityTone(
    status?: MepaParticipationTechnicalFeasibilityStatus | string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "FEASIBLE":
            return "emerald";
        case "FEASIBLE_WITH_REVIEW":
            return "amber";
        case "NOT_FEASIBLE":
            return "red";
        case "NOT_APPLICABLE":
            return "slate";
        default:
            return "slate";
    }
}

export function participationVendorEvidenceLabel(status?: string | null) {
    switch (String(status ?? "")) {
        case "CONFIRMED":
            return "Canale vendor riscontrato";
        case "PARTIAL":
            return "Canale vendor parziale";
        case "UNCONFIRMED":
            return "Vendor da confermare";
        case "NOT_REQUIRED":
            return "Vendor non richiesto";
        case "NOT_APPLICABLE":
            return "Vendor non applicabile";
        default:
            return "Vendor non valutato";
    }
}

export function participationVendorEvidenceTone(
    status?: string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "CONFIRMED":
            return "emerald";
        case "PARTIAL":
        case "UNCONFIRMED":
            return "amber";
        default:
            return "slate";
    }
}

export function participationCatalogMatchLabel(status?: string | null) {
    switch (String(status ?? "")) {
        case "MATCHED":
            return "Copertura catalogo";
        case "PARTIAL_MATCH":
            return "Copertura parziale";
        case "SUBSTITUTE_ONLY":
            return "Solo sostituti";
        case "NO_MATCH":
            return "Nessun candidato";
        case "NOT_RUN":
            return "Matching non eseguito";
        case "NOT_REQUIRED":
            return "Matching non richiesto";
        case "NOT_APPLICABLE":
            return "Matching non applicabile";
        default:
            return "Stato catalogo incerto";
    }
}

export function participationEconomicFeasibilityLabel(
    status?: MepaParticipationEconomicFeasibilityStatus | string | null,
) {
    switch (String(status ?? "")) {
        case "ECONOMICALLY_FEASIBLE":
            return "Economicamente sostenibile";
        case "FEASIBLE_WITH_REVIEW":
            return "Sostenibile con riserve";
        case "NOT_FEASIBLE":
            return "Non sostenibile";
        case "NOT_APPLICABLE":
            return "Non applicabile";
        default:
            return "Input economici insufficienti";
    }
}

export function participationEconomicFeasibilityTone(
    status?: MepaParticipationEconomicFeasibilityStatus | string | null,
): ParticipationTone {
    switch (String(status ?? "")) {
        case "ECONOMICALLY_FEASIBLE":
            return "emerald";
        case "FEASIBLE_WITH_REVIEW":
            return "amber";
        case "NOT_FEASIBLE":
            return "red";
        default:
            return "slate";
    }
}

export function participationEconomicCostCategoryLabel(
    category?: MepaParticipationEconomicCostCategory | string | null,
) {
    switch (String(category ?? "")) {
        case "PRODUCTS_AND_HARDWARE":
            return "Prodotti e hardware";
        case "LICENSES_AND_SUBSCRIPTIONS":
            return "Licenze e sottoscrizioni";
        case "PROFESSIONAL_SERVICES":
            return "Servizi professionali";
        case "TRAINING":
            return "Formazione";
        case "SUPPORT_AND_MAINTENANCE":
            return "Supporto e manutenzione";
        case "LOGISTICS_AND_INSTALLATION":
            return "Logistica e installazione";
        case "PARTICIPATION_AND_GUARANTEES":
            return "Partecipazione e garanzie";
        case "FINANCING_AND_CASHFLOW":
            return "Finanziamento e cash-flow";
        case "CONTINGENCY":
            return "Contingency";
        default:
            return "Altri costi";
    }
}


export function participationPortfolioReadinessLabel(status?: string | null) {
    switch (String(status ?? "")) {
        case "QUALIFIED":
            return "Qualificata";
        case "REVIEW_REQUIRED":
            return "Da verificare";
        case "STALE":
            return "Non corrente";
        default:
            return "Non qualificata";
    }
}

export function participationPortfolioQualificationLabel(status?: string | null) {
    switch (String(status ?? "")) {
        case "PASS":
            return "Qualificazione superata";
        case "PASS_WITH_REVIEW":
            return "Qualificazione con verifica";
        case "FAIL":
            return "Qualificazione non superata";
        default:
            return "Qualificazione non eseguita";
    }
}

export function participationGovernanceOperationLabel(operation?: string | null) {
    switch (String(operation ?? "")) {
        case "EVALUATE":
            return "Ricalcolo preliminare";
        case "REVIEW_REQUIREMENTS":
            return "Revisione requisiti";
        case "UPDATE_ECONOMIC_INPUTS":
            return "Aggiornamento economico";
        default:
            return "Operazione non classificata";
    }
}
export function participationFinalAcceptanceLabel(status?: string | null) {
    switch (String(status ?? "")) {
        case "PASS":
            return "Acceptance finale superata";
        case "PASS_WITH_REVIEW":
            return "Acceptance finale con verifiche";
        case "FAIL":
            return "Acceptance finale non superata";
        default:
            return "Acceptance finale non eseguita";
    }
}

export function summarizeParticipationDecisionIntegrity(
    items?: Array<{
        falseBlockerReasons?: string[];
        falsePositiveReasons?: string[];
        status?: string;
    }> | null,
) {
    const source = items ?? [];
    return {
        total: source.length,
        passed: source.filter((item) => item.status === "PASS").length,
        review: source.filter((item) => item.status === "REVIEW").length,
        failed: source.filter((item) => item.status === "FAIL").length,
        falseBlockers: source.reduce(
            (count, item) => count + (item.falseBlockerReasons?.length ?? 0),
            0,
        ),
        falsePositives: source.reduce(
            (count, item) => count + (item.falsePositiveReasons?.length ?? 0),
            0,
        ),
    };
}
