import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Badge from './Badge';

describe('Badge', () => {
  it('renders its text on the server as a glass pill', () => {
    const html = renderToString(<Badge as="li">React Native</Badge>);

    expect(html).toMatch(/^<li class="glass-soft rounded-full[^"]*">/);
    expect(html).toContain('React Native');
    expect(html).not.toContain('<canvas');
  });

  it('renders a span by default', () => {
    render(<Badge data-testid="badge">TypeScript</Badge>);
    const badge = screen.getByTestId('badge');

    expect(badge.tagName).toBe('SPAN');
    expect(badge).toHaveTextContent(/^TypeScript$/);
  });
});
