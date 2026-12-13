/** API DTOs mirror the publicTask/publicProject serializers in Logistics M2d. */
export type WorkplaneOption = { value: string; label: string };
export type WorkplaneOptions = {
  priority: WorkplaneOption[];
  context: WorkplaneOption[];
  visibility: WorkplaneOption[];
};
export type WorkplanePartyType = "CUSTOMER" | "SUPPLIER";
export type WorkplaneProjectAudienceMode = "ALL" | "ONLY" | "ALL_EXCEPT";
export type WorkplaneProjectAudience = { audienceMode: WorkplaneProjectAudienceMode; audienceUserIds: string[] };
export type WorkplaneProject = {
  id: string;
  name: string;
  description: string | null;
  status: "ACTIVE" | "ARCHIVED";
  partyType?: WorkplanePartyType;
  audienceMode?: WorkplaneProjectAudienceMode;
  audienceUserIds?: string[];
  version: number;
};
export type WorkplaneTask = {
  id: string;
  projectId: string;
  title: string;
  priority: string;
  context: string;
  visibility: "INTERNAL" | "PRIVATE";
  createdBy: string;
  ownerId: string | null;
  assignmentStatus: "PENDING" | "ASSIGNED";
  dueAt: string | null;
  progress: number;
  status: "OPEN" | "CLOSED";
  commentCount: number;
  attachmentCount: number;
  version: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  /** Additive v2 list fields. Older Logistics deployments can omit them. */
  dataVersion?: 1 | 2;
  customer?: WorkplaneCustomerSnapshot | null;
  supplier?: WorkplaneSupplierSnapshot | null;
  shipmentNumber?: string | null;
  carrier?: WorkplaneCarrier | null;
  practiceReference?: string | null;
  insured?: boolean | null;
};
export type WorkplaneCustomerOption = { id: string; codiceCliente: string; ragioneSociale: string };
export type WorkplaneProductOption = { id: string; code: string; description: string; disabled?: boolean };
export type WorkplaneCustomerSnapshot = { customerId: string; customerCode: string; customerName: string };
export type WorkplaneSupplierSnapshot = { supplierId: string; supplierCode: string; supplierName: string };
export type WorkplaneProductDisposition = "RESALE" | "REL" | "SCRAP" | "RETURN_TO_SUPPLIER" | "THEFT_WAREHOUSE";
export type WorkplaneAnomalyType = "DAMAGED" | "MISSING" | "EXCESS";
export type WorkplaneCarrier = "BRT" | "GLS" | "TNT" | "ALTO" | "SUPPLIER_COURIER";
/** Display snapshots originate from Logistics, never from the browser write payload. */
export type WorkplaneProductLine = {
  lineId: string; productId: string; productCode: string; productDescription: string;
  declaredValue: string | null; damaged: boolean | null;
  anomalyType?: WorkplaneAnomalyType | null; serialNumber?: string | null;
  disposition: WorkplaneProductDisposition | null; quantity?: number | null;
};
export type WorkplaneProductInput = {
  lineId?: string; productId: string; declaredValue: string | null;
  damaged: boolean | null; anomalyType?: WorkplaneAnomalyType | null;
  serialNumber?: string | null; disposition: WorkplaneProductDisposition | null;
  quantity?: number | null;
};
/** Additive read-model only; all mutations continue to use canonical string IDs. */
export type WorkplanePublicUser = {
  id: string; nome: string; cognome: string;
  immagini: { avatar: string | null; cover: string | null };
  biografia: string | null;
  email?: string | null; // Additive: older Logistics deployments may omit this field.
};
export type WorkplanePersonRef = { id: string; user: WorkplanePublicUser | null };
export type WorkplaneTaskPeople = {
  creator: WorkplanePublicUser | null;
  owner: WorkplanePublicUser | null;
  participants: WorkplanePersonRef[];
  assignedBy: WorkplanePublicUser | null;
  closedBy: WorkplanePublicUser | null;
};
export type WorkplaneTaskDetail = WorkplaneTask & {
  description: string;
  /** Detail-only, never returned in the paginated task list. */
  products?: WorkplaneProductLine[];
  people?: WorkplaneTaskPeople; // Optional during backend-first rolling deploy.
  participantIds: string[];
  assignedBy: string | null;
  assignedAt: string | null;
  closedBy: string | null;
  closedAt: string | null;
  allowedActions: {
    edit: boolean;
    close: boolean;
    assign: boolean;
    addParticipant: boolean;
    comment: boolean;
    upload: boolean;
    delete: boolean;
    reopen: boolean;
  };
};
export type WorkplanePage<T> = { items: T[]; page: number; limit: number; total: number };
export type WorkplaneLegacyTaskCreate = {
  ownerId?: string;
  projectId: string;
  title: string;
  description: string;
  priority: string;
  context: string;
  visibility: "INTERNAL" | "PRIVATE";
  dueAt: string | null;
  dataVersion?: 1;
};
export type WorkplaneV2TaskCreate = Omit<WorkplaneLegacyTaskCreate, "dueAt" | "dataVersion"> & {
  dataVersion: 2;
  customerId?: string;
  supplierId?: string;
  shipmentNumber: string;
  carrier?: WorkplaneCarrier | null;
  practiceReference: string | null;
  insured: boolean | null;
  products: WorkplaneProductInput[];
};
export type WorkplaneTaskCreate = WorkplaneLegacyTaskCreate | WorkplaneV2TaskCreate;

/** Write operations mirror the Logistics allowlist; privileged fields cannot be submitted. */
export type WorkplaneTaskPatch = Partial<Pick<WorkplaneLegacyTaskCreate, "projectId" | "title" | "description" | "priority" | "context" | "visibility" | "dueAt">> & {
  progress?: number;
  expectedVersion: number;
  dataVersion?: 2;
  customerId?: string;
  supplierId?: string;
  shipmentNumber?: string;
  carrier?: WorkplaneCarrier | null;
  practiceReference?: string | null;
  insured?: boolean | null;
  products?: WorkplaneProductInput[];
};
export type WorkplaneCursorPage<T> = { items: T[]; nextCursor: string | null };
export type WorkplaneComment = {
  id: string; taskId: string; authorId: string; body: string;
  parentId: string | null; createdAt: string; updatedAt?: string;
  author?: WorkplanePublicUser | null;
};
export type WorkplaneAttachment = {
  id: string; taskId: string; uploadedBy: string; name: string;
  mime: string; sizeBytes: number; checksumSha256: string; createdAt: string;
  uploader?: WorkplanePublicUser | null;
};
export type WorkplaneEvent = {
  id: string; type: string; actorId: string | null;
  version: number; occurredAt: string; payload: Record<string, unknown>;
  actor?: WorkplanePublicUser | null;
};
