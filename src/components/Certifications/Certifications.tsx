import type { CSSProperties } from 'react';
import { CERTIFICATES, type CourseCertificate, type ScoreCertificate } from '../../data/content';
import { T } from '@/lib/i18n-client';
import Reveal from '../layout/Reveal';
import Section from '../layout/Section';
import WineCanvas from '../ui/WineCanvas';

/** Score, big level and one bar per part (EF SET). */
const ScoreBody = ({ cert }: { cert: ScoreCertificate }) => (
  <>
    <div className="text-[64px] font-medium leading-[.85] tracking-[-0.05em] min-[900px]:text-[88px]">
      {cert.level}
      <small className="mt-3.5 block text-[15px] font-normal tracking-normal text-muted-2">
        <T k={cert.levelNameKey} />
      </small>
    </div>
    <div className="grid gap-3.5">
      {cert.parts.map(part => (
        <div
          key={part.labelKey}
          className="grid grid-cols-[90px_1fr_36px] items-center gap-3.5 text-sm leading-[normal] text-ink-2"
        >
          <span><T k={part.labelKey} /></span>
          <i data-testid="cert-bar" className="relative block h-2 overflow-hidden rounded-full bg-line">
            <span
              data-testid="cert-bar-fill"
              style={{ width: `${(part.value / cert.max) * 100}%` } as CSSProperties}
              className="cert-fill bg-wine-flow absolute inset-y-0 left-0 block rounded-full shadow-[0_0_12px_rgba(208,33,63,.45)] brightness-[1.7] saturate-[1.2] hover:filter-none"
            >
              <WineCanvas />
            </span>
          </i>
          <em className="text-right font-mono text-xs not-italic text-ink">{part.value}</em>
        </div>
      ))}
    </div>
  </>
);

/** Course name, where it was taken and the topics it covered (Google AI Fundamentals). */
const CourseBody = ({ cert }: { cert: CourseCertificate }) => (
  <>
    <div className="text-[44px] font-medium leading-[.95] tracking-[-0.04em] min-[900px]:text-[56px]">
      {cert.name}
      <small className="mt-3.5 block text-[15px] font-normal tracking-normal text-muted-2">
        <T k={cert.platformKey} />
      </small>
    </div>
    <ul className="flex flex-wrap content-start gap-2" aria-label={cert.name}>
      {cert.topicKeys.map(k => (
        <li
          key={k}
          data-testid="cert-topic"
          className="rounded-full border border-line px-3 py-1.5 font-mono text-[11px] tracking-[.02em] text-ink-2"
        >
          <T k={k} />
        </li>
      ))}
    </ul>
  </>
);

/** The Certifications section. Server Component: text comes from <T>, the bar fills' Wine layer is client. */
const Certifications = () => (
  <Section id="certifications" index={4} labelKey="section_certifications">
    <div className="grid grid-cols-1 gap-6 min-[900px]:grid-cols-2">
      {CERTIFICATES.map(cert => (
        <Reveal key={cert.id} testId="cert-card" className="wine-edge flex">
          <div className="grid flex-1 grid-rows-[auto_auto_1fr_auto] gap-7 rounded-[19px] bg-[linear-gradient(160deg,rgb(var(--c-surface))_0%,rgb(var(--c-bg))_60%)] p-8">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-mono text-xs font-normal uppercase tracking-[.08em] text-muted">
                {cert.issuer} · <T k={cert.titleKey} />
              </h3>
              {cert.kind === 'score' && (
                <div className="text-right leading-[normal]">
                  <div className="font-mono text-xs uppercase tracking-[.08em] text-muted"><T k="cert_score" /></div>
                  <b className="text-[34px] font-medium tracking-[-0.03em]">
                    {cert.score}
                    <span className="text-lg text-muted">/{cert.max}</span>
                  </b>
                </div>
              )}
            </div>
            {cert.kind === 'score' ? <ScoreBody cert={cert} /> : <CourseBody cert={cert} />}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line pt-5">
              <span className="font-mono text-xs uppercase tracking-[.08em] text-muted"><T k={cert.awardedKey} /></span>
              <a
                href={cert.url}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap border-b border-wine pb-[3px] text-sm font-medium"
              >
                <T k="cert_view" /> <span aria-hidden>↗</span>
              </a>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  </Section>
);

export default Certifications;
