import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../data/content';
import { SECTIONS, STACK_HIGHLIGHTS } from '../../data/sections';
import { renderWithI18n as render } from '../../test/renderWithI18n';
import Profile from '.';

const cards = () => screen.getAllByTestId('section-card');
const card = (id: string) => cards().find(c => c.id === id)!;

describe('Profile cards', () => {
  it('shows a card for every section, each with one link: to the page of that section', () => {
    render(<Profile />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('02Profile');
    expect(cards().map(c => within(c).getByRole('link').getAttribute('href'))).toEqual([
      '/about', '/core-stack', '/experience', '/education', '/certifications', '/cv/react-native',
    ]);
    expect(cards().map(c => within(c).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'About', 'Core stack', 'Experience', 'Education', 'Certifications', 'CV',
    ]);
  });

  it('draws the arrow of every card instead of typing it, so that it sits in the middle of its disc', () => {
    render(<Profile />);
    cards().forEach((c) => {
      expect(c.querySelector('.section-arrow svg')).toBeInTheDocument();
      expect(c).not.toHaveTextContent('→');
    });
  });

  it('keeps the ids of the sections that used to be on the home page, for old links', () => {
    render(<Profile />);
    expect(cards().map(c => c.id)).toEqual(SECTIONS.map(s => s.id));
  });

  it('links to the Ukrainian pages under /uk', () => {
    render(<Profile />, 'uk');
    expect(within(card('experience')).getByRole('link', { name: 'Досвід' })).toHaveAttribute('href', '/uk/experience');
    expect(within(card('cv')).getByRole('link')).toHaveAttribute('href', '/uk/cv/react-native');
  });

  it('names the main skills and counts the rest', () => {
    render(<Profile />);
    const stack = within(card('core-stack'));
    const rest = SKILLS.flatMap(g => g.items).length - STACK_HIGHLIGHTS.length;

    expect(stack.getAllByTestId('stack-highlight').map(s => s.textContent)).toEqual(STACK_HIGHLIGHTS);
    expect(stack.getByText(`+${rest} more`)).toBeInTheDocument();
  });

  it('gives the main facts without opening a page', () => {
    render(<Profile />);
    const experience = within(card('experience'));

    expect(experience.getByText('Pecode')).toBeInTheDocument();
    expect(experience.getByText('Oct 2025 — Oct 2026')).toBeInTheDocument();
    expect(experience.getByText('9 projects · 7 mobile, 2 web')).toBeInTheDocument();
    expect(experience.getByText('HYS Enterprise')).toBeInTheDocument();
    expect(within(card('education')).getByText('Mate Academy')).toBeInTheDocument();
    expect(within(card('certifications')).getByText('C2')).toBeInTheDocument();
    expect(within(card('certifications')).getByText('AI Fundamentals')).toBeInTheDocument();
  });
});
