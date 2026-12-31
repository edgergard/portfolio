import { useRef, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import Lens from '../glass/Lens';
import { useIdleMount, usePrefersReducedMotion } from '../Hero/sceneSupport';
import { useAssistant } from './context';
import { CheckIcon, MicIcon, StopIcon } from './icons';
import { useLook } from './looks/look';
import Orb from './looks/Orb';
import { useLevelVar } from './useLevelVar';
import { useTalkLabel } from './useTalkLabel';

const ICONS = {
  idle: MicIcon, listening: CheckIcon, thinking: StopIcon, speaking: StopIcon, writing: StopIcon,
};

type Props = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  onPress: () => void;
};

/** The one button of the assistant: it flies between the first screen and the corner (useTravel). */
const VoiceButton = ({ buttonRef, onPress }: Props) => {
  const t = useT();
  const { away, open, status } = useAssistant();
  const talkLabel = useTalkLabel();
  const face = useRef<HTMLSpanElement>(null);
  const Icon = ICONS[status];
  const look = useLook();
  const reduced = usePrefersReducedMotion();
  // Creating a WebGL context blocks: after the text has painted.
  const idle = useIdleMount();
  const unfolds = away && !open && status === 'idle';

  useLevelVar(face);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="va-button"
      data-status={status}
      data-look={look}
      onClick={onPress}
      // At home the menu has its own button for the keyboard, next to the text.
      aria-hidden={!away || undefined}
      tabIndex={away ? undefined : -1}
      aria-label={unfolds ? t('va_title') : talkLabel}
      aria-expanded={unfolds ? false : undefined}
      aria-controls={unfolds ? 'va-menu' : undefined}
    >
      <span ref={face} className="va-face">
        <i aria-hidden className="va-ripple" />
        <i aria-hidden className="va-ripple" />
        {look === 'orb'
          ? <span className="va-disc">{idle && <Orb reduced={reduced} />}<Icon /></span>
          : <span className="va-disc glass-pill"><Lens bezel={16} depth={40} /><Icon /></span>}
      </span>
    </button>
  );
};

export default VoiceButton;
