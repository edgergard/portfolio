import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useT } from '@/lib/i18n-client';
import Lens from '../glass/Lens';
import { useAssistant } from './context';
import { SendIcon } from './icons';

const MAX_QUESTION = 500;

/** The field for a typed question. The voice button, when it lives here, comes as children. */
const AskBar = ({ children }: { children?: ReactNode }) => {
  const t = useT();
  const id = useId();
  const { ask } = useAssistant();
  const [text, setText] = useState('');
  const question = text.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (question) {
      ask(question);
      setText('');
    }
  };

  return (
    <form onSubmit={submit} className="va-ask glass-pill">
      <Lens bezel={12} depth={34} />
      <label htmlFor={id} className="sr-only">{t('va_field')}</label>
      <input
        id={id}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={t('va_placeholder')}
        maxLength={MAX_QUESTION}
        autoComplete="off"
        enterKeyHint="send"
      />
      {(question || !children) && (
        <button type="submit" className="va-round" aria-label={t('va_send')} aria-disabled={!question || undefined}>
          <SendIcon />
        </button>
      )}
      {children}
    </form>
  );
};

export default AskBar;
