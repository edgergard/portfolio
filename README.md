# Oleksandr Bryksin — portfolio

Personal site of a React Native & frontend developer. The dark home page has the hero with a voice
assistant, Selected work, the Profile cards and Contact. Each card opens a page of its own: `/about`,
`/core-stack`, `/experience`, `/education`, `/certifications` and the CV at `/cv/react-native` and
`/cv/frontend` (web view by default, PDF with `?view=pdf`). All projects are at `/projects`. English
at `/`, Ukrainian under `/uk`.

## Stack

Next.js 16 (App Router, every page prerendered), React 19, TypeScript, Tailwind CSS 3,
motion, three.js with @react-three/fiber, react-hook-form + zod, Resend, Vercel Speed
Insights. Tests: Vitest and Testing Library on jsdom.

## Setup

```sh
npm install
cp .env.example .env.local   # then fill in the values
```

| Variable                          | Used for                                          |
| --------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`            | Canonical links, hreflang, sitemap, Open Graph    |
| `RESEND_API_KEY`                  | Contact form: Resend API key (server only)        |
| `CONTACT_TO_EMAIL`                | Contact form: where messages go                   |
| `CONTACT_FROM`                    | Optional sender (default `onboarding@resend.dev`) |
| `ANTHROPIC_API_KEY`               | 3D models and the assistant's answers: Claude API |
| `GROQ_API_KEY`                    | Spoken questions to the assistant: Groq, free     |

## Scripts

| Command         | What it does                                                   |
| --------------- | -------------------------------------------------------------- |
| `npm run dev`   | Dev server at http://localhost:3000/                           |
| `npm run build` | Type-check and build the production site into `.next/`         |
| `npm start`     | Serve the production build at http://localhost:3000/           |
| `npm test`      | Run the Vitest suite once                                      |
| `npm run lint`  | ESLint (flat config, `eslint.config.mjs`), zero warnings       |
| `npm run voice` | Download the assistant's voice into `voice/`; the build does it |

## Deploy

The site is hosted on Vercel. Import the repository as a Next.js project, set the variables
above in the project's environment settings, and every push builds and deploys
(`vercel.json` only skips builds of commits without Next.js; it cannot skip `main`, which has no
`vercel.json`. Until cut-over, set Ignored Build Step in the Vercel project settings, see the migration plan).

## Notes

- The language is chosen by the URL; the `lang` cookie remembers a switch, so a visitor who
  picked Ukrainian is redirected from `/` to `/uk` (`src/proxy.ts`).
- The 3D scene is lazy-loaded and mounted once the page is idle; without WebGL a CSS
  gradient is shown instead. With `prefers-reduced-motion` the scene and the wine fills keep
  moving at a gentler pace (pointer tilt still works); nothing freezes.
- The assistant reads its answers with [Supertonic 3](https://huggingface.co/supertone-oss-archive/supertonic-3),
  an open model that runs in the site's own function (`src/lib/assistant/voice/`), so the voice costs
  nothing. `scripts/get-voice.mjs` picks one of its ten voices and downloads 145 MB before a build,
  from the build cache when it can; without the files the assistant answers in text. The voice may take
  200 seconds of processor time a day (`budget.ts`), because Vercel's free plan pauses a site after 4
  hours a month. Ukrainian stress and the readings of names and numbers are in `stress.ts`, `readings.ts` and
  `numbers.ts`: a word said wrong is corrected there.
- The Profile cards and their pages follow `src/data/sections.ts`: the order there is the order of the
  cards and of the "next section" links.
- CV PDFs live in `public/cv/`; the previews on the CV card are pictures of their first pages
  (`src/images/cv-*.webp`), so replace them together with the PDFs. The contact form posts to `src/app/api/contact/route.ts`, which mails
  `CONTACT_TO_EMAIL` through Resend.
- Dev tools in `scripts/`: `og-image.mjs` (link-preview image, from a running
  `npm start`; then put the version it prints into `src/lib/metadata.ts`), `record-demo.mjs` (project demo videos), `optimize-images.mjs`,
  `ask-assistant.mjs` (a list of recruiters' questions for the AI assistant; spends Claude tokens).

## Licences of the voice

The sound of the assistant is made by a machine, and it says so itself. The Supertonic 3 model is under
the [BigScience Open RAIL-M licence](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE);
its use restrictions (Attachment A) also bind whoever runs this site or takes the voice from it. The dictionary
of Ukrainian stress comes from [ukrainian-word-stress](https://github.com/lang-uk/ukrainian-word-stress), MIT
(`src/lib/assistant/voice/stress-uk.LICENSE`).
