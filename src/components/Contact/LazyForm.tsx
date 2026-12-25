'use client';

import dynamic from 'next/dynamic';
import { GLASS } from '../layout/Section';
import ChunkBoundary from '../ui/ChunkBoundary';
import { useNearViewport } from '../ui/useNearViewport';

/** Holds the form's place, same glass and height, until its code arrives. */
const FormPlaceholder = () => <div aria-hidden className={`${GLASS} min-h-[478px]`} />;

// The form (react-hook-form, zod, toastify) loads once the section nears the viewport.
const ContactForm = dynamic(() => import('./ContactForm'), { ssr: false, loading: FormPlaceholder });

/** The contact form's slot: the placeholder until the section nears the viewport, then the form. */
const LazyForm = () => {
  const [ref, near] = useNearViewport('800px 0px');

  return (
    <div ref={ref} className="contact-form">
      {near ? (
        // If the form's code is gone (a redeploy), keep the glass box; the rows offer Telegram/email.
        <ChunkBoundary fallback={<FormPlaceholder />}>
          <ContactForm />
        </ChunkBoundary>
      ) : <FormPlaceholder />}
    </div>
  );
};

export default LazyForm;
