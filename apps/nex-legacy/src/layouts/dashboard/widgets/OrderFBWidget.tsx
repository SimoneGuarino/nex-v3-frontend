import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FiClock, FiXCircle, FiRefreshCcw, FiAlertTriangle } from "react-icons/fi";
import { FDBox } from "@nex/fd-ui";
import { UserContext } from "context/UserContext";

// 🔌 usa lo stesso stile di integrazione usato in index_v1.tsx
// (userContext, setState, abortRef, deleteFromLoadRef)
import { OrderFBAPI } from "../fetchData/OrderFB";

const FiClockIcon = FiClock as React.FC<{ className?: string }>;
const FiXCircleIcon = FiXCircle as React.FC<{ className?: string }>;
const FiRefreshCcwIcon = FiRefreshCcw as React.FC<{ className?: string }>;
const FiAlertTriangleIcon = FiAlertTriangle as React.FC<{ className?: string }>;

type FBStats = { pis: number; cnr: number }; // pis: prossimi 3gg, cnr: consegna non rispettata
type Props = {
    className?: string;
    // override delle destinazioni (se cambiano le route)
    links?: { pis?: string; cnr?: string };
};

const nf = new Intl.NumberFormat("it-IT");

function useOrderFB() {
    const [userContext] = React.useContext<any>(UserContext) ?? [];
    const [data, setData] = React.useState<FBStats | null>(null);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // mantieni un solo fetch attivo
    const acRef = React.useRef<AbortController | null>(null);
    const mountedRef = React.useRef(true);
    React.useEffect(() => () => { mountedRef.current = false; }, []);

    const setFromApi = React.useCallback((res: any) => {
        // la tua API già restituisce { pis, cnr }; fallback a 0 se undefined
        const mapped: FBStats = {
            pis: Number(res?.pis ?? 0),
            cnr: Number(res?.cnr ?? 0),
        };
        if (!mountedRef.current) return;
        setData(mapped);
        setLoading(false);
    }, []);

    const refetch = React.useCallback(() => {
        if (loading) return;
        // aborta l’eventuale richiesta precedente
        acRef.current?.abort();
        acRef.current = new AbortController();

        setLoading(true);
        setError(null);

        try {
            OrderFBAPI({
                abortController: acRef, HandleComplete: (response: FBStats) => {
                    setFromApi(response);
                    setLoading(false);
                }, HandleError: (err: string) => {
                    setError(err);
                    setLoading(false);
                }
            });
            // in caso la funzione lanci errori sincroni:
        } catch (e: any) {
            setError(e?.message || "Errore inatteso");
            setLoading(false);
        }
    }, [userContext, loading, setFromApi]);

    React.useEffect(() => {
        refetch();
        return () => acRef.current?.abort();
    }, [userContext]);

    return { data, loading, error, refetch };
}

const StatCard: React.FC<{
    title: string;
    subtitle: string;
    value?: number | null;
    icon: React.ReactNode;
    accent?: "sky" | "rose";
    onClick?: () => void;
    loading?: boolean;
}> = ({ title, subtitle, value, icon, accent = "sky", onClick, loading }) => {
    const acc = {
        sky: "nex-widget-kpi-info",
        rose: "nex-widget-kpi-danger",
    }[accent];

    const content = (
        <div className={`rounded-2xl border ${acc} p-3 shadow-sm backdrop-blur h-full`}>
            <div className="flex items-center gap-2 text-xs nex-widget-subtitle flex-wrap">
                <span className="nex-workspace-secondary">{title}</span>
                {/* <span className="opacity-60">·</span> */}
                <span>{subtitle}</span>
            </div>
            <div className="mt-2 flex items-end justify-between flex-wrap">
                <div className="text-3xl font-semibold nex-workspace-text tabular-nums">
                    {loading ? (
                        <span className="inline-block h-7 w-20 animate-pulse rounded nex-legacy-skeleton" />
                    ) : (
                        nf.format(value ?? 0)
                    )}
                </div>
                <div className="nex-widget-kpi-icon">{icon}</div>
            </div>
        </div>
    );

    return (
        <motion.button
            type="button"
            onClick={onClick}
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="block w-full text-left nex-widget-focus rounded-2xl"
        >
            {content}
        </motion.button>
    );
};

const ErrorState: React.FC<{ message: string; onRetry: () => void; loading: boolean }> = ({ message, onRetry, loading }) => (
    <div className="rounded-2xl border nex-legacy-danger-border nex-legacy-danger-soft p-3 text-sm">
        <div className="flex items-center gap-2">
            <FiAlertTriangleIcon className="shrink-0" />
            <div className="flex-1">
                <p className="font-medium">Impossibile caricare i dati FB</p>
                <p className="text-xs">{message}</p>
            </div>
            <button
                disabled={loading}
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-md border nex-legacy-danger-border nex-legacy-danger-soft px-2 py-1 text-xs nex-legacy-action-hover nex-widget-focus"
            >
                <FiRefreshCcwIcon /> Riprova
            </button>
        </div>
    </div>
);

/** Widget principale */
const OrderFBWidget: React.FC<Props> = ({ className, links }) => {
    const { data, loading, error, refetch } = useOrderFB();
    const navigate = useNavigate();

    return (
        <FDBox variant="ghost" pad="md" aria-busy={loading} aria-live="polite" className={`h-full ${className ?? ""} overflow-y-auto`}>
            {/* Header */}
            {!error && <div className="mb-3 flex items-center justify-between">
                <div>
                    <div className="text-sm font-semibold nex-workspace-text">Ordini FB</div>
                    <div className="text-xs nex-widget-subtitle">Controllo scadenze e consegne</div>
                </div>
                <button
                    onClick={refetch}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs border 
                    disabled:opacity-40 disabled:cursor-not-allowed
                    nex-workspace-border nex-workspace-secondary nex-legacy-action-hover nex-widget-focus"
                    title="Aggiorna"
                >
                    <FiRefreshCcwIcon className="opacity-80" />
                    <span className="hidden sm:block">Aggiorna</span>
                </button>
            </div>}

            {/* Errore */}
            <AnimatePresence>{error && <ErrorState message={error} onRetry={refetch} loading={loading} />}</AnimatePresence>

            {/* Stat cards */}
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <StatCard
                    title="FB in scadenza"
                    subtitle="nei prossimi 3 giorni"
                    value={data?.pis}
                    icon={<FiClockIcon />}
                    accent="sky"
                    loading={loading || !data}
                    onClick={() => navigate(links?.pis ?? "/commerciale/fb")}
                />
                <StatCard
                    title="Consegna non rispettata"
                    subtitle="ordini FB"
                    value={data?.cnr}
                    icon={<FiXCircleIcon />}
                    accent="rose"
                    loading={loading || !data}
                    onClick={() => navigate(links?.cnr ?? "/commerciale/fb_cnr")}
                />
            </div>
        </FDBox>
    );
};

export default React.memo(OrderFBWidget);
