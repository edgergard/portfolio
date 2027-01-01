import { useEffect, type RefObject } from 'react';
import { useAssistant } from './context';

/** Feeds the voice's loudness to CSS as --level on the element while someone speaks. */
export const useLevelVar = (ref: RefObject<HTMLElement | null>) => {
  const { status, level } = useAssistant();
  const loud = status === 'speaking' || status === 'listening';

  useEffect(() => {
    const el = ref.current;

    if (!el || !loud) {
      return undefined;
    }

    let id = 0;
    let shown = 0;
    const tick = () => {
      shown += (level.current - shown) * 0.3;
      el.style.setProperty('--level', shown.toFixed(3));
      id = requestAnimationFrame(tick);
    };

    id = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(id);
      el.style.setProperty('--level', '0');
    };
  }, [level, loud, ref]);
};
