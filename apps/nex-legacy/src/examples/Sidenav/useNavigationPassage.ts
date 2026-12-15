import { useEffect, useRef, useState } from 'react';

export const NAVIGATION_PASSAGE_MS = 640;

// Ignore initial hydration and repeated renders of the same identity.
export function useNavigationPassage(identity: string | null): string | undefined {
    const previous = useRef(identity);
    const [passage, setPassage] = useState<string>();
    useEffect(() => {
        const changed = previous.current !== null && identity !== null && previous.current !== identity;
        previous.current = identity;
        if (!changed) { setPassage(undefined); return; }
        setPassage(identity);
        const timer = window.setTimeout(() => setPassage(undefined), NAVIGATION_PASSAGE_MS);
        return () => window.clearTimeout(timer);
    }, [identity]);
    return passage === identity ? passage : undefined;
}
