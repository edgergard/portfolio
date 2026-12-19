import { EDUCATION, JOBS, type Job } from '../../data/content';
import { T } from '@/lib/i18n-client';
import Reveal from '../layout/Reveal';
import Section from '../layout/Section';
import Badge from '../ui/Badge';
import { SkillsHeading } from '../About/SkillsList';
import EducationCard, { EDU_CARD_FRAME } from './EducationCard';

/** Metric tile surface: a small piece of liquid glass (styles.css .glass-soft). */
const TILE = 'glass-soft';

/**
 * One job in a glass card: monogram, role and company line, period and duration;
 * three metric tiles; the bullets in a native "What I did" disclosure; the stack as badges.
 */
const JobCard = ({ job }: { job: Job }) => (
  <div className="p-5 min-[640px]:p-[30px]">
    <div className="mb-[22px] grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 min-[640px]:grid-cols-[auto_1fr_auto] min-[640px]:gap-x-5">
      <div
        aria-hidden
        data-testid="xp-monogram"
        className="btn-solid grid h-12 w-12 place-items-center rounded-2xl text-[20px] font-semibold text-bg min-[640px]:h-14 min-[640px]:w-14 min-[640px]:text-[22px]"
      >
        {job.company[0]}
      </div>
      <div>
        <h3 className="text-[20px] font-medium leading-tight tracking-[-0.02em] min-[640px]:text-2xl"><T k={job.roleKey} /></h3>
        <div className="mt-1 text-balance text-sm text-ink-2"><T k={job.companyLineKey} /></div>
      </div>
      <div className="col-span-2 flex items-baseline gap-3 min-[640px]:col-span-1 min-[640px]:block min-[640px]:text-right">
        <b className="block text-[17px] font-medium min-[640px]:text-lg"><T k={job.periodKey} /></b>
        <span className="font-mono text-xs uppercase tracking-[.07em] text-ink-2"><T k={job.durationKey} /></span>
      </div>
    </div>

    <div className="mb-[22px] grid grid-cols-1 gap-3 min-[640px]:grid-cols-3">
      {job.metrics.map(m => (
        <div key={m.valueKey} data-testid="xp-metric" className={`${TILE} rounded-[18px] p-4`}>
          <b className="block text-[26px] font-medium leading-tight tracking-[-0.03em] text-ink min-[1100px]:text-[30px]">
            <T k={m.valueKey} />
          </b>
          <span className="text-[13px] leading-snug text-ink-2"><T k={m.labelKey} /></span>
        </div>
      ))}
    </div>

    <details open className="group">
      <summary className="mb-3.5 mt-1.5 inline-flex cursor-pointer list-none items-center gap-1.5 font-mono text-xs uppercase tracking-[.07em] text-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <T k="xp_details_summary" />
        <span aria-hidden className="text-accent transition-transform duration-200 group-open:rotate-180">↓</span>
      </summary>
      <ul className="grid max-w-[72ch] list-none gap-[9px] text-[15.5px] leading-6 text-soft-2">
        {job.bulletKeys.map(key => (
          <li
            key={key}
            className="relative pl-5 before:absolute before:left-0.5 before:top-[11px] before:h-px before:w-2 before:bg-accent before:content-['']"
          >
            <T k={key} />
          </li>
        ))}
      </ul>
    </details>

    <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-[18px]">
      {job.stack.map(tag => (
        <Badge key={tag} data-testid="xp-badge">{tag}</Badge>
      ))}
    </div>
  </div>
);

/** The Experience section. Server Component: text comes from <T>; the disclosures stay native. */
const Experience = () => (
  <Section id="experience" index={2} labelKey="section_experience">
    <div className="grid gap-[22px]">
      {JOBS.map(job => (
        <Reveal key={job.id} testId="xp-card" className="glass rounded-[28px]">
          <JobCard job={job} />
        </Reveal>
      ))}
    </div>

    <div className="mt-16">
      <SkillsHeading as="h3"><T k="edu_heading" /></SkillsHeading>
    </div>
    <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-3">
      {EDUCATION.map(edu => (
        <Reveal key={edu.id} testId="edu-card" className={EDU_CARD_FRAME}>
          <EducationCard
            kind={<T k={`edu_kind_${edu.kind}`} />}
            period={<T k={edu.periodKey} />}
            institution={<T k={edu.institutionKey} />}
            programme={<T k={edu.programmeKey} />}
            programmeLabel={<T k="edu_programme_label" />}
          />
        </Reveal>
      ))}
    </div>
  </Section>
);

export default Experience;
