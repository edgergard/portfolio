import type { SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement> & { size?: number };

/**
 * An arrow to the right, drawn rather than typed: the "→" of a font sits on the text baseline, so
 * in a round button it always lands below the middle.
 */
const ArrowIcon = ({ size = 18, ...rest }: Props) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);

export default ArrowIcon;
