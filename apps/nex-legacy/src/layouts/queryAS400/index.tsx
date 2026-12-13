import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { enqueueSnackbar } from "components/MessageBox";
import { useUserContext } from "context/UserContext";
import { UpdateQueryAPI } from "./fetchData/updateQuery";
import { DeleteQueryAPI } from "./fetchData/deleteQuery";
import { CreateQueryAPI } from "./fetchData/postQuery";
import {
    alignParamsAndQueryForBackend,
    type QueryAS400 as QueryAS400Type,
    type QueryExecutionValues,
    type QueryParamDef,
    QUERY_AS400_ADHOC_EXECUTION_ID,
} from "./types";
import ResultsViewer from "./components/shared/results-viewer";
import SaveAdhocDialog from "./components/BuilderTab/save-adhoc-dialog";
import SavedQueriesList from "./components/SavedTab/saved-queries-list";
import ExecuteQueryDialog from "./components/SavedTab/execute-query-dialog";
import TopBar from "./components/shared/TopBar";
import Metadatas from "./components/BuilderTab/Metadatas";
import InternalBar from "./components/BuilderTab/InternalBar";
import { useMediaQueryKey } from "./hooks/useMediaQueryKey";
import { FDCodeEditor } from "@nex/fd-ui";
import { formatText } from "utils/string/format";
import TagsBar from "./components/BuilderTab/TagsBar";
import { FDDialog } from "@nex/fd-ui";
import EditQuery, { type EditQueryHandle } from "./components/SavedTab/EditQuery";
import { filterParamsUsedInSql } from "./components/shared/sql-params-utils";
import { BsDatabase } from "react-icons/bs";
import { FDIconButton } from "@nex/fd-ui";
import { IoCloseOutline } from "react-icons/io5";
import { Tooltip } from "react-tooltip";
import { useSectionTour } from "tour/useSectionTour";
import { Role } from "tour/types";
import { useQueryAS400Permissions } from "./hooks/use-query-as400-permissions";
import { useQueryAS400SavedQueries } from "./hooks/use-query-as400-saved-queries";
import { useQueryAS400AdhocDraft } from "./hooks/use-query-as400-adhoc-draft";
import { useQueryAS400Execution } from "./hooks/use-query-as400-execution";
import { useTour } from "tour/TourProvider";
import LockInteractions from "tour/components/LockInteractions";
import {
    QUERY_AS400_TOUR_MOCK_QUERY_ID,
    buildQueryAS400TourMockQuery,
    buildQueryAS400TourMockResult,
    isQueryAS400TourMockQueryId,
} from "./tour/mock-query";

// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const DBIcon = BsDatabase as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * QueryAS400:
 * layout principale per gestione query salvate e query ad-hoc.
 * Coordina:
 * - permessi e visibilita azioni
 * - caricamento/manutenzione lista query
 * - esecuzione query salvate/ad-hoc e rendering risultati
 * - flussi di modifica, cancellazione e salvataggio
 * - integrazione con tour guidato
 * @returns
 */
export function QueryAS400() {
    // abort controller condiviso per chiamate API in corso
    const abortRef = useRef<AbortController | null>(null);
    // contesto utente autenticato
    const [userContext] = useUserContext();
    // tab attiva: lista query salvate o builder ad-hoc
    const [activeView, setActiveView] = useState<"saved" | "adhoc">("saved");
    // stato espansione pannello lista query
    const [expandSavedList, setExpandSavedList] = useState<boolean>(true);
    // stato espansione pannello risultati
    const [expandResults, setExpandResults] = useState<boolean>(true);

    // media query globale dal controller UI
    const mediaQuery = useMediaQueryKey();

    // permessi e mapping ruoli per visibilita/modifica query
    const { userRole, isAdminDev, rolesOptions, rolesMap } =
        useQueryAS400Permissions(userContext);

    // stato lista query salvate + filtro e helper CRUD locale
    const {
        loadingList,
        visibleQueries,
        prependQuery,
        updateQueryById,
        removeQueryById,
        filter,
        setFilter,
    } = useQueryAS400SavedQueries(userRole);

    // stato draft ad-hoc (sql, metadata, params, validazione, inserimento token)
    const {
        adhocSql,
        setAdhocSql,
        adhocError,
        setAdhocError,
        adhocTitolo,
        adhocDescrizione,
        adhocTags,
        adhocParams,
        adhocParamKeys,
        askConfirmSave,
        setAskConfirmSave,
        saveLoading,
        setSaveLoading,
        expandEditor,
        setExpandEditor,
        codeEditorRef,
        insertParamTokenAtCursor,
        clearEditorContent,
        submitAdhocSave,
        onMetadataDraftChange,
        getAdhocExecutableSql,
    } = useQueryAS400AdhocDraft();

    // stato e azioni di esecuzione query (saved + ad-hoc)
    const {
        execLoading,
        result,
        execDialogOpen,
        setExecDialogOpen,
        execTarget,
        execSaved,
        runSavedWithValues,
        execAdhoc,
        runAdhocWithValues,
        setResult,
    } = useQueryAS400Execution({
        abortLike: abortRef,
    });

    // dialog edit query salvata
    const [editOpen, setEditOpen] = useState<boolean>(false);
    const [editTarget, setEditTarget] =
        useState<
            Pick<QueryAS400Type, "id" | "titolo" | "query" | "descrizione" | "tags" | "params"> | null
        >(null);
    // loading submit edit
    const [editLoading, setEditLoading] = useState<boolean>(false);
    // ref al form interno per trigger submit dal dialog parent
    const editFormRef = useRef<EditQueryHandle | null>(null);

    // dialog conferma cancellazione query
    const [confirmDelete, setConfirmDelete] = useState<{
        open: boolean;
        id?: string;
        titolo?: string;
        loading?: boolean;
    }>({ open: false });

    // flag loading dedicato all'esecuzione ad-hoc
    const execAdhocLoading = execLoading === QUERY_AS400_ADHOC_EXECUTION_ID;


    // ——————————————————————————————————————————————————————————
    // CALLBACKS
    // ——————————————————————————————————————————————————————————
    /**
     * Apre dialog di modifica precompilando i dati della query selezionata.
     * @param query
     */
    const openEdit = useCallback((query: QueryAS400Type) => {
        setEditTarget({
            id: query.id,
            titolo: query.titolo,
            query: query.query,
            descrizione: query.descrizione,
            tags: query.tags,
            params: query.params,
        });
        setEditLoading(false);
        setEditOpen(true);
    }, []);

    /**
     * Chiude il dialog edit se non e in submit.
     */
    const closeEditDialog = useCallback(() => {
        if (editLoading) return;
        setEditOpen(false);
        setEditTarget(null);
    }, [editLoading]);

    /**
     * Applica patch di modifica query e aggiorna la lista locale.
     * @param patch
     * @returns
     */
    const submitEdit = useCallback(
        async (patch: {
            titolo: string;
            query: string;
            descrizione: string | null;
            tags: string[];
            params: QueryParamDef[];
        }) => {
            if (!editTarget) return;
            const { id } = editTarget;
            setEditLoading(true);

            try {
                const updated = await UpdateQueryAPI({
                    id,
                    patch,
                    abortLike: abortRef,
                    parseDates: true,
                });

                if (updated) {
                    updateQueryById(id, updated as QueryAS400Type);
                    enqueueSnackbar("query aggiornata", { title: "ok", type: "success" });
                    setEditOpen(false);
                    setEditTarget(null);
                }
            } finally {
                setEditLoading(false);
            }
        },
        [editTarget, updateQueryById]
    );

    /**
     * Apre dialog di conferma eliminazione per la query selezionata.
     * @param query
     */
    const askDelete = useCallback((query: QueryAS400Type) => {
        setConfirmDelete({
            open: true,
            id: query.id,
            titolo: query.titolo,
            loading: false,
        });
    }, []);

    /**
     * Conferma eliminazione query via API e sincronizza lista locale.
     * @returns
     */
    const doDelete = useCallback(async () => {
        if (!confirmDelete.id) return;

        setConfirmDelete((state) => ({ ...state, loading: true }));
        const response = await DeleteQueryAPI({
            id: confirmDelete.id,
            abortLike: abortRef,
        });
        setConfirmDelete((state) => ({ ...state, loading: false }));

        if (response?.deleted) {
            removeQueryById(confirmDelete.id);
            enqueueSnackbar("query eliminata", { title: "ok", type: "success" });
            setConfirmDelete({ open: false });
        }
    }, [confirmDelete.id, removeQueryById]);

    /**
     * Formatta il SQL ad-hoc e resetta eventuali errori.
     */
    const handleFormatAdhoc = useCallback(() => {
        setAdhocSql((prevSql) => formatText("sql", prevSql));
        setAdhocError(null);
    }, [setAdhocError, setAdhocSql]);

    /**
     * Aggiorna SQL ad-hoc e pulisce errore appena l'utente modifica il testo.
     * @param nextValue
     */
    const handleAdhocSqlChange = useCallback(
        (nextValue: string) => {
            setAdhocSql(nextValue);
            if (adhocError) setAdhocError(null);
        },
        [adhocError, setAdhocError, setAdhocSql]
    );

    /**
     * Salva la query ad-hoc corrente e la prepende alla lista locale.
     * @returns
     */
    const doAdhocSave = useCallback(async () => {
        setSaveLoading(true);
        const created = await CreateQueryAPI({
            body: {
                titolo: adhocTitolo.trim(),
                query: adhocSql.trim(),
                descrizione: adhocDescrizione.trim() ? adhocDescrizione.trim() : null,
                tags: adhocTags,
                params: adhocParams,
            },
            abortLike: abortRef,
            parseDates: true,
        });
        setSaveLoading(false);
        setAskConfirmSave(false);

        if (created) {
            prependQuery(created as QueryAS400Type);
            enqueueSnackbar("query salvata", { title: "ok", type: "success" });
        }
    }, [
        adhocDescrizione,
        adhocParams,
        adhocSql,
        adhocTags,
        adhocTitolo,
        prependQuery,
        setAskConfirmSave,
        setSaveLoading,
    ]);

    /**
     * Esegue il test della query ad-hoc:
     * - valida il SQL corrente
     * - allinea params/query come nel salvataggio
     * - apre il dialog runtime se servono valori
     */
    const handleExecAdhoc = useCallback(() => {
        const executableSql = getAdhocExecutableSql();
        if (!executableSql) return;

        const aligned = alignParamsAndQueryForBackend(executableSql, adhocParams);
        const usedParams = filterParamsUsedInSql(aligned.query, aligned.params);
        void execAdhoc({
            sql: aligned.query,
            titolo: adhocTitolo.trim() || "Query ad-hoc",
            params: usedParams,
        });
    }, [adhocParams, adhocTitolo, execAdhoc, getAdhocExecutableSql]);

    /**
     * Callback conferma dialog parametri runtime.
     * In tour esegue risposta mock senza chiamare il backend.
     * @param values
     */
    const handleExecDialogConfirm = useCallback(
        (values: QueryExecutionValues) => {
            if (!execTarget) return;
            if (execTarget.mode === "saved" && isQueryAS400TourMockQueryId(execTarget.id)) {
                setExecDialogOpen(false);
                setResult(buildQueryAS400TourMockResult());
                return;
            }
            if (execTarget.mode === "saved") {
                void runSavedWithValues(execTarget, values);
                return;
            }
            void runAdhocWithValues(execTarget, values);
        },
        [execTarget, runAdhocWithValues, runSavedWithValues, setExecDialogOpen, setResult]
    );

    // stato corrente tour globale
    const { isOpen, index: tourIndex, activeKeys } = useTour();


    // ——————————————————————————————————————————————————————————
    // MEMO & EFFECT
    // ——————————————————————————————————————————————————————————
    // true quando e attivo il tour di questa sezione
    const isQueriesAS400TourActive = useMemo(
        () => isOpen && Array.isArray(activeKeys) && activeKeys.includes("queriesAS400"),
        [activeKeys, isOpen]
    );

    /**
     * Durante il tour forza in testa una query mock per garantire step stabili.
     */
    const savedQueriesForView = useMemo(() => {
        if (!isQueriesAS400TourActive) return visibleQueries;

        const mockQuery = buildQueryAS400TourMockQuery();
        const realQueries = visibleQueries.filter((query) => !isQueryAS400TourMockQueryId(query.id));
        return [mockQuery, ...realQueries];
    }, [isQueriesAS400TourActive, visibleQueries]);

    /**
     * Assicura apertura dialog esecuzione per la query mock tour.
     * Evita riaperture ridondanti se gia aperto sul target mock.
     */
    const ensureTourMockExecDialogOpen = useCallback(() => {
        const isMockDialogAlreadyOpen =
            execDialogOpen && isQueryAS400TourMockQueryId(execTarget?.id);
        if (isMockDialogAlreadyOpen) return;

        void execSaved(buildQueryAS400TourMockQuery());
    }, [execDialogOpen, execSaved, execTarget?.id]);

    /**
     * Chiude il dialog esecuzione usato nel flusso tour.
     */
    const closeTourExecDialog = useCallback(() => {
        setExecDialogOpen(false);
    }, [setExecDialogOpen]);

    // azioni imperative collegate agli step del tour sezione query AS400
    useSectionTour({
        id: "nex_v2_Queries AS 400",
        version: "2.0.0",
        user: {
            id: userContext?.details?._id ?? "",
            role: (userContext?.details?.ruolo as Role) ?? "Tester",
        },
        keys: "queriesAS400",
        actions: {
            0: () => {
                setActiveView("saved");
                setExpandSavedList(true);
                setExpandResults(true);
                setFilter("");
                closeTourExecDialog();
            },
            5: () => {
                closeTourExecDialog();
            },
            6: () => {
                ensureTourMockExecDialogOpen();
            },
            7: () => {
                ensureTourMockExecDialogOpen();
            },
            8: () => {
                closeTourExecDialog();
                setExpandSavedList(true);
            },
        },
    });

    // traccia lo stato precedente del tour per intercettare chiusura
    const wasQueriesTourOpenRef = useRef<boolean>(false);
    /**
     * Cleanup alla chiusura tour:
     * - chiude dialog di esecuzione
     * - rimuove eventuale risultato mock lasciando eventuali risultati reali
     */
    useEffect(() => {
        const wasOpen = wasQueriesTourOpenRef.current;
        if (wasOpen && !isQueriesAS400TourActive) {
            setExecDialogOpen(false);
            setResult((prev) => {
                if (!prev) return prev;
                return isQueryAS400TourMockQueryId((prev as any).queryId) ? null : prev;
            });
        }
        wasQueriesTourOpenRef.current = isQueriesAS400TourActive;
    }, [isQueriesAS400TourActive, setExecDialogOpen, setResult]);

    // lock interazioni su specifici step per guidare l'utente nel tour
    const lockInteractions = isQueriesAS400TourActive && (
        (tourIndex > 0 && tourIndex < 5) ||
        tourIndex === 6 ||
        tourIndex === 9 ||
        tourIndex === 10
    );


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <>
            {lockInteractions && (<LockInteractions />)}
            <DashboardLayout>
                <div className="flex w-full h-auto lg:h-full min-h-full lg:min-h-0 flex-col gap-2">
                    <TopBar
                        activeView={activeView}
                        canAdhoc={isAdminDev}
                        onChangeView={setActiveView}
                        filter={filter}
                        onFilterChange={setFilter}
                    />

                    {activeView === "saved" ? (
                        <div className="flex-1 min-h-0 w-full flex flex-col gap-2">
                            <SavedQueriesList
                                queries={savedQueriesForView}
                                loading={loadingList}
                                onExec={execSaved}
                                onEdit={openEdit}
                                onDelete={askDelete}
                                execLoadingId={execLoading}
                                canManage={isAdminDev}
                                rolesMap={rolesMap}
                                expanded={expandSavedList}
                                onExpandedChange={setExpandSavedList}
                                tourMockQueryId={QUERY_AS400_TOUR_MOCK_QUERY_ID}
                            />

                            <ResultsViewer
                                result={result}
                                mode="auto"
                                virtualizeAt={50}
                                className={expandSavedList ? "" : "flex-1"}
                                reduceButton
                                expanded={expandResults}
                                setExpanded={setExpandResults}
                            />
                        </div>
                    ) : (
                        isAdminDev && (
                            <div className="flex flex-col gap-1 lg:gap-0 lg:grid lg:grid-cols-12 lg:items-stretch lg:h-full lg:flex-1 lg:min-h-0">
                                <div className="w-full lg:col-span-3 lg:min-h-0 lg:h-full">
                                    <Metadatas
                                        rolesOptions={rolesOptions}
                                        initialTitolo={adhocTitolo}
                                        initialDescrizione={adhocDescrizione}
                                        initialTags={adhocTags}
                                        initialParams={adhocParams}
                                        onChange={onMetadataDraftChange}
                                        mediaQuery={mediaQuery}
                                    />
                                </div>

                                <div className="w-full lg:col-span-9 flex flex-col h-auto lg:h-full min-h-0">
                                    <InternalBar
                                        mediaQuery={mediaQuery}
                                        onClear={clearEditorContent}
                                        onFormat={handleFormatAdhoc}
                                        onSave={submitAdhocSave}
                                        onExecute={handleExecAdhoc}
                                        disableClear={!adhocSql.trim()}
                                        disableFormat={!adhocSql.trim()}
                                        saveLoading={saveLoading}
                                        executeLoading={execAdhocLoading}
                                        expandEditor={expandEditor}
                                        setExpandEditor={setExpandEditor}
                                    />

                                    <div className="flex flex-1 flex-col gap-2 p-3 h-auto lg:h-full min-h-0">
                                        {expandEditor && (
                                            <>
                                                <FDCodeEditor
                                                    ref={codeEditorRef}
                                                    language="SQL"
                                                    value={adhocSql}
                                                    onValueChange={handleAdhocSqlChange}
                                                    error={adhocError ?? undefined}
                                                    helperText={
                                                        !adhocError
                                                            ? "Inserisci una query SQL che inizi con SELECT."
                                                            : undefined
                                                    }
                                                    rows={
                                                        mediaQuery === "sm" || mediaQuery === "md"
                                                            ? 10
                                                            : mediaQuery === "lg"
                                                                ? 12
                                                                : 17
                                                    }
                                                />

                                                <TagsBar
                                                    paramNames={adhocParamKeys}
                                                    onTagClick={insertParamTokenAtCursor}
                                                />
                                            </>
                                        )}

                                        <div className="flex-1 min-h-[260px] overflow-hidden">
                                            <ResultsViewer result={result} className="h-full" expanded={true} setExpanded={setExpandResults} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    )}

                    {editTarget && (
                        <FDDialog
                            open={editOpen}
                            onClose={closeEditDialog}
                            onConfirm={() => editFormRef.current?.submit()}
                            disableBackdropClose
                            hideCancel
                            confirmText="Aggiorna"
                            loading={editLoading}
                            size="3xl"
                            title={
                                <div className="w-full flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 rounded-xl bg-[#5442f5] flex items-center justify-center text-white">
                                            <DBIcon size={24} />
                                        </div>
                                        <span>Modifica</span>
                                    </div>
                                    <FDIconButton
                                        variant="danger"
                                        icon={IoCloseOutline({ size: 20 })}
                                        disabled={editLoading}
                                        onClick={closeEditDialog}
                                    />
                                </div>
                            }
                        >
                            <EditQuery
                                ref={editFormRef}
                                mediaQuery={mediaQuery}
                                initial={editTarget}
                                rolesOptions={rolesOptions}
                                onSubmit={submitEdit}
                            />
                        </FDDialog>
                    )}

                    <FDDialog
                        open={confirmDelete.open}
                        onClose={() => setConfirmDelete({ open: false })}
                        title="Confermi eliminazione?"
                        confirmText="Elimina"
                        loading={!!confirmDelete.loading}
                        onConfirm={doDelete}
                        color="error"
                    >
                        <p className="mt-2">
                            Vuoi eliminare definitivamente la query <b>{confirmDelete.titolo ?? "(senza titolo)"}</b>?
                        </p>
                    </FDDialog>

                    <SaveAdhocDialog
                        open={askConfirmSave}
                        onClose={() => setAskConfirmSave(false)}
                        onConfirm={doAdhocSave}
                        loading={saveLoading}
                        titolo={adhocTitolo}
                        sql={adhocSql}
                        descrizione={adhocDescrizione}
                        tags={adhocTags}
                        params={adhocParams}
                        rolesOptions={rolesOptions}
                    />

                    <ExecuteQueryDialog
                        open={execDialogOpen}
                        target={execTarget}
                        loading={execLoading === execTarget?.id}
                        onClose={() => setExecDialogOpen(false)}
                        onConfirm={handleExecDialogConfirm}
                    />
                </div>

                <Tooltip
                    id="queriesAs400-tooltip"
                    place="bottom"
                    style={{
                        maxWidth: "15vw",
                        minWidth: 150,
                        fontSize: "0.87rem",
                        textAlign: "center",
                        zIndex: 999999,
                    }}
                />
            </DashboardLayout>
        </>
    );
}

export default QueryAS400;
