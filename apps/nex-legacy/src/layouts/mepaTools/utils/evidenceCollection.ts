export type MepaEvidenceRefLike = Record<string, unknown>;

export type EvidenceCollectionItem = {
  key: string;
  chunkId: string | null;
  documentId: string | null;
  documentTitle: string;
  documentType: string | null;
  page: number | null;
  sectionTitle: string | null;
  preview: string;
};

export type EvidenceDocumentGroup = {
  key: string;
  documentId: string | null;
  documentTitle: string;
  documentType: string | null;
  items: EvidenceCollectionItem[];
};

export type EvidenceCollectionViewModel = {
  evidenceCount: number;
  documentCount: number;
  groups: EvidenceDocumentGroup[];
};

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const pageNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
};

const compactWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const evidencePreview = (ref: MepaEvidenceRefLike): string => {
  const candidate =
    text(ref.evidenceText) ||
    text(ref.excerpt) ||
    text(ref.text) ||
    text(ref.value) ||
    text(ref.rawCandidateValue);
  return compactWhitespace(candidate);
};

const evidenceKey = (ref: MepaEvidenceRefLike, index: number): string => {
  const chunkId = text(ref.chunkId);
  if (chunkId) return `chunk:${chunkId}`;

  const documentId = text(ref.documentId);
  const documentTitle = text(ref.documentTitle);
  const page = pageNumber(ref.page);
  const preview = evidencePreview(ref).slice(0, 180);
  return `fallback:${documentId || documentTitle || "unknown"}:${page ?? "na"}:${preview || index}`;
};

const documentKey = (ref: MepaEvidenceRefLike, index: number): string => {
  const documentId = text(ref.documentId);
  if (documentId) return `document:${documentId}`;
  const documentTitle = text(ref.documentTitle);
  if (documentTitle) return `title:${documentTitle}`;
  return `unknown-document:${index}`;
};

/**
 * Builds the presentation model for aggregate evidence surfaces such as the
 * Dossier "Sintesi gara". References are deduplicated by chunk when possible,
 * then grouped by source document while preserving the backend evidence order.
 */
export function buildEvidenceCollectionViewModel(
  evidenceRefs?: MepaEvidenceRefLike[] | null,
): EvidenceCollectionViewModel {
  const refs = Array.isArray(evidenceRefs) ? evidenceRefs : [];
  const seenEvidence = new Set<string>();
  const groupMap = new Map<string, EvidenceDocumentGroup>();

  refs.forEach((ref, index) => {
    if (!ref || typeof ref !== "object") return;
    const key = evidenceKey(ref, index);
    if (seenEvidence.has(key)) return;
    seenEvidence.add(key);

    const groupKey = documentKey(ref, index);
    const docId = text(ref.documentId) || null;
    const docTitle = text(ref.documentTitle) || docId || "Documento della gara";
    const docType = text(ref.documentType) || null;
    const item: EvidenceCollectionItem = {
      key,
      chunkId: text(ref.chunkId) || null,
      documentId: docId,
      documentTitle: docTitle,
      documentType: docType,
      page: pageNumber(ref.page),
      sectionTitle: text(ref.sectionTitle) || null,
      preview: evidencePreview(ref),
    };

    const existing = groupMap.get(groupKey);
    if (existing) {
      existing.items.push(item);
      return;
    }

    groupMap.set(groupKey, {
      key: groupKey,
      documentId: docId,
      documentTitle: docTitle,
      documentType: docType,
      items: [item],
    });
  });

  const groups = Array.from(groupMap.values());
  return {
    evidenceCount: groups.reduce((total, group) => total + group.items.length, 0),
    documentCount: groups.length,
    groups,
  };
}

/**
 * Aggregate dossier prose must never pretend that evidenceRefs[0] is its only
 * source. The overview section is explicitly authored from multiple evidence
 * references by the backend and therefore gets a collection-style source UX.
 */
export function isAggregateDossierEvidenceSection(section: unknown): boolean {
  if (!section || typeof section !== "object") return false;
  const record = section as Record<string, unknown>;
  const key = text(record.key).toLowerCase();
  const title = text(record.title).toLowerCase();
  return key === "overview" || title === "sintesi gara";
}
