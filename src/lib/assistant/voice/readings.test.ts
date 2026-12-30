import { describe, expect, it } from 'vitest';
import { JOBS, SKILLS } from '@/data/content';
import { PROJECT_LIST } from '@/data/projects';
import { INTRO } from '../protocol';
import { readable } from './readings';

/** Said right in Ukrainian just as they are written. */
const AS_WRITTEN = /React Native|React|Expo|Bluetooth|TestFlight|App Store|Google Play/g;
/** Not names: Claude says these in Ukrainian words. */
const PHRASES = [
  'Offline maps', 'Background geo & audio', 'Push notifications', 'Deep linking',
  'Responsive design', 'Accessibility', 'Technical SEO', 'Image optimization',
  'AI agent orchestration', 'Prompt engineering', 'LLM evals (Promptfoo)', 'Human-in-the-loop',
  'Integration testing', 'OTA updates', 'Dev/Prod release channels', 'Rollback',
  'Product discovery', 'Market research', 'Monetization', 'Onboarding & UX', 'App Store listing',
];

/** Easier to compare without the stress marks. */
const uk = (text: string) => readable(text, 'uk').split('\u0301').join('');
const en = (text: string) => readable(text, 'en');

describe('readable in English', () => {
  it('says names as people do', () => {
    expect(en('He uses Next.js, not Node.js.')).toBe('He uses Next JS, not Node JS.');
    expect(en('At Pecode he’s worked')).toBe('At Peecode he\'s worked');
    expect(en('Oleksandr’s AI assistant, ask Oleksandr')).toBe('Oleksánder\'s AI assistant, ask Oleksandr');
    // A name inside another word is left alone.
    expect(en('Invite Vite')).toBe('Invite Veet');
    expect(en('Vue.js, not C#, C++ or .NET.')).toBe('Vue JS, not C sharp, C plus plus or dot net.');
  });

  it('says ranges, percents, addresses and phones', () => {
    expect(en('95–100 in Lighthouse')).toBe('95 to 100 in Lighthouse');
    expect(en('2.5+ years, by 50%')).toBe('over 2.5 years, by 50 percent');
    expect(en('2019 - 2022, over 800+')).toBe('2019 to 2022, over 800');
    expect(en('oleksandrbryksin@gmail.com or @oleksandrbryksin'))
      .toBe('oleksandr bryksin at gmail dot com or oleksandr bryksin');
    expect(en('+380 63 538 3049')).toBe('plus 3 8 0, 6 3, 5 3 8, 3 0 4 9');
  });
});

describe('readable in Ukrainian', () => {
  it('has a reading for every technology on the site', () => {
    const names = [
      ...JOBS.flatMap(job => job.stack), ...PROJECT_LIST.flatMap(project => project.stack ?? []),
      ...SKILLS.flatMap(group => group.items),
    ];
    const left = names.filter(name => /[a-z]/i.test(uk(name).replace(AS_WRITTEN, '')));

    expect(left.filter(name => !PHRASES.includes(name))).toEqual([]);
  });

  it('says every name in the introduction', () => {
    expect(uk(INTRO.uk)).toContain('на React, некст джей ес та в\'ю');
  });

  it('writes numbers in words', () => {
    expect(uk('понад 2,5 роки')).toBe('понад два з половиною роки');
    expect(uk('1,5 року')).toBe('півтора року');
    expect(uk('70% сайту, 1% і 22%')).toBe('сімдесят відсотків сайту, один відсоток і двадцять два відсотки');
    expect(uk('800+ і 1 200')).toBe('понад вісімсот і тисяча двісті');
    expect(uk('95–100')).toBe('дев\'яносто п\'ять - сто');
    expect(uk('рівень C1, B2B-портал')).toBe('рівень сі один, бі ту бі-портал');
    expect(uk('понад 1,000+ покемонів, 24/7')).toBe('понад тисячу покемонів, двадцять чотири на сім');
  });

  it.each([
    ['протягом 24 годин', 'протягом двадцяти чотирьох годин'],
    ['близько 20 сторінок', 'близько двадцяти сторінок'],
    ['від 95 до 100 балів', 'від дев\'яноста п\'яти до ста балів'],
    ['74 бали зі 100', 'сімдесят чотири бали зі ста'],
    ['до 15 точок, до 200 тестів', 'до п\'ятнадцяти точок, до двохсот тестів'],
    ['близько 70% сайту', 'близько сімдесяти відсотків сайту'],
    ['у 70% випадків', 'у сімдесяти відсотках випадків'],
    ['на 5 платформах', 'на п\'яти платформах'],
    ['з 3 великими клієнтами', 'з трьома великими клієнтами'],
    ['22 сторінки, 22 проєкти', 'двадцять дві сторінки, двадцять два проєкти'],
    ['за 1 годину, з 1 години', 'за одну годину, з однієї години'],
    ['близько 2,5 років', 'близько двох з половиною років'],
    ['через 3 місяці, понад 800', 'через три місяці, понад вісімсот'],
  ])('gives a number the form it needs: %s', (written, said) => {
    expect(uk(written)).toBe(said);
  });

  it('names what visitors ask about, though it is not on the site', () => {
    expect(uk('Vue.js, React.js та Express.js')).toBe('в\'ю джей ес, React джей ес та експрес джей ес');
    expect(uk('C#, C++ чи .NET')).toBe('сі шарп, сі плюс плюс чи дот нет');
    expect(uk('його 3D-модель')).toBe('його три де-модель');
  });

  it('says years as years', () => {
    expect(uk('У 2023 році')).toBe('У дві тисячі двадцять третьому році');
    expect(uk('З жовтня 2025 до жовтня 2026 року'))
      .toBe('З жовтня дві тисячі двадцять п\'ятого до жовтня дві тисячі двадцять шостого року');
    expect(uk('з 2019 до 2022')).toBe('з дві тисячі дев\'ятнадцятого до дві тисячі двадцять другого');
    expect(uk('з 2019 по 2022')).toBe('з дві тисячі дев\'ятнадцятого по дві тисячі двадцять другий');
    expect(uk('у 2019–2022 роках'))
      .toBe('у дві тисячі дев\'ятнадцятому - дві тисячі двадцять другому роках');
    expect(uk('У 2024 та 2025 роках')).toBe('У дві тисячі двадцять четвертому та дві тисячі двадцять п\'ятому роках');
    expect(uk('у 2020 році, у 2023-му')).toBe('у дві тисячі двадцятому році, у дві тисячі двадцять третьому');
    // Not years.
    expect(uk('до 2000 сторінок')).toBe('до двох тисяч сторінок');
  });

  it('says days as days', () => {
    expect(uk('18 листопада 2026 року')).toBe('вісімнадцятого листопада дві тисячі двадцять шостого року');
    expect(uk('30 листопада 2026.')).toBe('тридцятого листопада дві тисячі двадцять шостого.');
  });

  it('spells out an address and a phone', () => {
    expect(uk('oleksandrbryksin@gmail.com')).toBe('олександр бриксін собака джимейл крапка ком');
    expect(uk('+380 63')).toContain('шістдесят три');
    expect(uk('+380 63 538 3049')).toBe('плюс три вісім нуль, шість три, п\'ять три вісім, три нуль чотири дев\'ять');
  });
});
