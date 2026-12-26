import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliDecompress } from 'node:zlib';

/**
 * Where the stress falls in Ukrainian words. It can't be told from the spelling, and the voice
 * guesses about every third word wrong; an accent after the vowel settles it. Words that are
 * stressed differently in different meanings are not in the dictionary, except for those below.
 */
const FILE = path.join(process.cwd(), 'src/lib/assistant/voice/stress-uk.br');
const ACCENT = '\u0301';
const VOWELS = 'аеиіоуюяєї';
/** How many words apart the marks in the table of contents stand. */
const BLOCK = 64;

/**
 * Our own say: words of the trade that the dictionary lacks, and words with two stresses of which
 * talk about work needs this one. Endings after a slash are other forms with the same stress.
 */
const OWN = `
  адмі́н/а/и/ів адмі́нка/и/у/ою адмінпане́лі адмінпане́ль адмінпорта́л/у/ом/и адмі́нці
  адре́са/и/у/ою адре́сі анімо́ван/ий/а/е/і/у/ого асисте́нт/а/ом/и аудіогі́д/а/ом/у/и/ів ба́ли
  балі́в беке́нд/у/ом/і блюту́з/у/ом бої́в валіда́ція/ї/ю/єю вебзастосу́нк/и/у/ом/ів/ах
  вебзастосу́нок вебпроду́кт/и/у/ом/ів/ах вебпроє́кт/и/у/ом/ів/ами/ах веброзро́бка/и/у/ою
  веброзро́бник/а/ом/и/ів веброзро́бці вебса́йт/у/ом/и/ів/і вебсторі́нка/и/у використа́ння/м
  відповісти́ ві́рші вона́ вони́ всього́ га́джет/и/ів геолока́ція/ї/ю/єю гібри́дно голосові́
  гото́ві де́мо дійшла́ доби́ дя́кую заванта́жень за́вжди закінчи́в закі́нчите закі́нчить за́мість
  за́раз застосу́нк/и/у/ом/ів/ах/ам/ами застосу́нок зв'язко́м зв'язку́ зв'язо́к зокре́ма її́ його́
  йому́ кві́тні кешува́ння/м/ю кого́ коли́ користувача́/м/ми/х користувачі́/в
  кросфункціона́льн/ий/а/і/их/ій/ою/ими ле́ндінг/у/ом/и/ів логува́ння/м ма́буть ма́ю меню́
  ме́сенджер/а/ом/и/ів/і мі́сяці мого́ навча́вся навча́лася налаштува́ння/х/м напряму́ нара́зі
  ни́ми ньо́го ньо́му одного́ онбо́рдинг/у/ом онла́йн основні́ офла́йн охоро́ни пе́ред
  перезаванта́жити перено́сив перепідклю́чення покемо́н/и/ів/ами поми́лка/и/у/ою по́над
  при́клад/и/у/ом/ів при́строї/в причи́ни прода́кшен/у/ом/і про́мпт/и/ів прости́й робо́та/и/у/ою
  робо́ті розповісти́ рока́м рока́ми рока́х ро́ки рокі́в ро́лі росте́ са́ме самості́йно сторі́нки
  тако́ж того́ тому́ точо́к тро́хи усі́ фронте́нд/у/ом/і че́рзі яка́ яку́
`;

const bare = (word: string) => word.split(ACCENT).join('');

const OWN_WORDS = new Map(OWN.trim().split(/\s+/).flatMap(entry => {
  const [first, ...endings] = entry.split('/');
  // An ending takes the place of the last vowel: "робо́та/и" is also "робо́ти".
  const stem = endings.length ? first.replace(/[аеиіоуюяєї]$/, '') : first;

  return [first, ...endings.map(ending => (
    VOWELS.includes(ending[0]) ? stem : first) + ending)].map(word => [bare(word), word]);
}));

/** windows-1251, one byte for a letter. */
const LETTERS = new Map([...new TextDecoder('windows-1251').decode(
  Uint8Array.from({ length: 256 }, (_, i) => i),
)].map((letter, code) => [letter, code]));

type Dictionary = {
  /**
   * Sorted words, each as: how many letters it shares with the previous one, how many vowels stand
   * before the accent, the rest of the letters, a line break.
   */
  words: Buffer;
  /** Every BLOCK-th word in full, and where the entry after it starts. */
  marks: { word: string; vowels: number; next: number }[];
};

const read = async (): Promise<Dictionary> => {
  const words = await promisify(brotliDecompress)(await readFile(FILE));
  const decoder = new TextDecoder('windows-1251');
  const current = new Uint8Array(256);
  const marks: Dictionary['marks'] = [];

  for (let at = 0, count = 0; at < words.length; count += 1) {
    const vowels = words[at + 1];
    let length = words[at];

    for (at += 2; words[at] !== 10; at += 1) {
      current[length] = words[at];
      length += 1;
    }

    at += 1;

    if (count % BLOCK === 0) {
      marks.push({ word: decoder.decode(current.subarray(0, length)), vowels, next: at });
    }
  }

  return { words, marks };
};

let dictionary: Promise<Dictionary> | undefined;

/** Loads the dictionary once per server instance. */
export const loadStress = () => {
  dictionary ??= read().catch(error => {
    dictionary = undefined;
    throw error;
  });

  return dictionary;
};

/** How many vowels stand up to the accent, the stressed one included. */
const vowelsIn = ({ words, marks }: Dictionary, word: string) => {
  let low = 0;
  let high = marks.length - 1;

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);

    if (marks[middle].word <= word) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  const mark = marks[low];

  if (mark.word === word) {
    return mark.vowels;
  }

  const wanted = [...word].map(letter => LETTERS.get(letter) ?? 0);
  const current = [...mark.word].map(letter => LETTERS.get(letter) ?? 0);

  for (let at = mark.next, left = BLOCK - 1; left > 0 && at < words.length; left -= 1) {
    const vowels = words[at + 1];
    let length = words[at];

    for (at += 2; words[at] !== 10; at += 1) {
      current[length] = words[at];
      length += 1;
    }

    at += 1;

    if (length === wanted.length && wanted.every((letter, i) => letter === current[i])) {
      return vowels;
    }
  }

  return 0;
};

const accented = (word: string, from: string) => {
  // The accent goes where it stands in the lowercase word, capitals stay.
  const at = from.indexOf(ACCENT);

  return at < 0 ? word : word.slice(0, at) + ACCENT + word.slice(at);
};

/** "То́го" after a preposition, "того́" without one. */
const AFTER_PREPOSITION = new RegExp(
  '((?<![а-яіїєґ])(?:без|біля|в|від|для|до|за|з|із|зі|крім|на|над|по|під|після|при|у|через)\\s+)'
  + '(т|ць)(о)(го|му)(?![а-яіїєґ\'])', 'gi',
);

/** Puts the accent into every word whose stress is known; words with an accent stay as they are. */
export const markStress = (text: string, words: Dictionary) =>
  text.replace(AFTER_PREPOSITION, `$1$2$3${ACCENT}$4`).replace(/[а-яіїєґ\u0301]+(?:'[а-яіїєґ\u0301]+)*/gi, word => {
    const lower = word.toLowerCase();
    const own = OWN_WORDS.get(lower);

    if (own) {
      return accented(word, own);
    }

    if (word.includes(ACCENT) || [...lower].filter(letter => VOWELS.includes(letter)).length < 2) {
      return word;
    }

    let left = vowelsIn(words, lower);

    if (!left) {
      return word;
    }

    const at = [...lower].findIndex(letter => {
      left -= VOWELS.includes(letter) ? 1 : 0;

      return left === 0;
    });

    return word.slice(0, at + 1) + ACCENT + word.slice(at + 1);
  });
