import { useClientValue } from '@/utils/clientValue';

/** Three looks of the first screen to choose from; the other two go once one is picked. */
export const LOOKS = ['orb', 'rings', 'dust'] as const;

export type Look = (typeof LOOKS)[number];

const DEFAULT: Look = 'orb';
const PARAM = 'hero';

const chosen = () => new URLSearchParams(window.location.search).get(PARAM);

const current = (): Look => LOOKS.find(look => look === chosen()) ?? DEFAULT;

const subscribe = (onChange: () => void) => {
  window.addEventListener('popstate', onChange);

  return () => window.removeEventListener('popstate', onChange);
};

/** The look from ?hero=orb|rings|dust. */
export const useLook = () => useClientValue(subscribe, current, DEFAULT);

/** The switcher is there only for someone who came with the parameter. */
export const useChoosing = () => useClientValue(subscribe, () => chosen() !== null, false);

export const pickLook = (look: Look) => {
  const url = new URL(window.location.href);

  url.searchParams.set(PARAM, look);
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
};
