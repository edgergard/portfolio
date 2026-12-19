'use client';

import React from 'react';
import NavLink from './NavLink';
import LocaleButton from './LocaleButton';

type Props = {
  links: { title: string; path: string }[];
  onLinkClick: () => void;
};

const BurgerMenu: React.FC<Props> = ({ links, onLinkClick }) => (
  <div className="flex w-full flex-col gap-y-4 px-3 py-4 text-[16px]">
    <ul className="flex flex-col gap-y-1">
      {links.map(({ title, path }) => (
        <li key={path}>
          <NavLink title={title} path={path} onClick={onLinkClick} />
        </li>
      ))}
    </ul>
    <span className="px-3.5 font-mono text-xs uppercase"><LocaleButton /></span>
  </div>
);

export default BurgerMenu;
