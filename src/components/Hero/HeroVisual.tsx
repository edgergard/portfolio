'use client';

import { useHeroVariant } from '../glass/variant';
import WineSurface from '../Wine/WineSurface';
import PhoneShowcase from './showcase/PhoneShowcase';
import ProjectsShowcase from './showcase/ProjectsShowcase';
import ResultsShowcase from './showcase/ResultsShowcase';

const SHOWCASES = { 1: PhoneShowcase, 2: ProjectsShowcase, 3: ResultsShowcase };

/** The hero's wine panel: the live shader over its CSS gradient, and the work on glass in front of it. */
const HeroVisual = () => {
  const Showcase = SHOWCASES[useHeroVariant()];

  return (
    <div className="hero-visual on-wine relative border-t border-line text-white min-[900px]:border-l min-[900px]:border-t-0">
      <div aria-hidden className="hero-wine-fallback absolute inset-0" />
      <WineSurface />
      <Showcase />
    </div>
  );
};

export default HeroVisual;
