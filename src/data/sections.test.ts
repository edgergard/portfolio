import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '../translations/en.json';
import ua from '../translations/ua.json';
import { SKILLS } from './content';
import { nextSection, SECTIONS, STACK_HIGHLIGHTS } from './sections';

describe('profile sections', () => {
  it('keeps the chosen six, in the chosen order', () => {
    expect(SECTIONS.map(s => s.id))
      .toEqual(['about', 'core-stack', 'experience', 'education', 'certifications', 'cv']);
  });

  it('has a page for every card, and its title in both languages', () => {
    for (const { path, titleKey } of SECTIONS) {
      const page = path.replace('/cv/react-native', '/cv/[variant]');

      expect(existsSync(`src/app/[lang]${page}/page.tsx`), path).toBe(true);
      expect(en).toHaveProperty(titleKey);
      expect(ua).toHaveProperty(titleKey);
    }
  });

  it('leads from each page to the next card, and nowhere from the last one', () => {
    const following = SECTIONS.slice(1).map(s => s.id);

    expect(SECTIONS.map(s => nextSection(s.id)?.id)).toEqual([...following, undefined]);
  });

  it('names only skills that the Core stack page lists', () => {
    const skills = SKILLS.flatMap(g => g.items);

    expect(STACK_HIGHLIGHTS.filter(name => !skills.includes(name))).toEqual([]);
    expect(new Set(STACK_HIGHLIGHTS).size).toBe(STACK_HIGHLIGHTS.length);
  });
});
