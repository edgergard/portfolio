import { useClientValue } from '@/utils/clientValue';

/* Demo only: what the hero shows in place of the 3D knot. Goes away with the pick. */

export type HeroVariant = '1' | '2' | '3';
export const DEFAULT_VARIANT: HeroVariant = '1';

/** Before first paint: ?hero=1|2|3, then the last pick, then the default. */
export const VARIANT_SCRIPT = `(function () {
  var m = location.search.match(/[?&]hero=([123])(?:&|$)/), v = m && m[1];
  try { v = v || sessionStorage.getItem('hero'); sessionStorage.setItem('hero', v || '${DEFAULT_VARIANT}'); } catch (e) {}
  document.documentElement.dataset.hero = v || '${DEFAULT_VARIANT}';
})();`;

const read = () => (document.documentElement.dataset.hero as HeroVariant) || DEFAULT_VARIANT;

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);

  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hero'] });

  return () => observer.disconnect();
};

export const setVariant = (v: HeroVariant) => {
  document.documentElement.dataset.hero = v;

  try {
    sessionStorage.setItem('hero', v);
  } catch {
    // Storage blocked: the pick lasts until the next page load.
  }
};

export const useHeroVariant = () => useClientValue(subscribe, read, DEFAULT_VARIANT);
