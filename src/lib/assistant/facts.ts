import {
  CERTIFICATES, EDUCATION, EMAIL, FACTS, JOBS, PHONE, SKILLS, SOCIALS, type Certificate,
} from '@/data/content';
import { CVS } from '@/data/cv';
import { PROJECT_LIST } from '@/data/projects';
import en from '@/translations/en.json';
import ua from '@/translations/ua.json';

/**
 * Everything the assistant knows, put together from the data the pages show, so it can't fall
 * behind them. The repository is public and a prompt can leak: nothing goes in here that the
 * site does not publish.
 */
const text: Record<string, string> = en;
const ukrainian: Record<string, string> = ua;

const list = (items: string[]) => [...new Set(items)].map(item => `- ${item}`).join('\n');

const cvs = Object.values(CVS);

/** Both CVs describe the same jobs from different sides: their bullets and projects together. */
const inCvs = (company: string) => {
  const jobs = cvs.flatMap(cv => cv.experience).filter(job => job.company === company);
  const projects = jobs.flatMap(job => job.projects ?? []);
  const titles = [...new Set(projects.map(project => project.title))];

  return [
    list(jobs.flatMap(job => job.bullets)),
    ...titles.map(title => {
      const same = projects.filter(project => project.title === title);
      const stack = same.find(project => project.stack)?.stack;

      return `Project: ${title}${stack ? ` (${stack})` : ''}\n${list(same.flatMap(({ bullets }) => bullets))}`;
    }),
  ].join('\n');
};

const jobs = JOBS.map(job => [
  `## ${text[job.companyLineKey]}, ${text[job.roleKey]}, ${text[job.periodKey]} (${text[job.durationKey]})`,
  `Stack: ${job.stack.join(', ')}`,
  list([
    ...job.bulletKeys.map(key => text[key]),
    ...job.metrics.map(({ valueKey, labelKey }) => `${text[valueKey]} ${text[labelKey]}`),
  ]),
  inCvs(job.company),
].join('\n'));

const projects = PROJECT_LIST.map(one => [
  `${one.name} (${one.year}, ${one.category}): ${text[one.description]}`,
  `Stack: ${one.stack.join(', ')}.`,
  ...(one.demolink ? ['Has a live demo.'] : []),
  ...(one.appStore ? ['On the App Store.'] : []),
  ...(one.codelink ? ['The code is open on GitHub.'] : []),
].join(' '));

const certificate = (one: Certificate) => (one.kind === 'score'
  ? `${one.issuer} ${text[one.titleKey]}: ${one.level}, ${one.score} of ${one.max} `
    + `(${one.parts.map(part => `${text[part.labelKey]} ${part.value}`).join(', ')}). ${text[one.awardedKey]}`
  : `${one.issuer} ${one.name}, ${text[one.titleKey]} (${text[one.platformKey]}): `
    + `${one.topicKeys.map(key => text[key]).join(', ')}. ${text[one.awardedKey]}`);

/**
 * Proper names in Ukrainian, so that they are not translated anew in every answer; without
 * abbreviations, because a voice reads them.
 */
const names = EDUCATION.flatMap(one => [one.institutionKey, one.programmeKey])
  .map(key => `${text[key]} = ${ukrainian[key].replace(' ім. ', ' імені ')}`);

export const FACT_SHEET = [
  '# Who he is',
  'Oleksandr Bryksin (Олександр Бриксін), React Native and frontend developer.',
  `In his own words: ${text.about_paragraph}`,
  list([
    ...FACTS.map(({ labelKey, value, unitKey }) => `${text[labelKey]}: ${value} (${text[unitKey]})`),
    `Location and format: ${cvs[0].location}`,
    `Availability: ${text.contact_form_status}. ${text.contact_lead}`,
    ...cvs[0].languages.map(({ name, level, note }) => `${name}: ${level}${note ? `, ${note}` : ''}`),
  ]),
  '# From his CVs',
  list(cvs.map(cv => `${cv.title}: ${cv.summary}`)),
  '# Commercial work, all client projects under NDA',
  ...jobs,
  '# His own and study projects, shown on this site',
  list(projects),
  '# Skills he lists',
  list([
    ...SKILLS.map(({ titleKey, items }) => `${text[titleKey]}: ${items.join(', ')}`),
    ...cvs.flatMap(cv => cv.skills).map(({ group, items }) => `${group}: ${items.join(', ')}`),
  ]),
  '# Education',
  list(EDUCATION.map(({ institutionKey, programmeKey, periodKey }) =>
    `${text[institutionKey]}: ${text[programmeKey]}, ${text[periodKey]}`)),
  '# Certificates',
  list(CERTIFICATES.map(certificate)),
  '# Contacts',
  list([
    `Email: ${EMAIL}`,
    `Phone: ${PHONE.display}`,
    ...SOCIALS.map(({ label, handle }) => `${label}: ${handle}`),
    'Both CVs, for React Native and for Frontend, can be opened and downloaded as PDF on this site.',
  ]),
  '# This site',
  list([
    'It is his portfolio. This assistant is one of its features: Claude, an AI model by Anthropic, writes the '
    + 'answers and an AI voice reads them.',
    'In the contact section of the home page a visitor can describe an object, and Claude builds it as a 3D model.',
  ]),
  '# Names in Ukrainian',
  list(names),
].join('\n\n');
