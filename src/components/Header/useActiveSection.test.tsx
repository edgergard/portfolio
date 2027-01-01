import { act, renderHook } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { afterEach, expect, it, vi } from 'vitest';
import { useActiveSection } from './useActiveSection';

const IDS = ['projects', 'contact'];

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('watches the sections of the page that is open now, since the header stays between pages', () => {
  const observed: string[][] = [];
  let report: IntersectionObserverCallback = () => {};

  vi.stubGlobal('IntersectionObserver', class {
    private readonly mine: string[] = [];

    constructor(callback: IntersectionObserverCallback) {
      report = callback;
      observed.push(this.mine);
    }

    observe(el: Element) {
      this.mine.push(el.id);
    }

    disconnect() {}
  });

  vi.mocked(usePathname).mockReturnValue('/experience');
  const { result, rerender } = renderHook(() => useActiveSection(IDS));

  expect(observed).toEqual([[]]);

  document.body.innerHTML = '<section id="projects"></section><section id="contact"></section>';
  vi.mocked(usePathname).mockReturnValue('/');
  rerender();
  expect(observed[observed.length - 1]).toEqual(IDS);

  act(() => report([{ target: document.getElementById('projects'), isIntersecting: true } as never], null as never));
  expect(result.current).toBe('projects');

  vi.mocked(usePathname).mockReturnValue('/experience');
  rerender();
  expect(result.current).toBeNull();
});
