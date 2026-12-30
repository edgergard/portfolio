import Experience from '@/components/Experience';
import SectionPage from '@/components/layout/SectionPage';
import { sectionMetadata } from '@/lib/metadata';

export const generateMetadata = sectionMetadata('experience');

export default function ExperiencePage() {
  return <SectionPage section="experience"><Experience /></SectionPage>;
}
