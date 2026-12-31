import HeroAssistant from '../Assistant/HeroAssistant';

/**
 * The hero's right side: the voice assistant's menu on the page's own background. The wine is kept
 * for the sections below, so the first of them does not run into this one.
 */
const HeroVisual = () => (
  <div className="hero-visual relative text-ink">
    <HeroAssistant />
  </div>
);

export default HeroVisual;
