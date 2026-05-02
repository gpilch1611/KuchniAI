import { useEffect, useState } from 'react';
import { BREAKPOINTS } from '../constants.js';

export function useResponsiveLayout(breakpoint = BREAKPOINTS.md) {
  const query = `(max-width: ${Math.max(0, breakpoint - 1)}px)`;
  const getIsMobile = () => (typeof window === 'undefined'
    ? false
    : window.matchMedia(query).matches);

  const [isMobile, setIsMobile] = useState(getIsMobile);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia(query);
    const onChange = (event) => setIsMobile(event.matches);
    const onResize = () => setIsMobile(window.matchMedia(query).matches);
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', onChange);
    window.addEventListener('resize', onResize);
    return () => {
      mediaQuery.removeEventListener('change', onChange);
      window.removeEventListener('resize', onResize);
    };
  }, [query]);

  return isMobile;
}
