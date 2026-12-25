'use client';

import Lens from '../glass/Lens';
import { useGlassVariant } from '../glass/variant';

/** Variant B: the hero text lies on one big sheet of glass over the wine. */
const HeroSheetLens = () => (useGlassVariant() === 'b' ? <Lens bezel={26} depth={70} /> : null);

export default HeroSheetLens;
