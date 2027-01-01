import { useT } from '@/lib/i18n-client';
import { useAssistant } from './context';
import { SoundIcon } from './icons';

/** Turns the voice off for people who would rather read; the choice is remembered. */
const SoundSwitch = ({ className = '' }: { className?: string }) => {
  const t = useT();
  const { sound, setSound } = useAssistant();

  return (
    <button
      type="button"
      className={`va-sound ${className}`}
      onClick={() => setSound(!sound)}
      aria-pressed={sound}
      aria-label={t('va_sound')}
      title={t(sound ? 'va_sound_off' : 'va_sound_on')}
    >
      <SoundIcon on={sound} size={20} />
    </button>
  );
};

export default SoundSwitch;
