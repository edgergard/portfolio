# Voice Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The assistant's menu answers real questions about Oleksandr, by voice or text, instead of the prepared demo answers.

**Architecture:** Three routes under `/api/assistant` (answer, hear, intro) share one JSON Lines format. Claude's words are streamed to the page and into the voice at the same time. The browser records with `MediaRecorder` and plays 24 kHz PCM through Web Audio, which also gives the loudness for the rings.

**Tech Stack:** Next.js 16 route handlers, `@anthropic-ai/sdk`, `ai` 7 through Vercel AI Gateway, zod 3, Web Audio, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-voice-assistant-design.md`

## Global Constraints

- Facts only from `cv.ts`, `content.ts`, `projects.ts` and the translations.
- Models: `claude-sonnet-5-6` at low effort, `openai/gpt-transcribe`, `elevenlabs/eleven-v4-turbo`; each is one constant.
- Question: 500 characters, 45 s. History: the last 6 questions and answers, quoted inside the question.
- Limits: 20 questions per visitor in 10 minutes, 300 a day per instance; same origin only.
- A recording ends after 1.6 s of silence, a second press, or 45 s.
- Nothing sounds or asks for the microphone before a press. Questions are never stored or logged.
- Do not change `glass.css`, `Lens.tsx`, `rateLimit.ts`, `sameOrigin.ts`, `src/components/Studio`, `src/lib/model3d`.

## Review Focus

1. The voice dies in the middle of an answer: the rest of the answer is shown as text and the button frees up.
2. A press on Stop, or a new question, while the last answer is still arriving: nothing of the old answer sounds or shows afterwards.
3. The visitor refuses the microphone, has none, or says nothing: one line says so and the field still works.
4. The answer arrives in pieces that split a word, a PCM sample or a JSON line.
5. A long or off-format answer from Claude (no language line, markdown, square brackets): it is cleaned and cut, not read aloud as is.

---

### Task 1: What it knows and what it is told

**Files:** create `src/lib/assistant/facts.ts`, `src/lib/assistant/prompt.ts`, `src/lib/assistant/protocol.ts`, tests beside them.

**Interfaces, produces:**
- `FACT_SHEET: string`
- `SYSTEM_PROMPT: string`, `userMessage(input: { question: string; history: Exchange[]; lang: Lang }): string`
- `LIMITS = { question: 500, answer: 900, history: 6, seconds: 45, recording: 3_000_000 }`
- `type Exchange = { question: string; answer: string }`
- `type AssistantEvent = { type: 'lang'; lang: Lang } | { type: 'text'; text: string } | { type: 'audio'; audio: string } | { type: 'silent' } | { type: 'done' } | { type: 'error'; error: AssistantError }`
- `type AssistantError = 'invalid' | 'not_configured' | 'rate_limited' | 'busy' | 'declined' | 'failed'`
- `INTRO: Record<Lang, string>`, `SUGGESTIONS: Record<Lang, string[]>`, `readLines(body): AsyncGenerator<AssistantEvent>`

- [ ] Tests: the sheet has every job, project, certificate, skill, education line and contact; it has no phone number that the site does not show; the introduction agrees with `FACTS`; `userMessage` strips `<` and `>` and quotes the history; `readLines` survives lines and letters cut in two.
- [ ] Implement, run `npx vitest run src/lib/assistant`, commit.

### Task 2: `POST /api/assistant`

**Files:** create `src/lib/assistant/speech.ts`, `src/lib/assistant/answer.ts`, `src/app/api/assistant/route.ts` and `route.test.ts`; modify `vercel.json`.

**Interfaces, produces:**
- `speak(text: string | AsyncIterable<string>, lang: Lang, onAudio: (pcm: Uint8Array) => void, signal: AbortSignal): Promise<void>`; rejects when no sound came in time or the voice failed
- `createAnswer(onLang, onText)` with `take(delta)` and `end()`: reads the language line, drops `[...]` and markdown, cuts at `LIMITS.answer`

- [ ] Tests: text and audio lines in order, then `done`; `voice: false` makes no voice; a failed voice gives `silent` and the whole text; refusal gives `declined`; limits, origin, size, missing key; an abort stops both services.
- [ ] Implement, run the tests, commit.

### Task 3: Introduction and hearing

**Files:** create `src/app/api/assistant/intro/[lang]/route.ts`, `src/app/api/assistant/hear/route.ts`, tests.

- `GET /api/assistant/intro/en|uk`: made on the first request and kept until the next release (static route, empty `generateStaticParams`); throws when the voice fails, so a failure is never kept.
- `POST /api/assistant/hear`: raw recording in, `{ text }` out, `''` when nothing was said.

- [ ] Tests, implementation, commit.

### Task 4: The browser's side

**Files:** create in `src/components/Assistant`: `voice/player.ts`, `voice/recorder.ts`, `voice/timing.ts`, `useVoice.ts`, tests; modify `context.ts`, `AssistantProvider.tsx`; delete `demo/`.

**Interfaces, produces:**
- `createPlayer(context: AudioContext): Player` with `add(base64)`, `end()`, `stop()`, `position()`, `length()`, `finished()`, `level()`
- `record(options): Recording` with `done: Promise<Blob | null>`, `finish()`, `cancel()`, `level()`
- `spokenAt(words, at, length, whole): number`
- `useVoice()` returns `{ status, turns, level, notice, sound, setSound, ask, introduce, talk, stop }`; `Status` gains `'writing'`

- [ ] Tests for the five Review Focus lines, implementation, commit.

### Task 5: The menu

**Files:** modify `Captions.tsx`, `AssistantDock.tsx`, `HeroAssistant.tsx`, `Suggestions.tsx`, `AskBar.tsx`, `assistant.css`, both translation files; create `SoundSwitch.tsx`, `Notice.tsx`, `scripts/ask-assistant.mjs`.

- [ ] Sound switch in both menus, one line for errors, one line about AI services, both languages.
- [ ] Screenshots in both themes, on a phone, in both languages, with reduced motion, against local stand-ins of the services.
- [ ] Whole suite, `tsc`, `eslint`, `next build`; independent review; commit.
