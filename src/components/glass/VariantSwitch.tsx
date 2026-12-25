'use client';

import { setVariant, useGlassVariant, type GlassVariant } from './variant';

const VARIANTS: { id: GlassVariant; name: string }[] = [
  { id: 'a', name: 'Тихое стекло' },
  { id: 'b', name: 'Вино под стеклом' },
  { id: 'c', name: 'Стеклянный узел' },
];

/** Demo only: the bar at the bottom that switches between the three directions. */
const VariantSwitch = () => {
  const variant = useGlassVariant();

  return (
    <div role="group" aria-label="Вариант дизайна" className="variant-switch print:hidden">
      {VARIANTS.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={id === variant} onClick={() => setVariant(id)}>
          <b>{id.toUpperCase()}</b>
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
};

export default VariantSwitch;
