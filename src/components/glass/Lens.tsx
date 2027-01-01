'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { lensPixels } from './lensMap';

type UAData = { brands?: { brand: string }[] };

/**
 * True only in Chromium, the one engine that draws an SVG filter in backdrop-filter. Firefox
 * claims support and renders nothing, Safari ignores it, so feature detection alone is not enough.
 */
const canRefract = () => {
  const data = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;

  return Boolean(data?.brands?.some(b => b.brand === 'Chromium'))
    && typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#lens)');
};

/** Above this area (CSS px) the filter costs more than the effect is worth; the blur stays. */
const MAX_AREA = 700_000;

type LensMap = { width: number; height: number; href: string };

const drawMap = (width: number, height: number, radius: number, bezel: number): LensMap | null => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return null;
  }

  canvas.width = width;
  canvas.height = height;
  const image = ctx.createImageData(width, height);

  image.data.set(lensPixels({ width, height, radius, bezel }));
  ctx.putImageData(image, 0, 0);

  return { width, height, href: canvas.toDataURL() };
};

type Props = {
  /** Width of the bending rim, px. */
  bezel?: number;
  /** How far the rim throws the picture behind it, px. */
  depth?: number;
};

/**
 * The backdrop of a liquid glass element: fills its parent (which needs `relative isolate` and must
 * have no backdrop-filter of its own) behind the content. Frosted everywhere and in the static
 * HTML (styles in glass.css, .lens); in Chromium the rim also refracts what is behind it, with a
 * slight colour split, through a displacement map drawn for the element's exact size.
 */
const Lens = ({ bezel = 14, depth = 46 }: Props) => {
  const id = `lens-${useId().replace(/[^\w-]/g, '')}`;
  const host = useRef<HTMLSpanElement>(null);
  const [map, setMap] = useState<LensMap | null>(null);

  useEffect(() => {
    const el = host.current;

    if (!el || typeof ResizeObserver === 'undefined' || !canRefract()) {
      return undefined;
    }

    const update = () => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);

      if (!width || !height || width * height > MAX_AREA) {
        setMap(null);

        return;
      }

      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;

      setMap(prev => (prev?.width === width && prev.height === height
        ? prev
        : drawMap(width, height, radius, bezel)));
    };

    const observer = new ResizeObserver(update);

    observer.observe(el);

    return () => observer.disconnect();
  }, [bezel]);

  return (
    <>
      <span
        ref={host}
        aria-hidden
        className="lens"
        data-refract={map ? '' : undefined}
        style={map ? { ['--lens' as string]: `url(#${id})` } : undefined}
      />
      {map && (
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter
            id={id}
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map.href} width={map.width} height={map.height} preserveAspectRatio="none" result="map" />
            {/* One pass per colour channel, each thrown a little further: the rim's colour fringe. */}
            {[1, 0.92, 0.84].map((k, i) => (
              <feDisplacementMap
                key={k}
                in="SourceGraphic"
                in2="map"
                scale={depth * k * 2}
                xChannelSelector="R"
                yChannelSelector="G"
                result={`bent${i}`}
              />
            ))}
            <feColorMatrix in="bent0" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="bent1" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="bent2" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}
    </>
  );
};

export default Lens;
