'use client';

import { useRef } from 'react';
import { useT } from '@/lib/i18n-client';
import Lens from '../../glass/Lens';
import { useOnScreen, usePrefersReducedMotion } from '../sceneSupport';
import { GuideScene, MeshScene, ReleaseScene } from './scenes';
import { TOUR_STEP, useTour } from './useTour';

const ITEMS = [
  { id: 'guide', Scene: GuideScene },
  { id: 'mesh', Scene: MeshScene },
  { id: 'release', Scene: ReleaseScene },
] as const;

/** Mobile work, shown on a glass phone: three real features, what each does and what it is built with. */
const PhoneShowcase = () => {
  const t = useT();
  const host = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(host);
  const still = usePrefersReducedMotion();
  const { active, run, running, pick } = useTour(ITEMS.length, onScreen && !still);
  const { id, Scene } = ITEMS[active];

  return (
    <div ref={host} className="show show-phone">
      <div aria-hidden className="phone glass-pill">
        <Lens bezel={18} depth={44} />
        <div className="phone-screen">
          <i className="phone-island" />
          <Scene key={`${id}-${run}`} still={still} />
          <i className="phone-home" />
        </div>
      </div>

      <div className="show-side">
        <ul className="show-list" aria-label={t('show_label')}>
          {ITEMS.map((item, i) => (
            <li key={item.id} data-active={i === active || undefined}>
              <button type="button" aria-expanded={i === active} onClick={() => pick(i)}>
                {t(`show_${item.id}_name`)}
                {i === active && running && <s key={run} aria-hidden className="show-progress" style={{ animationDuration: `${TOUR_STEP}ms` }} />}
              </button>
              {i === active && (
                <div className="show-fact">
                  <p>{t(`show_${item.id}_fact`)}</p>
                  <p className="show-stack">{t(`show_${item.id}_stack`)}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="show-note">{t('show_note')}</p>
      </div>
    </div>
  );
};

export default PhoneShowcase;
