'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLang } from '@/lib/i18n-client';
import { localeHref } from '@/lib/locale';

type Props = {
  /** A locale-free path, e.g. `/experience` or `/#profile`. */
  to: string;
  className?: string;
  children: ReactNode;
};

/** A plain link to a page of the site in the page language, for Server Components. */
const PageLink = ({ to, className, children }: Props) => {
  const lang = useLang();
  const [path, hash] = to.split('#');

  return (
    <Link href={localeHref(lang, path) + (hash ? `#${hash}` : '')} className={className}>
      {children}
    </Link>
  );
};

export default PageLink;
