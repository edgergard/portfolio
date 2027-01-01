import { useT } from '@/lib/i18n-client';
import { useAssistant } from './context';

/** What the voice button does now, for people who do not see it. */
export const useTalkLabel = () => {
  const t = useT();
  const { status } = useAssistant();

  return t(status === 'idle' ? 'va_talk' : status === 'listening' ? 'va_done' : 'va_stop');
};
