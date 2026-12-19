'use client';

import { useEffect, useState, type ReactNode } from 'react';

/**
 * True in Chromium, the only engine that bends the backdrop through an SVG filter
 * (backdrop-filter: url(#…)). Safari and Firefox keep the frosted lens.
 */
type UAData = { brands?: { brand: string }[] };

const canRefract = () => {
  const data = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;

  return Boolean(data?.brands?.some(b => b.brand === 'Chromium'))
    && typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#lens-refract)');
};

/**
 * The hero's liquid glass lens: a round piece of glass over a slowly turning colour orb
 * (styles.css .lens, .lens-orb). Frosted everywhere (and in the static HTML); once on the client
 * in Chromium it also refracts, so the orb flows inside the glass like liquid.
 */
const HeroLens = ({ children }: { children: ReactNode }) => {
  const [refract, setRefract] = useState(false);

  useEffect(() => {
    setRefract(canRefract());
  }, []);

  return (
    <div data-testid="hero-lens" className="relative mx-auto aspect-square w-full max-w-[320px] min-[900px]:max-w-[420px]">
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="lens-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves={2} seed={11} result="noise" />
          <feGaussianBlur in="noise" stdDeviation="3" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="90" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div aria-hidden className="lens-orb absolute right-0 top-0 h-[82%] w-[82%] rounded-full" />
      <div
        data-refract={refract || undefined}
        className="lens absolute bottom-[4%] left-0 grid h-[76%] w-[76%] place-items-center rounded-full text-center"
      >
        {children}
      </div>
    </div>
  );
};

export default HeroLens;
