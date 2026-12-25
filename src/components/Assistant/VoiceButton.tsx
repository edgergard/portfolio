import { useRef, type RefObject } from 'react';
import { useT } from '@/lib/i18n-client';
import Lens from '../glass/Lens';
import { useAssistant } from './context';
import { CheckIcon, MicIcon, StopIcon } from './icons';
import GlassOfWine from './looks/GlassOfWine';
import { useLevelVar } from './useLevelVar';
import { useTalkLabel } from './useTalkLabel';

const ICONS = { idle: MicIcon, listening: CheckIcon, thinking: StopIcon, speaking: StopIcon };

type Props = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  reduced: boolean;
  onPress: () => void;
};

/** The one button of the assistant: it flies between the first screen and the corner (useTravel). */
const VoiceButton = ({ buttonRef, reduced, onPress }: Props) => {
  const t = useT();
  const { away, open, status, look } = useAssistant();
  const talkLabel = useTalkLabel();
  const face = useRef<HTMLSpanElement>(null);
  const Icon = ICONS[status];

  useLevelVar(face);

  const sizeOf = () => {
    const el = buttonRef.current;

    return !el || el.dataset.at === 'corner' ? 56 : el.offsetWidth;
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className="va-button"
      data-look={look}
      data-status={status}
      onClick={onPress}
      // At home the menu has its own button for the keyboard, next to the text.
      aria-hidden={!away || undefined}
      tabIndex={away ? undefined : -1}
      aria-label={away && !open ? t('va_title') : talkLabel}
      aria-expanded={away ? open : undefined}
      aria-controls={away ? 'va-menu' : undefined}
    >
      <span ref={face} className="va-face">
        {look === 'glass'
          ? <GlassOfWine reduced={reduced} sizeOf={sizeOf} />
          : (
            <>
              <i aria-hidden className="va-ripple" />
              <i aria-hidden className="va-ripple" />
              <span className={look === 'rings' ? 'va-disc glass-pill' : 'va-disc va-disc--solid'}>
                {look === 'rings' && <Lens bezel={16} depth={40} />}
                <Icon />
              </span>
            </>
          )}
      </span>
    </button>
  );
};

export default VoiceButton;
