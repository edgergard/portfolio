import { useRef } from 'react';
import { useT } from '@/lib/i18n-client';
import { currentSentence, lastOf, useAssistant } from './context';
import { useLevelVar } from './useLevelVar';

type WordsProps = { words: string[]; spoken: number };

/** Words light up as they are said. data-word keeps the width of the boldest form (assistant.css). */
const Words = ({ words, spoken }: WordsProps) => words.map((word, i) => (
  <span key={i}>
    <span
      className="va-word"
      data-word={word}
      data-said={i < spoken ? '' : undefined}
      data-now={i === spoken - 1 ? '' : undefined}
    >
      {word}
    </span>
    {' '}
  </span>
));

/** The words of the conversation on the first screen: a greeting, then whoever is speaking. */
const Captions = () => {
  const t = useT();
  const { status, turns, heard, look } = useAssistant();
  const host = useRef<HTMLDivElement>(null);
  const turn = lastOf(turns);

  useLevelVar(host);

  const said = () => {
    if (status === 'listening') {
      return { above: t('va_listening'), words: heard ? heard.split(' ') : [], spoken: 99, key: 'heard' };
    }

    if (status === 'thinking') {
      return { above: turn?.question, words: [], spoken: 0, key: 'thinking' };
    }

    if (status === 'speaking') {
      const { words, spoken, at } = currentSentence(turn);

      return { above: turn?.question, words, spoken, key: `said-${at}` };
    }

    return null;
  };

  const now = said();

  return (
    <div ref={host} className="va-text" data-look={look}>
      {now && (
        <div aria-hidden>
          {now.above && <p className="va-above">{now.above}</p>}
          <p key={now.key} className="va-caption">
            {status === 'thinking' ? <span className="va-wait">{t('va_thinking')}</span> : <Words {...now} />}
          </p>
        </div>
      )}

      {!now && turn && (
        <div aria-hidden>
          {turn.question && <p className="va-above">{turn.question}</p>}
          <p className="va-answer">{turn.words.join(' ')}</p>
        </div>
      )}

      <div className={now || turn ? 'sr-only' : undefined}>
        <h2 id="va-title" className="va-title">
          {look === 'type'
            ? <LiveTitle text={t('va_title')} />
            : t('va_title')}
        </h2>
        <p className="va-lede">{t('va_lede')}</p>
      </div>

      {/* Screen readers get each answer once and whole, not word by word. */}
      <p aria-live="polite" className="sr-only">
        {status === 'speaking' && turn ? turn.words.join(' ') : ''}
      </p>
    </div>
  );
};

/** The title before anyone speaks: a slow wave of weight runs through its letters. */
const LiveTitle = ({ text }: { text: string }) => {
  let n = 0;

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(' ').map((word, w) => (
          <span key={w}>
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, i) => (
                <span key={i} className="va-letter" data-word={letter} style={{ animationDelay: `${n++ * 80}ms` }}>
                  {letter}
                </span>
              ))}
            </span>
            {' '}
          </span>
        ))}
      </span>
    </>
  );
};

export default Captions;
