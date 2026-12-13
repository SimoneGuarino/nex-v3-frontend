import type {
    MepaParticipationGate,
    MepaParticipationRequirement,
    MepaTenderParticipationAssessment,
} from "../../types";

export type ParticipationDecisionSeverity = "positive" | "attention" | "negative" | "neutral";

export interface ParticipationDecisionCopy {
    answer: string;
    title: string;
    summary: string;
    severity: ParticipationDecisionSeverity;
    primaryActionLabel: string;
}

export interface ParticipationPriorityItem {
    requirement: MepaParticipationRequirement;
    title: string;
    reason: string;
    action: string;
    owner: string;
    severity: ParticipationDecisionSeverity;
    score: number;
    groupCount: number;
}

export interface ParticipationPlainDimension {
    key: string;
    label: string;
    status: "READY" | "REVIEW" | "BLOCKED" | "UNKNOWN";
    statusLabel: string;
    summary: string;
    requirementCount: number;
}

const OPAQUE_TITLE_PATTERNS = [
    /^[a-f0-9]{24}$/i,
    /^[a-f0-9]{32,}$/i,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    /^mepa-[a-z0-9_-]{24,}$/i,
];

const GATE_FALLBACK_LABELS: Record<string, string> = {
    PROCEDURE_READINESS: "Requisito procedurale da chiarire",
    PARTICIPATION_ELIGIBILITY: "Requisito di partecipazione da identificare",
    ECONOMIC_ATTRACTIVENESS: "Verifica economica da completare",
    TECHNICAL_FEASIBILITY: "Requisito tecnico da chiarire",
    EXECUTION_FEASIBILITY: "Capacità di esecuzione da verificare",
    SUBMISSION_EFFORT: "Documento o attività di presentazione da verificare",
    EVIDENCE_QUALITY: "Evidenza da completare",
};

const GATE_PLAIN_LABELS: Record<string, string> = {
    PROCEDURE_READINESS: "Scadenze e chiarezza della gara",
    PARTICIPATION_ELIGIBILITY: "Requisiti per partecipare",
    ECONOMIC_ATTRACTIVENESS: "Convenienza economica",
    TECHNICAL_FEASIBILITY: "Prodotti, vendor e fattibilità tecnica",
    EXECUTION_FEASIBILITY: "Consegna ed esecuzione",
    SUBMISSION_EFFORT: "Documenti e attività di presentazione",
    EVIDENCE_QUALITY: "Qualità delle informazioni",
};

function cleanText(value: unknown): string {
    return String(value ?? "")
        .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, "questo requisito")
        .replace(/\bmepa-[a-z0-9_-]{24,}\b/gi, "questo requisito")
        .replace(/\b[a-f0-9]{24,}\b/gi, "questo requisito")
        .replace(/\|\s*:?-{3,}:?\s*(?=\|)/g, " ")
        .replace(/(?:^|\s)\|\s*(?=\d+\s*\|)/g, " ")
        .replace(/\s*\|\s*/g, " · ")
        .replace(/(?:·\s*){2,}/g, " · ")
        .replace(/\s+/g, " ")
        .replace(/^[\s:;,.\-–—·]+|[\s:;,.\-–—·]+$/g, "")
        .trim();
}

function sentenceTitle(value: unknown, maxLength = 96): string {
    const normalized = cleanText(value)
        .replace(/^il corpus corrente contiene questo requisito:\s*/i, "")
        .replace(/^verificare\s+[“\"']?/i, "")
        .replace(/[”\"']?\s+con il referente competente.*$/i, "")
        .replace(/^la clausola\s+/i, "")
        .replace(/^il requisito\s+/i, "");
    if (!normalized) return "";
    const firstSentence = normalized.split(/(?<=[.!?])\s+/)[0] ?? normalized;
    const bounded = firstSentence.length > maxLength
        ? `${firstSentence.slice(0, maxLength - 1).trim()}…`
        : firstSentence;
    return bounded.charAt(0).toUpperCase() + bounded.slice(1);
}

function isLowInformationTitle(value: string): boolean {
    const normalized = value.toLowerCase();
    return (
        !normalized ||
        normalized === "questo requisito" ||
        normalized === "requisito" ||
        normalized.startsWith("sono presenti blocchi aziendali") ||
        normalized.startsWith("il requisito è presente nel current-state") ||
        normalized.startsWith("il requisito non appartiene ancora")
    );
}

export function isOpaqueParticipationTitle(value: unknown): boolean {
    const normalized = String(value ?? "").replace(/\s+/g, " ").trim();
    if (!normalized) return true;
    return OPAQUE_TITLE_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function participationRequirementDisplayTitle(
    requirement: Pick<
        MepaParticipationRequirement,
        | "title"
        | "description"
        | "assessmentReason"
        | "nextAction"
        | "sourceKey"
        | "gateKey"
    >,
): string {
    const rawTitle = String(requirement.title ?? "").trim();
    if (rawTitle && !isOpaqueParticipationTitle(rawTitle)) return cleanText(rawTitle);

    const rawSourceKey = String(requirement.sourceKey ?? "").trim();
    if (rawSourceKey && !isOpaqueParticipationTitle(rawSourceKey)) {
        return sentenceTitle(rawSourceKey.replace(/[_-]+/g, " "), 92);
    }

    for (const candidate of [
        requirement.description,
        requirement.nextAction,
        requirement.assessmentReason,
    ]) {
        const readable = sentenceTitle(candidate, 92);
        if (
            readable &&
            !isOpaqueParticipationTitle(readable) &&
            !isLowInformationTitle(readable)
        ) return readable;
    }

    return GATE_FALLBACK_LABELS[requirement.gateKey] ?? "Verifica da chiarire";
}

export function participationRequirementDisplayReason(
    requirement: Pick<
        MepaParticipationRequirement,
        "assessmentReason" | "description" | "nextAction" | "gateKey"
    >,
): string {
    const reason = cleanText(requirement.assessmentReason);
    if (reason && !isOpaqueParticipationTitle(reason)) return reason;
    const description = cleanText(requirement.description);
    if (description && !isOpaqueParticipationTitle(description)) return description;
    const action = cleanText(requirement.nextAction);
    if (
        action &&
        !isOpaqueParticipationTitle(action) &&
        !action.toLowerCase().includes("questo requisito")
    ) return action;
    return `Serve una verifica su ${(
        GATE_PLAIN_LABELS[requirement.gateKey] ?? "questo requisito"
    ).toLowerCase()}.`;
}

export function participationRequirementAction(
    requirement: Pick<MepaParticipationRequirement, "nextAction" | "gateKey" | "ownerRole">,
): string {
    const action = cleanText(requirement.nextAction);
    if (
        action &&
        !isOpaqueParticipationTitle(action) &&
        !action.toLowerCase().includes("questo requisito")
    ) return action;
    const owner = cleanText(requirement.ownerRole) || "il referente competente";
    return `Assegnare la verifica a ${owner} e collegare un'evidenza aggiornata.`;
}

export function participationRequirementSeverity(
    requirement: MepaParticipationRequirement,
): ParticipationDecisionSeverity {
    if (
        requirement.blockingLevel === "HARD_BLOCKER" &&
        requirement.effectiveStatus === "NOT_SATISFIED"
    ) {
        return "negative";
    }
    if (
        requirement.effectiveStatus === "REVIEW_REQUIRED" ||
        requirement.effectiveStatus === "UNKNOWN" ||
        requirement.applicabilityDecision?.applicability === "TO_BE_DETERMINED" ||
        requirement.technicalFeasibilityDecision?.status === "FEASIBLE_WITH_REVIEW" ||
        requirement.technicalFeasibilityDecision?.status === "INSUFFICIENT_EVIDENCE" ||
        requirement.economicFeasibilityDecision?.status === "INSUFFICIENT_INPUTS"
    ) {
        return "attention";
    }
    if (
        requirement.effectiveStatus === "SATISFIED" ||
        requirement.effectiveStatus === "NOT_APPLICABLE"
    ) {
        return "positive";
    }
    return "neutral";
}

export function participationRequirementPriorityScore(
    requirement: MepaParticipationRequirement,
): number {
    let score = 0;
    if (
        requirement.blockingLevel === "HARD_BLOCKER" &&
        requirement.effectiveStatus === "NOT_SATISFIED"
    ) score += 1000;
    if (requirement.applicabilityDecision?.exclusionImpact === "AUTOMATIC_EXCLUSION") score += 900;
    if (requirement.applicabilityDecision?.exclusionImpact === "POTENTIAL_EXCLUSION") score += 700;
    if (requirement.effectiveStatus === "NOT_SATISFIED") score += 600;
    if (requirement.effectiveStatus === "REVIEW_REQUIRED") score += 400;
    if (requirement.effectiveStatus === "UNKNOWN") score += 350;
    if (requirement.gateKey === "PROCEDURE_READINESS") score += 180;
    if (requirement.economicFeasibilityDecision?.status === "INSUFFICIENT_INPUTS") score += 160;
    if (requirement.technicalFeasibilityDecision?.status === "INSUFFICIENT_EVIDENCE") score += 140;
    if (requirement.applicabilityDecision?.applicability === "TO_BE_DETERMINED") score += 120;
    if (requirement.confidence === "LOW") score += 30;
    if (requirement.manualReview) score -= 20;
    return score;
}

export function buildParticipationPriorityItems(
    assessment: MepaTenderParticipationAssessment,
    limit = 5,
): ParticipationPriorityItem[] {
    const prospect = assessment.executiveProspect;
    if (prospect) {
        return prospect.decisiveConditions
            .slice()
            .sort((left, right) => left.priority - right.priority)
            .map((condition): ParticipationPriorityItem | null => {
                const requirement = condition.requirementIds
                    .map((requirementId) =>
                        assessment.requirements.find(
                            (item) => item.requirementId === requirementId,
                        ),
                    )
                    .find(Boolean);
                if (!requirement) return null;
                const question = prospect.questions.find(
                    (item) => item.key === condition.questionKey,
                );
                return {
                    requirement,
                    title: cleanText(condition.title),
                    reason: cleanText(condition.reason),
                    action: cleanText(condition.reason),
                    owner: cleanText(condition.ownerRole) || "Da assegnare",
                    severity:
                        question?.status === "NO"
                            ? "negative"
                            : "attention",
                    score: 1000 - condition.priority,
                    groupCount: Math.max(1, condition.requirementIds.length),
                };
            })
            .filter((item): item is ParticipationPriorityItem => item !== null)
            .slice(0, Math.max(1, limit));
    }

    const rawItems = [...(assessment.requirements ?? [])]
        .filter((requirement) =>
            ["REVIEW_REQUIRED", "NOT_SATISFIED", "UNKNOWN"].includes(
                requirement.effectiveStatus,
            ),
        )
        .map((requirement): ParticipationPriorityItem => ({
            requirement,
            title: participationRequirementDisplayTitle(requirement),
            reason: participationRequirementDisplayReason(requirement),
            action: participationRequirementAction(requirement),
            owner: cleanText(requirement.ownerRole) || "Da assegnare",
            severity: participationRequirementSeverity(requirement),
            score: participationRequirementPriorityScore(requirement),
            groupCount: 1,
        }));

    const grouped = new Map<string, ParticipationPriorityItem>();
    for (const item of rawItems) {
        const key = [
            item.requirement.gateKey,
            item.title.toLowerCase(),
            item.owner.toLowerCase(),
            item.severity,
        ].join("|");
        const existing = grouped.get(key);
        if (!existing) {
            grouped.set(key, item);
            continue;
        }
        existing.groupCount += 1;
        existing.score = Math.max(existing.score, item.score) + 1;
    }

    return [...grouped.values()]
        .sort((left, right) => {
            if (right.score !== left.score) return right.score - left.score;
            return left.title.localeCompare(right.title, "it");
        })
        .slice(0, Math.max(1, limit));
}

function gateByKey(
    gates: MepaParticipationGate[],
    keys: string[],
): MepaParticipationGate[] {
    return gates.filter((gate) => keys.includes(gate.key));
}

function dimensionStatus(gates: MepaParticipationGate[]) {
    if (!gates.length) return "UNKNOWN" as const;
    if (gates.some((gate) => gate.status === "FAIL")) return "BLOCKED" as const;
    if (gates.some((gate) => ["REVIEW", "UNKNOWN"].includes(gate.status))) {
        return "REVIEW" as const;
    }
    return "READY" as const;
}

function statusLabel(status: ParticipationPlainDimension["status"]): string {
    switch (status) {
        case "READY":
            return "In ordine";
        case "REVIEW":
            return "Da verificare";
        case "BLOCKED":
            return "Problema bloccante";
        default:
            return "Dati mancanti";
    }
}

export function buildParticipationPlainDimensions(
    assessment: MepaTenderParticipationAssessment,
): ParticipationPlainDimension[] {
    const prospect = assessment.executiveProspect;
    if (prospect) {
        const statusMap: Record<
            string,
            ParticipationPlainDimension["status"]
        > = {
            YES: "READY",
            PROBABLY_YES: "REVIEW",
            TO_CONFIRM: "REVIEW",
            NO: "BLOCKED",
            NOT_DETERMINABLE: "UNKNOWN",
            NOT_APPLICABLE: "READY",
        };
        return prospect.questions.map((question) => ({
            key: question.key,
            label: question.label,
            status: statusMap[question.status] ?? "UNKNOWN",
            statusLabel: question.answer,
            summary: cleanText(question.reason),
            requirementCount: question.requirementIds.length,
        }));
    }

    const gates = assessment.gates ?? [];
    const definitions = [
        {
            key: "PARTICIPATION",
            label: "Possiamo partecipare?",
            gateKeys: ["PROCEDURE_READINESS", "PARTICIPATION_ELIGIBILITY"],
            summary: "Scadenze, requisiti amministrativi e cause di esclusione.",
        },
        {
            key: "TECHNICAL",
            label: "Possiamo fornire ciò che serve?",
            gateKeys: ["TECHNICAL_FEASIBILITY", "EXECUTION_FEASIBILITY"],
            summary: "Prodotti, vendor, consegna, installazione e supporto.",
        },
        {
            key: "ECONOMIC",
            label: "È economicamente sostenibile?",
            gateKeys: ["ECONOMIC_ATTRACTIVENESS"],
            summary: "Costi, margine e informazioni commerciali ancora mancanti.",
        },
        {
            key: "DOCUMENTS",
            label: "Sappiamo cosa preparare?",
            gateKeys: ["SUBMISSION_EFFORT", "EVIDENCE_QUALITY"],
            summary: "Documenti, firme, allegati ed evidenze da completare.",
        },
    ];

    return definitions.map((definition) => {
        const matchingGates = gateByKey(gates, definition.gateKeys);
        const status = dimensionStatus(matchingGates);
        return {
            key: definition.key,
            label: definition.label,
            status,
            statusLabel: statusLabel(status),
            summary: definition.summary,
            requirementCount: matchingGates.reduce(
                (count, gate) => count + (gate.requirementIds?.length ?? 0),
                0,
            ),
        };
    });
}

export function buildParticipationDecisionCopy(
    assessment: MepaTenderParticipationAssessment,
): ParticipationDecisionCopy {
    const prospect = assessment.executiveProspect;
    if (prospect) {
        const byOutcome: Record<
            typeof prospect.outcome,
            {
                answer: string;
                title: string;
                severity: ParticipationDecisionSeverity;
            }
        > = {
            APPROFONDIRE: {
                answer: "Interessante",
                title: "Ci sono elementi sufficienti per continuare l'analisi",
                severity: "positive",
            },
            APPROFONDIRE_CON_RISERVE: {
                answer: "Da approfondire",
                title: "La gara presenta elementi interessanti, ma richiede alcune verifiche",
                severity: "attention",
            },
            SCARTARE: {
                answer: "Da scartare",
                title: "Sono emersi motivi concreti per non investire altro tempo",
                severity: "negative",
            },
            NON_DETERMINABILE: {
                answer: "Analisi incompleta",
                title: "Servono più informazioni prima di decidere se approfondire",
                severity: "neutral",
            },
        };
        return {
            answer: byOutcome[prospect.outcome].answer,
            title: byOutcome[prospect.outcome].title,
            summary: cleanText(prospect.summary),
            severity: byOutcome[prospect.outcome].severity,
            primaryActionLabel: prospect.primaryAction.label,
        };
    }

    const blockers = Number(assessment.blockers?.length ?? 0);
    const reviewCount = (assessment.requirements ?? []).filter((requirement) =>
        ["REVIEW_REQUIRED", "UNKNOWN"].includes(requirement.effectiveStatus),
    ).length;

    switch (assessment.verdict) {
        case "INVESTIGATE":
            return {
                answer: "Interessante",
                title: "Ci sono elementi sufficienti per continuare l'analisi",
                summary:
                    "Non risultano problemi bloccanti. Puoi approfondire i requisiti nella Checklist gara mantenendo sotto controllo le attività aperte.",
                severity: "positive",
                primaryActionLabel: "Apri Checklist gara",
            };
        case "INVESTIGATE_WITH_REVIEW":
            return {
                answer: "Da approfondire",
                title: "La gara presenta elementi interessanti, ma richiede alcune verifiche",
                summary: `${reviewCount} verifiche richiedono ancora una conferma. Parti dalle attività prioritarie qui sotto: nessuna di esse è oggi un blocco definitivo.`,
                severity: "attention",
                primaryActionLabel: "Inizia dalle verifiche",
            };
        case "DO_NOT_INVEST":
            return {
                answer: "Da scartare",
                title: "Sono emersi motivi concreti per non investire altro tempo",
                summary: `${Math.max(blockers, 1)} problema${blockers === 1 ? "" : "i"} bloccante${blockers === 1 ? "" : "i"} impedisce${blockers === 1 ? "" : "ono"} di procedere. Verifica le cause prima di riaprire l'analisi.`,
                severity: "negative",
                primaryActionLabel: "Vedi cosa blocca",
            };
        default:
            return {
                answer: "Analisi incompleta",
                title: "Servono più informazioni prima di decidere se approfondire",
                summary:
                    "Completa i dati mancanti e aggiorna il pre-screening. Il sistema non trasforma l'assenza di informazioni in un falso esito positivo o negativo.",
                severity: "neutral",
                primaryActionLabel: "Completa i dati mancanti",
            };
    }
}

export function participationGatePlainLabel(gateKey: string): string {
    return GATE_PLAIN_LABELS[gateKey] ?? "Altra verifica";
}

export function participationExecutiveRequirements(
    assessment: MepaTenderParticipationAssessment,
    includeTechnicalAudit = false,
): MepaParticipationRequirement[] {
    if (includeTechnicalAudit || !assessment.executiveProspect) {
        return assessment.requirements ?? [];
    }
    const representativeIds = new Set(
        assessment.executiveProspect.decisiveConditions
            .map((condition) => condition.requirementIds[0])
            .filter((requirementId): requirementId is string => Boolean(requirementId)),
    );
    return (assessment.requirements ?? []).filter(
        (requirement) =>
            requirement.decisionRelevance?.level === "DECISIVE" ||
            representativeIds.has(requirement.requirementId),
    );
}

export interface ParticipationRequirementDisplayGroup {
    key: string;
    title: string;
    reason: string;
    action: string;
    owner: string;
    status: string;
    gateKey: string;
    requirements: MepaParticipationRequirement[];
    count: number;
    collapsedByDefault: boolean;
}

const GENERIC_DISPLAY_TITLES = new Set([
    ...Object.values(GATE_FALLBACK_LABELS),
    "Requisito documentale da classificare",
    "Verifica da chiarire",
]);

function normalizedGroupText(value: unknown): string {
    return cleanText(value).toLowerCase().replace(/\d+/g, "#").trim();
}

export function participationReadableText(
    value: unknown,
    fallback = "Informazione da verificare.",
): string {
    const cleaned = cleanText(value);
    if (!cleaned || cleaned === "questo requisito") return fallback;
    return cleaned;
}

export function participationRequirementSourceHint(
    requirement: MepaParticipationRequirement,
): string {
    const reference = requirement.sourceReference ?? {};
    const evidence = Array.isArray(requirement.tenderEvidence)
        ? requirement.tenderEvidence[0]
        : null;
    const section = cleanText(
        reference.sectionTitle ?? evidence?.sectionTitle ?? evidence?.documentTitle,
    );
    const pageValue = reference.page ?? evidence?.page;
    const page = pageValue === null || pageValue === undefined
        ? ""
        : `pagina ${Number(pageValue) + 1}`;
    return [section, page].filter(Boolean).join(" · ") || "Fonte documentale disponibile";
}

function groupedRequirementTitle(
    gateKey: string,
    count: number,
): string {
    const labels: Record<string, string> = {
        PROCEDURE_READINESS: `${count} verifiche procedurali simili`,
        PARTICIPATION_ELIGIBILITY: `${count} requisiti di partecipazione da classificare`,
        ECONOMIC_ATTRACTIVENESS: `${count} verifiche economiche simili`,
        TECHNICAL_FEASIBILITY: `${count} requisiti tecnici da classificare`,
        EXECUTION_FEASIBILITY: `${count} verifiche di esecuzione simili`,
        SUBMISSION_EFFORT: `${count} attività di presentazione simili`,
        EVIDENCE_QUALITY: `${count} verifiche sulle evidenze simili`,
    };
    return labels[gateKey] ?? `${count} verifiche simili`;
}

export function buildParticipationRequirementDisplayGroups(
    requirements: MepaParticipationRequirement[],
): ParticipationRequirementDisplayGroup[] {
    const groups = new Map<string, ParticipationRequirementDisplayGroup>();

    requirements.forEach((requirement) => {
        const title = participationRequirementDisplayTitle(requirement);
        const reason = participationRequirementDisplayReason(requirement);
        const action = participationRequirementAction(requirement);
        const owner = cleanText(requirement.ownerRole) || "Da assegnare";
        const isGeneric = GENERIC_DISPLAY_TITLES.has(title);
        const key = [
            requirement.gateKey,
            requirement.effectiveStatus,
            requirement.blockingLevel,
            owner.toLowerCase(),
            normalizedGroupText(title),
            normalizedGroupText(reason),
            normalizedGroupText(action),
        ].join("|");

        const existing = groups.get(key);
        if (existing) {
            existing.requirements.push(requirement);
            existing.count += 1;
            existing.collapsedByDefault = true;
            return;
        }

        groups.set(key, {
            key,
            title,
            reason,
            action,
            owner,
            status: requirement.effectiveStatus,
            gateKey: requirement.gateKey,
            requirements: [requirement],
            count: 1,
            collapsedByDefault: isGeneric,
        });
    });

    return [...groups.values()].map((group) => {
        if (group.count <= 1) return group;
        return {
            ...group,
            title: groupedRequirementTitle(group.gateKey, group.count),
            reason:
                "Queste verifiche producono la stessa azione e sono state raggruppate per evitare duplicati. Apri il gruppo solo per consultare le singole fonti.",
        };
    });
}
