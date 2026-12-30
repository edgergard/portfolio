import { Fragment } from 'react';
import { T } from '@/lib/i18n-client';
import PageLink from '../ui/PageLink';
import BreadcrumbNav from './BreadcrumbNav';

type Props = {
  /** The pages above this one, from the home page down. */
  trail: { to: string; labelKey: string }[];
  /** The page itself. */
  currentKey: string;
  className?: string;
};

export const HOME_CRUMB = { to: '/', labelKey: 'archive_crumb_home' };
/** The cards on the home page that lead to the section pages. */
export const PROFILE_CRUMB = { to: '/#profile', labelKey: 'section_profile' };

/** Where the page is: Home / Profile / Experience. */
const Breadcrumb = ({ trail, currentKey, className = '' }: Props) => (
  <BreadcrumbNav className={`font-mono uppercase mb-7 text-xs tracking-[.06em] ${className}`}>
    {trail.map(({ to, labelKey }) => (
      <Fragment key={to}>
        <PageLink to={to} className="transition-colors hover:text-ink"><T k={labelKey} /></PageLink>
        {' / '}
      </Fragment>
    ))}
    <b className="font-medium text-ink" aria-current="page"><T k={currentKey} /></b>
  </BreadcrumbNav>
);

export default Breadcrumb;
