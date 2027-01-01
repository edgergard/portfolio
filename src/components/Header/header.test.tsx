import { fireEvent, render, screen } from '@testing-library/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/lib/i18n-client';
import type { Lang } from '@/lib/locale';
import en from '@/translations/en.json';
import ua from '@/translations/ua.json';
import Header from '.';

/** Stops a followed link before jsdom tries (and fails) to load the page. */
const stopNavigation = (e: Event) => e.preventDefault();

const renderHeader = (lang: Lang, pathname: string, search = '') => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(search) as unknown as ReturnType<typeof useSearchParams>,
  );

  return render(
    <I18nProvider lang={lang} dict={lang === 'uk' ? ua : en}>
      <Header />
    </I18nProvider>,
  );
};

describe('Header links', () => {
  beforeEach(() => {
    window.addEventListener('click', stopNavigation);
    document.cookie = 'lang=; path=/; max-age=0';
  });

  afterEach(() => {
    window.removeEventListener('click', stopNavigation);
    window.location.hash = '';
    vi.restoreAllMocks();
  });

  it('points section links at the English home page and page links at their pages, without a prefix', () => {
    renderHeader('en', '/');
    expect(screen.getByRole('link', { name: en.nav_work })).toHaveAttribute('href', '/#projects');
    expect(screen.getByRole('link', { name: en.nav_contact })).toHaveAttribute('href', '/#contact');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Experience' })).toHaveAttribute('href', '/experience');
    expect(screen.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/cv');
    expect(screen.getByTestId('brand')).toHaveAttribute('href', '/#hero');
  });

  it('points section and page links at their Ukrainian addresses under /uk', () => {
    renderHeader('uk', '/uk');
    expect(screen.getByRole('link', { name: ua.nav_work })).toHaveAttribute('href', '/uk#projects');
    expect(screen.getByRole('link', { name: ua.nav_about })).toHaveAttribute('href', '/uk/about');
    expect(screen.getByRole('link', { name: ua.nav_cv })).toHaveAttribute('href', '/uk/cv');
    expect(screen.getByTestId('brand')).toHaveAttribute('href', '/uk#hero');
  });

  it.each([
    ['en', '/experience', 'Experience'],
    // English is prerendered under its internal /en path.
    ['en', '/en/about', 'About'],
    ['uk', '/uk/about', ua.nav_about],
    ['en', '/cv/frontend', 'CV'],
  ] as const)('marks the link of the open page (%s %s)', (lang, pathname, name) => {
    renderHeader(lang, pathname);
    expect(screen.getAllByRole('link', { current: 'page' }).map(l => l.textContent)).toEqual([name]);
  });

  it('goes back to the top of the page when its own link is pressed', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderHeader('uk', '/uk/experience');
    const link = screen.getByRole('link', { name: ua.nav_experience });

    fireEvent.click(link, { ctrlKey: true });
    fireEvent.click(screen.getByRole('link', { name: ua.nav_about }));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('marks no page link on the home page or on a page the menu does not list', () => {
    const { unmount } = renderHeader('en', '/');

    expect(screen.queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
    unmount();
    renderHeader('en', '/education');
    expect(screen.queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
  });

  it('switches to UA on the same page, keeping the query, and remembers the choice', () => {
    renderHeader('en', '/cv/frontend', 'view=pdf');
    const setCookie = vi.spyOn(document, 'cookie', 'set');
    const toUa = screen.getByRole('link', { name: 'UA' });

    expect(toUa).toHaveAttribute('href', '/uk/cv/frontend?view=pdf');
    fireEvent.click(toUa);
    expect(setCookie).toHaveBeenCalledWith('lang=uk; path=/; max-age=31536000; samesite=lax');
    // A plain link: the browser loads the new page in full (the root layout is per locale).
    expect(toUa).toHaveAttribute('href', '/uk/cv/frontend?view=pdf');
  });

  it('switches back to EN: /en link before hydration, prefix-less after the click', () => {
    renderHeader('uk', '/uk/cv/frontend', 'view=pdf');
    const toEn = screen.getByRole('link', { name: 'EN' });

    // Explicit /en URL: the proxy sets the cookie and redirects, so it works before hydration.
    expect(toEn).toHaveAttribute('href', '/en/cv/frontend?view=pdf');
    fireEvent.click(toEn);
    expect(document.cookie).toContain('lang=en');
    expect(toEn).toHaveAttribute('href', '/cv/frontend?view=pdf');
  });

  it('links to the public URLs while English is prerendered under its internal /en path', () => {
    renderHeader('en', '/en/cv/frontend');
    expect(screen.getByRole('link', { name: 'UA' })).toHaveAttribute('href', '/uk/cv/frontend');
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('href', '/en/cv/frontend');
  });

  it('drops a stale #hash so switching never jumps to that section', () => {
    window.location.hash = '#contact';
    renderHeader('en', '/');
    const toUa = screen.getByRole('link', { name: 'UA' });

    fireEvent.click(toUa);
    expect(toUa).toHaveAttribute('href', '/uk');
  });

  it('notes the reading position for the page the switch loads', () => {
    sessionStorage.clear();
    renderHeader('en', '/projects');
    fireEvent.click(screen.getByRole('link', { name: 'UA' }));
    expect(JSON.parse(sessionStorage.getItem('locale-switch-position')!)).toMatchObject({ path: '/uk/projects' });
  });

  it('marks the active language as pressed', () => {
    const { unmount } = renderHeader('en', '/');

    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'UA' })).toHaveAttribute('aria-pressed', 'false');
    unmount();

    renderHeader('uk', '/uk');
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: 'UA' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the menu toggle labels translated', () => {
    renderHeader('uk', '/uk');
    expect(screen.getByRole('button', { name: ua.nav_menu_open })).toBeInTheDocument();
  });
});
