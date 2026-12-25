'use client';

import { setVariant, useHeroVariant, type HeroVariant } from './variant';

const VARIANTS: { id: HeroVariant; name: string }[] = [
  { id: '1', name: 'Телефон' },
  { id: '2', name: 'Проекты' },
  { id: '3', name: 'Результаты' },
];

/** Demo only: the bar at the bottom that switches between the three directions. */
const VariantSwitch = () => {
  const variant = useHeroVariant();

  return (
    <div role="group" aria-label="Вариант дизайна" className="variant-switch print:hidden">
      {VARIANTS.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={id === variant} onClick={() => setVariant(id)}>
          <b>{id}</b>
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
};

export default VariantSwitch;
