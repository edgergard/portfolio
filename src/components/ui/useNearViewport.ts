import { useEffect, useRef, useState } from 'react';

/** True once the element comes within `margin` of the viewport (true at once without IntersectionObserver). */
export const useNearViewport = (margin: string) => {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;

    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);

      return undefined;
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: margin });

    observer.observe(el);

    return () => observer.disconnect();
  }, [margin]);

  return [ref, near] as const;
};
