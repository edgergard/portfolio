import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** The id of the section crossing the middle of the screen, or null (the hero, other pages). */
export const useActiveSection = (ids: string[]) => {
  const [active, setActive] = useState<string | null>(null);
  // The header outlives the page: coming back home brings new sections to watch.
  const pathname = usePathname();

  useEffect(() => {
    setActive(null);

    if (typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        setActive(prev => (isIntersecting ? target.id : prev === target.id ? null : prev));
      });
    }, { rootMargin: '-50% 0px -50% 0px' });

    ids.forEach(id => {
      const el = document.getElementById(id);

      if (el) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [ids, pathname]);

  return active;
};
