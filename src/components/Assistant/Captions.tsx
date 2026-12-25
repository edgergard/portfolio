import { useT } from '@/lib/i18n-client';
import { currentSentence, lastOf, useAssistant } from './context';

type WordsProps = { words: string[]; spoken: number };

/** Words light up as they are said. */
const Words = ({ words, spoken }: WordsProps) => words.map((word, i) => (
  <span key={i} className="va-word" data-said={i < spoken ? '' : undefined}>{`${word} `}</span>
));

/** The words of the conversation on the first screen: a greeting, then whoever is speaking. */
const Captions = () => {
  const t = useT();
  const { status, turns, heard } = useAssistant();
  const turn = lastOf(turns);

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
    <div className="va-text">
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
        <h2 id="va-title" className="va-title">{t('va_title')}</h2>
        <p className="va-lede">{t('va_lede')}</p>
      </div>

      {/* Screen readers get each answer once and whole, not word by word. */}
      <p aria-live="polite" className="sr-only">
        {status === 'speaking' && turn ? turn.words.join(' ') : ''}
      </p>
    </div>
  );
};

export default Captions;
