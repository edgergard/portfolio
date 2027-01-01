import { CoreStack } from '@/components/About';
import SectionPage from '@/components/layout/SectionPage';
import { sectionMetadata } from '@/lib/metadata';

export const generateMetadata = sectionMetadata('core-stack');

export default function CoreStackPage() {
  return <SectionPage section="core-stack" onWine={<CoreStack />} />;
}
