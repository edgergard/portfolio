import type { ReactNode } from 'react';
import { sectionById, type SectionPageId } from '@/data/sections';
import { T } from '@/lib/i18n-client';
import WineSurface from '../Wine/WineSurface';
import Breadcrumb, { HOME_CRUMB, PROFILE_CRUMB } from './Breadcrumb';
import NextSection from './NextSection';
import { BAND, COLUMN } from './Section';

type Props = {
  section: SectionPageId;
  /** Content that lies on the wine itself, under the title (the Core stack chips). */
  onWine?: ReactNode;
  /** Content on the page below the wine. */
  children?: ReactNode;
};

/**
 * A page of its own for one section of the Profile: the way back and the title on a full-bleed
 * band of live wine, the content under it, then the link to the next section. The band runs up
 * under the floating header, like the hero. Server Component.
 */
const SectionPage = ({ section, onWine, children }: Props) => {
  const { titleKey } = sectionById(section);

  return (
    <div
      id={section}
      data-testid="section-page"
      className="relative isolate -mt-[var(--header-h)] overflow-clip bg-bg pb-20 text-ink min-[900px]:pb-[112px]"
    >
      <div aria-hidden className="ambient" />
      <div data-testid="section-head" className={`${BAND} border-t-0`}>
        <WineSurface />
        <div
          className={
            `relative ${COLUMN} pt-[calc(var(--header-h)+40px)] min-[900px]:pt-[calc(var(--header-h)+68px)] `
            + (onWine ? 'pb-6 min-[900px]:pb-9' : 'pb-10 min-[900px]:pb-14')
          }
        >
          <Breadcrumb trail={[HOME_CRUMB, PROFILE_CRUMB]} currentKey={titleKey} className="text-white/75" />
          <h1 className="text-[clamp(44px,6vw,64px)] font-medium leading-none tracking-[-0.045em] [text-shadow:0_2px_24px_rgba(10,10,11,0.35)]">
            <T k={titleKey} />
          </h1>
          {onWine && <div className="mt-10 min-[900px]:mt-14">{onWine}</div>}
        </div>
      </div>
      {children && <div className={`${COLUMN} pt-14 min-[900px]:pt-20`}>{children}</div>}
      <div className={`${COLUMN} pt-14 min-[900px]:pt-20`}>
        <NextSection after={section} />
      </div>
    </div>
  );
};

export default SectionPage;
