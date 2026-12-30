'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { useLang } from '@/lib/i18n-client';
import { localeHref, switchLocaleHref } from '@/lib/locale';

type Props = {
  path: string;
  title: string;
  onClick?: () => void;
  /** The section on screen now: its link sits in a brighter piece of the glass. */
  active?: boolean;
};

/** A press that asks for a new tab or window, which the browser should handle itself. */
const isModified = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

const CLASS = 'nav-link glass-ink-2 block rounded-full px-3.5 py-2.5 transition-colors';

/**
 * A link to a home-page section (`/#id`, `/uk#id`) that smooth-scrolls when the home page is
 * already open, like the old hash links; from any other page it navigates normally.
 */
export const SectionLink = ({
  section,
  className,
  onClick,
  children,
  ...rest
}: {
  section: string;
  className: string;
  onClick?: () => void;
  children: ReactNode;
  'data-testid'?: string;
  'aria-label'?: string;
  'aria-current'?: 'true';
}) => {
  const lang = useLang();
  const pathname = usePathname();
  const home = localeHref(lang, '/');
  const href = `${home}#${section}`;
  // Normalised, since English can report its internal /en path.
  const onHome = switchLocaleHref(lang, pathname, '', '') === home;

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.();
    const target = document.getElementById(section);

    if (onHome && target && !isModified(e)) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
      window.history.pushState(null, '', href);
    }
  };

  return (
    // On the home page the link only scrolls, so there is nothing to prefetch.
    <Link
      href={href}
      prefetch={onHome ? false : undefined}
      onClick={handleClick}
      className={className}
      {...rest}
    >
      {children}
    </Link>
  );
};

/**
 * Section links scroll on the home page; a path starting with "/" is a route, marked while it or
 * a page under it is open (`/cv/frontend` for `/cv`).
 */
const NavLink = ({ path, title, onClick, active = false }: Props) => {
  const lang = useLang();
  const pathname = usePathname();

  if (path.startsWith('/')) {
    const href = localeHref(lang, path);
    const current = switchLocaleHref(lang, pathname, '', '');
    const open = `${current}/`.startsWith(`${href}/`);

    // Next leaves the scroll alone when the page is already open; the link should still do something.
    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
      onClick?.();

      if (current === href && !isModified(e)) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    return (
      <Link
        href={href}
        prefetch={false}
        onClick={handleClick}
        className={CLASS}
        aria-current={open ? 'page' : undefined}
      >
        {title}
      </Link>
    );
  }

  return (
    <SectionLink
      section={path}
      onClick={onClick}
      className={CLASS}
      aria-current={active ? 'true' : undefined}
    >
      {title}
    </SectionLink>
  );
};

export default NavLink;
