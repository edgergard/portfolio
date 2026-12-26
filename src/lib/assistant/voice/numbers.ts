/** Numbers in Ukrainian words: the voice reads digits unreliably. */

const UNITS = [
  'нуль', 'один', 'два', 'три', 'чоти́ри', 'п\'ять', 'шість', 'сім', 'ві́сім', 'де́в\'ять', 'де́сять',
  'одина́дцять', 'двана́дцять', 'трина́дцять', 'чотирна́дцять', 'п\'ятна́дцять', 'шістна́дцять',
  'сімна́дцять', 'вісімна́дцять', 'дев\'ятна́дцять',
];
const TENS = [
  '', '', 'два́дцять', 'три́дцять', 'со́рок', 'п\'ятдеся́т', 'шістдеся́т', 'сімдеся́т', 'вісімдеся́т',
  'дев\'яно́сто',
];
const HUNDREDS = [
  '', 'сто', 'дві́сті', 'три́ста', 'чоти́риста', 'п\'ятсо́т', 'шістсо́т', 'сімсо́т', 'вісімсо́т',
  'дев\'ятсо́т',
];
/** For the last word of a year: "двадцять шостому році". */
const ORDINALS = [
  '', 'пе́рш', 'дру́г', 'тре́т', 'четве́рт', 'п\'я́т', 'шо́ст', 'сьо́м', 'во́сьм', 'дев\'я́т', 'деся́т',
  'одина́дцят', 'двана́дцят', 'трина́дцят', 'чотирна́дцят', 'п\'ятна́дцят', 'шістна́дцят', 'сімна́дцят',
  'вісімна́дцят', 'дев\'ятна́дцят',
];
const YEAR_ENDINGS: Record<string, [hard: string, soft: string]> = {
  році: ['ому', 'ьому'], року: ['ого', 'ього'], рік: ['ий', 'ій'], роком: ['им', 'ім'],
};

const underThousand = (n: number, feminine = false): string => {
  const rest = n % 100;
  const small = feminine && rest === 1 ? 'одна́' : feminine && rest === 2 ? 'дві' : UNITS[rest];
  const words = rest >= 20
    ? [TENS[Math.floor(rest / 10)], rest % 10 ? underThousand(rest % 10, feminine) : '']
    : [rest ? small : ''];

  return [HUNDREDS[Math.floor(n / 100)], ...words].filter(Boolean).join(' ');
};

/** Which form a counted word takes: 1 рік, 2 роки, 5 років. */
export const plural = <T>(n: number, one: T, few: T, many: T): T => {
  const tens = n % 100;
  const last = n % 10;

  if (tens > 10 && tens < 20) {
    return many;
  }

  return last === 1 ? one : last > 1 && last < 5 ? few : many;
};

/** A whole number under a million; a bigger one stays in digits. */
export const inWords = (n: number): string => {
  if (n === 0) {
    return UNITS[0];
  }

  if (n >= 1_000_000) {
    return String(n);
  }

  const thousands = Math.floor(n / 1000);
  const head = thousands
    ? `${thousands === 1 ? '' : `${underThousand(thousands, true)} `}${plural(thousands, 'ти́сяча', 'ти́сячі', 'ти́сяч')}`
    : '';

  return [head, underThousand(n % 1000)].filter(Boolean).join(' ');
};

/** 2,5 → "два з половиною"; other fractions as "нуль цілих сім десятих" would be, but shorter. */
export const fractionInWords = (whole: string, part: string) => {
  if (part === '5') {
    return whole === '0' ? 'полови́на' : whole === '1' ? 'півтора́' : `${inWords(Number(whole))} з полови́ною`;
  }

  return `${inWords(Number(whole))} і ${inWords(Number(part))}`;
};

/** 2026 with "році" → "дві тисячі двадцять шостому". */
export const yearInWords = (year: number, word: string) => {
  const [hard, soft] = YEAR_ENDINGS[word];
  const rest = year % 100;
  const last = rest < 20 ? rest : rest % 10;

  if (!last) {
    return inWords(year);
  }

  const ending = last === 3 ? soft : hard;

  return `${inWords(year - last)} ${ORDINALS[last]}${ending}`;
};
