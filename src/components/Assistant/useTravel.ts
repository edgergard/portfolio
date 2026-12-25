import { useEffect, type RefObject } from 'react';
import type { Assistant } from './context';

/** Shares of the screen height: the button stays home while its berth's centre is between them. */
const HOME_TOP = 0.17;
const HOME_BOTTOM = 0.965;
/** At the very top of the page a berth a little under the edge still counts: a low laptop screen. */
const FIRST_LOOK = 1.15;
/** Leaves a little later than it comes back, so a trembling scroll does not call it twice. */
const SLACK = 0.03;

/** Spring of the flight: about 0.7 s with a hint of overshoot. */
const STIFFNESS = 70;
const DAMPING = 14.5;
const STEP = 1 / 120;

const mix = (from: number, to: number, k: number) => from + (to - from) * k;

type Refs = {
  /** The one button that flies. */
  button: RefObject<HTMLElement | null>;
  /** Its place in the floating menu, in the corner. */
  corner: RefObject<HTMLElement | null>;
};

type Options = Pick<Assistant, 'berth' | 'setAway' | 'sway'> & Refs & { reduced: boolean };

/**
 * Keeps the assistant's button in its berth on the first screen and, once the berth scrolls away,
 * flies it to the floating menu in the corner; scrolling back brings it home. At home it is laid
 * out in the page, so it scrolls with it; elsewhere it is fixed to the screen.
 */
export const useTravel = ({ berth, setAway, sway, button, corner, reduced }: Options) => {
  useEffect(() => {
    const el = button.current;
    const place = corner.current;

    if (!el || !place) {
      return undefined;
    }

    let k = 1;
    let speed = 0;
    let goal = 1;
    let frame = 0;
    let last = 0;
    let first = true;
    let was: { x: number; y: number } | null = null;

    const target = () => {
      if (!berth) {
        return 1;
      }

      const { top, height } = berth.getBoundingClientRect();
      const at = (top + height / 2) / window.innerHeight;
      const slack = goal === 0 ? SLACK : 0;
      const bottom = window.scrollY < 48 ? FIRST_LOOK : HOME_BOTTOM + slack;

      return at > HOME_TOP - slack && at < bottom ? 0 : 1;
    };

    const lay = () => {
      const to = place.getBoundingClientRect();
      const from = berth?.getBoundingClientRect();
      const base = from?.width || to.width;

      el.style.width = `${base}px`;
      el.style.height = `${base}px`;

      if (from && k === 0) {
        el.dataset.at = 'home';
        el.style.transform = 'none';
        el.style.left = `${from.left + window.scrollX}px`;
        el.style.top = `${from.top + window.scrollY}px`;

        return;
      }

      const start = from ?? to;
      // Down first, then across: the path bends round the text instead of cutting through it.
      const across = k * k * (3 - 2 * k) * 0.4 + k * 0.6;
      const x = mix(start.left + start.width / 2, to.left + to.width / 2, across);
      const y = mix(start.top + start.height / 2, to.top + to.height / 2, k);
      const scale = mix(1, to.width / base, Math.min(1, k * 1.25));

      el.dataset.at = k === 1 ? 'corner' : 'flight';
      el.style.left = '0';
      el.style.top = '0';
      el.style.transform = `translate(${x - base / 2}px, ${y - base / 2}px) scale(${scale})`;

      if (was && k !== 1) {
        sway.current = { x: (x - was.x) / window.innerWidth, y: (y - was.y) / window.innerHeight };
      } else {
        sway.current = { x: 0, y: 0 };
      }

      was = { x, y };
    };

    const fly = (now: number) => {
      let left = Math.min((now - last) / 1000, 0.2);

      last = now;

      while (left > 0) {
        const dt = Math.min(left, STEP);

        speed += (STIFFNESS * (goal - k) - DAMPING * speed) * dt;
        k += speed * dt;
        left -= dt;
      }

      if (Math.abs(goal - k) < 0.002 && Math.abs(speed) < 0.02) {
        k = goal;
        speed = 0;
        frame = 0;
        was = null;
        lay();

        return;
      }

      lay();
      frame = requestAnimationFrame(fly);
    };

    const update = () => {
      const next = target();

      if (next !== goal || first) {
        goal = next;
        setAway(goal === 1);

        // The first look at the page and calm mode: no flight, the button is simply there.
        if (first || reduced) {
          k = goal;
          speed = 0;
        }
      }

      first = false;

      if (k !== goal && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(fly);
      }

      if (!frame) {
        lay();
      }
    };

    update();
    el.dataset.ready = '';

    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);

    resize?.observe(document.body);

    if (berth) {
      resize?.observe(berth);
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [berth, button, corner, reduced, setAway, sway]);
};
