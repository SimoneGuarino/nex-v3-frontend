/** The Logistics endpoint accepts one participant and requires optimistic versioning.
 * One confirmation in the UI therefore means a serial, non-atomic batch, never parallel POSTs.
 */
export type ParticipantBatchResult = { addedIds: string[]; version: number };
type AddParticipant = (taskId: string, input: { participantId: string; expectedVersion: number }) => Promise<{ version: number }>;

export class ParticipantBatchError extends Error {
    constructor(readonly addedIds: string[], readonly cause: unknown) {
        super("Impossibile completare l'aggiunta dei partecipanti.");
        this.name = "ParticipantBatchError";
    }
}

export async function addParticipantsSequentially(
    taskId: string, participantIds: string[], initialVersion: number, addParticipant: AddParticipant,
): Promise<ParticipantBatchResult> {
    const uniqueIds = [...new Set(participantIds.filter(Boolean))];
    const addedIds: string[] = [];
    let version = initialVersion;
    for (const participantId of uniqueIds) {
        try {
            const result = await addParticipant(taskId, { participantId, expectedVersion: version });
            // A missing version must not cause subsequent requests to reuse a stale expectedVersion.
            if (!Number.isInteger(result.version) || result.version <= version) {
                throw new Error("Versione della pratica non valida: aggiornare il dettaglio prima di riprovare.");
            }
            addedIds.push(participantId);
            version = result.version;
        } catch (cause) {
            throw new ParticipantBatchError([...addedIds], cause);
        }
    }
    return { addedIds, version };
}