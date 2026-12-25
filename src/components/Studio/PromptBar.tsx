import { useId, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import { useT } from '@/lib/i18n-client';
import { LIMITS } from '@/lib/model3d/spec';
import Lens from '../glass/Lens';

type Props = {
  label: ReactNode;
  /** The label is there for screen readers only when the layout says the same in another way. */
  labelHidden?: boolean;
  placeholder: string;
  busy: boolean;
  onSubmit: (prompt: string) => void;
  inputRef?: Ref<HTMLInputElement>;
};

/** The glass field a visitor writes a prompt in. */
const PromptBar = ({ label, labelHidden, placeholder, busy, onSubmit, inputRef }: Props) => {
  const t = useT();
  const id = useId();
  const [text, setText] = useState('');
  const prompt = text.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (prompt.length > 1) {
      onSubmit(prompt);
      setText('');
    }
  };

  return (
    <form onSubmit={submit} className="prompt">
      <label htmlFor={id} className={labelHidden ? 'sr-only' : 'prompt-label'}>{label}</label>
      <div className="prompt-bar glass-pill">
        <Lens bezel={12} depth={34} />
        <input
          ref={inputRef}
          id={id}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={placeholder}
          maxLength={LIMITS.prompt}
          autoComplete="off"
          enterKeyHint="go"
        />
        <button type="submit" aria-disabled={prompt.length < 2} data-busy={busy || undefined}>{t('ai_build')}</button>
      </div>
    </form>
  );
};

export default PromptBar;
