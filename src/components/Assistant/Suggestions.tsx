import { SUGGESTIONS } from '@/lib/assistant/protocol';
import { useLang } from '@/lib/i18n-client';
import { useAssistant } from './context';

type Props = {
  /** Leaves out the questions already asked. */
  fresh?: boolean;
  onAsk?: () => void;
};

/** Questions to start with, one tap each. */
const Suggestions = ({ fresh = false, onAsk }: Props) => {
  const { ask, introduce, turns } = useAssistant();
  const questions = SUGGESTIONS[useLang()];
  // The introduction answers the first of them.
  const asked = turns.map(turn => turn.question || questions[0]);
  const shown = fresh ? questions.filter(question => !asked.includes(question)) : questions;

  return (
    <div className="va-chips">
      {shown.map(question => (
        <button
          key={question}
          type="button"
          className="va-chip"
          onClick={() => {
            (question === questions[0] ? introduce : ask)(question);
            onAsk?.();
          }}
        >
          {question}
        </button>
      ))}
    </div>
  );
};

export default Suggestions;
