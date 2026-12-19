import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Hero from './Hero';
import { I18nProvider } from '../../lib/i18n-client';
import type { Lang } from '../../lib/locale';
import { renderWithI18n } from '../../test/renderWithI18n';
import { EN, UA } from '../../translations';

const stubReducedMotion = (reduce: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: reduce && query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );

const renderHero = (lang: Lang = 'en') => renderWithI18n(<Hero />, lang);

describe('Hero', () => {
  beforeEach(() => {
    stubReducedMotion(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the name as the h1', () => {
    renderHero();
    const h1 = screen.getByRole('heading', { level: 1 });

    expect(h1.textContent?.replace(/\s+/g, ' ').trim()).toBe('Oleksandr Bryksin');
  });

  it('renders the eyebrow', () => {
    renderHero();
    expect(screen.getByText('React Native & Frontend Developer — Kyiv, UA')).toBeInTheDocument();
  });

  it('links View experience to the experience section', () => {
    renderHero();
    const link = screen.getByRole('link', { name: /View experience/ });

    expect(link.getAttribute('href')).toMatch(/#experience$/);
  });

  it('links View CV to the React Native CV route', () => {
    renderHero();
    expect(screen.getByRole('link', { name: 'View CV' })).toHaveAttribute('href', '/cv/react-native');
  });

  it('links View CV to the Ukrainian CV route in UA', () => {
    renderHero('uk');
    expect(screen.getByRole('link', { name: 'Переглянути CV' })).toHaveAttribute('href', '/uk/cv/react-native');
  });

  it('makes View experience the solid ink pill and View CV a glass pill', () => {
    renderHero();
    expect(screen.getByRole('link', { name: /View experience/ })).toHaveClass('btn-solid');
    const cv = screen.getByRole('link', { name: 'View CV' });

    expect(cv).not.toHaveClass('btn-solid');
    expect(cv).toHaveClass('glass', 'rounded-full');
    expect(cv.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the years of experience inside the glass lens', () => {
    renderHero();
    const lens = screen.getByTestId('hero-lens');

    expect(lens.querySelector('.lens-orb')).not.toBeNull();
    expect(within(lens).getByText('2.5+')).toBeInTheDocument();
    expect(within(lens).getByText('Commercial experience')).toBeInTheDocument();
  });

  it('refracts through the SVG filter in Chromium only', () => {
    renderHero();
    expect(document.getElementById('lens-refract')?.querySelector('feDisplacementMap')).not.toBeNull();
    // jsdom is not Chromium: the lens stays frosted.
    expect(screen.getByTestId('hero-lens').querySelector('.lens')).not.toHaveAttribute('data-refract');
  });

  it('tilts the lens block in 3D after the pointer, orb behind and glass in front', async () => {
    renderHero();
    const stage = screen.getByTestId('hero-lens');
    const scene = screen.getByTestId('hero-lens-scene');

    expect(stage).toHaveClass('lens-stage');
    expect(stage.querySelector('.lens-orb')?.className).toContain('translateZ(-40px)');
    expect(stage.querySelector('.lens')?.className).toContain('translateZ(60px)');
    expect(stage.querySelector('.lens .lens-shine')).not.toBeNull();
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(
      { left: 0, top: 0, width: 400, height: 400 } as DOMRect,
    );
    // jsdom's PointerEvent drops clientX, so send a MouseEvent named pointermove.
    fireEvent(stage, new MouseEvent('pointermove', { bubbles: true, clientX: 400, clientY: 0 }));
    await waitFor(() => expect(scene.style.transform).toMatch(/rotateY\(\d/));
  });

  it('sways the lens block slowly on its own, with no pointer', async () => {
    renderHero();
    await waitFor(() => expect(screen.getByTestId('hero-lens-scene').style.transform).toMatch(/rotateY/));
  });

  it('keeps the lens still under reduced motion', async () => {
    stubReducedMotion(true);
    renderHero();
    const stage = screen.getByTestId('hero-lens');

    // jsdom's PointerEvent drops clientX, so send a MouseEvent named pointermove.
    fireEvent(stage, new MouseEvent('pointermove', { bubbles: true, clientX: 400, clientY: 0 }));
    await new Promise(r => setTimeout(r, 50));
    expect(screen.getByTestId('hero-lens-scene').style.transform).toBe('');
  });

  it('summarises the other facts under the buttons (EN)', () => {
    renderHero();
    const facts = within(screen.getByTestId('hero-facts'));

    expect(facts.getAllByRole('term').map(el => el.textContent)).toEqual(['Apps released', 'Commercial projects', 'English']);
    expect(facts.getAllByRole('definition').map(el => el.textContent)).toEqual(['3', '12', 'C1']);
  });

  it('summarises the other facts under the buttons (UA)', () => {
    renderHero('uk');
    const facts = within(screen.getByTestId('hero-facts'));

    expect(facts.getAllByRole('term').map(el => el.textContent)).toEqual(['Випущено застосунків', 'Комерційні проєкти', 'Англійська']);
    expect(screen.getByText('Відкритий до роботи')).toBeInTheDocument();
  });

  it('has no bottom strip: no metric pills and no scroll hint', () => {
    renderHero();
    expect(screen.queryByText(/yrs commercial/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Scroll/)).not.toBeInTheDocument();
    expect(screen.getAllByText('Open to work')).toHaveLength(1);
  });

  it('shows a green Open to work dot', () => {
    renderHero();
    expect(screen.getAllByTestId('open-dot')[0]).toHaveClass('bg-[#22C55E]');
  });

  it('does not mention Three.js in the lede', () => {
    renderHero();
    expect(screen.getByText(/I build precise mobile apps/).textContent).toBe(
      'I build precise mobile apps with React Native & Expo and fast web products with React and Next.js.',
    );
  });
});

describe('Hero static HTML', () => {
  const staticHtml = (lang: 'en' | 'uk') => {
    const html = renderToString(
      <I18nProvider lang={lang} dict={lang === 'uk' ? UA : EN}>
        <Hero />
      </I18nProvider>,
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');

    return { html, doc };
  };

  it.each(['en', 'uk'] as const)('renders the frosted lens with no canvas (%s)', lang => {
    const { doc } = staticHtml(lang);

    expect(doc.querySelector('[data-testid="hero-lens"] .lens')).not.toBeNull();
    expect(doc.querySelector('.lens[data-refract]')).toBeNull();
    // The only canvas is the background ribbon; the lens itself is plain HTML and CSS.
    expect([...doc.querySelectorAll('canvas')].map(c => c.dataset.testid)).toEqual(['ribbon-hero']);
  });
});
