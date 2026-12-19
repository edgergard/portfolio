import type { ReactNode } from 'react';
import { T } from '@/lib/i18n-client';
import Ribbon, { type RibbonShape } from './Ribbon';

type Props = {
  /** Also picks the section's background ribbon (Ribbon.tsx RIBBONS). */
  id: RibbonShape;
  index: number;
  labelKey: string;
  children: ReactNode;
  /**
   * Full-bleed content rendered after the centred column, spanning the section edge to edge.
   * Content inside it should line up with the column on its own (see COLUMN).
   */
  bleed?: ReactNode;
  /**
   * A feature section (Work, Contact): no hairline on top, so its glass panels float on the
   * section's ribbon without a rule cutting across them.
   */
  band?: boolean;
};

/** The centred content column every section shares (width and side gutters). */
export const COLUMN = 'mx-auto max-w-[1120px] px-6 min-[900px]:px-10';

const TOP = 'pt-20 min-[900px]:pt-[112px]';
const BOTTOM = 'pb-20 min-[900px]:pb-[112px]';

/** Liquid glass panel (styles.css .glass): frosted tint, bright rim, top highlight, soft lift. */
export const GLASS = 'glass rounded-[28px]';

type HeadingProps = { id: string; index: number; labelKey: string };

const Heading = ({ id, index, labelKey }: HeadingProps) => (
  <h2
    id={`${id}-heading`}
    className="mb-10 flex items-center justify-center gap-3 text-center font-mono text-[13px] font-normal uppercase tracking-[.08em] text-ink-2 min-[900px]:mb-14"
  >
    <b className="font-medium text-accent">{String(index).padStart(2, '0')}</b>
    <i aria-hidden className="inline-block h-px w-6 bg-rule" />
    <span><T k={labelKey} /></span>
  </h2>
);

/** A home-page section. Server Component: only the label text is client. */
const Section = ({ id, index, labelKey, children, bleed, band = false }: Props) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    data-band={band || undefined}
    className={`relative isolate text-ink ${band ? '' : 'border-t border-line'}`}
  >
    <Ribbon shape={id} />
    <div className={`${COLUMN} ${TOP} ${bleed ? '' : BOTTOM}`}>
      <Heading id={id} index={index} labelKey={labelKey} />
      <div>{children}</div>
    </div>
    {bleed}
  </section>
);

export default Section;
