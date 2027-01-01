import { useId, type FormEvent, type Ref } from 'react';
import { useT } from '@/lib/i18n-client';
import { LIMITS } from '@/lib/model3d/spec';
import Lens from '../glass/Lens';

type Props = {
  /** For screen readers; the conversation above and the placeholder say the same on screen. */
  label: string;
  placeholder: string;
  text: string;
  /** A model is on its way: the text waits in the field. */
  busy: boolean;
  onText: (text: string) => void;
  onSubmit: (prompt: string) => void;
  onFocusChange: (focused: boolean) => void;
  inputRef?: Ref<HTMLInputElement>;
};

/** The glass field a visitor writes a prompt in. */
const PromptBar = ({
  label, placeholder, text, busy, onText, onSubmit, onFocusChange, inputRef,
}: Props) => {
  const t = useT();
  const id = useId();
  const prompt = text.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (!busy) {
      onSubmit(prompt);
    }
  };

  return (
    <form onSubmit={submit} className="prompt-bar glass-pill">
      <Lens bezel={12} depth={34} />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        ref={inputRef}
        id={id}
        value={text}
        onChange={e => onText(e.target.value)}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
        placeholder={placeholder}
        maxLength={LIMITS.prompt}
        autoComplete="off"
        enterKeyHint="send"
      />
      <button type="submit" aria-disabled={busy || undefined}>{t('ai_build')}</button>
    </form>
  );
};

export default PromptBar;
