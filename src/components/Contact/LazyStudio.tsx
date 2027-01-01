'use client';

import dynamic from 'next/dynamic';
import { GLASS } from '../layout/Section';
import ChunkBoundary from '../ui/ChunkBoundary';
import { useNearViewport } from '../ui/useNearViewport';

/** Holds the 3D window's place until its code arrives. */
const StudioPlaceholder = () => <div aria-hidden className={`${GLASS} studio`} />;

const Studio = dynamic(() => import('../Studio/Studio'), { ssr: false, loading: StudioPlaceholder });

/** The 3D window next to the contact form; it loads, three.js included, once the section nears the viewport. */
const LazyStudio = () => {
  const [ref, near] = useNearViewport('800px 0px');

  return (
    <div ref={ref} className="contact-model">
      {near ? (
        <ChunkBoundary fallback={<StudioPlaceholder />}>
          <Studio />
        </ChunkBoundary>
      ) : <StudioPlaceholder />}
    </div>
  );
};

export default LazyStudio;
