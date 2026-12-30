import type { Lang } from '@/lib/locale';
import { fractionInWords, inWords, ordinal, plural, type Case, type Gender } from './numbers';

/**
 * How names are said. The visitor sees "Next.js", the voice is given "Next JS": it guesses names
 * it has not met, and in Ukrainian it stumbles over many Latin ones. An accent after a vowel marks
 * the stress. React, Expo, Bluetooth, TestFlight, App Store and Google Play come out right as they
 * are; readings.test.ts checks that no other technology on the site is left in Latin letters.
 */
const ENGLISH: Record<string, string> = {
  // Left as it is, it is heard as Oleksandra's.
  'Oleksandr\'s': 'Oleksánder\'s',
  'Next.js': 'Next JS',
  'Node.js': 'Node JS',
  'Three.js': 'Three JS',
  'PixiJS': 'Pixie JS',
  'Pinia': 'Peenya',
  'Pecode': 'Peecode',
  'HYS': 'H Y S',
  'Kyiv': 'Kee-yiv',
  'SCSS': 'S C S S',
  'GSAP': 'Gee-sap',
  'EAS': 'E A S',
  'BLE': 'B L E',
  'CI/CD': 'C I C D',
  'i18n': 'internationalization',
  'mHealth': 'M health',
  'shadcn/ui': 'shad C N',
  'Zustand': 'Zoo-stand',
  'Vite': 'Veet',
  'Vitest': 'Vee-test',
  'Supabase': 'Soopa-base',
  'PostHog': 'Post Hog',
  'RevenueCat': 'Revenue Cat',
  'NativeWind': 'Native Wind',
  'MapLibre': 'Map Libra',
  'TanStack': 'Tan Stack',
  'VeeValidate': 'Vee Validate',
  'GraphQL': 'Graph Q L',
  'MeshCore': 'Mesh Core',
  'EF SET': 'E F Set',
  'Base44': 'Base 44',
  'E2E': 'end to end',
  'OTA': 'O T A',
  'LLM': 'L L M',
  'Promptfoo': 'Prompt foo',
  'Bitrise': 'Bit rise',
  'WebAuthn': 'Web Auth N',
  'C#': 'C sharp',
  'C++': 'C plus plus',
  '.NET': 'dot net',
  'ASP.NET': 'A S P dot net',
};

const UKRAINIAN: Record<string, string> = {
  'Next.js': 'некст джей е́с',
  'Node.js': 'но́уд джей е́с',
  'Three.js': 'трі джей е́с',
  'PixiJS': 'пі́ксі джей е́с',
  'Vue Query': 'в\'ю кве́рі',
  'Vue': 'в\'ю',
  'React Native CLI': 'React Native сі ел а́й',
  'React Query': 'React кве́рі',
  'React Hook Form': 'React хук форм',
  'React Navigation': 'React навіге́йшн',
  'React Testing Library': 'React те́стинг ла́йбрарі',
  'React Todo': 'React туду́',
  'Expo Router': 'Expo ра́утер',
  'TypeScript': 'тайпскри́пт',
  'JavaScript': 'джаваскри́пт',
  'HTML5': 'ейч ті ем ел п\'ять',
  'HTML': 'ейч ті ем е́л',
  'CSS3': 'сі ес ес три',
  'CSS': 'сі ес е́с',
  'SCSS': 'ес сі ес е́с',
  'BEM': 'бем',
  'Tailwind CSS': 'те́йлвінд',
  'Tailwind': 'те́йлвінд',
  'NativeWind': 'не́йтів ві́нд',
  'shadcn/ui': 'шед сі е́н',
  'Redux Toolkit': 'ре́дакс ту́лкіт',
  'Redux Persist': 'ре́дакс персі́ст',
  'Redux': 'ре́дакс',
  'Zustand': 'зу́станд',
  'Pinia': 'пі́нія',
  'TanStack Query': 'та́нстек кве́рі',
  'TanStack': 'та́нстек',
  'VeeValidate': 'ві ва́лідейт',
  'Zod': 'зод',
  'Supabase': 'су́пабейс',
  'Firebase': 'фа́єрбейс',
  'RevenueCat': 'ре́веню кет',
  'Strapi': 'стра́пі',
  'REST API': 'рест ей-пі-а́й',
  'REST': 'рест',
  'API': 'ей-пі-а́й',
  'GraphQL': 'граф кю е́л',
  'BLE': 'бі ел і́',
  'Bluetooth Low Energy': 'Bluetooth ло́у е́нерджі',
  'NFC': 'ен еф сі́',
  'Mapbox': 'ме́пбокс',
  'MapLibre': 'меп лі́бре',
  'MeshCore': 'мешко́р',
  'Mesh': 'меш',
  'AsyncStorage': 'ейси́нк сто́ридж',
  'Reanimated': 'реа́німейтед',
  'GSAP': 'джіса́п',
  'Vitest': 'віте́ст',
  'Vite': 'віт',
  'Jest': 'джест',
  'Playwright': 'пле́йрайт',
  'Mermaid': 'ме́рмейд',
  'Lighthouse': 'ла́йтхаус',
  'PostHog': 'пост хог',
  'EAS Build': 'і ей ес білд',
  'EAS Submit': 'і ей ес сабмі́т',
  'EAS': 'і ей е́с',
  'GitHub Actions': 'гітха́б е́кшнс',
  'GitHub': 'гітха́б',
  'Git': 'гіт',
  'App Store Connect': 'App Store коне́кт',
  'Google Play Console': 'Google Play ко́нсоль',
  'Play Console': 'плей ко́нсоль',
  'Xcode': 'екско́уд',
  'Android Studio': 'андро́їд сту́діо',
  'Android': 'андро́їд',
  'iOS': 'ай о́у ес',
  'Vercel': 'версе́л',
  'OpenAI API': 'о́упен ей-а́й',
  'OpenAI': 'о́упен ей-а́й',
  'ChatGPT Codex': 'чат джі пі ті ко́декс',
  'ChatGPT': 'чат джі пі ті́',
  'Codex': 'ко́декс',
  'Claude Code': 'клод ко́уд',
  'Claude API': 'клод ей-пі-а́й',
  'Claude': 'клод',
  'Anthropic': 'антро́пік',
  'AI SDK': 'ей-ай ес ді ке́й',
  'AI': 'ей-а́й',
  'SDK': 'ес ді ке́й',
  'Google AI Fundamentals': 'Google ей-ай фундаме́нталз',
  'CI/CD': 'сі ай сі ді́',
  'SSR': 'ес ес а́р',
  'SSG': 'ес ес джі́',
  'SEO': 'се́о',
  'JSON-LD': 'джейсо́н ел ді́',
  'JSON': 'джейсо́н',
  'CRUD': 'круд',
  'MVP': 'ем ві пі́',
  'CMS': 'сі ем е́с',
  'NDA': 'ен ді е́й',
  'CV': 'сі ві́',
  'PDF': 'пі ді е́ф',
  'RTL': 'ар ті е́л',
  'UI': 'ю а́й',
  'i18n': 'інтернаціоналіза́ція',
  'mHealth': 'ем хелс',
  'B2B': 'бі ту бі́',
  'EF SET': 'і еф сет',
  'Base44': 'бейз со́рок чоти́ри',
  'Pecode': 'пі́код',
  'HYS Enterprise': 'ейч вай ес е́нтерпрайз',
  'HYS': 'ейч вай е́с',
  'Mate Academy': 'мейт ака́демі',
  'Coursera': 'курсе́ра',
  'Fullstack Development': 'фулсте́к деве́лопмент',
  'Fullstack': 'фулсте́к',
  'Full-stack': 'фулсте́к',
  'Frontend': 'фронте́нд',
  'Backend': 'беке́нд',
  'Developer': 'деве́лопер',
  'Telegram': 'телегра́м',
  'WhatsApp': 'вотса́п',
  'LinkedIn': 'лінкеді́н',
  'Gmail': 'джиме́йл',
  'email': 'іме́йл',
  'Rick and Morty': 'рік енд мо́рті',
  'Pokemon Trainer': 'покемо́н тре́йнер',
  'Gadget Luxe': 'ґа́джет люкс',
  'Night Shift Reels': 'найт шифт рілз',
  'Three Rounds': 'трі ра́ундз',
  'reflect': 'рефле́кт',
  'Oleksandr Bryksin': 'Олекса́ндр Бри́ксін',
  'Oleksandr': 'Олекса́ндр',
  'Claude Agent SDK': 'клод е́йджент ес ді ке́й',
  'LLM': 'ел ел е́м',
  'Promptfoo': 'промптфу́',
  'E2E': 'енд ту е́нд',
  'Maestro': 'мае́стро',
  'OTA': 'оу ті е́й',
  'Codemagic': 'коудме́джик',
  'Bitrise': 'бітра́йз',
  'Google Cloud': 'ґугл кла́уд',
  'Tailscale': 'те́йлскейл',
  'Passkeys': 'па́скіз',
  'WebAuthn': 'веб о́тен',
  'YouTube': 'ютю́б',
  'Meta APIs': 'ме́та ей-пі-а́й',
  'UX': 'ю е́кс',
  // Not on the site, but visitors ask about them, and the answer repeats the name.
  'Angular': 'а́нгуляр',
  'Nuxt': 'накст',
  'Svelte': 'свелт',
  'Express': 'експре́с',
  'Nest': 'нест',
  'Flutter': 'фла́тер',
  'Kotlin': 'ко́тлін',
  'Swift': 'свіфт',
  'Java': 'джа́ва',
  'Python': 'па́йтон',
  'Django': 'джа́нго',
  'Ruby': 'ру́бі',
  'Go': 'гоу',
  'Rust': 'раст',
  'PHP': 'пі ейч пі́',
  'Laravel': 'ла́равел',
  'WordPress': 'вордпре́с',
  'C#': 'сі шарп',
  'C++': 'сі плюс плюс',
  '.NET': 'дот нет',
  'ASP.NET': 'ей ес пі дот нет',
  'Docker': 'до́кер',
  'Kubernetes': 'куберне́тес',
  'AWS': 'ей дабл ю е́с',
  'Azure': 'а́жур',
  'SQL': 'ес кю е́л',
  'PostgreSQL': 'постгре́с',
  'Postgres': 'постгре́с',
  'MySQL': 'май ес кю е́л',
  'MongoDB': 'мо́нго ді бі́',
  'Figma': 'фі́гма',
  'jQuery': 'джейкве́рі',
  'Webpack': 'вебпа́к',
  'MobX': 'моб е́кс',
  'Cypress': 'са́йпрес',
  'Unity': 'ю́ніті',
  '3D': 'три де́',
  '2D': 'два де́',
  'ШІ': 'ші',
  'КПІ': 'капеі́',
  'США': 'сешеа́',
};

const LETTERS: Record<string, string> = {
  A: 'ей', B: 'бі', C: 'сі', D: 'ді', E: 'і', F: 'еф', G: 'джі', H: 'ейч', I: 'ай', J: 'джей',
  K: 'кей', L: 'ел', M: 'ем', N: 'ен', O: 'оу', P: 'пі', Q: 'кю', R: 'ар', S: 'ес', T: 'ті',
  U: 'ю', V: 'ві', W: 'дабл ю', X: 'екс', Y: 'вай', Z: 'зет',
};

/** One pattern for all names, longer ones first; a name inside a longer Latin word is not a name. */
const reader = (names: Record<string, string>) => {
  const said = new Map(Object.entries(names).map(([name, how]) => [name.toLowerCase(), how]));
  const escaped = [...said.keys()]
    .sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'));
  const pattern = new RegExp(`(?<![\\p{L}\\d@.])(?:${escaped.join('|')})(?![\\p{L}\\d]|\\.\\w)`, 'giu');

  return (text: string) => text.replace(pattern, name => said.get(name.toLowerCase()) ?? name);
};

const NAMES: Record<Lang, (text: string) => string> = {
  en: reader(ENGLISH), uk: reader(UKRAINIAN),
};

/** Addresses and numbers to write down, slowly and piece by piece. */
const spellOut = (text: string, lang: Lang) => text
  .replace(/https?:\/\/(?:www\.)?/gi, '')
  .replace(/(?<![\w.])@(?=\w)/g, '')
  .replace(/\boleksandrbryksin\b/gi, lang === 'uk' ? 'олекса́ндр бри́ксін' : 'oleksandr bryksin')
  .replace(/(\w)@(\w[\w-]*)\.(\w+)/g, (_, before, host, end) => (lang === 'uk'
    ? `${before} соба́ка ${host} кра́пка ${end === 'com' ? 'ком' : end}`
    : `${before} at ${host} dot ${end}`))
  .replace(/([а-яіїєґ\u0301])@(\w[\w-]*)\.com/gi, '$1 соба́ка $2 кра́пка ком')
  .replace(/(?:\+\d|(?<!\d)0)[\d ()-]{7,}\d/g, number => {
    const groups = number.replace('+', '').split(/\D+/)
      .map(group => [...group].map(digit => (lang === 'uk' ? inWords(Number(digit)) : digit)).join(' '));

    return `${number.startsWith('+') ? (lang === 'uk' ? 'плюс ' : 'plus ') : ''}${groups.join(', ')}`;
  });

const MONTHS = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня',
  'листопада', 'грудня',
];
const YEAR = '((?:19|20)\\d\\d)';
/** The word for "year" after a number, and what it says about the number's form. */
const YEAR_WORDS: Record<string, Case> = {
  рік: 'nom', року: 'gen', році: 'loc', роком: 'ins', роки: 'nom', років: 'gen', роках: 'loc', роками: 'ins',
};
const WRITTEN_ENDINGS: Record<string, Case> = { й: 'nom', го: 'gen', му: 'loc', м: 'ins' };
/** "у 2023", "до 2022", "з жовтня 2025": the word for "year" is left out, its form is not. */
const BEFORE_YEAR = '(?<![а-яіїєґ])((?:січ|лют|берез|квіт|трав|черв|лип|серп|верес|жовт|листопад|груд)[а-яіїєґ]*'
  + '|з|із|від|до|після|протягом|[ву]|по|за|на)\\s+';
const yearForm = (before: string): Case => (
  /^[ву]$/i.test(before) ? 'loc' : /^(?:по|за|на)$/i.test(before) ? 'nom' : 'gen');

/** After these words a number is in the genitive: "до п'ятнадцяти точок". */
const GENITIVE = new Set([
  'від', 'до', 'з', 'із', 'зі', 'близько', 'протягом', 'упродовж', 'впродовж', 'після', 'без', 'серед',
  'більше', 'менше', 'крім', 'замість',
]);
const ACCUSATIVE = new Set(['понад', 'за', 'на', 'через', 'про', 'по', 'під', 'у', 'в']);
/** Counted things that are "she" in Ukrainian: "двадцять дві сторінки". */
const FEMININE = new RegExp(`^(?:${[
  'сторін', 'годин(?!ник)', 'хвилин', 'секунд', 'мов', 'компані', 'програм(?!іст)', 'платформ',
  'версі', 'систем', 'країн', 'технологі', 'бібліотек', 'функці', 'команд', 'посад', 'частин',
  'тем[аиіу]?$', 'модел', 'гр[аиу]$', 'ігор$', 'інтеграці', 'категорі', 'анімаці', 'форм(?!ат)',
  'кнопк', 'карт', 'точ[ок]', 'рол[ьіюе]', 'задач', 'ліні', 'помил', 'оцін', 'адрес', 'сфер', 'мереж',
  'сесі', 'особ', 'людин', 'статт', 'зір[ок]',
].join('|')})`);

const WORDS_AROUND = {
  before: /([а-яіїєґ']+)\s+$/i,
  after: /^\s+([а-яіїєґ'\u0301-]+)(?:\s+([а-яіїєґ'\u0301-]+))?/i,
};

/** Reads the form of a number from the words around it. */
const formOf = (n: number, before: string, after: string): { form: Case; gender: Gender } => {
  const previous = WORDS_AROUND.before.exec(before)?.[1].toLowerCase() ?? '';
  const [, next = '', second = ''] = WORDS_AROUND.after.exec(after)?.map(word => word?.toLowerCase()) ?? [];
  const gender = FEMININE.test(next) || FEMININE.test(second)
    || (n % 10 === 1 && n % 100 !== 11 && /[аяую]$/.test(next))
    ? 'f' : n % 10 === 1 && /(?:[оеє]|ння|ття)$/.test(next) ? 'n' : 'm';
  // "на 5 платформах", "з 20 компаніями": the ending of the word says more than the preposition.
  const form = /[ая]х$/.test(next) && /^(?:[ву]|на|по|при)$/.test(previous) ? 'loc'
    : /(?:[ая]ми|[иі]ми)$/.test(next) ? 'ins'
      : GENITIVE.has(previous) ? 'gen' : ACCUSATIVE.has(previous) ? 'acc' : 'nom';

  return { form, gender };
};

const PERCENT: Record<Case, [one: string, few: string, many: string]> = {
  nom: ['відсо́ток', 'відсо́тки', 'відсо́тків'],
  acc: ['відсо́ток', 'відсо́тки', 'відсо́тків'],
  gen: ['відсо́тка', 'відсо́тків', 'відсо́тків'],
  ins: ['відсо́тком', 'відсо́тками', 'відсо́тками'],
  loc: ['відсо́тку', 'відсо́тках', 'відсо́тках'],
};

/** "3,5", "20", "20 - 30" and percents, each in the form its place asks for. */
const NUMBER = /\d+(?:[.,]\d+)?(?: - \d+(?:[.,]\d+)?)?(\s*%)?/g;

const numbers = (text: string) => text.replace(NUMBER, (found, percent?: string, at = 0) => {
  const parts = found.replace(/\s*%/, '').split(' - ').map(number => number.split(/[.,]/));
  const [last, fraction] = parts[parts.length - 1];
  const before = text.slice(0, at);
  const around = formOf(Number(last), before, text.slice(at + found.length));
  // "у 70% випадків" is "у сімдесяти відсотках випадків".
  const form = percent && /(?<![а-яіїєґ])[ву]\s+$/i.test(before) ? 'loc' : around.form;
  const gender = percent ? 'm' : around.gender;
  const said = parts.map(([whole, part]) => (
    part ? fractionInWords(whole, part, form) : inWords(Number(whole), form, gender)));
  const counted = percent && (fraction ? 'відсо́тка' : plural(Number(last), ...PERCENT[form]));

  return [said.join(' - '), counted].filter(Boolean).join(' ');
});

const YEAR_END = '(?![\\d.,]\\d|\\d|-[а-яіїєґ])';
const PAIR = '\\s*(-|та|і|й|або|чи)\\s*';

const years = (text: string) => text
  // 18.11.2026
  .replace(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.((?:19|20)\d\d)(?!\d)/g, (date, day, month, year) =>
    (MONTHS[Number(month) - 1] ? `${Number(day)} ${MONTHS[Number(month) - 1]} ${year} року` : date))
  .replace(new RegExp(`(\\d{1,2})(?:( - )(\\d{1,2}))?(?=\\s+(?:${MONTHS.join('|')})(?![а-яіїєґ]))`, 'g'), (_, day, dash, end) =>
    `${ordinal(Number(day), 'gen')}${dash ? ` - ${ordinal(Number(end), 'gen')}` : ''}`)
  // 2024-му
  .replace(/(?<!\d)((?:19|20)\d\d)-(й|го|му|м)(?![а-яіїєґ])/g, (_, year, ending: string) =>
    ordinal(Number(year), WRITTEN_ENDINGS[ending]))
  // 2019 - 2022 роках, 2024 та 2025 роки
  .replace(new RegExp(`${YEAR}${PAIR}${YEAR}(?=\\s+(рік|рок[а-яіїєґ]+))`, 'g'), (found, one, and, two, word: string) =>
    (YEAR_WORDS[word]
      ? `${ordinal(Number(one), YEAR_WORDS[word])} ${and} ${ordinal(Number(two), YEAR_WORDS[word])}`
      : found))
  .replace(new RegExp(`(?<!\\d)${YEAR}(?=\\s+(рік|рок[а-яіїєґ]+))`, 'g'), (year, _, word: string) =>
    (YEAR_WORDS[word] && !/^рок(?:и|ів|ах|ами)$/.test(word) ? ordinal(Number(year), YEAR_WORDS[word]) : year))
  .replace(new RegExp(`${BEFORE_YEAR}${YEAR}(?:${PAIR}${YEAR})?${YEAR_END}(?!\\s+[а-яіїєґ]+(?:ів|ок|ин|ей)(?![а-яіїєґ]))`, 'gi'),
    (_, before: string, one: string, and?: string, two?: string) => {
      const form = yearForm(before);

      return `${before} ${ordinal(Number(one), form)}${two ? ` ${and} ${ordinal(Number(two), form)}` : ''}`;
    })
  // (2019 - 2022)
  .replace(new RegExp(`(?<!\\d)${YEAR} - ${YEAR}${YEAR_END}`, 'g'), (_, one, two) =>
    `${ordinal(Number(one), 'nom')} - ${ordinal(Number(two), 'nom')}`);

/** 1 200 and 1,200 → 1200. */
const joinThousands = (text: string) => text
  .replace(/(?<![\d.,])(\d{1,3})(?:[ \u00a0,]\d{3})+(?![\d]|[.,]\d)/g, number => number.replace(/\D/g, ''));

const english = (text: string) => text
  .replace(/(\d)\s*[–-]\s*(?=\d)/g, '$1 to ')
  .replace(/(\b(?:over|more than)\s+)?(\d[\d.,]*)\+/gi, (_, already: string | undefined, n: string) =>
    `${already ?? 'over '}${n}`)
  .replace(/(\d)\s*%/g, '$1 percent')
  .replace(/\s*&\s*/g, ' and ');

const ukrainian = (text: string) => numbers(years(joinThousands(text
  // Letters and digits the table does not know: C1, KPI.
  .replace(/(?<![A-Za-z\d])([A-Z]+)(\d*)(?![A-Za-z\d])/g, (word, letters: string, digits: string) =>
    (letters.length > 4 ? word : [...letters].map(letter => LETTERS[letter]).join(' ')
      + (digits ? ` ${inWords(Number(digits))}` : ''))))
  .replace(/(?<!\d)24\/7(?!\d)/g, '24 на 7')
  .replace(/(\d)\s*[–-]\s*(?=\d)/g, '$1 - ')
  .replace(/((?:понад|більше|більш ніж)\s+)?(\d[\d.,]*)\+/gi, (_, already: string | undefined, n: string) =>
    `${already ?? 'понад '}${n}`)))
  .replace(/\s*&\s*/g, ' та ');

/** The words as they should be said, still without the Ukrainian stress marks. */
export const readable = (text: string, lang: Lang) => {
  const plain = spellOut(text.replace(/[‘’ʼ`]/g, '\''), lang)
    // Vue.js, Express.js: the name is looked up without its ending.
    .replace(/(?<![\w.])(?!(?:next|node|three)\.js)([a-z]+)\.js(?!\w)/gi, lang === 'uk' ? '$1 джей е́с' : '$1 JS');
  const named = NAMES[lang](plain);

  return lang === 'uk' ? ukrainian(named) : english(named);
};
