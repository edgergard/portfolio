import { describe, expect, it } from 'vitest';
import {
  CERTIFICATES, EDUCATION, EMAIL, FACTS, JOBS, PHONE, PROJECT_COUNT, SKILLS, SOCIALS,
} from '@/data/content';
import { CVS } from '@/data/cv';
import { PROJECT_LIST } from '@/data/projects';
import en from '@/translations/en.json';
import { FACT_SHEET } from './facts';
import { INTRO } from './protocol';

const text: Record<string, string> = en;

const has = (...facts: string[]) =>
  facts.forEach(fact => expect(FACT_SHEET).toContain(fact));

describe('what the assistant knows', () => {
  it('holds every job with its dates, results and stack', () => {
    JOBS.forEach(job => has(
      job.company,
      text[job.periodKey],
      text[job.roleKey],
      job.stack.join(', '),
      ...job.bulletKeys.map(key => text[key]),
    ));
    Object.values(CVS).flatMap(cv => cv.experience).forEach(job => has(
      ...job.bullets,
      ...(job.projects ?? []).flatMap(one => [one.title, one.stack ?? one.title, ...one.bullets]),
    ));
  });

  it('holds every project, skill, degree, certificate and contact', () => {
    PROJECT_LIST.forEach(({ name, description, stack }) =>
      has(name, text[description], stack.join(', ')));
    SKILLS.forEach(group => has(...group.items));
    EDUCATION.forEach(one =>
      has(text[one.institutionKey], text[one.programmeKey], text[one.periodKey]));
    CERTIFICATES.forEach(one => has(one.issuer, text[one.awardedKey]));
    has(EMAIL, PHONE.display, ...SOCIALS.map(one => one.handle), ...FACTS.map(one => one.value));
  });

  it('knows which project is on the App Store', () => {
    expect(FACT_SHEET).toMatch(/- Three Rounds \(2026, Game\): .* On the App Store\./);
    expect(FACT_SHEET.match(/On the App Store\./g)).toHaveLength(1);
  });

  it('has no holes where a text is missing', () => {
    expect(FACT_SHEET).not.toMatch(/undefined|\[object|null/);
    // A voice reads it.
    expect(FACT_SHEET).toContain('КПІ імені Ігоря Сікорського');
  });

  it('says each thing once, though both CVs tell it', () => {
    const lines = FACT_SHEET.split('\n').filter(line => line.startsWith('- ') || line.startsWith('Project: '));

    // The same bullet may stand under two jobs, never twice under one.
    expect(lines.length - new Set(lines).size).toBeLessThanOrEqual(1);
  });

  it('agrees with the introduction', () => {
    expect(FACTS[0].value).toBe('2.5+');
    expect(PROJECT_COUNT).toBe('12');
    expect(INTRO.en).toContain('two and a half years');
    expect(INTRO.en).toContain('twelve projects');
    expect(INTRO.uk).toContain('два з половиною роки');
    expect(INTRO.uk).toContain('дванадцять проєктів');
  });
});
