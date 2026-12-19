import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/lib/i18n-client';
import type { Lang } from '@/lib/locale';
import en from '@/translations/en.json';
import ua from '@/translations/ua.json';
import Button, { buttonClass } from './Button';

/** Route links read the page language, as on the site. */
const InLang = ({ lang = 'en', children }: { lang?: Lang; children: ReactNode }) => (
  <I18nProvider lang={lang} dict={lang === 'uk' ? ua : en}>{children}</I18nProvider>
);

describe('Button', () => {
  it('renders a native button as the solid ink pill by default', () => {
    render(<Button type="submit">Send</Button>);
    const button = screen.getByRole('button', { name: 'Send' });

    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveClass('btn-solid', 'text-bg');
    expect(button.className).not.toMatch(/translate/);
  });

  it('has a compact small size', () => {
    render(<Button size="sm">Send</Button>);
    expect(screen.getByRole('button', { name: 'Send' })).toHaveClass('text-[15px]');
  });

  it('renders an anchor when given href', () => {
    render(<Button href="/cv.pdf" download>Download</Button>);
    const link = screen.getByRole('link', { name: 'Download' });

    expect(link).toHaveAttribute('href', '/cv.pdf');
    expect(link).toHaveAttribute('download');
    expect(link).toHaveClass('btn-solid');
  });

  it('renders a locale route link when given to', () => {
    render(
      <InLang>
        <Button to="/cv" variant="outline">View CV</Button>
      </InLang>,
    );
    const link = screen.getByRole('link', { name: 'View CV' });

    expect(link).toHaveAttribute('href', '/cv');
    expect(link).not.toHaveClass('btn-solid');
    expect(link.className).toMatch(/border/);
  });

  it('renders a hash link for in-page targets', () => {
    render(
      <InLang>
        <Button to="/#experience">Experience</Button>
      </InLang>,
    );
    expect(screen.getByRole('link', { name: 'Experience' })).toHaveAttribute('href', '/#experience');
  });

  it('prefixes route and in-page links with the locale in Ukrainian', () => {
    render(
      <InLang lang="uk">
        <Button to="/cv/react-native" variant="edge">CV</Button>
        <Button to="/#experience">Experience</Button>
      </InLang>,
    );
    expect(screen.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/uk/cv/react-native');
    expect(screen.getByRole('link', { name: 'Experience' })).toHaveAttribute('href', '/uk#experience');
  });

  it('smooth-scrolls to an in-page target that is already on the page', () => {
    const scrollIntoView = vi.fn();

    render(
      <InLang>
        <section id="experience" />
        <Button to="/#experience">Experience</Button>
      </InLang>,
    );
    document.getElementById('experience')!.scrollIntoView = scrollIntoView;
    screen.getByRole('link', { name: 'Experience' }).click();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
  });

  it('uses a readable label size and a visible focus ring', () => {
    expect(buttonClass()).toMatch(/text-\[16px\]/);
    expect(buttonClass({ size: 'lg' })).toMatch(/text-\[17px\]/);
    expect(buttonClass()).toMatch(/focus-visible:/);
  });

  it('draws no canvas: every variant is plain CSS', () => {
    render(
      <InLang>
        <Button href="/cv.pdf" download>Download</Button>
        <Button to="/#experience">Experience</Button>
        <Button to="/cv" variant="outline">View CV</Button>
      </InLang>,
    );
    expect(document.querySelector('canvas')).toBeNull();
    expect(screen.getByRole('link', { name: 'Download' })).toHaveTextContent(/^Download$/);
  });

  it('has an edge variant: a liquid glass pill that squishes when pressed', () => {
    render(
      <InLang>
        <Button to="/cv" variant="edge" size="lg">View CV</Button>
      </InLang>,
    );
    const link = screen.getByRole('link', { name: 'View CV' });

    expect(link).toHaveClass('glass', 'glass-press', 'rounded-full', 'text-ink');
    expect(link).toHaveClass('text-[17px]', 'focus-visible:outline');
    expect(link).not.toHaveClass('btn-solid');
  });
});
