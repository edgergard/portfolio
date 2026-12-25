'use client';

import { useT } from '@/lib/i18n-client';
import { usePrefersReducedMotion } from '../Hero/sceneSupport';
import AskBar from './AskBar';
import Captions from './Captions';
import { useAssistant } from './context';
import { MicIcon } from './icons';
import Rings from './looks/Rings';
import Suggestions from './Suggestions';
import { useTalkLabel } from './useTalkLabel';

/** The assistant's menu on the first screen, over the wine. */
const HeroAssistant = () => {
  const t = useT();
  const reduced = usePrefersReducedMotion();
  const talkLabel = useTalkLabel();
  const { away, look, status, talk, setBerth } = useAssistant();
  const inField = look === 'type';

  return (
    <div role="region" aria-labelledby="va-title" className="va-hero" data-look={look} data-status={status}>
      {look === 'rings' && <Rings reduced={reduced} />}

      {!inField && (
        <div className="va-stage">
          {/* The flying button lands here (AssistantDock). */}
          <div ref={setBerth} className="va-berth" />
          <p aria-hidden className="va-hint" data-away={away ? '' : undefined}>{t(`va_hint_${status}`)}</p>
        </div>
      )}

      <Captions />

      <div className="va-tools">
        <Suggestions />
        {inField
          ? (
            <AskBar>
              <span ref={setBerth} className="va-berth va-berth--field" />
            </AskBar>
          )
          : <AskBar />}
      </div>

      {/* The keyboard's way to the voice: the flying button comes last in the page. */}
      <button type="button" className="va-key glass-pill" onClick={talk}>
        <MicIcon size={18} />
        {talkLabel}
      </button>
    </div>
  );
};

export default HeroAssistant;
