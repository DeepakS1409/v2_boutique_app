import { useEffect, useState } from 'react';

/**
 * Lightweight launch readiness timer hook using pure JS/React state.
 */
export function useAppReady(delayMs = 1800): boolean {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [delayMs]);

  return isReady;
}
