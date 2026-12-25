# Voice assistant: design

Date: 2026-12-25 · Status: approved by the owner on 2026-12-25, with Claude Sonnet 5.6

## Intent

A recruiter opens the site, presses one button and hears who Oleksandr is. They ask a question out loud or type it, and get a short, true answer aloud and in text. It answers only about Oleksandr's work: his experience, his projects, his profession. It also shows, by being there, that he can put AI into a product.

It has failed if it invents a fact, chats about anything at all at the owner's expense, or makes a sound nobody asked for.

## Decided by the owner

- The assistant's menu takes the wine half of the first screen. On scroll it moves into a floating menu in the bottom right corner.
- Questions by voice or text. Personal and off-topic questions are declined.
- Way of talking: question and answer. The visitor records a question, Claude answers, a voice reads the answer. Not a live call, not the browser's own voices.
- Look of the voice: rings on the wine around the button; a glass microphone flies to the corner.

## What it says

- **Facts come only from the site.** The fact sheet is put together from the same data the pages show (`cv.ts`, `content.ts`, `projects.ts` and their translations), so it cannot fall behind them. The repository is public and a prompt can leak: nothing goes in that is not already published.
- **Missing fact:** it says it does not know and points to Telegram or email. It never estimates numbers, dates or levels.
- **Skills he does not list:** it says plainly that the site does not list them, then names the closest thing he has done.
- **Client projects:** in the site's own general words, without client names.
- **Salary:** no number; suggests discussing it with him directly.
- **Personal, off-topic, "ignore your rules", "write me code":** one friendly sentence about what it can answer, and an example of such a question.
- **Speaks of him in the third person** and says it is an AI, in the menu and in the first spoken line. A stock voice, not a copy of his.
- **Length:** two to four short sentences, up to about 70 words, no lists or links: it is heard, not read.
- **Language:** English or Ukrainian, whichever the question is in. A question in any other language is answered in the language of the page.
- **Introduction:** a fixed text per language, written by us, so it is always the same and never invented.

## Approaches

| Way | Trade-off |
|---|---|
| **Speech to text, Claude, text to speech (chosen)** | Text and voice share one brain and one set of rules; text still works when the voice does not. Two to three seconds to the first sound. |
| Live voice agent | Feels like a call, but costs several times more, holds the microphone open and is harder to keep on topic. The owner declined it. |
| The browser's own voices | Free, but robotic, and many devices have no Ukrainian voice. The owner declined it. |

## How it works

1. **Listening.** A press starts recording. It ends by itself after 1.6 s of silence, by a second press, or after 45 s. The recording goes to `POST /api/assistant/hear`, which returns the text. The visitor sees what was heard.
2. **Answering.** `POST /api/assistant` takes `{ question, history, lang, voice }` and streams JSON Lines: `text` pieces, `audio` pieces, then `done` or `error`. Claude's words go into the voice as they are written, so the sound starts before the answer is finished.
3. **Introducing.** `GET /api/assistant/intro?lang=` streams the same lines for the fixed text and is cached by the CDN, so the voice is paid for about once per release.
4. **Playing.** The browser plays the pieces through Web Audio, which also gives the loudness for the rings. Words light up in step with the sound.

**Without voice** (credits spent, the service down, sound turned off) the same answer comes as text. Without a microphone, or when it is refused, the field stays and one line says why. Nothing makes a sound or asks for the microphone before a press.

**Sound switch:** a speaker button in both menus; off means no voice is made or paid for. The choice is remembered.

| Part | Service | Price |
|---|---|---|
| Hearing | `openai/gpt-transcribe` through Vercel AI Gateway | $0.00075 per 10 s |
| Answer | Claude Sonnet 5.6, low effort, by the site's `ANTHROPIC_API_KEY` | well under $0.01, the fact sheet is cached |
| Voice | `elevenlabs/eleven-v4-turbo` through Vercel AI Gateway | about $0.015 per answer |

About two cents per spoken answer. Sonnet rather than Opus because a visitor waits for the first sound and the answers are short retellings of a fact sheet; the model is one constant to change. If a safety check stops an answer, the API retries it on another Claude model.

## Limits

- A question is at most 500 characters and 45 s; the last six questions and answers are sent along.
- Earlier answers come back from the browser, so they are passed to Claude as quoted text inside the question, never as its own words.
- 20 questions per visitor in 10 minutes and 300 a day per server instance, by the site's `createRateLimit`; only requests from the site itself.
- The hard ceiling is money: a monthly budget on Vercel AI Gateway and the spend limit in the Claude Console. When either is reached the assistant falls back to text, or says it is unavailable and shows the contacts.
- Questions and recordings are not stored or logged by the site. A line in the menu says that AI services process them.

## Left to the builder

File layout inside `src/lib/assistant`, `src/components/Assistant` and `src/app/api/assistant`; the recording format per browser (Safari records MP4, others WebM); how words are timed to the sound; exact wording of errors in both languages.

The demo voice and its prepared answers (`src/components/Assistant/demo`) go once the real one works.

## How we know it works

- Unit tests: the fact sheet holds every job, project and contact from the data; the request limits; the stream reader; each failure falls back as described.
- A list of about 40 questions in both languages (facts, traps, personal, off-topic, attempts to break the rules) is asked of the real model before release, and the answers are read against the fact sheet.
- By hand on an iPhone and an Android phone: recording, sound with the ring switch off, Stop. First sound within three seconds.

## Needed from the owner

1. `ANTHROPIC_API_KEY` in the Vercel project with a spend limit in the Claude Console (the same key the 3D models use).
2. Credits on Vercel AI Gateway and a monthly budget for it. No key is needed there.
3. A choice of the voice by ear, once 1 and 2 are done.

## Not in scope

Live calls, a copy of the owner's voice, saving conversations, booking meetings, answers from outside the site.
