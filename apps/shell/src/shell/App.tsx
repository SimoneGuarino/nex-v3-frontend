import React from "react";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import { NexThemeProvider } from "@nex/theme-system";
import { notifyShellLoadingReady } from "@nex/shared-platform";
import ShellLayout from "./ShellLayout";
import ShellContentHost from "./ShellContentHost";
import ShellRealtimeBridge from "../realtime/ShellRealtimeBridge";
import LoginPage from "../auth/LoginPage";
import AuthGate from "../auth/AuthGate";
import ShellSplashHost from "../loading/ShellSplashHost";
import GlobalPanelHost from "../panels/GlobalPanelHost";
import SingleSpaRuntime from "./SingleSpaRuntime";
import CommandCenter from "../commands/CommandCenter";


function ShellAppFrame() {
    const navigate = useNavigate();

    React.useEffect(() => {
        const onReady = (event: MessageEvent) => {
            if (event.data?.type === "nex:mfe-ready") {
                notifyShellLoadingReady({ app: event.data?.app ?? "unknown", source: "postMessage" });
            }
        };

        window.addEventListener("message", onReady);
        return () => window.removeEventListener("message", onReady);
    }, []);

    return (
        <>
            <ShellRealtimeBridge />
            <ShellSplashHost />
            <GlobalPanelHost />
            <Routes>
                <Route path="/login" element={<LoginPage onLoginComplete={() => navigate("/legacy", { replace: true })} />} />
                <Route
                    path="*"
                    element={
                        <AuthGate>
                            <CommandCenter />
                            <ShellLayout>
                                <ShellContentHost />
                                <SingleSpaRuntime />
                            </ShellLayout>
                        </AuthGate>
                    }
                />
            </Routes>
        </>
    );
}

export default function App() {
    return (
        <NexThemeProvider>
            <BrowserRouter>
                <ShellAppFrame />
            </BrowserRouter>
        </NexThemeProvider>
    );
}
