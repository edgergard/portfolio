# Oleksandr Bryksin — portfolio

Personal site of a React Native & frontend developer in a liquid glass style: a light single
page with a calm dark theme (hero with a refracting glass lens, About, Experience,
Certifications, Selected work, Contact),
a projects archive at `/projects`, and CV pages at `/cv/react-native` and `/cv/frontend`
(web view by default, PDF with `?view=pdf`). English at `/`, Ukrainian under `/uk`.

## Stack

Next.js 16 (App Router, every page prerendered), React 19, TypeScript, Tailwind CSS 3,
motion, react-hook-form + zod, Resend, Vercel Speed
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

## Scripts

| Command         | What it does                                                   |
| --------------- | -------------------------------------------------------------- |
| `npm run dev`   | Dev server at http://localhost:3000/                           |
| `npm run build` | Type-check and build the production site into `.next/`         |
| `npm start`     | Serve the production build at http://localhost:3000/           |
| `npm test`      | Run the Vitest suite once                                      |
| `npm run lint`  | ESLint (flat config, `eslint.config.mjs`), zero warnings       |

## Deploy

The site is hosted on Vercel. Import the repository as a Next.js project, set the variables
above in the project's environment settings, and every push builds and deploys
(`vercel.json` only skips builds of commits without Next.js; it cannot skip `main`, which has no
`vercel.json`. Until cut-over, set Ignored Build Step in the Vercel project settings, see the migration plan).

## Notes

- The language is chosen by the URL; the `lang` cookie remembers a switch, so a visitor who
  picked Ukrainian is redirected from `/` to `/uk` (`src/proxy.ts`).
- Glass surfaces are plain CSS (`.glass`, `.glass-soft`, `.btn-solid` in `styles.css`). The hero
  lens bends its backdrop through an SVG `feDisplacementMap` in Chromium; Safari and Firefox
  show the same lens as frosted glass. Under `prefers-reduced-motion` the lens orb stops turning.
- CV PDFs live in `public/cv/`; the contact form posts to `src/app/api/contact/route.ts`, which mails
  `CONTACT_TO_EMAIL` through Resend.
- Dev tools in `scripts/`: `og-image.mjs` (link-preview image, from a running
  `npm start`), `record-demo.mjs` (project demo videos), `optimize-images.mjs`.
