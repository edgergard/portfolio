/**
 * Numbers in Ukrainian words, in the form the sentence asks for: the voice reads digits
 * unreliably, and "до 15 точок" is "до п'ятнадцяти точок".
 */

/** Nominative, accusative, genitive, instrumental, locative. */
export type Case = 'nom' | 'acc' | 'gen' | 'ins' | 'loc';
export type Gender = 'm' | 'f' | 'n';

const UNITS = [
  'нуль', 'оди́н', 'два', 'три', 'чоти́ри', 'п\'ять', 'шість', 'сім', 'ві́сім', 'де́в\'ять', 'де́сять',
  'одина́дцять', 'двана́дцять', 'трина́дцять', 'чотирна́дцять', 'п\'ятна́дцять', 'шістна́дцять',
  'сімна́дцять', 'вісімна́дцять', 'дев\'ятна́дцять',
];
const UNITS_OF = ['нуля́', '', 'двох', 'трьох', 'чотирьо́х', 'п\'яти́', 'шести́', 'семи́', 'восьми́', 'дев\'яти́', 'десяти́'];
const UNITS_WITH = [
  'нуле́м', '', 'двома́', 'трьома́', 'чотирма́', 'п\'ятьма́', 'шістьма́', 'сьома́', 'вісьма́', 'дев\'ятьма́', 'десятьма́',
];
const ONE: Record<Case, Record<Gender, string>> = {
  nom: { m: 'оди́н', f: 'одна́', n: 'одне́' },
  acc: { m: 'оди́н', f: 'одну́', n: 'одне́' },
  gen: { m: 'одного́', f: 'одніє́ї', n: 'одного́' },
  ins: { m: 'одни́м', f: 'одніє́ю', n: 'одни́м' },
  loc: { m: 'одному́', f: 'одні́й', n: 'одному́' },
};
const TENS = [
  '', '', 'два́дцять', 'три́дцять', 'со́рок', 'п\'ятдеся́т', 'шістдеся́т', 'сімдеся́т', 'вісімдеся́т',
  'дев\'яно́сто',
];
const HUNDREDS = [
  '', 'сто', 'дві́сті', 'три́ста', 'чоти́риста', 'п\'ятсо́т', 'шістсо́т', 'сімсо́т', 'вісімсо́т',
  'дев\'ятсо́т',
];
const THOUSAND: Record<Case, [one: string, few: string, many: string]> = {
  nom: ['ти́сяча', 'ти́сячі', 'ти́сяч'],
  acc: ['ти́сячу', 'ти́сячі', 'ти́сяч'],
  gen: ['ти́сячі', 'ти́сяч', 'ти́сяч'],
  ins: ['ти́сячею', 'ти́сячами', 'ти́сячами'],
  loc: ['ти́сячі', 'ти́сячах', 'ти́сячах'],
};

/** "двадцять шостому році": the part before the ending. */
const ORDINALS = [
  '', 'пе́рш', 'дру́г', 'тре́т', 'четве́рт', 'п\'я́т', 'шо́ст', 'сьо́м', 'во́сьм', 'дев\'я́т', 'деся́т',
  'одина́дцят', 'двана́дцят', 'трина́дцят', 'чотирна́дцят', 'п\'ятна́дцят', 'шістна́дцят', 'сімна́дцят',
  'вісімна́дцят', 'дев\'ятна́дцят',
];
const ORDINAL_TENS = [
  '', '', 'двадця́т', 'тридця́т', 'сороко́в', 'п\'ятдеся́т', 'шістдеся́т', 'сімдеся́т', 'вісімдеся́т', 'дев\'яно́ст',
];
/** Endings of a masculine ordinal; "третій" has soft ones. */
const ENDINGS: Record<Case, [hard: string, soft: string]> = {
  nom: ['ий', 'ій'], acc: ['ий', 'ій'], gen: ['ого', 'ього'], ins: ['им', 'ім'], loc: ['ому', 'ьому'],
};

const unstressed = (word: string) => word.split('\u0301').join('');
const isDirect = (form: Case) => form === 'nom' || form === 'acc';

const unit = (n: number, form: Case, gender: Gender): string => {
  if (n === 1) {
    return ONE[form][gender];
  }

  if (isDirect(form)) {
    return n === 2 && gender === 'f' ? 'дві' : UNITS[n];
  }

  // п'ятнадцять → п'ятнадцяти, п'ятнадцятьма
  return n > 10
    ? `${unstressed(UNITS[n]).slice(0, -1)}${form === 'ins' ? 'ьма́' : 'и́'}`
    : (form === 'ins' ? UNITS_WITH : UNITS_OF)[n];
};

const ten = (n: number, form: Case) => {
  if (isDirect(form)) {
    return TENS[n];
  }

  if (n === 4) {
    return 'сорока́';
  }

  if (n === 9) {
    return 'дев\'яно́ста';
  }

  return `${unstressed(TENS[n]).replace(/ь$/, '')}${form === 'ins' ? 'ьма́' : 'и́'}`;
};

const hundred = (n: number, form: Case) => {
  if (isDirect(form)) {
    return HUNDREDS[n];
  }

  return n === 1
    ? 'ста'
    : unstressed((form === 'ins' ? UNITS_WITH : UNITS_OF)[n])
      + { gen: 'со́т', ins: 'ста́ми', loc: 'ста́х' }[form as 'gen' | 'ins' | 'loc'];
};

const underThousand = (n: number, form: Case, gender: Gender): string => {
  const rest = n % 100;
  const words = rest >= 20
    ? [ten(Math.floor(rest / 10), form), rest % 10 ? unit(rest % 10, form, gender) : '']
    : [rest ? unit(rest, form, gender) : ''];

  return [n >= 100 ? hundred(Math.floor(n / 100), form) : '', ...words].filter(Boolean).join(' ');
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
export const inWords = (n: number, form: Case = 'nom', gender: Gender = 'm'): string => {
  if (n === 0) {
    return isDirect(form) ? UNITS[0] : form === 'ins' ? UNITS_WITH[0] : UNITS_OF[0];
  }

  if (n >= 1_000_000) {
    return String(n);
  }

  const thousands = Math.floor(n / 1000);
  const head = thousands
    ? `${thousands === 1 ? '' : `${underThousand(thousands, form, 'f')} `}${plural(thousands, ...THOUSAND[form])}`
    : '';

  return [head, underThousand(n % 1000, form, gender)].filter(Boolean).join(' ');
};

/** 2,5 → "два з половиною"; other fractions as "нуль цілих сім десятих" would be, but shorter. */
export const fractionInWords = (whole: string, part: string, form: Case = 'nom') => {
  if (part === '5') {
    return whole === '0'
      ? isDirect(form) ? 'полови́на' : 'полови́ни'
      : whole === '1' ? 'півтора́' : `${inWords(Number(whole), form)} з полови́ною`;
  }

  return `${inWords(Number(whole), form)} і ${inWords(Number(part), form)}`;
};

/** A day or a year: 18 → "вісімнадцятого", 2026 → "дві тисячі двадцять шостому". */
export const ordinal = (n: number, form: Case): string => {
  const rest = n % 100;
  const [hard, soft] = ENDINGS[form];

  if (!rest) {
    // Not met on the site, but a year may be 2000.
    return n === 2000 ? `двохти́сячн${hard}` : inWords(n, form);
  }

  const last = rest < 20 ? rest : rest % 10;
  const head = last ? n - last : n - rest;

  return [
    head ? inWords(head) : '',
    `${last ? ORDINALS[last] : ORDINAL_TENS[rest / 10]}${last === 3 ? soft : hard}`,
  ].filter(Boolean).join(' ');
};
