import { screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import Hero from './Hero';
import { I18nProvider } from '../../lib/i18n-client';
import type { Lang } from '../../lib/locale';
import { renderWithI18n } from '../../test/renderWithI18n';
import { EN, UA } from '../../translations';

// The primary button's Wine layer has its own tests; here its renderer would only log jsdom's missing WebGL.
vi.mock('../ui/wineButtons/loop', () => ({ wineButtons: { register: () => () => {} } }));
// The same for the picture around the assistant's button.
vi.mock('../Assistant/useShader', () => ({ useShader: () => null }));

const renderHero = (lang: Lang = 'en') => renderWithI18n(<Hero />, lang);

describe('Hero', () => {
  it('renders the name as the h1', () => {
    renderHero();
    const h1 = screen.getByRole('heading', { level: 1 });

    expect(h1.textContent?.replace(/\s+/g, ' ').trim()).toBe('Oleksandr Bryksin');
  });

  it('renders the eyebrow', () => {
    renderHero();
    expect(screen.getByText('React Native & Frontend Developer — Kyiv, UA')).toBeInTheDocument();
  });

  it('links View experience to the experience page', () => {
    renderHero();
    expect(screen.getByRole('link', { name: /View experience/ })).toHaveAttribute('href', '/experience');
  });

  it('links View CV to the React Native CV route', () => {
    renderHero();
    expect(screen.getByRole('link', { name: 'View CV' })).toHaveAttribute('href', '/cv/react-native');
  });

  it('links View CV to the Ukrainian CV route in UA', () => {
    renderHero('uk');
    expect(screen.getByRole('link', { name: 'Переглянути CV' })).toHaveAttribute('href', '/uk/cv/react-native');
  });

  it('keeps the live wine for the sections below it', () => {
    renderHero();
    expect(screen.getByRole('region', { name: EN.va_title })).toBeInTheDocument();
    expect(screen.queryByTestId('wine-surface')).toBeNull();
  });

  it('gives View experience the wine-flow fill and View CV clear glass', () => {
    renderHero();
    expect(screen.getByRole('link', { name: /View experience/ })).toHaveClass('bg-wine-flow');
    const cv = screen.getByRole('link', { name: 'View CV' });

    expect(cv).not.toHaveClass('bg-wine-flow');
    expect(cv).toHaveClass('glass-pill', 'rounded-full');
    expect(cv.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(cv.querySelector('canvas')).toBeNull();
  });

  it('summarises the facts in a table (EN)', () => {
    renderHero();
    const rows = within(screen.getByTestId('hero-facts')).getAllByRole('row');

    expect(rows.map(row => row.textContent)).toEqual([
      'Experience2.5+years',
      'Apps released4+2 updated · iOS & Android',
      'Commercial projects128 mobile · 4 web',
      'EnglishC1Advanced · EF SET C2',
    ]);
    expect(within(rows[0]).getByRole('rowheader')).toHaveTextContent('Experience');
  });

  it('summarises the facts in a table (UA)', () => {
    renderHero('uk');
    const rows = within(screen.getByTestId('hero-facts')).getAllByRole('row');

    expect(rows.map(row => row.textContent)).toEqual([
      'Досвід2.5+років',
      'Випущено застосунків4+2 оновлено · iOS і Android',
      'Комерційні проєкти128 мобільних · 4 веб',
      'АнглійськаC1Просунутий · EF SET C2',
    ]);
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

    return { doc };
  };

  it.each(['en', 'uk'] as const)('has no canvas of the assistant (%s)', lang => {
    const { doc } = staticHtml(lang);
    const dict = lang === 'uk' ? UA : EN;

    // The picture mounts on the client only; the one <canvas> is the primary button's Wine layer.
    const canvases = [...doc.querySelectorAll('canvas')];

    expect(canvases).toHaveLength(1);
    expect(canvases[0].closest('a')?.textContent).toContain(dict.btn_view_experience);
  });
});
