import { describe, expect, it } from 'vitest';
import css from '../../styles.css?raw';

const block = (selector: string) => {
  // The last rule for the selector is its own block (earlier hits are shared selector lists).
  const start = css.lastIndexOf(`${selector} {`);

  return css.slice(start, css.indexOf('}', start));
};

/** The first rule for a selector (the phone and dark-theme overrides come later). */
const firstBlock = (selector: string) => {
  const start = css.indexOf(`${selector} {`);

  return css.slice(start, css.indexOf('}', start));
};

describe('liquid glass styles', () => {
  it('frosts glass panels with a blur, a bright rim and a top highlight', () => {
    const glass = firstBlock('.glass');

    expect(glass).toMatch(/backdrop-filter: blur\(\d+px\) saturate\(/);
    expect(glass).toMatch(/border: 1px solid var\(--glass-rim\)/);
    expect(glass).toMatch(/inset 0 1px 0 var\(--glass-hl\)/);
  });

  it('bends the backdrop through the SVG filter only where the lens is marked to refract', () => {
    expect(firstBlock('.lens')).not.toMatch(/url\(/);
    expect(block('.lens[data-refract]')).toMatch(/backdrop-filter: url\(#lens-refract\)/);
  });

  it('turns the lens orb slowly and stops it under reduced motion', () => {
    expect(firstBlock('.lens-orb')).toMatch(/animation: lens-orb \d+s/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*{\s*\.lens-orb\s*{\s*animation: none/);
  });
});

describe('page scrollbar thumb', () => {
  it('is a small ink glass pill that darkens on hover', () => {
    const thumb = block('.scroll-thumb');

    expect(thumb).toMatch(/border-radius: 9999px/);
    expect(thumb).toMatch(/background-color: rgb\(var\(--c-ink\) \/ 0\.\d+\)/);
  });

  it('hides the native page scrollbar for fine pointers only', () => {
    expect(css).toMatch(/@media \(pointer: fine\)\s*{\s*html\s*{\s*scrollbar-width:\s*none;?\s*}\s*html::-webkit-scrollbar\s*{\s*display:\s*none;?\s*}/);
  });
});

/** Source text of a component, for checking its module directives and imports. */
const sources = import.meta.glob(
  [
    '../components/layout/{Reveal,Section}.tsx',
    '../components/ui/{Button,Badge,ChunkBoundary}.tsx',
    '../components/Hero/HeroLens.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const source = (path: string) => {
  const text = sources[`../components/${path}`];

  if (text === undefined) {
    throw new Error(`no source for ${path}`);
  }

  return text;
};

const isClient = (text: string) => /^\s*['"]use client['"];?/.test(text);

describe('client islands', () => {
  it('reveals with CSS and an IntersectionObserver, without an animation library', () => {
    expect(source('layout/Reveal.tsx')).not.toMatch(/from '(motion|framer-motion)[^']*'/);
    expect(source('layout/Reveal.tsx')).toMatch(/new IntersectionObserver/);
  });

  it('keeps the reveal curve: 12px lift, 0.5s ease-out, fade only under reduced motion', () => {
    const ease = String.raw`0\.5s cubic-bezier\(0, 0, 0\.58, 1\)`;

    expect(css).toMatch(new RegExp(
      String.raw`\[data-reveal\] \{\s*opacity: 0;\s*transform: translateY\(12px\);[^}]*opacity ${ease}[^}]*transform ${ease}`,
    ));
    expect(css).toMatch(/\[data-reveal\]\[data-shown\] \{\s*opacity: 1;\s*transform: none;/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\[data-reveal\] \{\s*transform: none;/);
  });

  it('keeps Section and Badge as Server Components', () => {
    expect(source('layout/Section.tsx')).not.toMatch(/['"]use client['"]/);
    expect(source('ui/Badge.tsx')).not.toMatch(/['"]use client['"]/);
  });

  it('marks the components with hooks, state or browser APIs as client', () => {
    for (const path of [
      'layout/Reveal.tsx',
      'ui/Button.tsx',
      'ui/ChunkBoundary.tsx',
      'Hero/HeroLens.tsx',
    ]) {
      expect(isClient(source(path)), path).toBe(true);
    }
  });
});
