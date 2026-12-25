import { EMAIL, TELEGRAM_URL } from '@/data/content';
import { useT } from '@/lib/i18n-client';
import { useAssistant, type Notice as Reason } from './context';

/** When the assistant itself is of no help, he is. */
const WRITE_TO_HIM: Reason[] = ['not_configured', 'busy', 'rate_limited', 'failed', 'invalid'];

/** One line on what went wrong and what to do instead. */
const Notice = () => {
  const t = useT();
  const { notice } = useAssistant();

  if (!notice) {
    return null;
  }

  return (
    <p className="va-notice">
      {t(`va_error_${notice}`)}
      {WRITE_TO_HIM.includes(notice) && (
        <>
          {' '}
          <a href={TELEGRAM_URL} target="_blank" rel="noreferrer">Telegram</a>
          {', '}
          <a href={`mailto:${EMAIL}`}>{t('email')}</a>
        </>
      )}
    </p>
  );
};

export default Notice;
