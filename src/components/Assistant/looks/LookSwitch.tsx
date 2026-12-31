'use client';

import { LOOKS, pickLook, useChoosing, useLook, type Look } from './look';

const NAMES: Record<Look, string> = { orb: 'Шар', rings: 'Кольца', dust: 'Пыль' };

/** For the choice only: changes the look without a reload. */
const LookSwitch = () => {
  const look = useLook();

  if (!useChoosing()) {
    return null;
  }

  return (
    <div className="look-switch" role="group" aria-label="Look">
      {LOOKS.map(one => (
        <button key={one} type="button" aria-pressed={one === look} onClick={() => pickLook(one)}>
          {NAMES[one]}
        </button>
      ))}
    </div>
  );
};

export default LookSwitch;
