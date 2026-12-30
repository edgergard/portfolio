'use client';

import { nextSection, type SectionId } from '@/data/sections';
import { useT } from '@/lib/i18n-client';
import PageLink from '../ui/PageLink';
import CardArrow from './CardArrow';

/** The link at the end of a section page: the next section in the order of the home page's cards. */
const NextSection = ({ after }: { after: SectionId }) => {
  const t = useT();
  const next = nextSection(after);

  if (!next) {
    return null;
  }

  return (
    <nav aria-label={t('section_next_label')} className="wine-edge section-card">
      <PageLink to={next.path} className="section-link flex items-center justify-between gap-5 py-6 pl-7 pr-6">
        <span className="grid gap-1.5">
          <span className="text-[15px] leading-none text-ink-2">{t('section_next')}</span>
          <span className="text-[26px] font-medium leading-tight tracking-[-0.03em] min-[900px]:text-[32px]">
            {t(next.titleKey)}
          </span>
        </span>
        <CardArrow />
      </PageLink>
    </nav>
  );
};

export default NextSection;
