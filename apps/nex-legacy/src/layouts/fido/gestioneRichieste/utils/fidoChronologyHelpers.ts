import type {
    FidoRequestDTO,
    ChronologyRecordDTO,
    AllowedFidoRequestStatus,
} from "../types/fidoRequestTypes";

interface BuildChronologyRecordParams {
    stato: AllowedFidoRequestStatus;
    statoPrecedente?: AllowedFidoRequestStatus;
    currentUser: { _id?: string; username: string };
    commento?: string | null;
    fido?: { valore: number; variazione: number };
}

interface AppendChronologyLocallyParams {
    setFidoRequestList: React.Dispatch<React.SetStateAction<FidoRequestDTO[]>>;
    requestId: string;
    buildUpdate: (item: FidoRequestDTO) => {
        record: ChronologyRecordDTO;
        patch?: Partial<FidoRequestDTO>;
    };
}

/**
 * Costruisce un elemento di cronologia coerente con quanto scrive il backend
 * (changeStatus.js, changeFieldValue.js, takeRequestFido.js): stato, data e
 * amministrativo sempre presenti; statoPrecedente e commento solo se forniti.
 */
export function buildChronologyRecord({
    stato,
    statoPrecedente,
    currentUser,
    commento,
    fido,
}: BuildChronologyRecordParams): ChronologyRecordDTO {
    return {
        stato,
        data: new Date().toISOString(),
        amministrativo: {
            _id: currentUser._id ?? "",
            username: currentUser.username,
        },
        ...(statoPrecedente !== undefined ? { statoPrecedente } : {}),
        ...(commento !== undefined ? { commento } : {}),
        ...(fido !== undefined ? { fido } : {}),
    };
}

/**
 * Applica un aggiornamento ottimistico a fidoRequestList: appende il nuovo
 * elemento di cronologia e unisce eventuali altri campi cambiati (Stato,
 * DettagliUtenteTaskInCarico, ecc.), mantenendo un solo punto di verità
 * per questa logica invece di ripeterla in ogni funzione di fetch.
 */
export function appendChronologyLocally({
    setFidoRequestList,
    requestId,
    buildUpdate,
}: AppendChronologyLocallyParams): void {
    setFidoRequestList((previous) => {
        const rowSelected = previous.findIndex(item => item._id === requestId);
        if (rowSelected < 0) return previous;
        const copy = [...previous];
        const item = copy[rowSelected];
        if (!item) return previous;

        const { record, patch = {} } = buildUpdate(item);

        copy[rowSelected] = {
            ...item,
            ...patch,
            cronologia: [...(item.cronologia ?? []), record],
        };
        return copy;
    });
}
