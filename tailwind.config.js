const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Theme colours are CSS variables (RGB channels, so /alpha works), set per theme in
      // styles.css: light by default, [data-theme="dark"] for the dark theme.
      colors: {
        bg: v('bg'),
        ink: v('ink'),
        'ink-2': v('ink-2'),
        muted: v('muted'),
        'muted-2': v('muted-2'),
        line: v('line'),
        chip: v('chip'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        soft: v('soft'),
        'soft-2': v('soft-2'),
        'soft-3': v('soft-3'),
        rose: v('rose'),
        open: v('open'),
        // The one quiet accent (styles.css --c-accent): index numbers, small dashes, underlines.
        accent: v('accent'),
        rule: v('rule'),
      },
      fontFamily: {
        sans: ['var(--font-geist)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
};
