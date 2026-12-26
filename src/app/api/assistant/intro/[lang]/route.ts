import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { INTRO, type AssistantEvent } from '@/lib/assistant/protocol';
import { record, toBase64 } from '@/lib/assistant/speech';
import { voiceInstalled } from '@/lib/assistant/voice/engine';
import { isLang, LOCALES } from '@/lib/locale';

/**
 * The introduction, read aloud. The words never change, so they are read while the site is being
 * built and served as a file: visitors hear it at once, and it takes nothing from the voice's day.
 * A build that has no voice files makes an introduction in text only. Vercel may lose the file, a
 * month without listeners is enough, and then calls this route again.
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => LOCALES.map(lang => ({ lang }));

const voiceOf = async (text: string, lang: (typeof LOCALES)[number]): Promise<AssistantEvent[]> => {
  if (!voiceInstalled()) {
    return [{ type: 'silent' }];
  }

  try {
    return (await record(text, lang)).map(sound => ({ type: 'audio', audio: toBase64(sound) }));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Assistant: the introduction has no voice.', error instanceof Error ? error.message : error);

    // An answer would be kept for a year, a failure is not: the next visitor may be luckier.
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
      throw error;
    }

    return [{ type: 'silent' }];
  }
};

type Context = { params: Promise<{ lang: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { lang } = await params;

  if (!isLang(lang)) {
    return Response.json({ error: 'failed' }, { status: 404 });
  }

  const text = INTRO[lang];
  const events: AssistantEvent[] = [
    { type: 'lang', lang }, { type: 'text', text }, ...await voiceOf(text, lang), { type: 'done' },
  ];

  return new Response(events.map(event => `${JSON.stringify(event)}\n`).join(''), {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  });
}
