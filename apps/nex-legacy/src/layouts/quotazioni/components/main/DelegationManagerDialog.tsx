/**
 * Console operativa per le sostituzioni Quotazioni (Commerciali e Buyer).
 *
 * UX
 * - rende esplicita la direzione “titolare assente -> sostituto”;
 * - separa Attive, Programmate e Storico per non mescolare operatività e audit;
 * - offre ricerca trasversale per entrambe le persone/codici e vista Lista/Calendario;
 * - esegue un pre-check locale degli overlap per prevenire errori evidenti prima del submit.
 *
 * Sicurezza: filtri, overlap e candidati lato FE migliorano l'esperienza ma NON sono enforcement. Orders valida
 * nuovamente principalType, capability, ruoli, intervalli, catene e concorrenza prima della persistenza.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    MdCalendarMonth,
    MdChevronLeft,
    MdChevronRight,
    MdHistory,
    MdOutlineArrowForward,
    MdOutlinePersonAddAlt,
    MdSearch,
    MdViewList,
} from "react-icons/md";

import { enqueueSnackbar } from "components/MessageBox";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import {
    createQuotationDelegation,
    getQuotationDelegations,
    revokeQuotationDelegation,
} from "layouts/quotazioni/fetchdata/delegations/delegations";
import type {
    DelegationCandidate,
    DelegationPrincipalType,
    DelegationStatus,
    UserDelegationDTO,
} from "layouts/quotazioni/types/delegations";

const MdCalendarMonthIcon = MdCalendarMonth as React.FC<{ size?: number; className?: string }>;
const MdChevronLeftIcon = MdChevronLeft as React.FC<{ size?: number; className?: string }>;
const MdChevronRightIcon = MdChevronRight as React.FC<{ size?: number; className?: string }>;
const MdHistoryIcon = MdHistory as React.FC<{ size?: number; className?: string }>;
const MdOutlineArrowForwardIcon = MdOutlineArrowForward as React.FC<{ size?: number; className?: string }>;
const MdOutlinePersonAddAltIcon = MdOutlinePersonAddAlt as React.FC<{ size?: number; className?: string }>;
const MdSearchIcon = MdSearch as React.FC<{ size?: number; className?: string }>;
const MdViewListIcon = MdViewList as React.FC<{ size?: number; className?: string }>;

type Props = {
    open: boolean;
    onClose: () => void;
    /** Perimetri che l'utente corrente può amministrare. */
    allowedPrincipalTypes?: DelegationPrincipalType[];
};

type DelegationSection = "ACTIVE" | "UPCOMING" | "HISTORY";
type DelegationViewMode = "LIST" | "CALENDAR";

type CalendarDay = {
    date: Date;
    isoDate: string;
    isCurrentMonth: boolean;
};

const WEEK_DAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

function toLocalDateTimeInput(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDate(value?: string | null): string {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatMonth(value: Date): string {
    const formatted = value.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function toDayKey(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function startOfLocalDay(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 0, 0, 0, 0);
}

function endOfLocalDay(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 23, 59, 59, 999);
}

/**
 * Costruisce una griglia calendario Monday-first includendo i giorni di riempimento del mese precedente/successivo.
 * La funzione è pura: nessuna policy di delega viene decisa dal calendario.
 */
function getCalendarDays(month: Date): CalendarDay[] {
    const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const firstWeekDay = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
    const start = new Date(firstOfMonth);
    start.setDate(firstOfMonth.getDate() - firstWeekDay);

    return Array.from({ length: 42 }, (_, index) => {
        const date = new Date(start);
        date.setDate(start.getDate() + index);
        return {
            date,
            isoDate: toDayKey(date),
            isCurrentMonth: date.getMonth() === month.getMonth(),
        };
    });
}

function overlapsDay(delegation: UserDelegationDTO, day: Date): boolean {
    const validFrom = new Date(delegation.validFrom);
    const validTo = new Date(delegation.validTo);
    if (Number.isNaN(validFrom.getTime()) || Number.isNaN(validTo.getTime())) return false;
    return validFrom <= endOfLocalDay(day) && validTo >= startOfLocalDay(day);
}

/**
 * Pre-check UX volutamente conservativo: considera conflitto anche il contatto esatto tra gli estremi.
 * Orders applica la semantica canonica semi-aperta `[from, to)` e resta l'autorità finale in caso di concorrenza.
 */
function rangesOverlap(fromA: Date, toA: Date, fromB: Date, toB: Date): boolean {
    return fromA <= toB && toA >= fromB;
}

const statusStyle: Record<DelegationStatus, string> = {
    ACTIVE: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    UPCOMING: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    EXPIRED: "bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border-neutral-500/20",
    REVOKED: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
};

const statusLabel: Record<DelegationStatus, string> = {
    ACTIVE: "Attiva",
    UPCOMING: "Programmata",
    EXPIRED: "Scaduta",
    REVOKED: "Revocata",
};

/** Ricerca locale su titolare, sostituto, username/codici e motivo per rendere gestibile lo storico senza round-trip. */
function matchesDelegationSearch(delegation: UserDelegationDTO, rawSearch: string): boolean {
    const search = rawSearch.trim().toLocaleLowerCase("it-IT");
    if (!search) return true;

    const searchable = [
        delegation.principal.displayName,
        delegation.principal.username,
        delegation.principal.code,
        delegation.delegate.displayName,
        delegation.delegate.username,
        delegation.delegate.code,
        delegation.reason,
    ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("it-IT");

    return searchable.includes(search);
}

export default function DelegationManagerDialog({
    open,
    onClose,
    allowedPrincipalTypes = ["AGENT"],
}: Props) {
    const allowedTypes = useMemo<DelegationPrincipalType[]>(() => {
        const unique = Array.from(new Set(allowedPrincipalTypes));
        return unique.length ? unique : ["AGENT"];
    }, [allowedPrincipalTypes]);
    const [principalType, setPrincipalType] = useState<DelegationPrincipalType>(
        () => allowedTypes[0] ?? "AGENT",
    );
    const isBuyerDelegation = principalType === "BUYER";
    const copy = useMemo(() => isBuyerDelegation ? {
        sectionTitle: "Nuova sostituzione Buyer",
        intro: "Seleziona il Buyer assente e il collega che lo sostituirà. Nel periodo indicato il sostituto potrà vedere, quotare e gestire le righe prodotto assegnate al Buyer titolare. L'assegnazione, lo storico e i KPI resteranno attribuiti al Buyer assente.",
        principalLabel: "Buyer assente / da sostituire",
        delegateLabel: "Buyer che lo sostituisce",
        principalPlaceholder: "Seleziona il Buyer assente",
        overlapLabel: "Buyer",
        preview: (delegate: string, principal: string) => `${delegate} potrà lavorare le richieste prodotto assegnate a ${principal} durante il periodo di sostituzione. Il codice buyer sulle righe non verrà modificato.`,
    } : {
        sectionTitle: "Nuova sostituzione commerciale",
        intro: "Seleziona prima il commerciale assente e poi il collega che lo sostituirà. Durante il periodo indicato, il sostituto potrà usare i clienti del titolare per creare nuove Quotazioni. Le pratiche e i KPI resteranno attribuiti al commerciale assente.",
        principalLabel: "Commerciale assente / da sostituire",
        delegateLabel: "Commerciale che lo sostituisce",
        principalPlaceholder: "Seleziona chi sarà assente",
        overlapLabel: "Commerciale",
        preview: (delegate: string, principal: string) => `${delegate} potrà creare e lavorare solo le nuove Quotazioni nate durante questa sostituzione. Clienti, ownership e KPI resteranno attribuiti a ${principal}.`,
    }, [isBuyerDelegation]);

    // Per le deleghe Buyer riutilizziamo la stessa fonte canonica già usata
    // dal resto del modulo Quotazioni per assegnazioni/avatar buyer. In questo
    // modo il dialog non costruisce una seconda anagrafica potenzialmente divergente.
    const { globalData } = useGeneralDataContext();

    const abortRef = useRef<AbortController | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [revokingId, setRevokingId] = useState<string | null>(null);
    const [delegations, setDelegations] = useState<UserDelegationDTO[]>([]);
    const [candidates, setCandidates] = useState<DelegationCandidate[]>([]);

    const [principalUserId, setPrincipalUserId] = useState("");
    const [delegateUserId, setDelegateUserId] = useState("");
    const [validFrom, setValidFrom] = useState("");
    const [validTo, setValidTo] = useState("");
    const [reason, setReason] = useState("");

    const [section, setSection] = useState<DelegationSection>("ACTIVE");
    const [viewMode, setViewMode] = useState<DelegationViewMode>("LIST");
    const [searchTerm, setSearchTerm] = useState("");
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    /** Ripristina esclusivamente il form di creazione senza perdere filtri, tab o storico già caricati. */
    const resetForm = useCallback(() => {
        const from = new Date();
        from.setSeconds(0, 0);
        const to = new Date(from);
        to.setDate(to.getDate() + 7);
        setPrincipalUserId("");
        setDelegateUserId("");
        setValidFrom(toLocalDateTimeInput(from));
        setValidTo(toLocalDateTimeInput(to));
        setReason("");
    }, []);

    /**
     * Carica deleghe + candidati del principalType corrente con cancellation della richiesta precedente.
     * Il cambio AGENT/BUYER invalida semanticamente entrambe le liste, quindi viene sempre eseguito un nuovo fetch.
     */
    const load = useCallback(async () => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setLoading(true);
        try {
            const response = await getQuotationDelegations(principalType, controller);
            setDelegations(Array.isArray(response?.data) ? response.data : []);
            setCandidates(Array.isArray(response?.candidates) ? response.candidates : []);
        } catch (error: any) {
            if (error?.name !== "AbortError") {
                enqueueSnackbar(error?.message?.msg ?? error?.message ?? "Errore nel recupero delle sostituzioni.", {
                    title: "Ops..",
                    type: "error",
                });
            }
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [principalType]);

    useEffect(() => {
        if (!allowedTypes.includes(principalType)) {
            setPrincipalType(allowedTypes[0] ?? "AGENT");
        }
    }, [allowedTypes, principalType]);

    useEffect(() => {
        if (!open) return;
        resetForm();
        setSection("ACTIVE");
        setViewMode("LIST");
        setSearchTerm("");
        const now = new Date();
        setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
        void load();
        return () => abortRef.current?.abort();
    }, [load, open, resetForm]);

    const canonicalBuyerCandidates = useMemo<DelegationCandidate[]>(() => {
        if (!isBuyerDelegation) return [];

        const byUserId = new Map<string, DelegationCandidate>();
        for (const buyer of globalData?.buyers ?? []) {
            const userId = String(buyer?._id ?? "").trim();
            const buyerCode = String(buyer?.codici?.buyer ?? "").trim().toUpperCase();
            if (!userId || !buyerCode) continue;

            const displayName = [buyer?.nome, buyer?.cognome].filter(Boolean).join(" ").trim()
                || String(buyer?.username ?? userId);

            byUserId.set(userId, {
                userId,
                displayName,
                username: buyer?.username ?? null,
                code: buyerCode,
                buyerCode,
            });
        }

        return Array.from(byUserId.values())
            .sort((a, b) => a.displayName.localeCompare(b.displayName, "it"));
    }, [globalData?.buyers, isBuyerDelegation]);

    /**
     * Per BUYER l'anagrafica globale resta la fonte dei dati visuali, ma il set finale
     * viene intersecato con i candidati validati da Orders. In questo modo UI e backend
     * condividono esattamente la stessa definizione di "Buyer operativo" e non è possibile
     * selezionare un utente che il server rifiuterà al submit.
     */
    const effectiveCandidates = useMemo<DelegationCandidate[]>(() => {
        if (!isBuyerDelegation) return candidates;

        const serverCandidateIds = new Set(candidates.map((candidate) => candidate.userId));
        return canonicalBuyerCandidates.filter((candidate) => serverCandidateIds.has(candidate.userId));
    }, [candidates, canonicalBuyerCandidates, isBuyerDelegation]);

    /**
     * Un codice Buyer può essere condiviso da più persone. Le righe Quotazioni però
     * memorizzano `codice_buyer`, non l'userId: la sostituzione BUYER è quindi una
     * copertura operativa del codice, pur mantenendo il principal user come riferimento
     * umano/audit della configurazione.
     */
    const buyerCodeCounts = useMemo(() => {
        const counts = new Map<string, number>();
        if (!isBuyerDelegation) return counts;

        for (const candidate of effectiveCandidates) {
            const code = String(candidate.code ?? candidate.buyerCode ?? "").trim().toUpperCase();
            if (!code) continue;
            counts.set(code, (counts.get(code) ?? 0) + 1);
        }
        return counts;
    }, [effectiveCandidates, isBuyerDelegation]);

    const optionLabel = useCallback((candidate: DelegationCandidate) => {
        const code = String(candidate.code ?? candidate.agentCode ?? candidate.buyerCode ?? "-").trim().toUpperCase();
        const sharedCount = isBuyerDelegation ? (buyerCodeCounts.get(code) ?? 0) : 0;
        return `${candidate.displayName} · ${code}${sharedCount > 1 ? ` · condiviso (${sharedCount})` : ""}`;
    }, [buyerCodeCounts, isBuyerDelegation]);

    const principalOptions = useMemo(() => effectiveCandidates.map((candidate) => ({
        value: candidate.userId,
        label: optionLabel(candidate),
    })), [effectiveCandidates, optionLabel]);

    const selectedPrincipalForOptions = useMemo(
        () => effectiveCandidates.find((candidate) => candidate.userId === principalUserId) ?? null,
        [effectiveCandidates, principalUserId],
    );

    const selectedPrincipalCodeForOptions = String(
        selectedPrincipalForOptions?.code ?? selectedPrincipalForOptions?.buyerCode ?? "",
    ).trim().toUpperCase();

    const delegateOptions = useMemo(() => effectiveCandidates
        .filter((candidate) => candidate.userId !== principalUserId)
        // Se due Buyer condividono già lo stesso codice, uno possiede già lo scope
        // dell'altro: proporre quella sostituzione sarebbe un no-op operativo.
        .filter((candidate) => {
            if (!isBuyerDelegation || !selectedPrincipalCodeForOptions) return true;
            const candidateCode = String(candidate.code ?? candidate.buyerCode ?? "").trim().toUpperCase();
            return candidateCode !== selectedPrincipalCodeForOptions;
        })
        .map((candidate) => ({
            value: candidate.userId,
            label: optionLabel(candidate),
        })), [effectiveCandidates, isBuyerDelegation, optionLabel, principalUserId, selectedPrincipalCodeForOptions]);

    const selectedPrincipal = useMemo(
        () => effectiveCandidates.find((candidate) => candidate.userId === principalUserId) ?? null,
        [effectiveCandidates, principalUserId],
    );

    const selectedDelegate = useMemo(
        () => effectiveCandidates.find((candidate) => candidate.userId === delegateUserId) ?? null,
        [effectiveCandidates, delegateUserId],
    );

    const selectedPrincipalSharedCodeCount = useMemo(() => {
        if (!isBuyerDelegation || !selectedPrincipal) return 0;
        const code = String(selectedPrincipal.code ?? selectedPrincipal.buyerCode ?? "").trim().toUpperCase();
        return buyerCodeCounts.get(code) ?? 0;
    }, [buyerCodeCounts, isBuyerDelegation, selectedPrincipal]);

    const hasDelegationPreview = Boolean(selectedPrincipal && selectedDelegate);

    const statusCounts = useMemo(() => delegations.reduce((acc, delegation) => {
        if (delegation.status === "ACTIVE") acc.active += 1;
        if (delegation.status === "UPCOMING") acc.upcoming += 1;
        if (delegation.status === "EXPIRED" || delegation.status === "REVOKED") acc.history += 1;
        return acc;
    }, { active: 0, upcoming: 0, history: 0 }), [delegations]);

    const filteredDelegations = useMemo(() => {
        const scoped = delegations.filter((delegation) => {
            if (section === "ACTIVE") return delegation.status === "ACTIVE";
            if (section === "UPCOMING") return delegation.status === "UPCOMING";
            return delegation.status === "EXPIRED" || delegation.status === "REVOKED";
        });

        return scoped
            .filter((delegation) => matchesDelegationSearch(delegation, searchTerm))
            .sort((a, b) => {
                if (section === "HISTORY") {
                    const aTimestamp = new Date(a.revokedAt ?? a.validTo).getTime();
                    const bTimestamp = new Date(b.revokedAt ?? b.validTo).getTime();
                    return bTimestamp - aTimestamp;
                }
                return new Date(a.validFrom).getTime() - new Date(b.validFrom).getTime();
            });
    }, [delegations, searchTerm, section]);

    const overlappingPrincipalDelegations = useMemo(() => {
        if (!principalUserId || !validFrom || !validTo) return [];
        const requestedFrom = new Date(validFrom);
        const requestedTo = new Date(validTo);
        if (Number.isNaN(requestedFrom.getTime()) || Number.isNaN(requestedTo.getTime()) || requestedFrom >= requestedTo) return [];

        const selectedCode = String(selectedPrincipal?.code ?? selectedPrincipal?.buyerCode ?? "").trim().toUpperCase();

        return delegations.filter((delegation) => {
            const samePrincipal = isBuyerDelegation && selectedCode
                ? [
                    delegation.principalCode,
                    ...(delegation.principalCodes ?? []),
                ].some((code) => String(code ?? "").trim().toUpperCase() === selectedCode)
                : delegation.principalUserId === principalUserId;

            if (!samePrincipal) return false;
            if (delegation.status !== "ACTIVE" && delegation.status !== "UPCOMING") return false;
            const currentFrom = new Date(delegation.validFrom);
            const currentTo = new Date(delegation.validTo);
            if (Number.isNaN(currentFrom.getTime()) || Number.isNaN(currentTo.getTime())) return false;
            return rangesOverlap(requestedFrom, requestedTo, currentFrom, currentTo);
        });
    }, [delegations, isBuyerDelegation, principalUserId, selectedPrincipal, validFrom, validTo]);

    const calendarDays = useMemo(() => getCalendarDays(calendarMonth), [calendarMonth]);

    const calendarEntriesByDay = useMemo(() => {
        const entries = new Map<string, UserDelegationDTO[]>();
        for (const day of calendarDays) {
            entries.set(
                day.isoDate,
                filteredDelegations.filter((delegation) => overlapsDay(delegation, day.date)),
            );
        }
        return entries;
    }, [calendarDays, filteredDelegations]);

    /**
     * Valida i pre-requisiti UX e invia la creazione. Il check overlap locale è intenzionalmente duplicato solo
     * per feedback immediato; il 409 backend resta la fonte canonica in caso di concorrenza o dati obsoleti.
     */
    const handleCreate = useCallback(async () => {
        if (!principalUserId || !delegateUserId || !validFrom || !validTo) {
            enqueueSnackbar("Compila titolare, sostituto e intervallo di validità.", { title: "Dati mancanti", type: "warning" });
            return;
        }
        if (principalUserId === delegateUserId) {
            enqueueSnackbar("Titolare e sostituto devono essere utenti differenti.", { title: "Dati non validi", type: "warning" });
            return;
        }

        const from = new Date(validFrom);
        const to = new Date(validTo);
        if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
            enqueueSnackbar("L'intervallo di validità non è corretto.", { title: "Dati non validi", type: "warning" });
            return;
        }

        if (overlappingPrincipalDelegations.length > 0) {
            enqueueSnackbar(`Nel periodo selezionato esiste già una sostituzione per questo ${copy.overlapLabel.toLowerCase()}.`, {
                title: "Sostituzione sovrapposta",
                type: "warning",
            });
            return;
        }

        const controller = new AbortController();
        setSaving(true);
        try {
            const response = await createQuotationDelegation({
                principalUserId,
                delegateUserId,
                validFrom: from.toISOString(),
                validTo: to.toISOString(),
                reason: reason.trim() || undefined,
                principalType,
            }, controller);

            enqueueSnackbar(response?.msg ?? "Sostituzione creata.", { title: "Quotazioni", type: "success" });
            resetForm();
            setSection(from.getTime() > Date.now() ? "UPCOMING" : "ACTIVE");
            await load();
        } catch (error: any) {
            enqueueSnackbar(error?.message?.msg ?? error?.message ?? "Impossibile creare la sostituzione.", {
                title: "Ops..",
                type: "error",
            });
        } finally {
            setSaving(false);
        }
    }, [copy.overlapLabel, delegateUserId, load, overlappingPrincipalDelegations.length, principalType, principalUserId, reason, resetForm, validFrom, validTo]);

    /** Revoca una delega e ricarica la vista; nessun elemento viene rimosso dallo storico locale/server. */
    const handleRevoke = useCallback(async (delegationId: string) => {
        if (!delegationId || revokingId) return;
        const controller = new AbortController();
        setRevokingId(delegationId);
        try {
            const response = await revokeQuotationDelegation(delegationId, controller);
            enqueueSnackbar(response?.msg ?? "Sostituzione revocata.", { title: "Quotazioni", type: "success" });
            await load();
        } catch (error: any) {
            enqueueSnackbar(error?.message?.msg ?? error?.message ?? "Impossibile revocare la sostituzione.", {
                title: "Ops..",
                type: "error",
            });
        } finally {
            setRevokingId(null);
        }
    }, [load, revokingId]);

    const changeSection = useCallback((nextSection: DelegationSection) => {
        setSection(nextSection);
        if (nextSection === "HISTORY") setViewMode("LIST");
    }, []);

    const moveCalendarMonth = useCallback((delta: number) => {
        setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
    }, []);

    const goToCurrentMonth = useCallback(() => {
        const now = new Date();
        setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }, []);

    const renderDelegationCard = useCallback((delegation: UserDelegationDTO) => (
        <div key={delegation._id} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 flex flex-col lg:flex-row lg:items-center gap-3 bg-white dark:bg-neutral-950/20">
            <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-sky-700 dark:text-sky-300 truncate">{delegation.delegate.displayName}</span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">sostituisce</span>
                    <span className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate">{delegation.principal.displayName}</span>
                    <span className={`text-[10px] px-2 py-1 rounded-full border ${statusStyle[delegation.status]}`}>
                        {statusLabel[delegation.status]}
                    </span>
                </div>
                <div className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap gap-x-3 gap-y-1">
                    <span>{formatDate(delegation.validFrom)} → {formatDate(delegation.validTo)}</span>
                    {delegation.reason && <span className="truncate max-w-[520px]">{delegation.reason}</span>}
                </div>
                <div className="mt-1 text-[10px] text-neutral-400 dark:text-neutral-500 flex flex-wrap gap-x-3 gap-y-1">
                    <span>Sostituto {delegation.delegate.code} · Titolare {delegation.principal.code}</span>
                    {delegation.status === "REVOKED" && delegation.revokedAt && (
                        <span>Revocata il {formatDate(delegation.revokedAt)}</span>
                    )}
                </div>
            </div>
            {(delegation.status === "ACTIVE" || delegation.status === "UPCOMING") && (
                <FDButton
                    size="small"
                    variant="outline"
                    color="error"
                    loading={revokingId === delegation._id}
                    disabled={Boolean(revokingId)}
                    onClick={() => void handleRevoke(delegation._id)}
                >
                    Revoca
                </FDButton>
            )}
        </div>
    ), [handleRevoke, revokingId]);

    const activeSectionCount = section === "ACTIVE"
        ? statusCounts.active
        : section === "UPCOMING"
            ? statusCounts.upcoming
            : statusCounts.history;

    const emptyLabel = searchTerm.trim()
        ? "Nessuna sostituzione corrisponde alla ricerca corrente."
        : section === "ACTIVE"
            ? "Non ci sono sostituzioni attive in questo momento."
            : section === "UPCOMING"
                ? "Non ci sono sostituzioni programmate."
                : "Lo storico delle sostituzioni è vuoto.";

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Sostituzioni Quotazioni"
            titleIcon={<MdOutlineArrowForwardIcon size={22} className="text-sky-500" />}
            size="3xl"
            hideActions
            disableBackdropClose={saving || Boolean(revokingId)}
        >
            <div className="space-y-5">
                {allowedTypes.length > 1 && (
                    <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40 p-1">
                        {([
                            { type: "AGENT" as DelegationPrincipalType, label: "Commerciali" },
                            { type: "BUYER" as DelegationPrincipalType, label: "Buyer" },
                        ]).filter((item) => allowedTypes.includes(item.type)).map((item) => (
                            <button
                                key={item.type}
                                type="button"
                                onClick={() => {
                                    if (item.type === principalType) return;
                                    setPrincipalType(item.type);
                                    setDelegations([]);
                                    setCandidates([]);
                                    resetForm();
                                    setSection("ACTIVE");
                                    setSearchTerm("");
                                }}
                                className={[
                                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                                    item.type === principalType
                                        ? "bg-white dark:bg-neutral-800 text-sky-700 dark:text-sky-300 shadow-sm"
                                        : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200",
                                ].join(" ")}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                )}
                <section className="rounded-xl border border-sky-200/70 dark:border-sky-900/70 bg-sky-50/50 dark:bg-sky-950/20 p-4">
                    <div className="flex items-start gap-3 mb-4">
                        <div className="mt-0.5 rounded-lg bg-sky-500/10 p-2 text-sky-600 dark:text-sky-300">
                            <MdOutlinePersonAddAltIcon size={20} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">{copy.sectionTitle}</h3>
                            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                                {copy.intro}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 md:items-end">
                        <div className="min-w-0">
                            <div className="mb-1.5 flex items-center gap-2">
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-[10px] font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900">1</span>
                                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">{copy.principalLabel}</span>
                            </div>
                            <FDSelect
                                options={principalOptions}
                                value={principalUserId}
                                onChange={(value: any) => {
                                    const next = String(value ?? "");
                                    setPrincipalUserId(next);
                                    if (next === delegateUserId) setDelegateUserId("");
                                }}
                                placeholder={copy.principalPlaceholder}
                                searchable
                                clearable
                                virtualized={false}
                                fullWidth
                                size="sm"
                            />
                        </div>

                        <div className="hidden md:flex h-8 items-center justify-center text-sky-500" aria-hidden="true">
                            <MdOutlineArrowForwardIcon size={22} />
                        </div>

                        <div className="min-w-0">
                            <div className="mb-1.5 flex items-center gap-2">
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-600 px-1.5 text-[10px] font-semibold text-white">2</span>
                                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">{copy.delegateLabel}</span>
                            </div>
                            <FDSelect
                                options={delegateOptions}
                                value={delegateUserId}
                                onChange={(value: any) => setDelegateUserId(String(value ?? ""))}
                                placeholder="Seleziona il sostituto"
                                searchable
                                clearable
                                virtualized={false}
                                fullWidth
                                size="sm"
                            />
                        </div>
                    </div>

                    {hasDelegationPreview && selectedPrincipal && selectedDelegate && (
                        <div className="mt-3 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-white/80 dark:bg-neutral-950/30 px-3.5 py-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 text-sm">
                                <span className="font-semibold text-sky-700 dark:text-sky-300">{selectedDelegate.displayName}</span>
                                <span className="text-neutral-600 dark:text-neutral-400">sostituirà</span>
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">{selectedPrincipal.displayName}</span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                                {copy.preview(selectedDelegate.displayName, selectedPrincipal.displayName)}
                            </p>
                            {isBuyerDelegation && selectedPrincipalSharedCodeCount > 1 && (
                                <div className="mt-2 rounded-md border border-amber-200/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                                    Il codice Buyer <span className="font-semibold">{selectedPrincipal.code}</span> è condiviso da{" "}
                                    <span className="font-semibold">{selectedPrincipalSharedCodeCount} utenti</span>. La sostituzione
                                    abiliterà il sostituto a lavorare tutte le righe assegnate a questo codice Buyer, non una quota
                                    distinguibile per singolo utente.
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <FDDate
                            type="datetime-local"
                            label="Sostituzione valida dal"
                            value={validFrom}
                            onChange={(value) => setValidFrom(value ?? "")}
                            size="sm"
                            radius="md"
                            color="neutral"
                            fullWidth
                            clearable={false}
                        />
                        <FDDate
                            type="datetime-local"
                            label="Sostituzione valida fino al"
                            value={validTo}
                            onChange={(value) => setValidTo(value ?? "")}
                            size="sm"
                            radius="md"
                            color="neutral"
                            fullWidth
                            clearable={false}
                        />
                    </div>

                    {overlappingPrincipalDelegations.length > 0 && selectedPrincipal && (
                        <div className="mt-3 rounded-lg border border-amber-300/70 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/20 px-3.5 py-3">
                            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                                {isBuyerDelegation
                                    ? `Il codice Buyer ${selectedPrincipal.code} ha già una sostituzione nel periodo selezionato.`
                                    : `${selectedPrincipal.displayName} ha già una sostituzione commerciale nel periodo selezionato.`}
                            </p>
                            <div className="mt-1.5 space-y-1 text-xs text-amber-700/90 dark:text-amber-400">
                                {overlappingPrincipalDelegations.slice(0, 2).map((delegation) => (
                                    <div key={delegation._id}>
                                        {delegation.delegate.displayName} · {formatDate(delegation.validFrom)} → {formatDate(delegation.validTo)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-3">
                        <FDTextArea
                            value={reason}
                            onChange={(event: any) => setReason(event.target.value.slice(0, 500))}
                            placeholder="Motivo facoltativo (ferie, assenza, affiancamento...)"
                            rows={2}
                            maxLength={500}
                            fullWidth
                        />
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                La sostituzione scadrà automaticamente alla data indicata e potrà essere revocata in anticipo.
                            </p>
                            <FDButton
                                color="primary"
                                size="small"
                                loading={saving}
                                disabled={loading || saving || !hasDelegationPreview || overlappingPrincipalDelegations.length > 0}
                                onClick={handleCreate}
                            >
                                Conferma sostituzione
                            </FDButton>
                        </div>
                    </div>
                </section>

                <section>
                    <div className="flex flex-col gap-3 mb-3">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">Sostituzioni configurate</h3>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                    Gestisci le coperture operative correnti; revocate e scadute restano consultabili nello storico.
                                </p>
                            </div>
                            <FDButton size="small" variant="outline" color="neutral" loading={loading} onClick={() => void load()}>
                                Aggiorna
                            </FDButton>
                        </div>

                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                            <div className="inline-flex w-full lg:w-auto rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40 p-1">
                                <button
                                    type="button"
                                    onClick={() => changeSection("ACTIVE")}
                                    className={`flex-1 lg:flex-none min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${section === "ACTIVE" ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-sm" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
                                >
                                    Attive <span className="ml-1 text-[10px] opacity-70">{statusCounts.active}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeSection("UPCOMING")}
                                    className={`flex-1 lg:flex-none min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${section === "UPCOMING" ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-sm" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
                                >
                                    Programmate <span className="ml-1 text-[10px] opacity-70">{statusCounts.upcoming}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeSection("HISTORY")}
                                    className={`flex-1 lg:flex-none min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 ${section === "HISTORY" ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-sm" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
                                >
                                    <MdHistoryIcon size={15} />
                                    Storico <span className="text-[10px] opacity-70">{statusCounts.history}</span>
                                </button>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                                <label className="relative min-w-0 sm:min-w-[260px] flex-1">
                                    <MdSearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                                    <input
                                        type="search"
                                        value={searchTerm}
                                        onChange={(event) => setSearchTerm(event.target.value)}
                                        placeholder="Cerca titolare, sostituto o codice..."
                                        className="h-9 w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 pl-9 pr-3 text-xs text-neutral-900 dark:text-neutral-100 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/10"
                                    />
                                </label>

                                {section !== "HISTORY" && (
                                    <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 p-1 bg-white dark:bg-neutral-950">
                                        <button
                                            type="button"
                                            title="Vista elenco"
                                            aria-label="Vista elenco"
                                            onClick={() => setViewMode("LIST")}
                                            className={`h-7 w-8 rounded-md inline-flex items-center justify-center transition-colors ${viewMode === "LIST" ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100" : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"}`}
                                        >
                                            <MdViewListIcon size={17} />
                                        </button>
                                        <button
                                            type="button"
                                            title="Vista calendario"
                                            aria-label="Vista calendario"
                                            onClick={() => setViewMode("CALENDAR")}
                                            className={`h-7 w-8 rounded-md inline-flex items-center justify-center transition-colors ${viewMode === "CALENDAR" ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100" : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"}`}
                                        >
                                            <MdCalendarMonthIcon size={17} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[11px] text-neutral-500 dark:text-neutral-400">
                            <span>
                                {searchTerm.trim()
                                    ? `${filteredDelegations.length} risultat${filteredDelegations.length === 1 ? "o" : "i"} su ${activeSectionCount}`
                                    : `${activeSectionCount} sostituzion${activeSectionCount === 1 ? "e" : "i"}`}
                            </span>
                            {section === "HISTORY" && <span>Scadute e revocate non incidono più sui permessi correnti.</span>}
                        </div>
                    </div>

                    {loading ? (
                        <div className="space-y-2">
                            {[0, 1, 2].map((key) => <div key={key} className="h-20 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />)}
                        </div>
                    ) : filteredDelegations.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-7 text-center">
                            <div className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{emptyLabel}</div>
                            {searchTerm.trim() && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm("")}
                                    className="mt-2 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                                >
                                    Cancella ricerca
                                </button>
                            )}
                        </div>
                    ) : viewMode === "CALENDAR" && section !== "HISTORY" ? (
                        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-950/20">
                            <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 px-3 py-2.5">
                                <div>
                                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{formatMonth(calendarMonth)}</div>
                                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                                        {section === "ACTIVE" ? "Coperture attive" : "Coperture programmate"}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => moveCalendarMonth(-1)}
                                        aria-label="Mese precedente"
                                        className="h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-900"
                                    >
                                        <MdChevronLeftIcon size={18} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={goToCurrentMonth}
                                        className="h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 px-2.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900"
                                    >
                                        Oggi
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => moveCalendarMonth(1)}
                                        aria-label="Mese successivo"
                                        className="h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-900"
                                    >
                                        <MdChevronRightIcon size={18} />
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <div className="min-w-[760px]">
                                    <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40">
                                        {WEEK_DAYS.map((day) => (
                                            <div key={day} className="px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                                {day}
                                            </div>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-7">
                                        {calendarDays.map((day) => {
                                            const entries = calendarEntriesByDay.get(day.isoDate) ?? [];
                                            const isToday = day.isoDate === toDayKey(new Date());
                                            return (
                                                <div
                                                    key={day.isoDate}
                                                    className={`min-h-[92px] border-b border-r border-neutral-100 dark:border-neutral-900 p-1.5 ${day.isCurrentMonth ? "bg-white dark:bg-neutral-950/10" : "bg-neutral-50/60 dark:bg-neutral-900/20"}`}
                                                >
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[10px] font-semibold ${isToday ? "bg-sky-600 text-white" : day.isCurrentMonth ? "text-neutral-700 dark:text-neutral-300" : "text-neutral-400 dark:text-neutral-600"}`}>
                                                            {day.date.getDate()}
                                                        </span>
                                                    </div>
                                                    <div className="space-y-1">
                                                        {entries.slice(0, 2).map((delegation) => (
                                                            <div
                                                                key={`${day.isoDate}-${delegation._id}`}
                                                                title={`${delegation.delegate.displayName} sostituisce ${delegation.principal.displayName}`}
                                                                className={`rounded-md border px-1.5 py-1 text-[9px] leading-tight truncate ${statusStyle[delegation.status]}`}
                                                            >
                                                                <span className="font-semibold">{delegation.delegate.displayName}</span>
                                                                <span className="opacity-70"> → {delegation.principal.displayName}</span>
                                                            </div>
                                                        ))}
                                                        {entries.length > 2 && (
                                                            <div className="px-1 text-[9px] font-semibold text-neutral-500 dark:text-neutral-400">
                                                                +{entries.length - 2} altre
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                            {filteredDelegations.map(renderDelegationCard)}
                        </div>
                    )}
                </section>
            </div>
        </FDDialog>
    );
}
