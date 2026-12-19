import { T } from '@/lib/i18n-client';
import Button from '../ui/Button';
import { PROJECT_COUNT } from '../../data/content';
import Ribbon from '@/components/layout/Ribbon';
import HeroLens from './HeroLens';

/** Green "available" dot with a soft ring. */
export const OpenDot = () => (
  <i
    aria-hidden
    data-testid="open-dot"
    className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#22C55E] shadow-[0_0_0_4px_rgba(34,197,94,.22)]"
  />
);

const OpenToWork = () => (
  <span className="glass-soft inline-flex w-max items-center gap-2.5 rounded-full px-3.5 py-2 text-[14px] leading-none text-ink-2">
    <OpenDot />
    <T k="hero_open" />
  </span>
);

/** Hero facts beside the lens: [label key, figure]. The About section has the full facts. */
const FACTS = [
  ['fact_apps_label', '3'],
  ['fact_projects_label', PROJECT_COUNT],
  ['fact_english_label', 'C1'],
] as const;

/** A quiet row of three figures under the buttons. */
const Facts = () => (
  <dl data-testid="hero-facts" className="mt-9 flex flex-wrap gap-x-9 gap-y-5">
    {FACTS.map(([label, figure]) => (
      <div key={label} className="flex flex-col-reverse gap-1">
        <dt className="text-[13px] leading-tight text-muted"><T k={label} /></dt>
        <dd className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink">{figure}</dd>
      </div>
    ))}
  </dl>
);

/** Document glyph before the View CV label. */
const DocIcon = () => (
  <svg
    aria-hidden
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
  >
    <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <path d="M14 3v6h6" />
    <path d="M8 13h8M8 17h5" />
  </svg>
);

/**
 * The home page's first screen: text on the left, the liquid glass lens with the years of
 * experience on the right. Server Component: the text column is static HTML; the buttons,
 * the translated strings and the lens's refraction switch are client leaves.
 */
const Hero = () => (
  <section
    id="hero"
    className="relative isolate text-ink min-[900px]:flex min-[900px]:min-h-[max(640px,calc(100svh-96px))] min-[900px]:items-center"
  >
    <Ribbon shape="hero" />
    <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 items-center gap-12 px-6 pb-16 pt-12 min-[900px]:grid-cols-[1.15fr_1fr] min-[900px]:px-10 min-[900px]:py-12">
      <div>
        <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-3">
          <OpenToWork />
          <p className="font-mono text-[12px] uppercase tracking-[.06em] text-muted"><T k="hero_eyebrow" /></p>
        </div>

        <h1 className="mb-6 text-[clamp(56px,7vw,92px)] font-semibold leading-[.95] tracking-[-0.045em]">
          <span className="block">Oleksandr</span>{' '}
          <span className="block">Bryksin</span>
        </h1>

        <p className="mb-9 max-w-[560px] text-lg leading-[1.5] text-ink-2 min-[900px]:text-[20px]">
          <T k="hero_lede" />
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button to="/#experience" size="lg">
            <T k="btn_view_experience" />
            <span aria-hidden>→</span>
          </Button>
          <Button to="/cv/react-native" variant="edge" size="lg">
            <DocIcon />
            <T k="btn_view_cv" />
          </Button>
        </div>

        <Facts />
      </div>

      <HeroLens>
        <div>
          <div className="text-[clamp(56px,7vw,80px)] font-semibold leading-none tracking-[-0.04em]">2.5+</div>
          <div className="mt-2 text-[15px] text-ink-2"><T k="fact_experience_label" /></div>
          <div className="mt-3 font-mono text-[11px] uppercase tracking-[.08em] text-muted">React Native · Web</div>
        </div>
      </HeroLens>
    </div>
  </section>
);

export default Hero;
