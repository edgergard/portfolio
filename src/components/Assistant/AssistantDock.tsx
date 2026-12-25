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

/** Room under the word being said, px. */
const AHEAD = 30;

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
  const list = useRef<HTMLOListElement>(null);
  /** Where the log was put last; anywhere else, the visitor is reading. */
  const place = useRef(0);
  const reading = useRef(false);
  const last = lastOf(turns);

  useEffect(() => {
    reading.current = false;
  }, [last?.id, notice]);

  useEffect(() => {
    const log = list.current;

    if (!log || reading.current) {
      return;
    }

    const said = status === 'speaking' ? log.querySelectorAll('[data-said]') : [];
    const word = said[said.length - 1];

    // The words come before the voice: the one being said stays in sight, with a line after it.
    if (word) {
      const below = word.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom;

      log.scrollTop += below + AHEAD;
    } else {
      log.scrollTop = log.scrollHeight;
    }

    place.current = log.scrollTop;
  }, [last?.id, last?.spoken, last?.words.length, notice, status]);

  const onScroll = () => {
    const log = list.current;

    if (log && Math.abs(log.scrollTop - place.current) > 2) {
      reading.current = log.scrollHeight - log.clientHeight - log.scrollTop > 2;
    }
  };

  return (
    <ol ref={list} className="va-log" onScroll={onScroll}>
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
      <li>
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

  /** What was pressed may be gone the next moment: the focus stays in the menu. */
  const hold = () => button.current?.focus();

  const unfold = () => {
    setOpen(true);
    hold();

    if (!turns.length && status === 'idle' && !notice) {
      introduce();
    }
  };

  const fold = () => {
    setOpen(false);
    hold();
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
      <p aria-live="polite" className="sr-only" lang={notice ? undefined : last?.lang}>{news()}</p>

      <VoiceButton buttonRef={button} onPress={away && !open && status === 'idle' ? unfold : talk} />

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
            <Suggestions fresh onAsk={hold} />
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
