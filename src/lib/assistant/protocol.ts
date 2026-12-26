import type { Lang } from '@/lib/locale';

/**
 * What the page and /api/assistant say to each other: JSON Lines, one event per line.
 * Loaded on every page with the floating menu, so no libraries here.
 */
export const LIMITS = {
  /** Characters in a question: what a fast speaker says in the seconds below. */
  question: 900,
  /** Characters in an answer; about 70 words are asked for, the rest is a safety margin. */
  answer: 900,
  /** Earlier questions sent along with a new one. */
  history: 6,
  /** Seconds in a spoken question. */
  seconds: 45,
  /** Bytes in a recording: 45 s of any browser's format. */
  recording: 1_000_000,
} as const;

/** The voice comes as raw sound: 16-bit little-endian samples, one channel. */
export const SAMPLE_RATE = 22_050;

export const ASSISTANT_ENDPOINT = '/api/assistant';
export const HEAR_ENDPOINT = '/api/assistant/hear';
export const introEndpoint = (lang: Lang) => `/api/assistant/intro/${lang}`;

export type Exchange = { question: string; answer: string };

export type AssistantError = 'invalid' | 'not_configured' | 'rate_limited' | 'busy' | 'declined' | 'failed';

const ERRORS: unknown[] = [
  'invalid', 'not_configured', 'rate_limited', 'busy', 'declined', 'failed',
] satisfies AssistantError[];

export type AssistantEvent =
  /** The language of the answer; comes first. */
  | { type: 'lang'; lang: Lang }
  | { type: 'text'; text: string }
  /** A piece of the voice, base64. */
  | { type: 'audio'; audio: string }
  /** The voice failed; the text goes on. */
  | { type: 'silent' }
  | { type: 'done' }
  | { type: 'error'; error: AssistantError };

/** The same words every time, so they are never invented. facts.test.ts checks them against the site. */
export const INTRO: Record<Lang, string> = {
  en: 'Hi, I’m Oleksandr’s AI assistant. He builds mobile apps with React Native and Expo, and web '
    + 'products with React, Next.js and Vue. Behind him are two and a half years of commercial work and '
    + 'twelve projects. Ask me about any of them.',
  uk: 'Привіт, я штучний інтелект, асистент Олександра. Він створює мобільні застосунки на React Native та Expo і '
    + 'вебпродукти на React, Next.js та Vue. За плечима в нього два з половиною роки комерційної роботи '
    + 'і дванадцять проєктів. Запитайте мене про будь-який із них.',
};

/** Questions to start with. The introduction answers the first one. */
export const SUGGESTIONS: Record<Lang, [string, ...string[]]> = {
  en: ['Tell me about him', 'Which apps has he shipped?', 'When can he start?'],
  uk: ['Розкажи про нього', 'Які застосунки він випустив?', 'Коли він може почати?'],
};

/** Reads an answer line by line as it arrives. */
export async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<AssistantEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();

      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split('\n');

      buffer = done ? '' : lines.pop() ?? '';

      for (const line of lines) {
        if (line.trim()) {
          yield JSON.parse(line) as AssistantEvent;
        }
      }

      if (done) {
        return;
      }
    }
  } finally {
    // Whoever stopped reading does not want the rest.
    reader.cancel().catch(() => {});
  }
}

/** Why a request was turned down. */
export const errorIn = async (response: Response): Promise<AssistantError> => {
  const body = await response.json().catch(() => null) as { error?: unknown } | null;

  return ERRORS.includes(body?.error) ? body?.error as AssistantError : 'failed';
};
