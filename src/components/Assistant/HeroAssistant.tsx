'use client';

import { useT } from '@/lib/i18n-client';
import { useIdleMount, usePrefersReducedMotion } from '../Hero/sceneSupport';
import AskBar from './AskBar';
import Captions from './Captions';
import { useAssistant } from './context';
import { MicIcon } from './icons';
import Backdrop from './looks/Backdrop';
import { useLook } from './looks/look';
import SoundSwitch from './SoundSwitch';
import Suggestions from './Suggestions';
import { useTalkLabel } from './useTalkLabel';

/** The assistant's menu on the first screen. */
const HeroAssistant = () => {
  const t = useT();
  const reduced = usePrefersReducedMotion();
  // Creating a WebGL context blocks: after the text has painted.
  const idle = useIdleMount();
  const look = useLook();
  const talkLabel = useTalkLabel();
  const { away, status, talk, setBerth } = useAssistant();

  return (
    <div role="region" aria-labelledby="va-title" className="va-hero" data-status={status} data-look={look}>
      {idle && look !== 'orb' && <Backdrop key={look} look={look} reduced={reduced} />}

      <div className="va-stage">
        {/* The flying button lands here (AssistantDock). */}
        <div ref={setBerth} className="va-berth" />
        <p aria-hidden className="va-hint" data-away={away ? '' : undefined}>{t(`va_hint_${status}`)}</p>
      </div>

      <Captions />

      <div className="va-tools">
        <Suggestions />
        <div className="va-row">
          <AskBar />
          <SoundSwitch className="glass-pill" />
        </div>
        <p className="va-fine">{t('va_privacy')}</p>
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
