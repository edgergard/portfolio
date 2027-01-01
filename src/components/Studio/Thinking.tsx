import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n-client';

const LINES = ['ai_thinking', 'ai_thinking_shapes', 'ai_thinking_sizes', 'ai_thinking_colors', 'ai_thinking_order'];
const LINE_MS = 2600;

/** What Claude is busy with before the first part: one thought after another. */
const Thinking = () => {
  const t = useT();
  const [line, setLine] = useState(0);

  useEffect(() => {
    // The last one stays: starting the round again would look like starting the work again.
    const timer = setInterval(() => setLine(now => Math.min(now + 1, LINES.length - 1)), LINE_MS);

    return () => clearInterval(timer);
  }, []);

  return <span key={line} className="thought">{t(LINES[line])}</span>;
};

export default Thinking;
