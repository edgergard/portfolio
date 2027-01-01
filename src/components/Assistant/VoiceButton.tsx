import { useRef, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import Lens from '../glass/Lens';
import { useAssistant } from './context';
import { CheckIcon, MicIcon, StopIcon } from './icons';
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
  const unfolds = away && !open && status === 'idle';

  useLevelVar(face);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="va-button"
      data-status={status}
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
        <span className="va-disc glass-pill">
          <Lens bezel={16} depth={40} />
          <Icon />
        </span>
      </span>
    </button>
  );
};

export default VoiceButton;
