import { EDUCATION } from '../../data/content';
import { T } from '@/lib/i18n-client';
import Reveal from '../layout/Reveal';
import EducationCard, { EDU_CARD_FRAME } from './EducationCard';

/** The Education page's content: a card per university or course. Server Component. */
const Education = () => (
  <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-3">
    {EDUCATION.map(edu => (
      <Reveal key={edu.id} testId="edu-card" className={EDU_CARD_FRAME}>
        <EducationCard
          as="h2"
          kind={<T k={`edu_kind_${edu.kind}`} />}
          period={<T k={edu.periodKey} />}
          institution={<T k={edu.institutionKey} />}
          programme={<T k={edu.programmeKey} />}
          programmeLabel={<T k="edu_programme_label" />}
        />
      </Reveal>
    ))}
  </div>
);

export default Education;
