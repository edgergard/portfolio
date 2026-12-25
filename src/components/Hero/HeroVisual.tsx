import Studio from '../Studio/Studio';

/** The hero's wine panel: a prompt field and the 3D model Claude builds from it, over the live wine. */
const HeroVisual = () => (
  <div className="hero-visual on-wine relative border-t border-line text-white min-[900px]:border-l min-[900px]:border-t-0">
    <div aria-hidden className="hero-wine-fallback absolute inset-0" />
    <Studio />
  </div>
);

export default HeroVisual;
