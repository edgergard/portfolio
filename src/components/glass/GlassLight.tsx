'use client';

import { useEffect } from 'react';

const GLASS = '.glass, .glass-pill, .section-card';

/**
 * Light on the glass: while a mouse moves over a glass surface, its rim and sheen brighten near
 * the pointer (--lx / --ly / --lit, read in glass.css). One listener for the whole page; touch
 * screens keep the resting light.
 */
const GlassLight = () => {
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || !window.matchMedia('(pointer: fine)').matches) {
      return undefined;
    }

    let lit: HTMLElement | null = null;
    let frame: number | null = null;
    let last: PointerEvent | null = null;

    const apply = () => {
      frame = null;
      const target = last?.target instanceof Element
        ? last.target.closest<HTMLElement>(GLASS)
        : null;

      if (lit && lit !== target) {
        lit.style.removeProperty('--lit');
      }

      lit = target;

      if (target && last) {
        const r = target.getBoundingClientRect();

        target.style.setProperty('--lx', `${(last.clientX - r.left).toFixed(0)}px`);
        target.style.setProperty('--ly', `${(last.clientY - r.top).toFixed(0)}px`);
        target.style.setProperty('--lit', '1');
      }
    };

    const onMove = (e: PointerEvent) => {
      last = e;
      frame ??= window.requestAnimationFrame(apply);
    };

    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);

      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  return null;
};

export default GlassLight;
