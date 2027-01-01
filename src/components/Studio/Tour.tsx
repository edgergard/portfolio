import { useT } from '@/lib/i18n-client';
import { EXAMPLES } from './examples';
import { HOLD_MS } from './useTour';

type Props = {
  index: number;
  /** The time of the model on screen is running. */
  running: boolean;
  paused: boolean;
  onGo: (index: number) => void;
  onPause: (paused: boolean) => void;
};

/** Which saved model is on, how long it stays, and a way to stop the change (WCAG 2.2.2). */
const Tour = ({ index, running, paused, onGo, onPause }: Props) => {
  const t = useT();

  return (
    <div role="group" aria-label={t('ai_tour')} className="tour">
      {EXAMPLES.map(({ id, title }, i) => (
        <button
          key={id}
          type="button"
          className="tour-step"
          aria-label={t(title)}
          aria-current={i === index || undefined}
          onClick={() => onGo(i)}
        >
          <span data-running={(i === index && running) || undefined} style={{ animationDuration: `${HOLD_MS}ms` }} />
        </button>
      ))}
      <button
        type="button"
        className="tour-pause"
        aria-label={t(paused ? 'ai_tour_play' : 'ai_tour_pause')}
        onClick={() => onPause(!paused)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden>
          {paused
            ? <path d="M4.5 3v10a.7.7 0 0 0 1.1.6l7.5-5a.7.7 0 0 0 0-1.2l-7.5-5A.7.7 0 0 0 4.5 3Z" />
            : <path d="M4 2.5h2.5v11H4zM9.5 2.5H12v11H9.5z" />}
        </svg>
      </button>
    </div>
  );
};

export default Tour;
