'use client';

import { useRef, type ReactNode } from 'react';
import { useMagnify } from './useMagnify';

/**
 * One group of chips. A plain string label is its own React key; a rendered label (e.g. a
 * translated <T> from a Server Component) needs a stable `id`.
 */
export type SkillRow = { items: string[] } & (
  | { group: string; id?: string }
  | { group: ReactNode; id: string }
);

const LABEL = 'font-mono uppercase tracking-[.06em]';

type HeadingProps = { as?: 'h2' | 'h3'; children: ReactNode };

/** Mono label with a short wine dash: the CV's block heading. */
export const SkillsHeading = ({ as: Tag = 'h2', children }: HeadingProps) => (
  <Tag
    className={
      `${LABEL} mb-5 flex items-center gap-2.5 text-xs font-normal text-muted `
      + "before:h-px before:w-4 before:bg-wine-3 before:content-['']"
    }
  >
    {children}
  </Tag>
);

type Props = {
  rows: SkillRow[];
  'data-testid'?: string;
  /** Test id on every skill chip (the home page counts them). */
  itemTestId?: string;
  /** Liquid-glass lens: chips near the pointer grow smoothly (the Core stack page). */
  magnify?: boolean;
  /** `lg` is for the Core stack page: larger chips, a hairline between the groups. */
  size?: 'sm' | 'lg';
};

const CHIP = 'rounded-full border border-white/20 bg-[rgba(10,10,11,.4)] font-mono tracking-[.02em] text-white/90';

const SIZES = {
  sm: {
    list: 'gap-4',
    row: 'gap-1.5 min-[900px]:gap-8',
    label: 'pt-1 text-xs',
    chips: 'gap-1.5',
    chip: 'px-2.5 py-[5px] text-[11px]',
  },
  lg: {
    list: '',
    row: 'gap-3.5 border-t border-white/[.18] py-6 min-[900px]:gap-8 min-[900px]:py-7',
    label: 'text-[13px] min-[900px]:pt-2',
    chips: 'gap-2',
    chip: 'px-3.5 py-[7px] text-[13px]',
  },
};

/**
 * The skills layout for a Wine band: one row per group, its label in a fixed column on the left
 * and glass chips on the right. Shared by the web CV and the Core stack page.
 */
const SkillsList = ({ rows, itemTestId, magnify = false, size = 'sm', ...rest }: Props) => {
  const look = SIZES[size];
  const root = useRef<HTMLDListElement>(null);

  useMagnify(root, magnify);

  return (
    <dl ref={root} className={`grid ${look.list}`} {...rest}>
      {rows.map(s => (
        <div key={s.id ?? String(s.group)} className={`grid grid-cols-1 min-[900px]:grid-cols-[200px_1fr] ${look.row}`}>
          <dt className={`${LABEL} ${look.label} text-white/75`}>{s.group}</dt>
          <dd className={`flex flex-wrap ${look.chips}`}>
            {s.items.map(i => (
              <span
                key={i}
                data-testid={itemTestId}
                data-chip={magnify || undefined}
                className={`${CHIP} ${look.chip} ${magnify ? 'glass-chip' : ''}`.trim()}
              >
                {i}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default SkillsList;
