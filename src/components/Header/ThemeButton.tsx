'use client';

import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { useT } from '@/lib/i18n-client';
import { useTheme } from '../../theme';

/** Switches between the light and dark themes; the icon shows the theme it switches to. */
const ThemeButton = () => {
  const t = useT();
  const { theme, toggle } = useTheme();
  const toLight = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(toLight ? 'theme_to_light' : 'theme_to_dark')}
      title={t(toLight ? 'theme_to_light' : 'theme_to_dark')}
      data-testid="theme-toggle"
      className={
        'glass-ink grid h-9 w-9 place-items-center rounded-full border border-[rgb(var(--bar-ink)/.2)] bg-white/[.08] transition-colors '
        + 'hover:bg-white/[.18] focus-visible:outline focus-visible:outline-2 '
        + 'focus-visible:outline-offset-2 focus-visible:outline-ink'
      }
    >
      {/* Both icons are in the HTML (the home page is prerendered dark); CSS shows the right one. */}
      <SunIcon data-theme-icon="sun" className="h-4 w-4 [:root[data-theme=light]_&]:hidden" />
      <MoonIcon data-theme-icon="moon" className="hidden h-4 w-4 [:root[data-theme=light]_&]:block" />
    </button>
  );
};

export default ThemeButton;
