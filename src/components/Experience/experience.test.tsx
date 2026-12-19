import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithI18n as render } from '../../test/renderWithI18n';
import Experience from './Experience';

const cards = () => screen.getAllByTestId('xp-card');

describe('Experience job cards', () => {
  it('shows only Pecode and HYS Enterprise (no Self-employed on the home page)', () => {
    render(<Experience />);

    expect(cards()).toHaveLength(2);
    expect(screen.queryByText(/Self-employed/)).not.toBeInTheDocument();
  });

  it('puts each card on liquid glass', () => {
    render(<Experience />);
    cards().forEach(card => expect(card).toHaveClass('glass', 'rounded-[28px]'));
  });

  it('renders the header: monogram, role, company line, period and duration', () => {
    render(<Experience />);
    const [pecode, hys] = cards();

    expect(within(pecode).getByTestId('xp-monogram')).toHaveTextContent('P');
    expect(within(pecode).getByRole('heading', { level: 3 })).toHaveTextContent('React Native / Frontend Developer');
    expect(within(pecode).getByText('Pecode · Remote (Kyiv)')).toBeInTheDocument();
    expect(within(pecode).getByText('Oct 2025 — Oct 2026')).toBeInTheDocument();
    expect(within(pecode).getByText('1 yr')).toBeInTheDocument();

    expect(within(hys).getByTestId('xp-monogram')).toHaveTextContent('H');
    expect(within(hys).getByText('HYS Enterprise · Remote (Kyiv)')).toBeInTheDocument();
    expect(within(hys).getByText('Apr 2024 — Oct 2025')).toBeInTheDocument();
    expect(within(hys).getByText('1.5 yrs')).toBeInTheDocument();
  });

  it('shows the owner-confirmed metrics, three per job', () => {
    render(<Experience />);
    const [pecode, hys] = cards();
    const metrics = (card: HTMLElement) =>
      within(card).getAllByTestId('xp-metric').map(m => m.textContent);

    expect(metrics(pecode)).toEqual([
      '9projects · 7 mobile, 2 web',
      '10+project estimates',
      '95–100Lighthouse, Next.js site',
    ]);
    expect(metrics(hys)).toEqual([
      '3products: mobile, admin, B2B',
      '−50%+loading states on pages, thanks to caching',
      'hours → minutestime to find a production issue (PostHog)',
    ]);
  });

  it('makes metric tiles and stack badges small pieces of glass, with no canvas', () => {
    render(<Experience />);
    const tiles = screen.getAllByTestId('xp-metric');
    const badges = screen.getAllByTestId('xp-badge');

    for (const el of [...tiles, ...badges]) {
      expect(el).toHaveClass('glass-soft');
      expect(el.querySelector('canvas')).toBeNull();
    }
  });

  it('lists the stack as badges', () => {
    render(<Experience />);
    const [pecode, hys] = cards();

    expect(within(pecode).getAllByTestId('xp-badge').map(b => b.textContent)).toContain('React Native');
    expect(within(hys).getAllByTestId('xp-badge').map(b => b.textContent)).toContain('PostHog');
  });

  it('puts the bullets in a native "What I did" disclosure, open on every job', () => {
    render(<Experience />);
    const [pecode, hys] = cards();
    const details = (card: HTMLElement) => card.querySelector('details')!;

    expect(details(pecode)).toHaveAttribute('open');
    expect(details(hys)).toHaveAttribute('open');
    expect(within(pecode).getByText('What I did').tagName).toBe('SUMMARY');
    expect(within(pecode).getAllByRole('listitem', { hidden: true })).toHaveLength(5);
  });

  it('uses the rewritten HYS bullets: caching, PostHog and migration with confirmed metrics', () => {
    render(<Experience />);
    const items = within(cards()[1]).getAllByRole('listitem', { hidden: true }).map(li => li.textContent);

    expect(items).toHaveLength(5);
    expect(items).toContain(
      'Built a Next.js admin portal for user data; TanStack Query caching cut loading states on pages by more than 50%.',
    );
    expect(items).toContain(
      'Added PostHog session logging: finding the cause of user-reported errors went from hours to a few minutes.',
    );
    expect(items).toContain('Migrated 70% of a site from Vue to React in 2 months, a month ahead of the estimate. Worked in cross-functional teams of up to 9 people and collaborated directly with international clients in English.');
  });

  it('renders in Ukrainian', () => {
    render(<Experience />, 'uk');
    const [pecode, hys] = cards();

    expect(within(pecode).getByText('Pecode · Віддалено (Київ)')).toBeInTheDocument();
    expect(within(pecode).getByText('1 рік')).toBeInTheDocument();
    expect(within(pecode).getByText('Що я робив')).toBeInTheDocument();
    expect(within(hys).getByText('1,5 року')).toBeInTheDocument();
    expect(within(hys).getByText('години → хвилини')).toBeInTheDocument();
    expect(within(hys).getByText(/логування сесій у PostHog/)).toBeInTheDocument();
  });
});
