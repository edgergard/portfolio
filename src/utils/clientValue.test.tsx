import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { usePrefersReducedMotion } from './reducedMotion';
import { useCurrentTheme } from '../theme';

const ThemeProbe = () => <span data-testid="theme">{useCurrentTheme()}</span>;
const MotionProbe = () => <span>{String(usePrefersReducedMotion())}</span>;

describe('server-safe first render', () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('renders the light theme on the server even for a visitor who saved dark', () => {
    localStorage.setItem('theme', 'dark');
    document.documentElement.dataset.theme = 'dark';

    expect(renderToString(<ThemeProbe />)).toContain('light');
  });

  it('shows the saved dark theme on the client', () => {
    localStorage.setItem('theme', 'dark');
    document.documentElement.dataset.theme = 'dark';
    render(<ThemeProbe />);

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });

  it('renders reduced-motion on the server without touching matchMedia', () => {
    const original = window.matchMedia;

    // @ts-expect-error simulate a server without matchMedia
    delete window.matchMedia;

    try {
      expect(renderToString(<MotionProbe />)).toContain('false');
    } finally {
      window.matchMedia = original;
    }
  });
});
