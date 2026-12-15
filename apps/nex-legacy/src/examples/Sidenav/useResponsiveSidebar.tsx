import { useEffect, useState } from "react";
export const SIDEBAR_BREAKPOINT = 1280;
// Viewport changes never overwrite the desktop miniSidenav preference.
export function useResponsiveSidebar(breakpoint = SIDEBAR_BREAKPOINT) {
    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < breakpoint);
    useEffect(() => {
        const media = window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`);
        const update = () => setIsMobile(media.matches);
        update();
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, [breakpoint]);
    return { isMobile };
}
