import { SKILLS } from '../../data/content';
import { T } from '@/lib/i18n-client';
import SkillsList from './SkillsList';

/** The Core stack page's content: every skill by group. It lies on the page's wine (SectionPage). */
const CoreStack = () => (
  <div className="skills-band">
    <SkillsList
      rows={SKILLS.map(g => ({ id: g.titleKey, group: <T k={g.titleKey} />, items: g.items }))}
      data-testid="core-stack"
      itemTestId="skill-pill"
      size="lg"
      magnify
    />
  </div>
);

export default CoreStack;
