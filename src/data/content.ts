export type Fact = { labelKey: string; value: string; unitKey: string };
export type SkillGroup = { titleKey: string; items: string[] };
export type JobMetric = { valueKey: string; labelKey: string };
/** A job on the Experience page and card (the web CV keeps its own data, mirroring the PDF). */
export type Job = {
  id: 'pecode' | 'hys';
  company: string;
  /** Company line under the role, e.g. "Pecode · Remote (Kyiv)". */
  companyLineKey: string;
  roleKey: string;
  periodKey: string;
  durationKey: string;
  metrics: JobMetric[];
  bulletKeys: string[];
  stack: string[];
};
export type Education = {
  id: 'nuft' | 'kpi' | 'mate';
  kind: 'university' | 'course';
  institutionKey: string;
  programmeKey: string;
  periodKey: string;
};
type CertificateBase = {
  issuer: string;
  /** Kind of certificate shown after the issuer, e.g. "English Certificate". */
  titleKey: string;
  awardedKey: string;
  url: string;
};
/** A scored test: big level, score out of max and one bar per part (EF SET). */
export type ScoreCertificate = CertificateBase & {
  kind: 'score';
  id: 'efset';
  level: 'C2';
  levelNameKey: string;
  score: number;
  max: number;
  parts: { labelKey: string; value: number }[];
};
/** A completed course: its name, where it was taken and the topics it covered. */
export type CourseCertificate = CertificateBase & {
  kind: 'course';
  id: 'google-ai-fundamentals';
  name: string;
  platformKey: string;
  topicKeys: string[];
};
export type Certificate = ScoreCertificate | CourseCertificate;

/** Commercial projects: 9 at Pecode (7 mobile, 2 web) + 3 at HYS (mobile app, admin and B2B web) = 8 mobile, 4 web. */
export const PROJECT_COUNT = '12';

export const FACTS: Fact[] = [
  { labelKey: 'fact_experience_label', value: '2.5+', unitKey: 'fact_experience_unit' },
  { labelKey: 'fact_apps_label', value: '4', unitKey: 'fact_apps_unit' },
  { labelKey: 'fact_projects_label', value: PROJECT_COUNT, unitKey: 'fact_projects_unit' },
  { labelKey: 'fact_english_label', value: 'C1', unitKey: 'fact_english_unit' },
];

/** The Core stack page's skills: everything on either CV plus his own apps and agents, grouped for the portfolio (the CVs keep their own lists; the home card names STACK_HIGHLIGHTS). */
export const SKILLS: SkillGroup[] = [
  {
    titleKey: 'skills_web',
    items: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Vue', 'HTML5', 'CSS3', 'Tailwind CSS', 'SCSS', 'shadcn/ui'],
  },
  {
    titleKey: 'skills_mobile',
    items: [
      'React Native', 'React Native CLI', 'Expo', 'Expo Router', 'React Navigation', 'Reanimated', 'NativeWind',
      'BLE', 'NFC', 'Mesh', 'Mapbox', 'Offline maps', 'Background geo & audio', 'Push notifications',
      'Deep linking', 'AsyncStorage',
    ],
  },
  {
    titleKey: 'skills_ai',
    items: [
      'Claude Code & Codex', 'AI agent orchestration', 'Claude Agent SDK', 'Prompt engineering',
      'LLM evals (Promptfoo)', 'Human-in-the-loop', 'OpenAI API',
    ],
  },
  {
    titleKey: 'skills_data',
    items: [
      'Redux Toolkit', 'Zustand', 'Pinia', 'TanStack Query', 'React Hook Form', 'VeeValidate', 'Supabase',
      'Firebase', 'RevenueCat', 'Strapi', 'REST',
    ],
  },
  {
    titleKey: 'skills_quality',
    items: ['Responsive design', 'Accessibility', 'Technical SEO', 'Lighthouse', 'Image optimization', 'i18n / RTL'],
  },
  {
    titleKey: 'skills_testing',
    items: ['Jest', 'React Testing Library', 'Playwright', 'Integration testing', 'E2E (Maestro)'],
  },
  {
    titleKey: 'skills_ship',
    items: [
      'EAS', 'OTA updates', 'GitHub Actions', 'Codemagic', 'Bitrise', 'Dev/Prod release channels', 'Rollback',
      'App Store Connect', 'TestFlight', 'Play Console', 'Xcode', 'Android Studio', 'Vercel', 'Git', 'PostHog',
      'Three.js',
    ],
  },
  {
    titleKey: 'skills_cloud',
    items: ['Google Cloud', 'Tailscale', 'Passkeys (WebAuthn)', 'YouTube / Meta APIs'],
  },
  {
    titleKey: 'skills_product',
    items: ['Product discovery', 'Market research', 'Monetization', 'Onboarding & UX', 'App Store listing'],
  },
];

const metrics = (job: Job['id']) =>
  [1, 2, 3].map(n => ({ valueKey: `job_${job}_m${n}_value`, labelKey: `job_${job}_m${n}_label` }));

export const JOBS: Job[] = [
  {
    id: 'pecode',
    company: 'Pecode',
    companyLineKey: 'job_pecode_company_line',
    roleKey: 'job_pecode_role',
    periodKey: 'job_pecode_period',
    durationKey: 'job_pecode_duration',
    metrics: metrics('pecode'),
    bulletKeys: [1, 2, 3, 4, 5].map(n => `job_pecode_b${n}`),
    stack: ['React Native', 'Expo', 'TypeScript', 'BLE', 'NFC', 'Mapbox', 'Next.js', 'Supabase', 'RevenueCat', 'EAS'],
  },
  {
    id: 'hys',
    company: 'HYS Enterprise',
    companyLineKey: 'job_hys_company_line',
    roleKey: 'job_hys_role',
    periodKey: 'job_hys_period',
    durationKey: 'job_hys_duration',
    metrics: metrics('hys'),
    bulletKeys: [1, 2, 3, 4, 5].map(n => `job_hys_b${n}`),
    stack: ['React Native', 'Next.js', 'TanStack Query', 'Vue', 'Pinia', 'PostHog'],
  },
];

export const EDUCATION: Education[] = [
  {
    id: 'nuft',
    kind: 'university',
    institutionKey: 'edu_nuft_institution',
    programmeKey: 'edu_nuft_programme',
    periodKey: 'edu_nuft_period',
  },
  {
    id: 'kpi',
    kind: 'university',
    institutionKey: 'edu_kpi_institution',
    programmeKey: 'edu_kpi_programme',
    periodKey: 'edu_kpi_period',
  },
  {
    id: 'mate',
    kind: 'course',
    institutionKey: 'edu_mate_institution',
    programmeKey: 'edu_mate_programme',
    periodKey: 'edu_mate_period',
  },
];

export const CERTIFICATES: Certificate[] = [
  {
    kind: 'score',
    id: 'efset',
    issuer: 'EF SET',
    titleKey: 'cert_title',
    level: 'C2',
    levelNameKey: 'cert_level_name',
    score: 74,
    max: 100,
    parts: [
      { labelKey: 'cert_reading', value: 72 },
      { labelKey: 'cert_listening', value: 76 },
    ],
    awardedKey: 'cert_awarded',
    url: 'https://cert.efset.org/en/oWhPgz',
  },
  {
    kind: 'course',
    id: 'google-ai-fundamentals',
    issuer: 'Google',
    titleKey: 'cert_google_title',
    name: 'AI Fundamentals',
    platformKey: 'cert_google_platform',
    topicKeys: ['cert_google_topic_genai', 'cert_google_topic_prompting', 'cert_google_topic_responsible', 'cert_google_topic_workflow'],
    awardedKey: 'cert_google_awarded',
    url: 'https://www.coursera.org/account/accomplishments/verify/WIX9E7RFSLCC',
  },
];

export const EMAIL = 'oleksandrbryksin@gmail.com';

/** Published at the owner's request; WhatsApp is registered on the same number. */
export const PHONE = {
  display: '+380 63 538 3049',
  e164: '+380635383049',
  href: 'tel:+380635383049',
} as const;

export type Social = {
  id: 'telegram' | 'whatsapp' | 'linkedin' | 'github' | 'github-alt';
  label: string;
  handle: string;
  /** Profile URL, opened in a new tab (WhatsApp's opens a chat on PHONE). */
  href: string;
};

export const SOCIALS: Social[] = [
  { id: 'telegram', label: 'Telegram', handle: '@oleksandrbryksin', href: 'https://t.me/oleksandrbryksin' },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: '@oleksandrbryksin',
    href: `https://wa.me/${PHONE.e164.slice(1)}`,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'oleksandr-bryksin',
    href: 'https://www.linkedin.com/in/oleksandr-bryksin-898687253/',
  },
  { id: 'github', label: 'GitHub', handle: 'edgergard', href: 'https://github.com/edgergard' },
  {
    id: 'github-alt',
    label: 'GitHub',
    handle: 'edgelordxd',
    href: 'https://github.com/edgelordxd?tab=repositories',
  },
];

export const TELEGRAM_URL = 'https://t.me/oleksandrbryksin';
