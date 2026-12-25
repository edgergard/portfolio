import { describe, expect, it } from 'vitest';
import { PALETTE, toPalette } from './palette';

const ALL = [...PALETTE.NEUTRALS, ...PALETTE.BURGUNDY];

describe('toPalette', () => {
  it.each(ALL)('leaves %s alone', color => {
    expect(toPalette(color)).toBe(color);
    expect(toPalette(color.toUpperCase())).toBe(color);
  });

  it('turns reds and pinks burgundy', () => {
    for (const red of ['#ff0000', '#e2344f', '#ffc2d4', '#7a1328', '#ff5c86']) {
      expect(PALETTE.BURGUNDY, red).toContain(toPalette(red));
    }
  });

  it('turns every other colour into a grey of its brightness', () => {
    for (const other of ['#f4b942', '#7fd0f5', '#8a5a34', '#00ff00', '#2030a0', '#ffe27a']) {
      expect(PALETTE.NEUTRALS, other).toContain(toPalette(other));
    }

    expect(toPalette('#ffffcc')).toBe('#ffffff');
    expect(toPalette('#000033')).toBe('#0a0a0b');
  });
});
