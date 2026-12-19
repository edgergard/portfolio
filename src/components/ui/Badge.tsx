import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** Render as a list item (inside a <ul>) or as an inline span. */
  as?: 'li' | 'span';
  'data-testid'?: string;
};

/** Stack badge: a small pill of liquid glass (styles.css .glass-soft) with mono caps. */
const Badge = ({ children, as: Tag = 'span', ...rest }: Props) => (
  <Tag
    className="glass-soft rounded-full px-2.5 py-[5px] font-mono text-[11px] uppercase leading-[normal] tracking-[.04em] text-ink-2"
    {...rest}
  >
    {children}
  </Tag>
);

export default Badge;
