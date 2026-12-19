import type { ReactNode } from 'react';
import { COLUMN, GLASS } from '../layout/Section';

type Props = {
  children: ReactNode;
  /** Classes for the outer column, so the panel lines up with the page's own column. */
  column?: string;
};

/**
 * A wide glass panel that holds the skills list on the home page and the web CV, lined up with
 * the page column.
 */
const SkillsBand = ({ children, column = COLUMN }: Props) => (
  <div data-testid="skills-column" className={column}>
    <div data-testid="skills-panel" className={`skills-band ${GLASS} px-5 py-7 min-[900px]:px-9 min-[900px]:py-10`}>
      {children}
    </div>
  </div>
);

export default SkillsBand;
