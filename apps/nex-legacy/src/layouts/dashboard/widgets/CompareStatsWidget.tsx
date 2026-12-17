import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiTrendingUp, FiTrendingDown, FiShuffle, FiUserCheck, FiRefreshCcw, FiAlertTriangle
} from "react-icons/fi";
import { useUserContext } from "context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { compareScopeKey } from "../../compare/scope";
import { ProductsToEditAPI, type CompareStats } from "../fetchData/CompareData";
import { FDBox } from "@nex/fd-ui";
import { useNavigate } from "react-router-dom";

const FiTrendingUpIcon = FiTrendingUp as React.FC<{ className?: string }>;
const FiTrendingDownIcon = FiTrendingDown as React.FC<{ className?: string }>;
const FiShuffleIcon = FiShuffle as React.FC<{ className?: string }>;
const FiUserCheckIcon = FiUserCheck as React.FC<{ className?: string }>;
const FiRefreshCcwIcon = FiRefreshCcw as React.FC<{ className?: string }>;
const FiAlertTriangleIcon = FiAlertTriangle as React.FC<{ className?: string }>;

type Props = {
    // opzionale: override dei link
    links?: {
        highter?: string;
        lower?: string;
        exclution?: string;
        totale?: string;
    };
    className?: string;
};

const nf = new Intl.NumberFormat("it-IT");

function useCompareStats() {
    const [data, setData] = React.useState<CompareStats | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const acRef = React.useRef<AbortController | null>(null);

    const refetch = React.useCallback(() => {
        // The ref, not a stale loading closure, is the in-flight lock.
        if (acRef.current) return;
        const ac = new AbortController();
        acRef.current = ac;
        setLoading(true);
        setError(null);
        void ProductsToEditAPI({
            signal: ac.signal,
            isCurrent: () => acRef.current === ac,
            HandleComplete: res => {
                if (acRef.current !== ac) return;
                setData(res);
                setLoading(false);
                acRef.current = null;
            },
            HandleError: msg => {
                if (acRef.current !== ac) return;
                // Never retain potentially revoked values after a failed refresh.
                setData(null);
                setError(msg);
                setLoading(false);
                acRef.current = null;
            },
        });
    }, []);

    React.useEffect(() => {
        refetch();
        return () => {
            acRef.current?.abort();
            acRef.current = null;
        };
    }, [refetch]);

    return { data, loading, error, refetch };
}

const Stat: React.FC<{
    title: string;
    subtitle: string;
    value?: number | null;
    icon: React.ReactNode;
    href?: string;
    accent?: "emerald" | "amber" | "violet" | "sky";
    loading?: boolean;
}> = ({ title, subtitle, value, icon, href, accent = "emerald", loading }) => {
    const navigate = useNavigate();

    const acc = {
        emerald: "nex-widget-kpi-success",
        amber: "nex-widget-kpi-warning",
        violet: "nex-widget-kpi-evolution",
        sky: "nex-widget-kpi-info",
    }[accent];

    const content = (
        <div className={`rounded-2xl border ${acc} p-3 shadow-sm nex-workspace-shadow-color backdrop-blur h-full`}>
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

    return <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
        onClick={() => href && navigate(href)}
        className="block nex-widget-focus rounded-2xl cursor-pointer">
        {content}
    </motion.div>
};

const ErrorState: React.FC<{ message: string; onRetry: () => void; loading: boolean }> = ({ message, onRetry, loading }) => (
    <div className="rounded-2xl border nex-legacy-danger-border nex-legacy-danger-soft p-3 text-sm">
        <div className="flex items-center gap-2">
            <FiAlertTriangleIcon className="shrink-0" />
            <div className="flex-1">
                <p className="font-medium">Impossibile caricare i dati del Comparatore</p>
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

/** Render gate is also inside the widget, including AnimatePresence exit. */
const CompareStatsWidget: React.FC<Props> = props => {
    const [userContext] = useUserContext();
    const { hasCap } = useAuthz();
    const scope = compareScopeKey(userContext, hasCap);
    const [sessionLifetime, setSessionLifetime] = React.useState({ token: userContext?.token, epoch: 0 });
    if (sessionLifetime.token !== userContext?.token) {
        setSessionLifetime({ token: userContext?.token, epoch: sessionLifetime.epoch + 1 });
    }
    if (!scope) return null;
    return React.createElement(ScopedCompareStatsWidget, {
        ...props,
        key: JSON.stringify([scope, sessionLifetime.epoch]),
        ownBuyer: hasCap(CAPS.COMPARATORE_BUYER_MODE),
    });
};

const ScopedCompareStatsWidget: React.FC<Props & { ownBuyer: boolean }> = ({ links, ownBuyer }) => {
    const { data, loading, error, refetch } = useCompareStats();

    // Default dashboard statistics and navigation both use OWN_BUYER or GENERAL.
    // A caller-supplied link cannot introduce a buyer selector.
    const buildCompareHref = (rawHref: string) => {
        const url = new URL(rawHref, window.location.origin);
        url.searchParams.delete("widget");
        url.searchParams.delete("byid");
        return url.pathname + url.search;
    };

    return (
        <FDBox
            variant="ghost"
            pad="md"
            aria-busy={loading}
            aria-live="polite"
            className="h-full"
        >
            {/* Header */}
            {!error && <div className="mb-3 flex items-center justify-between">
                <div>
                    <div className="text-sm font-semibold nex-workspace-text">Articoli da Modificare</div>
                    <div className="text-xs nex-widget-subtitle">{ownBuyer ? "Panoramica per buyer" : "Panoramica generale · esclusioni personali"}</div>
                </div>
                <button
                    onClick={refetch}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs border 
                    disabled:opacity-40 disabled:cursor-not-allowed
                    nex-workspace-border cursor-pointer
                    nex-workspace-secondary nex-legacy-action-hover nex-widget-focus"
                    data-tooltip-id="general-dashboard-tooltip"
                    data-tooltip-content="Aggiorna le statistiche"
                >
                    <FiRefreshCcwIcon className="opacity-80" />
                    <span className="hidden sm:block">Aggiorna</span>
                </button>
            </div>}

            {/* Error */}
            <AnimatePresence>{error && <ErrorState message={error} onRetry={refetch} loading={loading} />}</AnimatePresence>

            {/* Grid 2x2 */}
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <Stat
                    title="Focelda"
                    subtitle="più ALTO dei fornitori"
                    value={data?.highter}
                    icon={<FiTrendingUpIcon />}
                    accent="emerald"
                    href={buildCompareHref(links?.highter ?? "/acquisti/comparatore?disp=1&dfcat=0&dfval=0")}
                    loading={loading || !data}
                />
                <Stat
                    title="Focelda"
                    subtitle="più BASSO dei fornitori"
                    value={data?.lower}
                    icon={<FiTrendingDownIcon />}
                    accent="amber"
                    href={buildCompareHref(links?.lower ?? "/acquisti/comparatore?disp=1&dfcat=1&dfval=-0.1")}
                    loading={loading || !data}
                />
                <Stat
                    title="Esclusi"
                    subtitle="Totale eccezioni"
                    value={data?.exclution}
                    icon={<FiShuffleIcon />}
                    accent="violet"
                    href={buildCompareHref(links?.exclution ?? "/acquisti/comparatore")}
                    loading={loading || !data}
                />
                <Stat
                    title="Assegnati"
                    subtitle="Articoli totali"
                    value={data?.totale}
                    icon={<FiUserCheckIcon />}
                    accent="sky"
                    href={buildCompareHref(links?.totale ?? "/acquisti/comparatore")}
                    loading={loading || !data}
                />
            </div>
        </FDBox>
    );
};

export default React.memo(CompareStatsWidget);
