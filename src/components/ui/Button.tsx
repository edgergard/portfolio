'use client';

import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { useLang } from '@/lib/i18n-client';
import { localeHref } from '@/lib/locale';
import { SectionLink } from '../Header/NavLink';

export type ButtonVariant = 'primary' | 'outline' | 'edge';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Style = { variant?: ButtonVariant; size?: ButtonSize; className?: string };

const BASE
  = 'inline-flex items-center justify-center gap-2.5 rounded-full font-medium leading-none tracking-[-0.01em] '
  + 'transition-[transform,border-color,background-color,box-shadow] duration-200 '
  + 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink '
  + 'disabled:cursor-wait disabled:opacity-70';

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-[18px] py-[11px] text-[15px]',
  md: 'px-[22px] py-3 text-[16px]',
  lg: 'px-7 py-4 text-[17px]',
};

const VARIANTS: Record<ButtonVariant, string> = {
  // .btn-solid (styles.css): the ink pill with a glassy top highlight; text in the page colour.
  primary: 'btn-solid text-bg',
  outline: 'border border-rule bg-transparent text-ink hover:border-ink hover:bg-ink/[.06]',
  // .glass (styles.css): a frosted pill with a bright rim, for the second action beside primary.
  edge: 'glass glass-press text-ink hover:bg-[var(--glass-bg-strong)]',
};

/** Class list for a button-looking element; use it when you can't render <Button>. */
export const buttonClass = ({ variant = 'primary', size = 'md', className }: Style = {}) =>
  [BASE, SIZES[size], VARIANTS[variant], className].filter(Boolean).join(' ');

type NoLink = { href?: undefined; to?: undefined };
type AsButton = Style & ButtonHTMLAttributes<HTMLButtonElement> & NoLink;
type AsAnchor = Style & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; to?: undefined };
type AsRoute = Style & { to: string; href?: undefined; children?: ReactNode; 'aria-label'?: string };

export type ButtonProps = AsButton | AsAnchor | AsRoute;

/** A locale-free route (`/cv`, `/#experience`) as a link in the page language. */
type RouteLinkProps = { to: string; className: string; children: ReactNode; 'aria-label'?: string };

const RouteLink = ({ to, className, children, ...rest }: RouteLinkProps) => {
  const lang = useLang();
  const [path, hash] = to.split('#');

  // A home-page section smooth-scrolls when the home page is already open.
  if (hash !== undefined && (path === '' || path === '/')) {
    return (
      <SectionLink section={hash} className={className} {...rest}>
        {children}
      </SectionLink>
    );
  }

  return (
    <Link href={localeHref(lang, path) + (hash === undefined ? '' : `#${hash}`)} prefetch={false} className={className} {...rest}>
      {children}
    </Link>
  );
};

/**
 * The site's button. Renders a link in the page language with `to` (a locale-free path; a
 * home-page #section smooth-scrolls), an <a> with `href`, otherwise a <button>.
 * `primary` is the solid ink pill, `outline` a hairline border, `edge` a liquid glass pill.
 */
const Button = (props: ButtonProps) => {
  if (props.to !== undefined) {
    const { to, variant, size, className, children, ...rest } = props;

    return (
      <RouteLink to={to} className={buttonClass({ variant, size, className })} {...rest}>
        {children}
      </RouteLink>
    );
  }

  if (props.href !== undefined) {
    const { variant, size, className, children, ...rest } = props;

    return (
      <a className={buttonClass({ variant, size, className })} {...rest}>
        {children}
      </a>
    );
  }

  const { variant, size, className, children, type = 'button', ...rest } = props;

  return (
    <button type={type} className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </button>
  );
};

export default Button;
