import { getCache } from '@vercel/functions';

/**
 * How much of the server's processor the voice may take in a day. The voice costs no money, but on
 * Vercel's free plan a site that uses more than 4 hours of processor time a month is paused, so
 * the voice stops first and the answers go on as text. Shared by all instances through Vercel's
 * runtime cache, which is free as well; elsewhere each server counts for itself.
 */
export const DAY_SECONDS = 240;
/** Taken before an answer is read, corrected afterwards: a usual answer takes about this much. */
const USUAL = 12;
const PATIENCE_MS = 500;
const TWO_DAYS = 2 * 24 * 60 * 60;

let day = '';
/** Seconds spent today, as far as this instance knows. */
let known = 0;

const inTime = <T>(work: Promise<T>): Promise<T | undefined> => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<undefined>(resolve => {
    timer = setTimeout(() => resolve(undefined), PATIENCE_MS);
  });

  // Without the shared count this instance's own one does.
  return Promise.race([work.catch(() => undefined), late]).finally(() => clearTimeout(timer));
};

const shared = () => getCache({ namespace: 'assistant-voice' });

/** Brings in what the other instances have spent. */
const look = async () => {
  const today = new Date().toISOString().slice(0, 10);

  if (today !== day) {
    day = today;
    known = 0;
  }

  const spent = Number(await inTime(Promise.resolve().then(() => shared().get(today))));

  known = Math.max(known, Number.isFinite(spent) ? spent : 0);
};

const add = async (seconds: number) => {
  known = Math.max(0, known + seconds);
  await inTime(Promise.resolve().then(() => shared().set(day, known, { ttl: TWO_DAYS })));
};

/** Takes time for one answer; null when the day's time is over, otherwise tells what it took. */
export const reserve = async (): Promise<((used: number) => Promise<void>) | null> => {
  await look();

  if (known + USUAL > DAY_SECONDS) {
    return null;
  }

  await add(USUAL);

  return async used => {
    await look();
    await add(used - USUAL);
  };
};
