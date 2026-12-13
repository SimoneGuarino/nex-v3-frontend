import { useId } from "react";
import "./light-passage-splash.css";

type Props = {
    darkMode: boolean;
    label: string;
    progress: number | null;
};

/** Presentation only: ShellSplashHost remains the owner of readiness and timing. */
export default function LightPassageSplash({ darkMode, label, progress }: Props) {
    const id = `nex-passage-${useId().replace(/:/g, "")}`;
    const wave = `url(#${id}-wave)`;
    const blur = `url(#${id}-blur)`;
    const value = typeof progress === "number" && Number.isFinite(progress)
        ? Math.min(100, Math.max(0, progress))
        : null;
    const message = label || "Preparazione workspace...";

    return (
        <div className="nex-light-passage" data-mode={darkMode ? "dark" : "light"}>
            <div className="nlp-field" aria-hidden="true">
                <svg viewBox="0 0 700 470" preserveAspectRatio="xMidYMid slice" focusable="false">
                    <defs>
                        <linearGradient id={`${id}-wave`} x1="0" y1="0" x2="1" y2="1">
                            <stop stopColor="var(--nlp-blue)" stopOpacity=".1" />
                            <stop offset=".35" stopColor="var(--nlp-violet)" />
                            <stop offset=".6" stopColor="var(--nlp-pink)" />
                            <stop offset=".85" stopColor="var(--nlp-cyan)" />
                            <stop offset="1" stopColor="var(--nlp-pearl)" stopOpacity=".1" />
                        </linearGradient>
                        <filter id={`${id}-blur`} x="-90%" y="-90%" width="280%" height="280%" colorInterpolationFilters="sRGB">
                            <feGaussianBlur stdDeviation="28" />
                        </filter>
                    </defs>
                    <g fill="none" strokeLinecap="round">
                        <g className="nlp-wave-a">
                            <path d="M-200 350C120 340 30 55 325 80S530 290 920-80" stroke={wave} strokeWidth="125" filter={blur} opacity=".45" />
                            <path d="M-200 350C120 340 30 55 325 80S530 290 920-80" stroke={wave} strokeWidth="42" filter={blur} opacity=".65" />
                        </g>
                        <g className="nlp-wave-b">
                            <path d="M-120 590C170 250 270 490 440 320S620 230 850 390" stroke={wave} strokeWidth="90" filter={blur} opacity=".6" />
                        </g>
                    </g>
                </svg>
            </div>
            <header className="nlp-header" aria-hidden="true">
                <span>NEX / EVOLUTION</span>
                <span>GENERATION 03</span>
            </header>
            <div className="nlp-center">
                <div className="nlp-word" aria-hidden="true">NEX.</div>
                <div className="nlp-sub" aria-hidden="true">A NEW GENERATION</div>
                <div className="nlp-status" role="status" aria-live="polite" aria-atomic="true">
                    <span className="nlp-indicator" aria-hidden="true" />
                    <span>{message}</span>
                </div>
                {value !== null && (
                    <div className="nlp-progress" role="progressbar" aria-label="Avanzamento caricamento NEX"
                        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
                        <span className="nlp-progress-track" aria-hidden="true">
                            <span style={{ width: `${value}%` }} />
                        </span>
                        <span className="nlp-progress-value" aria-hidden="true">{Math.round(value)}%</span>
                    </div>
                )}
            </div>
            <footer className="nlp-footer" aria-hidden="true">
                <span>© FOCELDA S.p.A.</span>
                <span>EVOLVED BY DESIGN</span>
            </footer>
        </div>
    );
}
