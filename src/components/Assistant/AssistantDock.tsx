'use client';

import { useEffect, useRef } from 'react';
import { useT } from '@/lib/i18n-client';
import { usePrefersReducedMotion } from '../Hero/sceneSupport';
import AskBar from './AskBar';
import { currentSentence, lastOf, useAssistant, type Turn } from './context';
import { CloseIcon } from './icons';
import Notice from './Notice';
import SoundSwitch from './SoundSwitch';
import Suggestions from './Suggestions';
import { useTravel } from './useTravel';
import VoiceButton from './VoiceButton';

/** Characters the folded menu has room for. */
const ROOM = 23;

/** The words being said, as many at a time as fit into the folded menu. */
const nowSaying = (turn: Turn | undefined) => {
  const { words, spoken } = currentSentence(turn);
  let line: string[] = [];

  for (let i = 0; i < words.length; i++) {
    if (line.length && [...line, words[i]].join(' ').length > ROOM) {
      if (i >= spoken) {
        break;
      }

      line = [];
    }

    line.push(words[i]);
  }

  return line.join(' ');
};

/** The conversation so far, with the last words lighting up as they are said. */
const Log = () => {
  const t = useT();
  const { turns, status, notice } = useAssistant();
  const end = useRef<HTMLLIElement>(null);
  const last = lastOf(turns);

  useEffect(() => {
    const log = end.current?.parentElement;

    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [last?.spoken, last?.words.length, notice, status]);

  return (
    <ol className="va-log">
      {turns.map(turn => (
        <li key={turn.id}>
          {turn.question && <p className="va-you">{turn.question}</p>}
          {turn.words.length > 0 && (
            <p className="va-said" lang={turn.lang}>
              {turn.words.map((word, i) => (
                <span key={i} data-said={i < turn.spoken ? '' : undefined}>{`${word} `}</span>
              ))}
            </p>
          )}
        </li>
      ))}
      <li ref={end}>
        {status === 'thinking' && <p><span className="va-wait">{t('va_thinking')}</span></p>}
        {status === 'listening' && <p className="va-you" data-live>{t('va_listening')}</p>}
        <Notice />
      </li>
    </ol>
  );
};

/** The assistant away from the first screen: a floating menu in the corner and the flying button. */
const AssistantDock = () => {
  const t = useT();
  const reduced = usePrefersReducedMotion();
  const {
    away, berth, open, setAway, setOpen, status, talk, introduce, turns, notice,
  } = useAssistant();
  const button = useRef<HTMLButtonElement>(null);
  const corner = useRef<HTMLSpanElement>(null);
  const last = lastOf(turns);

  useTravel({ berth, setAway, button, corner, reduced });

  useEffect(() => {
    if (!away) {
      setOpen(false);
    }
  }, [away, setOpen]);

  const unfold = () => {
    setOpen(true);

    if (!turns.length && status === 'idle' && !notice) {
      introduce();
    }
  };

  const fold = () => {
    setOpen(false);
    button.current?.focus();
  };

  const label = () => {
    if (status === 'speaking') {
      return nowSaying(last);
    }

    return t(status === 'listening' || status === 'thinking' ? `va_${status}` : 'va_title');
  };

  /** Screen readers get an answer once and whole, unless the voice has just read it. */
  const news = () => {
    if (notice) {
      return t(`va_error_${notice}`);
    }

    return status === 'idle' && last && !last.aloud ? last.words.join(' ') : '';
  };

  return (
    <div
      className="va-dock on-wine print:hidden"
      onKeyDown={e => {
        if (e.key === 'Escape' && open) {
          fold();
        }
      }}
    >
      <p aria-live="polite" className="sr-only">{news()}</p>

      <VoiceButton buttonRef={button} onPress={away && !open ? unfold : talk} />

      <div
        id="va-menu"
        role="region"
        aria-label={t('va_title')}
        className="va-menu glass"
        data-away={away ? '' : undefined}
        data-open={open ? '' : undefined}
      >
        <div className="va-sheet" inert={!open}>
          <div>
            <div className="va-head">
              <p>
                {t('va_title')}
                <small>{t('va_about')}</small>
              </p>
              <SoundSwitch />
              <button type="button" onClick={fold} aria-label={t('va_close')}><CloseIcon size={20} /></button>
            </div>
            <Log />
            <Suggestions fresh />
            <p className="va-fine">{t('va_privacy')}</p>
          </div>
        </div>

        <div className="va-bar">
          {open
            ? <AskBar />
            : (
              <button type="button" className="va-label" tabIndex={-1} aria-hidden onClick={unfold}>
                <span key={label()}>{label()}</span>
              </button>
            )}
          <span ref={corner} className="va-corner" />
        </div>
      </div>
    </div>
  );
};

export default AssistantDock;
