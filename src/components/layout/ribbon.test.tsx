import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Ribbon, { RIBBON_FRAGMENT, RIBBONS } from './Ribbon';

describe('Ribbon', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fills its section behind the content as a decorative canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<Ribbon shape="hero" />);
    const canvas = screen.getByTestId('ribbon-hero');

    expect(canvas.tagName).toBe('CANVAS');
    expect(canvas).toHaveAttribute('aria-hidden');
    expect(canvas).toHaveClass('absolute', 'inset-0', '-z-10', 'pointer-events-none');
    expect(canvas).not.toHaveClass('fixed');
  });

  it('does not throw without WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(() => render(<Ribbon shape="about" />)).not.toThrow();
  });

  it('has a full-width ribbon in the hero and different kin of it in every other section', () => {
    expect(Object.keys(RIBBONS)).toEqual(
      ['hero', 'about', 'experience', 'projects', 'certifications', 'contact'],
    );
    const shapes = Object.values(RIBBONS).map(s => JSON.stringify(s));

    expect(new Set(shapes).size).toBe(shapes.length);
    expect(RIBBONS.hero.X1 - RIBBONS.hero.X0).toBe(1);
    expect(RIBBONS.hero.TH).toBeGreaterThan(RIBBONS.about.TH);
  });

  it('draws one rose pair on a transparent canvas, so the theme colour shows through', () => {
    expect(RIBBON_FRAGMENT).toContain('C1=vec3(.851,.541,.604)');
    expect(RIBBON_FRAGMENT).toContain('C2=vec3(.612,.239,.341)');
    expect(RIBBON_FRAGMENT).toContain('gl_FragColor=vec4(c*a,a)');
  });
});
