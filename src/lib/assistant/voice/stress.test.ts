import { describe, expect, it } from 'vitest';
import { loadStress, markStress } from './stress';

describe('markStress', () => {
  it('marks words from the dictionary, whatever their form and capitals', async () => {
    const words = await loadStress();
    const mark = (text: string) => markStress(text, words);

    expect(mark('Він створює мобільні застосунки.')).toBe('Він ство́рює мобі́льні застосу́нки.');
    expect(mark('Компанії, ОСВІТА')).toBe('Компа́нії, ОСВІ́ТА');
    expect(mark('п\'ятдесят «проєктів»')).toBe('п\'ятдеся́т «проє́ктів»');
    // The first and the last word of the dictionary, and beyond them.
    expect(mark('абажур ящірка яяя')).toBe('абажу́р я́щірка яяя');
  });

  it('chooses the meaning that talk about work needs', async () => {
    const words = await loadStress();

    expect(markStress('його робота, перша робота, роботи', words)).toBe('його́ робо́та, пе́рша робо́та, робо́ти');
    expect(markStress('до того, того року', words)).toBe('до то́го, того́ ро́ку');
    expect(markStress('користувачів офлайн-месенджера', words)).toBe('користувачі́в офла́йн-ме́сенджера');
  });

  it('leaves alone what is marked, short or unknown', async () => {
    const words = await loadStress();

    for (const text of ['тайпскри́пт', 'він і ти', 'React Native', 'бубубудубу']) {
      expect(markStress(text, words)).toBe(text);
    }
  });
});
