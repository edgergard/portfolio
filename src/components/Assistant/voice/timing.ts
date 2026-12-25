/** How long a word takes to say, in letters: a pause at the end of a clause counts too. */
const weight = (word: string) =>
  word.length + 1.6 + (/[.!?…]["»”)]?$/.test(word) ? 6 : /[,:;—]$/.test(word) ? 3 : 0);

/** Seconds per letter of an unhurried voice, until the whole recording tells the true pace. */
const PACE = 0.062;

type Moment = {
  words: string[];
  /** Seconds of the voice heard so far. */
  at: number;
  /** Seconds of the voice, once all of it has arrived. */
  total?: number;
};

/** How many words the voice has started by now. */
export const spokenAt = ({ words, at, total }: Moment) => {
  const weights = words.map(weight);
  const pace = total ? total / weights.reduce((sum, one) => sum + one, 0) : PACE;
  let start = 0;
  let count = 0;

  while (count < words.length && (start < at || count === 0)) {
    start += weights[count] * pace;
    count += 1;
  }

  return at > 0 ? count : 0;
};
