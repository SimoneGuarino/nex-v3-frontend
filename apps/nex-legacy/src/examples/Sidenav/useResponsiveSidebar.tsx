import { useEffect, useRef, useCallback, useState } from "react";
import { useMaterialUIController, setMiniSidenav, setSidebarOpen } from "context/index";

export function useResponsiveSidebar(breakpoint = 1280) {
    const [, dispatch] = useMaterialUIController();

    const frame = useRef<number | null>(null);
    const [isMobile, setIsMobile] = useState<boolean>(() => window.innerWidth < breakpoint);

    const update = useCallback(() => {
        const mobile = window.innerWidth < breakpoint;
        setIsMobile(mobile);
        setMiniSidenav(dispatch, mobile);

        // opzionale: chiudi se stai passando a desktop e lasci aperto solo su mobile quando esplicitamente richiesto
        if (!mobile) {
            setSidebarOpen(dispatch, false);
        } else {
            setMiniSidenav(dispatch, false); // forza sempre full-width su mobile
        }
    }, [dispatch, breakpoint]);

    const onResize = useCallback(() => {
        if (frame.current != null) return;
        frame.current = requestAnimationFrame(() => {
            frame.current = null;
            update();
        });
    }, [update]);

    useEffect(() => {
        update();
        window.addEventListener("resize", onResize, { passive: true });
        return () => {
            window.removeEventListener("resize", onResize);
            if (frame.current != null) cancelAnimationFrame(frame.current);
        };
    }, [onResize, update]);

    return { isMobile };
}
