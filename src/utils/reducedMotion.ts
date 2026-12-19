import { mediaQuery, useClientValue } from './clientValue';

const reducedMotion = mediaQuery('(prefers-reduced-motion: reduce)');

/** Tracks prefers-reduced-motion, live (false while prerendering and hydrating). */
export const usePrefersReducedMotion = () =>
  useClientValue(reducedMotion.subscribe, reducedMotion.getSnapshot, false);
