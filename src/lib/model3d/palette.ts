/**
 * The colours a model may have: the portfolio's own black, greys, white and burgundy.
 * Claude is asked to use them, and every colour is still snapped to the nearest one, so a model
 * can't step out of the page's palette whatever the visitor asks for.
 */
const NEUTRALS = [
  '#0a0a0b', '#1e1e21', '#3a3a40', '#6b6b73', '#9a9aa2', '#c4c4ca', '#e4e4e7', '#ffffff',
] as const;
const BURGUNDY = ['#5e0d1d', '#8b1426', '#b8233f', '#d0213f'] as const;

export const PALETTE = { NEUTRALS, BURGUNDY };

/** Below this difference between channels (0-255) a colour reads as grey. */
const GREYISH = 36;

const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Perceived brightness, 0-255. */
const brightness = (hex: string) => {
  const [r, g, b] = channels(hex);

  return 0.299 * r + 0.587 * g + 0.114 * b;
};

/** Reds, crimsons and pinks: red leads and the other two stay close to each other. */
const isRed = (hex: string) => {
  const [r, g, b] = channels(hex);
  const spread = r - Math.min(g, b);

  return r > Math.max(g, b) && spread > GREYISH && Math.abs(g - b) < spread * 0.32;
};

/** The palette's nearest colour to a "#rrggbb": burgundy for reds, a neutral for all others. */
export const toPalette = (color: string): string => {
  const hex = color.toLowerCase();
  const family: readonly string[] = isRed(hex) ? BURGUNDY : NEUTRALS;
  const target = brightness(hex);

  return family.reduce((best, next) =>
    (Math.abs(brightness(next) - target) < Math.abs(brightness(best) - target) ? next : best));
};
