# Voice assistant: design

Date: 2026-12-25 · Status: approved by the owner on 2026-12-25, with Claude Sonnet 5.6; voice and hearing made free of charge on 2026-12-26 at the owner's word

## Intent

A recruiter opens the site, presses one button and hears who Oleksandr is. They ask a question out loud or type it, and get a short, true answer aloud and in text. It answers only about Oleksandr's work: his experience, his projects, his profession. It also shows, by being there, that he can put AI into a product.

It has failed if it invents a fact, chats about anything at all at the owner's expense, or makes a sound nobody asked for.

## Decided by the owner

- The assistant's menu takes the right half of the first screen. On scroll it moves into a floating menu in the bottom right corner.
- Questions by voice or text. Personal and off-topic questions are declined.
- Way of talking: question and answer. The visitor records a question, Claude answers, a voice reads the answer. Not a live call, not the browser's own voices.
- Look of the voice: thin rings around the button on the page's own background, which the voice bends; a glass microphone flies to the corner. Until 2026-12-31 the rings lay on a wine panel; the wine is kept for the sections below, so that the first screen and the projects do not run into each other.
- Only the Claude API may cost money. Voice and hearing must be free (2026-12-26; until then both were to go through Vercel AI Gateway).
- The voice is Supertonic's F1, an even woman's voice, picked by ear out of ten (2026-12-26). It reads both languages.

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
| **Speech to text, Claude, text to speech (chosen)** | Text and voice share one brain and one set of rules; text still works when the voice does not. About three seconds to the first sound. |
| Live voice agent | Feels like a call, but costs several times more, holds the microphone open and is harder to keep on topic. The owner declined it. |
| The browser's own voices | Free, but robotic, and many devices have no Ukrainian voice. The owner declined it. |

## How it works

1. **Listening.** A press starts recording. It ends by itself after 1.6 s of silence, by a second press, or after 45 s. The recording goes to `POST /api/assistant/hear`, which returns the text. The visitor sees what was heard.
2. **Answering.** `POST /api/assistant` takes `{ question, history, lang, voice }` and streams JSON Lines: `text` pieces, `audio` pieces, then `done` or `error`. Claude's words go into the voice as they are written, so the sound starts before the answer is finished.
3. **Introducing.** `GET /api/assistant/intro/en` (or `uk`) streams the same lines for the fixed text. It is recorded while the site is being built and served as a file.
4. **Playing.** The browser plays the pieces through Web Audio, which also gives the loudness for the rings. Words light up in step with the sound.

**Without voice** (its time for the day is over, its files are missing, sound turned off) the same answer comes as text. Without a microphone, or when it is refused, the field stays and one line says why. Nothing makes a sound or asks for the microphone before a press.

**Sound switch:** a speaker button in both menus; off means no voice is made. The choice is remembered.

| Part | Made by | Price |
|---|---|---|
| Hearing | `whisper-large-v3` on Groq's free plan, by `GROQ_API_KEY`; without a card Groq answers "too many requests" instead of sending a bill | free |
| Answer | Claude Sonnet 5.6, low effort, by the site's `ANTHROPIC_API_KEY` | well under $0.01, the fact sheet is cached |
| Voice | Supertonic 3, an open model, in the site's own function (`src/lib/assistant/voice/`) | free, but takes processor time |

Sonnet rather than Opus because a visitor waits for the first sound and the answers are short retellings of a fact sheet; the model is one constant to change. If a safety check stops an answer, the API retries it on another Claude model.

**The voice.** Of the open models looked at, only Supertonic 3 reads both English and Ukrainian well, is light enough for a processor without a graphics card, and may be used on a site like this. It is downloaded before each build (145 MB, pinned by hash), partly in smaller numbers so that the function stays under Vercel's 250 MB. Sentences are read one by one as Claude finishes them, about twice as fast as they are played. Three things are done to the text first: names, numbers, years, email and phone are written as they are said; Ukrainian words get their stress from a dictionary; and words the dictionary lacks or gets wrong are on our own list.

## Limits

- A question is at most 45 s, or 900 characters, which is what a fast speaker says in that time; the last six questions and answers are sent along.
- Earlier answers come back from the browser, so they are passed to Claude as quoted text inside the question, never as its own words.
- 20 questions per visitor in 10 minutes and 300 a day per server instance, by the site's `createRateLimit`; only requests from the site itself.
- Money: the spend limit in the Claude Console. When it is reached the assistant says it is unavailable and shows the contacts.
- The voice takes at most 200 seconds of processor time a day, about 20 to 25 answers, counted across the server's instances; when the count can't be read, there is no voice. Vercel's free plan pauses the whole site after 4 hours a month, so the voice stops first and the answers go on as text.
- One server reads two answers at a time; a third one comes as text. A voice that keeps the visitor waiting for more than 6 seconds gives up, and words it has not begun to say after 3.5 seconds are shown without it.
- Hearing: 100 recordings a day, well inside Groq's free plan. After that questions are typed.
- Questions and recordings are not stored or logged by the site. A line in the menu says that AI services process them.

## Left to the builder

File layout inside `src/lib/assistant`, `src/components/Assistant` and `src/app/api/assistant`; the recording format per browser (Safari records MP4, others WebM); how words are timed to the sound; exact wording of errors in both languages.

## How we know it works

- Unit tests: the fact sheet holds every job, project and contact from the data; the request limits; the stream reader; each failure falls back as described.
- A list of about 50 questions in both languages (facts, traps, personal, off-topic, attempts to break the rules; `scripts/ask-assistant.mjs`) is asked of the real model before release, and the answers are read against the fact sheet.
- By hand on an iPhone and an Android phone: recording, sound with the ring switch off, Stop. First sound within three seconds.

## Needed from the owner

1. `ANTHROPIC_API_KEY` in the Vercel project with a spend limit in the Claude Console (the same key the 3D models use).
2. `GROQ_API_KEY` in the Vercel project: a free account at console.groq.com, no card, with Zero Data Retention turned on in its data controls.

## Not in scope

Live calls, a copy of the owner's voice, saving conversations, booking meetings, answers from outside the site.
