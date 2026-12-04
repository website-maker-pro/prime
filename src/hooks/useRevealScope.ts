import { useEffect, useRef } from 'react';
import { observeRevealScope } from '../scripts/scroll-reveal';

export function useRevealScope(refreshKey?: string) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const release = observeRevealScope(ref.current);
    return release;
  }, [refreshKey]);

  return ref;
}
