import type { Lang } from '@/lib/locale';
import { fractionInWords, inWords, plural, yearInWords } from './numbers';

/**
 * How names are said. The visitor sees "Next.js", the voice is given "Next JS": it guesses names
 * it has not met, and in Ukrainian it stumbles over many Latin ones. An accent after a vowel marks
 * the stress. React, Expo, Bluetooth, TestFlight, App Store and Google Play come out right as they
 * are; readings.test.ts checks that no other technology on the site is left in Latin letters.
 */
const ENGLISH: Record<string, string> = {
  'Next.js': 'Next JS',
  'Node.js': 'Node JS',
  'Three.js': 'Three JS',
  'PixiJS': 'Pixie JS',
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
  'reflect': 'рефле́кт',
  'Oleksandr Bryksin': 'Олекса́ндр Бри́ксін',
  'Oleksandr': 'Олекса́ндр',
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
  .replace(/\+?\d[\d ()-]{8,}\d/g, number => {
    const groups = number.replace('+', '').split(/\D+/)
      .map(group => [...group].map(digit => (lang === 'uk' ? inWords(Number(digit)) : digit)).join(' '));

    return `${number.startsWith('+') ? (lang === 'uk' ? 'плюс ' : 'plus ') : ''}${groups.join(', ')}`;
  });

/** "з жовтня 2025", "до 2022", "у 2023": the word for "year" is left out, its form is not. */
const YEAR_ALONE = new RegExp(
  '((?<![а-яіїєґ])(?:(?:січ|лют|берез|квіт|трав|черв|лип|серп|верес|жовт|листопад|груд)[а-яіїєґ]*'
  + '|з|із|від|до|після|[ву])\\s+)((?:19|20)\\d\\d)(?![\\d.,]\\d|\\d)', 'gi',
);

const english = (text: string) => text
  .replace(/(\d)\s*[–-]\s*(?=\d)/g, '$1 to ')
  .replace(/(\d[\d.,]*)\+/g, 'over $1')
  .replace(/(\d)\s*%/g, '$1 percent')
  .replace(/\s*&\s*/g, ' and ');

const ukrainian = (text: string) => text
  // Letters and digits the table does not know: C1, KPI.
  .replace(/(?<![A-Za-z\d])([A-Z]+)(\d*)(?![A-Za-z\d])/g, (word, letters: string, digits: string) =>
    (letters.length > 4 ? word : [...letters].map(letter => LETTERS[letter]).join(' ')
      + (digits ? ` ${inWords(Number(digits))}` : '')))
  .replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, '$1')
  .replace(/(\d)\s*[–-]\s*(?=\d)/g, '$1 - ')
  .replace(/(\d[\d.,]*)\+/g, 'по́над $1')
  .replace(/(\d+)\s*%/g, (_, n: string) =>
    `${n} ${plural(Number(n), 'відсо́ток', 'відсо́тки', 'відсо́тків')}`)
  .replace(/\b((?:19|20)\d\d)(?= (році|року|рік|роком)(?![а-яіїєґ]))/g, (_, year, word) =>
    yearInWords(Number(year), word))
  .replace(YEAR_ALONE, (_, before, year) =>
    `${before}${yearInWords(Number(year), /^[ву]\s/i.test(before) ? 'році' : 'року')}`)
  .replace(/(\d+)[.,](\d+)/g, (_, whole, part) => fractionInWords(whole, part))
  .replace(/\d+/g, n => inWords(Number(n)))
  .replace(/\s*&\s*/g, ' та ');

/** The words as they should be said, still without the Ukrainian stress marks. */
export const readable = (text: string, lang: Lang) => {
  const named = NAMES[lang](spellOut(text.replace(/[‘’ʼ`]/g, '\''), lang));

  return lang === 'uk' ? ukrainian(named) : english(named);
};
