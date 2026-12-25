import HeroAssistant from '../Assistant/HeroAssistant';
import WineSurface from '../Wine/WineSurface';

/** The hero's right side: the voice assistant's menu over the live wine. */
const HeroVisual = () => (
  <div className="hero-visual on-wine relative border-t border-line text-white min-[900px]:border-l min-[900px]:border-t-0">
    <div aria-hidden className="hero-wine-fallback absolute inset-0" />
    <WineSurface />
    <HeroAssistant />
  </div>
);

export default HeroVisual;
