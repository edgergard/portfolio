import { useClientValue } from '@/utils/clientValue';

/* Demo only: which of the three liquid glass directions the page shows. Goes away with the pick. */

export type GlassVariant = 'a' | 'b' | 'c';
export const DEFAULT_VARIANT: GlassVariant = 'c';

/** Before first paint: ?glass=a|b|c, then the last pick, then the default. */
export const VARIANT_SCRIPT = `(function () {
  var m = location.search.match(/[?&]glass=([abc])(?:&|$)/), v = m && m[1];
  try { v = v || sessionStorage.getItem('glass'); sessionStorage.setItem('glass', v || '${DEFAULT_VARIANT}'); } catch (e) {}
  document.documentElement.dataset.glass = v || '${DEFAULT_VARIANT}';
})();`;

const read = () => (document.documentElement.dataset.glass as GlassVariant) || DEFAULT_VARIANT;

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);

  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-glass'] });

  return () => observer.disconnect();
};

export const setVariant = (v: GlassVariant) => {
  document.documentElement.dataset.glass = v;

  try {
    sessionStorage.setItem('glass', v);
  } catch {
    // Storage blocked: the pick lasts until the next page load.
  }
};

export const useGlassVariant = () => useClientValue(subscribe, read, DEFAULT_VARIANT);
