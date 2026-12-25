import { useT } from '@/lib/i18n-client';
import { currentSentence, lastOf, useAssistant } from './context';
import Notice from './Notice';

type WordsProps = { words: string[]; spoken: number };

/** Words light up as they are said. */
const Words = ({ words, spoken }: WordsProps) => words.map((word, i) => (
  <span key={i} className="va-word" data-said={i < spoken ? '' : undefined}>{`${word} `}</span>
));

/** The words of the conversation on the first screen: a greeting, then whoever is speaking. */
const Captions = () => {
  const t = useT();
  const { status, turns, notice } = useAssistant();
  const turn = lastOf(turns);
  const { words, spoken, at } = currentSentence(turn);
  const live = status === 'listening' || status === 'thinking' || status === 'speaking';
  // While the microphone opens the last answer is already history.
  const question = status === 'speaking' || !turn?.words.length ? turn?.question : undefined;

  return (
    <div className="va-text">
      {live && (
        <div aria-hidden>
          {question && <p className="va-above">{question}</p>}
          <p key={status === 'speaking' ? at : status} className="va-caption" lang={turn?.lang}>
            {status === 'speaking'
              ? <Words words={words} spoken={spoken} />
              : <span className="va-wait">{t(`va_${status}`)}</span>}
          </p>
        </div>
      )}

      {!live && turn && (
        <div>
          {turn.question && <p className="va-above">{turn.question}</p>}
          {turn.words.length > 0 && (
            <p className="va-answer" lang={turn.lang}>{turn.words.join(' ')}</p>
          )}
        </div>
      )}

      <div className={live || turn ? 'sr-only' : undefined}>
        <h2 id="va-title" className="va-title">{t('va_title')}</h2>
        {!notice && <p className="va-lede">{t('va_lede')}</p>}
      </div>

      <Notice />
    </div>
  );
};

export default Captions;
