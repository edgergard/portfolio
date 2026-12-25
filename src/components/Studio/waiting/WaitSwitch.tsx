'use client';

import { playWait, useWaitDemo, type WaitVariant } from './demo';

const VARIANTS: { id: WaitVariant; name: string }[] = [
  { id: 1, name: 'Звёздная пыль' },
  { id: 2, name: 'Стеклянная капля' },
  { id: 3, name: 'Конструктор' },
];

/** Demo only: plays the wait for Claude in one of three looks. */
const WaitSwitch = () => {
  const { variant, run } = useWaitDemo();

  const play = (id: WaitVariant) => {
    document.querySelector('.contact-model')?.scrollIntoView({ block: 'center' });
    playWait(id);
  };

  return (
    <div role="group" aria-label="Вариант ожидания" className="variant-switch print:hidden">
      <span className="variant-label">Ожидание</span>
      {VARIANTS.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={run > 0 && id === variant} onClick={() => play(id)}>
          <b>{id}</b>
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
};

export default WaitSwitch;
