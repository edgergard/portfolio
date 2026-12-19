'use client';

import { useState } from 'react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/solid';
import { useT } from '@/lib/i18n-client';
import BurgerMenu from './BurgerMenu';
import NavLink, { SectionLink } from './NavLink';
import LocaleButton from './LocaleButton';
import ThemeButton from './ThemeButton';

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

  return (
    // A floating capsule of liquid glass. pt-safe: under viewport-fit=cover the header clears the
    // phone's status bar. The outer strip is transparent and lets clicks through around the pill.
    <header className="site-chrome pointer-events-none sticky top-0 z-50 w-full px-3 pt-[calc(env(safe-area-inset-top)+12px)] text-[14px] text-ink min-[900px]:px-6 min-[900px]:pt-[calc(env(safe-area-inset-top)+20px)]">
      <div className="glass pointer-events-auto mx-auto flex h-[56px] max-w-[1120px] items-center justify-between rounded-full pl-5 pr-2 min-[900px]:w-max min-[900px]:gap-x-6 min-[900px]:pl-6">
        <SectionLink section="hero" className="font-semibold tracking-[-0.01em] text-ink" data-testid="brand">
          Oleksandr Bryksin
        </SectionLink>

        <nav className="hidden items-center gap-x-5 min-[900px]:flex">
          <ul className="flex gap-x-1">
            {NAV_LINKS.map(({ title, path }) => (
              <li key={path}>
                <NavLink title={title} path={path} />
              </li>
            ))}
          </ul>
          <span className="font-mono text-xs uppercase"><LocaleButton /></span>
          <ThemeButton />
        </nav>

        <div className="flex items-center gap-2 min-[900px]:hidden">
          <ThemeButton />
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full min-[900px]:hidden"
            aria-label={isMenuOpen ? t('nav_menu_close') : t('nav_menu_open')}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? (
              <XMarkIcon className="h-6 w-6 text-ink" />
            ) : (
              <Bars3Icon className="h-6 w-6 text-ink" />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="glass pointer-events-auto mx-auto mt-2 max-w-[1120px] rounded-[28px] min-[900px]:hidden">
          <BurgerMenu links={NAV_LINKS} onLinkClick={() => setIsMenuOpen(false)} />
        </div>
      )}
    </header>
  );
};

export default Header;
