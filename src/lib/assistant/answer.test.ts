import { describe, expect, it } from 'vitest';
import { createAnswer } from './answer';
import { LIMITS } from './protocol';

/** Feeds an answer in pieces of the given size and collects what comes out. */
const read = (text: string, size = 3) => {
  const out = { lang: '', text: '', pieces: 0, wanted: true, answered: false };
  const answer = createAnswer({
    onLang: lang => {
      out.lang += lang;
    },
    onText: piece => {
      out.text += piece;
      out.pieces += 1;
    },
  });

  for (let i = 0; i < text.length && out.wanted; i += size) {
    out.wanted = answer.take(text.slice(i, i + size));
  }

  out.answered = answer.end();

  return out;
};

describe('createAnswer', () => {
  it('takes the language from the first line, however it is cut', () => {
    for (const size of [1, 2, 3, 50]) {
      expect(read('uk\nВін пише на React Native.', size)).toMatchObject({
        lang: 'uk', text: 'Він пише на React Native.', answered: true,
      });
    }
  });

  it('drops markdown and keeps C#', () => {
    for (const size of [1, 2, 3, 7, 50]) {
      expect(read('en\n# Skills\n**C#** and (F#) are `not` on his site, #1 [laughs].', size).text)
        .toBe('Skills C# and (F#) are not on his site, 1 laughs.');
    }
  });

  it('tells the language by the letters when Claude forgets the first line', () => {
    expect(read('English is his second language.')).toMatchObject({ lang: 'en', text: 'English is his second language.' });
    expect(read('Так, він знає Vue.', 5)).toMatchObject({ lang: 'uk', text: 'Так, він знає Vue.' });
    expect(read('OK')).toMatchObject({ lang: 'en', text: 'OK', answered: true });
  });

  it('keeps out what must not be read aloud', () => {
    expect(read('en\n**He** knows `Vue`.\n\n# More\n[laughs] And React.').text).toBe('He knows Vue. More laughs And React.');
  });

  it('cuts a long answer after a whole word and asks for no more', () => {
    const { text, wanted } = read(`en\n${'word '.repeat(400)}`, 7);

    expect(wanted).toBe(false);
    expect(text.length).toBeLessThanOrEqual(LIMITS.answer + 1);
    expect(text).toMatch(/word…$/);
  });

  it('says when there was no answer', () => {
    expect(read('')).toMatchObject({ answered: false, lang: '' });
    expect(read('en')).toMatchObject({ answered: false });
    expect(read('en\n')).toMatchObject({ answered: false });
  });
});
