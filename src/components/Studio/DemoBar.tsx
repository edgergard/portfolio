'use client';

import { useState } from 'react';

const PLACES = ['Под формой', 'Отдельной полосой', 'В одной карточке с формой'];

/** Demo only: where the 3D window stands in the contact section. Goes away with the pick. */
const DemoBar = () => {
  const [place, setPlace] = useState(0);

  const move = (next: number) => {
    setPlace(next);
    document.documentElement.dataset.place = String(next + 1);
    document.querySelector('.contact-model')?.scrollIntoView({ block: 'center' });
  };

  return (
    <div role="group" aria-label="Место 3D-окна" className="variant-switch print:hidden">
      <span className="variant-label">Место 3D</span>
      {PLACES.map((name, i) => (
        <button key={name} type="button" aria-pressed={i === place} onClick={() => move(i)}>
          <b>{i + 1}</b>
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
};

export default DemoBar;
