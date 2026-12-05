import { useEffect, useState } from 'preact/hooks';

/** Écran assez large (tablette, ordinateur) pour montrer le multimon à côté des questions. */
export const WIDE_SCREEN = '(min-width: 760px)';

export function useWideScreen(): boolean {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(WIDE_SCREEN) : null;
  const [wide, setWide] = useState(query?.matches ?? false);
  useEffect(() => {
    if (!query) return;
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}
