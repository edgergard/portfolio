import Image from 'next/image';
import type { ReactNode } from 'react';
import { CERTIFICATES, EDUCATION, JOBS, SKILLS } from '@/data/content';
import { STACK_HIGHLIGHTS, type SectionId } from '@/data/sections';
import cvFrontend from '@/images/cv-frontend.webp';
import cvReactNative from '@/images/cv-react-native.webp';
import { T } from '@/lib/i18n-client';
import WineBadge from '../ui/WineBadge';

/**
 * What each card shows of the page behind it: enough to learn the main thing without opening it.
 * All of it comes from the same data as the pages.
 */

const About = () => (
  <p className="max-w-[26ch] text-[21px] font-medium leading-[1.25] tracking-[-0.02em]">
    <T k="about_headline_main" /> <span className="text-muted-2"><T k="about_headline_accent" /></span>
  </p>
);

const CoreStack = () => (
  <ul className="flex flex-wrap gap-2">
    {STACK_HIGHLIGHTS.map(name => (
      <WineBadge key={name} as="li" data-testid="stack-highlight">{name}</WineBadge>
    ))}
    <li className="px-1.5 py-[5px] font-mono text-[11px] uppercase leading-[normal] tracking-[.04em] text-ink-2">
      <T k="profile_stack_more" vars={{ count: SKILLS.flatMap(g => g.items).length - STACK_HIGHLIGHTS.length }} />
    </li>
  </ul>
);

const Experience = () => (
  <ul className="grid">
    {JOBS.map(job => (
      <li key={job.id} className="section-job border-line [&:not(:last-child)]:border-b [&:not(:last-child)]:pb-5 [&:not(:first-child)]:pt-5">
        <span
          aria-hidden
          className="grid h-11 w-11 place-items-center rounded-[14px] border border-white/10 bg-[linear-gradient(140deg,#8B1426,#3E0712)] text-lg font-semibold text-white"
        >
          {job.company[0]}
        </span>
        <span className="grid gap-1">
          <span className="text-[21px] font-medium leading-tight tracking-[-0.02em]">{job.company}</span>
          <span className="text-[15px] leading-snug text-ink-2"><T k={job.roleKey} /></span>
        </span>
        <span className="section-job-facts grid gap-1">
          <span className="text-[15px] leading-[1.75]"><T k={job.periodKey} /></span>
          <span className="text-[15px] leading-snug text-ink-2">
            <T k={job.metrics[0].valueKey} /> <T k={job.metrics[0].labelKey} />
          </span>
        </span>
      </li>
    ))}
  </ul>
);

const Education = () => (
  <ul className="grid gap-3.5">
    {EDUCATION.map(edu => (
      <li key={edu.id} className="grid gap-0.5">
        <span className="text-[15px] font-medium leading-snug"><T k={edu.institutionKey} /></span>
        <span className="text-sm leading-snug text-ink-2"><T k={edu.periodKey} /></span>
      </li>
    ))}
  </ul>
);

const Certifications = () => (
  <ul className="grid gap-3.5">
    {CERTIFICATES.map(cert => (
      <li key={cert.id} className="grid gap-1">
        <span className="text-[21px] font-medium leading-tight tracking-[-0.02em]">
          {cert.kind === 'score' ? cert.level : cert.name}
        </span>
        <span className="text-sm leading-snug text-ink-2">{cert.issuer} · <T k={cert.titleKey} /></span>
      </li>
    ))}
  </ul>
);

const Cv = () => (
  <div className="section-cv">
    <p className="text-[17px] leading-[1.45] text-ink-2"><T k="profile_cv_text" /></p>
    <div aria-hidden className="section-sheets">
      <Image src={cvFrontend} alt="" sizes="220px" quality={90} />
      <Image src={cvReactNative} alt="" sizes="220px" quality={90} />
    </div>
  </div>
);

export const PREVIEWS: Record<SectionId, () => ReactNode> = {
  about: About,
  'core-stack': CoreStack,
  experience: Experience,
  education: Education,
  certifications: Certifications,
  cv: Cv,
};
