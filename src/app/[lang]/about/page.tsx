import About from '@/components/About';
import SectionPage from '@/components/layout/SectionPage';
import { sectionMetadata } from '@/lib/metadata';

export const generateMetadata = sectionMetadata('about');

export default function AboutPage() {
  return <SectionPage section="about"><About /></SectionPage>;
}
