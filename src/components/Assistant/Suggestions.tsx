import { useLang } from '@/lib/i18n-client';
import { useAssistant } from './context';
import { SCRIPT } from './demo/script';

/** Questions to start with, one tap each; `fresh` leaves out the ones already asked. */
const Suggestions = ({ fresh = false }: { fresh?: boolean }) => {
  const { ask, turns } = useAssistant();
  const lang = useLang();
  const questions = SCRIPT[lang].answers.slice(0, 3).map(([question]) => question);
  // The introduction answers the first of them.
  const asked = turns.map(turn => turn.question || questions[0]);
  const shown = fresh ? questions.filter(question => !asked.includes(question)) : questions;

  return (
    <div className="va-chips">
      {shown.map(question => (
        <button key={question} type="button" className="va-chip" onClick={() => ask(question)}>
          {question}
        </button>
      ))}
    </div>
  );
};

export default Suggestions;
