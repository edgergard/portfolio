import ArrowIcon from '../ui/ArrowIcon';

/** The disc with an arrow on a card that is a link (sections.css fills it with wine on hover). */
const CardArrow = () => (
  <span
    aria-hidden
    className="section-arrow grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20"
  >
    <ArrowIcon />
  </span>
);

export default CardArrow;
