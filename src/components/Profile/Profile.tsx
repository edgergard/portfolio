import { SECTIONS, type SectionId } from '@/data/sections';
import { T } from '@/lib/i18n-client';
import CardArrow from '../layout/CardArrow';
import Reveal from '../layout/Reveal';
import Section from '../layout/Section';
import PageLink from '../ui/PageLink';
import { PREVIEWS } from './previews';

/** Two columns wide on a desktop: they have more to show. Rows go narrow-wide, wide-narrow. */
const WIDE: SectionId[] = ['core-stack', 'experience', 'cv'];

/**
 * The rest of the site as cards: each shows the main thing of its section and opens the section's
 * own page. The link is the title, stretched over the whole card (sections.css). Card ids keep old
 * links to the sections working: `/#experience` lands on the Experience card.
 */
const Profile = () => (
  <Section id="profile" index={2} labelKey="section_profile">
    <Reveal>
      <ul className="grid grid-cols-1 gap-5 min-[700px]:grid-cols-2 min-[1000px]:grid-cols-3">
        {SECTIONS.map(({ id, path, titleKey }) => {
          const Preview = PREVIEWS[id];

          return (
            <li
              key={id}
              id={id}
              data-testid="section-card"
              className={
                'wine-edge section-card flex min-h-[260px] scroll-mt-24 '
                + (WIDE.includes(id) ? 'min-[1000px]:col-span-2' : '')
              }
            >
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-9 p-6 min-[1000px]:p-7">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-[28px] font-medium leading-tight tracking-[-0.03em] min-[1100px]:text-[32px]">
                    <PageLink to={path} className="section-link"><T k={titleKey} /></PageLink>
                  </h3>
                  <CardArrow />
                </div>
                <Preview />
              </div>
            </li>
          );
        })}
      </ul>
    </Reveal>
  </Section>
);

export default Profile;
