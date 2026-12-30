'use client';

import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n-client';

/** The labelled <nav> of the breadcrumb. A client component: its label is a translated string. */
const BreadcrumbNav = ({ className, children }: { className: string; children: ReactNode }) => (
  <nav aria-label={useT()('archive_breadcrumb_label')} className={className}>{children}</nav>
);

export default BreadcrumbNav;
