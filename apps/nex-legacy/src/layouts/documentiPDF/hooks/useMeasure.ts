// modules/documents/hooks/useMeasure.ts
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export function useMeasure<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [rect, setRect] = useState({ width: 0, height: 0 });

  const setRef = useCallback((node: T | null) => {
    ref.current = node;
  }, []);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const el = ref.current;

    // Il ResizeObserver aggiorna la misura soltanto quando cambia la viewport visibile.
    const ro = new ResizeObserver(() => {
      // clientWidth e clientHeight descrivono lo spazio realmente disponibile dentro le scrollbar.
      setRect({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    // prima misura sincrona
    // La prima misura usa gli stessi valori del ResizeObserver per evitare calcoli iniziali differenti.
    setRect({ width: el.clientWidth, height: el.clientHeight });

    return () => ro.disconnect();
  }, []);

  return { ref: setRef, rect };
}
