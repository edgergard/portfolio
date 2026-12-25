'use client';

import { useState } from 'react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/solid';
import { useT } from '@/lib/i18n-client';
import BurgerMenu from './BurgerMenu';
import NavLink, { SectionLink } from './NavLink';
import LocaleButton from './LocaleButton';
import ThemeButton from './ThemeButton';
import { useActiveSection } from './useActiveSection';
import Lens from '../glass/Lens';

/** The home page's sections, for marking the one on screen in the menu. */
const SECTIONS = ['about', 'experience', 'projects', 'certifications', 'contact'];

const Header = () => {
  const t = useT();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const NAV_LINKS = [
    { title: t('nav_work'), path: 'projects' },
    { title: t('nav_experience'), path: 'experience' },
    { title: t('nav_about'), path: 'about' },
    { title: t('nav_contact'), path: 'contact' },
    { title: t('nav_cv'), path: '/cv' },
  ];

  const active = useActiveSection(SECTIONS);

  return (
    // A floating glass capsule: the page scrolls under it, up to the top of the screen. The header
    // itself is an empty strip that lets clicks through; only the capsule and the menu take them.
    <header className="site-chrome pointer-events-none sticky top-0 z-50 h-[var(--header-h)] w-full px-3 pt-[calc(10px+env(safe-area-inset-top))] font-mono text-xs uppercase tracking-[.06em] text-ink min-[900px]:px-5 min-[900px]:pt-3.5">
      <div className="glass-pill glass-bar pointer-events-auto relative isolate mx-auto flex h-[52px] items-center justify-between rounded-full pl-5 pr-2.5 min-[900px]:h-14 min-[900px]:w-fit min-[900px]:gap-x-8 min-[900px]:pl-6">
        <Lens />
        <SectionLink section="hero" className="glass-ink" data-testid="brand">
          Oleksandr Bryksin
        </SectionLink>

        <nav className="hidden items-center gap-x-5 min-[900px]:flex">
          <ul className="flex gap-x-1">
            {NAV_LINKS.map(({ title, path }) => (
              <li key={path}>
                <NavLink title={title} path={path} active={path === active} />
              </li>
            ))}
          </ul>
          <LocaleButton />
          <ThemeButton />
        </nav>

        <div className="flex items-center gap-1 min-[900px]:hidden">
          <ThemeButton />
          <button
            type="button"
            className="glass-ink grid h-10 w-10 place-items-center rounded-full min-[900px]:hidden"
            aria-label={isMenuOpen ? t('nav_menu_close') : t('nav_menu_open')}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="glass-pill glass-bar glass-bar--menu pointer-events-auto relative isolate mt-2 rounded-[28px] min-[900px]:hidden">
          <Lens />
          <BurgerMenu links={NAV_LINKS} onLinkClick={() => setIsMenuOpen(false)} />
        </div>
      )}
    </header>
  );
};

export default Header;
