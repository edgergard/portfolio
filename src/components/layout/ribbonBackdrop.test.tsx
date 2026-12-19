import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RibbonBackdrop, { RIBBON_FRAGMENT } from './RibbonBackdrop';

describe('RibbonBackdrop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is a fixed, decorative canvas behind the page', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<RibbonBackdrop />);
    const canvas = screen.getByTestId('ribbon-backdrop');

    expect(canvas.tagName).toBe('CANVAS');
    expect(canvas).toHaveAttribute('aria-hidden');
    expect(canvas).toHaveClass('fixed', 'inset-0', '-z-10', 'pointer-events-none');
  });

  it('renders nothing more and does not throw without WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(() => render(<RibbonBackdrop />)).not.toThrow();
  });

  it('draws one rose pair on a transparent canvas, so the theme colour shows through', () => {
    expect(RIBBON_FRAGMENT).toContain('C1=vec3(.851,.541,.604)');
    expect(RIBBON_FRAGMENT).toContain('C2=vec3(.612,.239,.341)');
    expect(RIBBON_FRAGMENT).toContain('gl_FragColor=vec4(c*a,a)');
  });
});
