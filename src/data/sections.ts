/** A page of its own behind a card in the home page's Profile section. */
export type SectionPageId = 'about' | 'core-stack' | 'experience' | 'education' | 'certifications';
export type SectionId = SectionPageId | 'cv';

export type ProfileSection = {
  id: SectionId;
  /** The page's path without a locale prefix. */
  path: string;
  titleKey: string;
};

/** The cards of the Profile section, in their order; each page leads on to the next one. */
export const SECTIONS: ProfileSection[] = [
  { id: 'about', path: '/about', titleKey: 'section_about' },
  { id: 'core-stack', path: '/core-stack', titleKey: 'about_skills_heading' },
  { id: 'experience', path: '/experience', titleKey: 'section_experience' },
  { id: 'education', path: '/education', titleKey: 'edu_heading' },
  { id: 'certifications', path: '/certifications', titleKey: 'section_certifications' },
  { id: 'cv', path: '/cv/react-native', titleKey: 'nav_cv' },
];

export const sectionById = (id: SectionId) => SECTIONS.find(s => s.id === id)!;

export const nextSection = (id: SectionId): ProfileSection | undefined =>
  SECTIONS[SECTIONS.findIndex(s => s.id === id) + 1];

/** Skills named on the Core stack card, each backed by a job or a CV; the page has all of them (SKILLS). */
export const STACK_HIGHLIGHTS = [
  'React Native', 'Expo', 'TypeScript', 'React', 'Next.js', 'Vue', 'Tailwind CSS', 'TanStack Query', 'Supabase',
  'Claude Code & Codex', 'AI agent orchestration', 'OpenAI API', 'EAS', 'GitHub Actions',
];
