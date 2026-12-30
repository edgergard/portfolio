import { screen, within } from '@testing-library/react';
import type { FC } from 'react';
import { describe, expect, it } from 'vitest';
import AboutPage from '@/app/[lang]/about/page';
import CertificationsPage from '@/app/[lang]/certifications/page';
import CoreStackPage from '@/app/[lang]/core-stack/page';
import EducationPage from '@/app/[lang]/education/page';
import ExperiencePage from '@/app/[lang]/experience/page';
import { renderWithI18n as render } from '../../test/renderWithI18n';

const PAGES: [name: string, Page: FC, content: string, next: string, nextHref: string][] = [
  ['About', AboutPage, 'fact', 'Core stack', '/core-stack'],
  ['Core stack', CoreStackPage, 'skill-pill', 'Experience', '/experience'],
  ['Experience', ExperiencePage, 'xp-card', 'Education', '/education'],
  ['Education', EducationPage, 'edu-card', 'Certifications', '/certifications'],
  ['Certifications', CertificationsPage, 'cert-card', 'CV', '/cv/react-native'],
];

describe('section pages', () => {
  it.each(PAGES)('%s: one title, the way back, its content and the next section', (name, Page, content, next, nextHref) => {
    render(<Page />);
    expect(screen.getAllByRole('heading', { level: 1 }).map(h => h.textContent)).toEqual([name]);

    const crumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));

    expect(crumbs.getAllByRole('link').map(l => [l.textContent, l.getAttribute('href')]))
      .toEqual([['Home', '/'], ['Profile', '/#profile']]);
    expect(crumbs.getByText(name)).toHaveAttribute('aria-current', 'page');

    expect(screen.getAllByTestId(content).length).toBeGreaterThan(1);

    const nextLink = within(screen.getByRole('navigation', { name: 'Next section' })).getByRole('link');

    expect(nextLink).toHaveAttribute('href', nextHref);
    expect(nextLink).toHaveTextContent(next);
  });

  it.each(PAGES)('%s: headings go down one level at a time', (_, Page) => {
    render(<Page />);
    const levels = screen.getAllByRole('heading').map(h => Number(h.tagName[1]));

    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  });

  it('puts the Core stack on the wine and the other contents on the page below it', () => {
    const { unmount } = render(<CoreStackPage />);

    expect(within(screen.getByTestId('section-head')).getAllByTestId('skill-pill').length).toBeGreaterThan(1);
    unmount();
    render(<ExperiencePage />);
    expect(within(screen.getByTestId('section-head')).queryByTestId('xp-card')).not.toBeInTheDocument();
  });

  it('leads back to the Ukrainian home page in Ukrainian', () => {
    render(<AboutPage />, 'uk');
    expect(screen.getByRole('link', { name: 'Профіль' })).toHaveAttribute('href', '/uk#profile');
    expect(screen.getByRole('heading', { level: 1, name: 'Про мене' })).toBeInTheDocument();
  });
});
