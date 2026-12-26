import { getCache } from '@vercel/functions';

/**
 * How much of the server's processor the voice may take in a day. The voice costs no money, but on
 * Vercel's free plan an account that uses more than 4 hours of processor time a month is paused, so
 * the voice stops first and the answers go on as text. Shared by all instances through Vercel's
 * runtime cache, which is free as well; elsewhere each server counts for itself.
 */
export const DAY_SECONDS = 200;
/** Taken before an answer is read, corrected afterwards: a usual answer takes about this much. */
const USUAL = 10;
const PATIENCE_MS = 700;
const TWO_DAYS = 2 * 24 * 60 * 60;
/** A key that is always there once the cache has worked. */
const MARK = 'mark';

let day = '';
/** Seconds spent today by everybody, as last seen; null until the cache has told. */
let shared: number | null = null;
/** Seconds spent here that the cache does not know about yet. */
let owed = 0;

const inTime = <T>(work: () => Promise<T>): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<null>(resolve => {
    timer = setTimeout(() => resolve(null), PATIENCE_MS);
  });

  return Promise.race([Promise.resolve().then(work).catch(() => null), late])
    .finally(() => clearTimeout(timer));
};

const cache = () => getCache({ namespace: 'assistant-voice' });

const get = async (key: string) => {
  const value = await inTime(() => cache().get(key));

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const set = (key: string, value: number) =>
  inTime(() => cache().set(key, value, { ttl: TWO_DAYS }));

/** What everybody has spent today; null when that can't be told. */
const ask = async (): Promise<number | null> => {
  const spent = await get(day);

  if (spent !== null || shared !== null) {
    return spent;
  }

  // The cache says the same when nothing was spent today and when it could not look. If a mark
  // written now can be read back, it works, and a second "nothing" is the truth.
  await set(MARK, 1);

  return await get(MARK) === null ? null : await get(day) ?? 0;
};

/** Whether the last look at the cache succeeded. */
let seen = false;

/** Seconds spent today, by all as far as is known; null when it isn't. */
const look = async () => {
  const today = new Date().toISOString().slice(0, 10);

  if (today !== day) {
    day = today;
    shared = null;
    owed = 0;
  }

  const spent = await ask();

  seen = spent !== null;

  if (spent !== null) {
    shared = Math.max(shared ?? 0, spent);
  }

  return shared === null ? null : shared + owed;
};

const add = async (seconds: number) => {
  owed += seconds;

  // Written without having seen the count, this would wipe out what the others have spent.
  if (seen) {
    shared = Math.max(0, (shared ?? 0) + owed);
    owed = 0;
    await set(day, shared);
  }
};

let line: Promise<unknown> = Promise.resolve();

/** One after another, so that no answer writes over another one's count. */
const inLine = <T>(work: () => Promise<T>): Promise<T> => {
  const turn = line.then(work);

  line = turn.catch(() => {});

  return turn;
};

/**
 * Takes time for one answer. Null when the day's time is over or nobody can tell how much is left;
 * otherwise a function to tell what the answer took.
 */
export const reserve = (): Promise<((used: number) => Promise<void>) | null> => inLine(async () => {
  const spent = await look();

  if (spent === null || spent + USUAL > DAY_SECONDS) {
    return null;
  }

  await add(USUAL);

  return used => inLine(async () => {
    await look();
    await add(used - USUAL);
  });
});
