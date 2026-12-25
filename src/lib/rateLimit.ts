/**
 * Best-effort, per-server-instance rate limits: enough for people, a speed bump for scripts.
 * (Serverless instances don't share them; the quota of the service behind is the hard ceiling:
 * Resend's for the contact form, the spend limit in the Claude Console for the 3D models.)
 */
export const createRateLimit = ({ windowMs, max }: { windowMs: number; max: number }) => {
  const recent = new Map<string, number[]>();

  return {
    /** Says whether the key is over the limit. Only calls let through count, so waiting always helps. */
    limited: (key: string, now = Date.now()) => {
      const hits = (recent.get(key) ?? []).filter(t => now - t < windowMs);

      const over = hits.length >= max;

      recent.set(key, over ? hits : [...hits, now]);

      return over;
    },
    /** Clears the limiter (tests). */
    reset: () => recent.clear(),
  };
};

export const WINDOW_MS = 10 * 60 * 1000;

/** Contact form messages per visitor per window. */
export const MAX_PER_WINDOW = 5;

const contact = createRateLimit({ windowMs: WINDOW_MS, max: MAX_PER_WINDOW });

export const rateLimited = contact.limited;
export const resetRateLimit = contact.reset;
