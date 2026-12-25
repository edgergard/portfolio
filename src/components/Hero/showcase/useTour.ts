'use client';

import { useCallback, useEffect, useState } from 'react';

/** How long the tour stays on one item, ms. */
export const TOUR_STEP = 7000;

/**
 * Walks through the items once, returns to the first and stops there. Picking an item by hand
 * ends the tour for good; `enabled` false (reduced motion, off screen) holds it.
 */
export const useTour = (count: number, enabled: boolean) => {
  const [active, setActive] = useState(0);
  const [touring, setTouring] = useState(true);
  // Remounts the current item's animation, also when the same tab is pressed again.
  const [run, setRun] = useState(0);
  const running = enabled && touring;

  useEffect(() => {
    if (!running) {
      return undefined;
    }

    const timer = setTimeout(() => {
      if (active === count - 1) {
        setTouring(false);
      }

      setActive((active + 1) % count);
      setRun((n) => n + 1);
    }, TOUR_STEP);

    return () => clearTimeout(timer);
  }, [running, active, count]);

  const pick = useCallback((index: number) => {
    setTouring(false);
    setActive(index);
    setRun((n) => n + 1);
  }, []);

  return { active, run, running, pick };
};
