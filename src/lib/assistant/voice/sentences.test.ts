import { describe, expect, it } from 'vitest';
import { createSentences } from './sentences';

/** The pieces of a text that comes a few letters at a time, as Claude writes it. */
const cut = (text: string, step = 7) => {
  const sentences = createSentences();
  const parts = text.match(new RegExp(`[\\s\\S]{1,${step}}`, 'g')) ?? [];

  return [...parts.flatMap(part => sentences.take(part)), ...sentences.end()];
};

const texts = (text: string, step?: number) => cut(text, step).map(piece => piece.text);

describe('createSentences', () => {
  it('cuts at the end of a sentence, however the text arrives', () => {
    const answer = 'He has worked with React for years. In Vue he built a portal! Did he like it? Ask him.';

    for (const step of [1, 7, 40, 500]) {
      expect(texts(answer, step)).toEqual([
        'He has worked with React for years.', 'In Vue he built a portal!', 'Did he like it? Ask him.',
      ]);
    }
  });

  it('sees no end in names, numbers and initials', () => {
    const answer = 'It runs on Next.js and Node.js 22.5 at home. He holds a B.Sc. in engineering from I. Sikorsky.';

    expect(texts(answer)).toEqual([
      'It runs on Next.js and Node.js 22.5 at home.',
      'He holds a B.Sc. in engineering from I. Sikorsky.',
    ]);
  });

  it('says a very short sentence together with the next one', () => {
    expect(texts('Так. Він працював із Vue. Ні.')).toEqual(['Так. Він працював із Vue.', 'Ні.']);
  });

  it('starts early, at a comma, and only once', () => {
    const answer = 'At Pecode he built an offline messenger, an audio guide, and a website with a calculator. '
      + 'Before that he worked on a healthcare app, an admin portal, and a business portal for clients.';

    expect(cut(answer)).toEqual([
      { text: 'At Pecode he built an offline messenger,', open: true },
      { text: 'an audio guide, and a website with a calculator.', open: false },
      {
        text: 'Before that he worked on a healthcare app, an admin portal, and a business portal for clients.',
        open: false,
      },
    ]);
  });

  it('does not let a sentence grow without end', () => {
    const pieces = texts(`He ${'really '.repeat(100)}did, ${'and '.repeat(100)}more.`);

    expect(pieces.length).toBeGreaterThan(3);
    expect(Math.max(...pieces.map(piece => piece.length))).toBeLessThanOrEqual(280);
    expect(pieces.join(' ')).toBe(`He ${'really '.repeat(100)}did, ${'and '.repeat(100)}more.`);
  });

  it('has nothing to say about nothing', () => {
    expect(texts(' \n ')).toEqual([]);
  });
});
