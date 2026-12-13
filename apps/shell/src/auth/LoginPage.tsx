import { FormEvent, useRef, useState } from "react";
import { loginWithCredentials } from "@nex/shared-platform";
import { useNexTheme } from "@nex/theme-system";
import { BsLinkedin } from "react-icons/bs";
import { ImFacebook2 } from "react-icons/im";
import { SiTeamviewer } from "react-icons/si";
import nexLogo from "../assets/login/logo_nex_transp.webp";
import nexLogoWhite from "../assets/login/logo_nex_transp_white.webp";
import EvolutionArtwork, { type EvolutionMode } from "./EvolutionArtwork";
import "./login-evolution.css";

export default function LoginPage({
    onLoginComplete,
}: {
    onLoginComplete: () => void;
}) {
    const { preferences, toggleMode } = useNexTheme();
    const darkMode = preferences.mode === "dark";
    const [rememberMe, setRememberMe] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [focusedField, setFocusedField] = useState<"email" | "password" | null>(null);
    const submitting = useRef(false);
    const mode: EvolutionMode = isSubmitting ? "connecting" : error ? "error" : focusedField ?? "idle";

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setError(null);
        setIsSubmitting(true);
        setShowPassword(false);

        try {
            await loginWithCredentials({
                apiEndpoint: import.meta.env.VITE_AUTH_API_ENDPOINT,
                username: email,
                password,
                rememberMe,
            });
            onLoginComplete();
        } catch (err) {
            setError(typeof err === "string" ? err : "Sembra che ci sia stato un problema generale nel log-in.");
        } finally {
            submitting.current = false;
            setIsSubmitting(false);
        }
    }

    return (
        <main className="nex-evolution-login" data-theme={darkMode ? "dark" : "light"}>
            <header className="nel-header">
                <div className="nel-brand">
                    <img src={darkMode ? nexLogoWhite : nexLogo} alt="NEX — powered by Focelda" />
                    <span className="nel-version">V3</span>
                </div>
                <button className="nel-theme" type="button" onClick={() => toggleMode()}
                    aria-label={darkMode ? "Attiva tema chiaro" : "Attiva tema scuro"}>
                    {darkMode ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg>
                    ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M20.5 15.4A9 9 0 0 1 8.6 3.5a9 9 0 1 0 11.9 11.9Z"/></svg>
                    )}
                </button>
            </header>
            <EvolutionArtwork mode={mode} />
            <section className="nel-content" aria-labelledby="nel-title">
                <div className="nel-kicker"><span /> Una nuova generazione</div>
                <h1 id="nel-title">Il futuro<br />{" "}è adesso.</h1>
                <p className="nel-intro">Bentornato in NEX.<br />Il tuo spazio di lavoro, evoluto.</p>
                <form className="nel-form" onSubmit={handleSubmit} aria-busy={isSubmitting}>
                    <div className="nel-field">
                        <label htmlFor="nel-email">Email aziendale</label>
                        <input id="nel-email" name="username" type="email" autoComplete="username" placeholder="nome@azienda.it"
                            value={email} onChange={(e) => setEmail(e.target.value)} required disabled={isSubmitting}
                            onFocus={() => setFocusedField("email")} onBlur={() => setFocusedField(null)} />
                    </div>
                    <div className="nel-field">
                        <label htmlFor="nel-password">Password</label>
                        <div className="nel-password-wrap">
                            <input id="nel-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password"
                                placeholder="Inserisci la password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isSubmitting}
                                onFocus={() => setFocusedField("password")} onBlur={() => setFocusedField(null)} />
                            <button className="nel-show" type="button" disabled={isSubmitting} aria-controls="nel-password" aria-pressed={showPassword}
                                onClick={() => setShowPassword((value) => !value)}>{showPassword ? "Nascondi" : "Mostra"}</button>
                        </div>
                    </div>
                    <div className="nel-options">
                        <label className="nel-remember"><input type="checkbox" checked={rememberMe} disabled={isSubmitting} onChange={(e) => setRememberMe(e.target.checked)} /> Ricordami</label>
                        <a href="https://get.teamviewer.com/focelda" target="_blank" rel="noopener noreferrer">Assistenza accesso</a>
                    </div>
                    {error && <div className="nel-error" role="alert">{error}</div>}
                    <button className="nel-submit" type="submit" disabled={isSubmitting}>
                        <span>{isSubmitting ? "Accesso in corso…" : "Accedi a NEX v3"}</span>
                        {isSubmitting ? <span className="nel-spinner" aria-hidden="true" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 12h13m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </button>
                </form>
            </section>
            <footer className="nel-footer">
                <span>© {new Date().getFullYear()} Focelda S.p.A.</span>
                <div className="nel-socials">
                    <a href="https://get.teamviewer.com/focelda" target="_blank" rel="noopener noreferrer" aria-label="Assistenza TeamViewer"><SiTeamviewer size={18} /></a>
                    <a href="https://www.facebook.com/Focelda/" target="_blank" rel="noopener noreferrer" aria-label="Focelda su Facebook"><ImFacebook2 size={16} /></a>
                    <a href="https://www.linkedin.com/company/focelda-spa?originalSubdomain=it" target="_blank" rel="noopener noreferrer" aria-label="Focelda su LinkedIn"><BsLinkedin size={16} /></a>
                </div>
            </footer>
        </main>
    );
}
