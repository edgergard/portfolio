import { Education } from '@/components/Experience';
import SectionPage from '@/components/layout/SectionPage';
import { sectionMetadata } from '@/lib/metadata';

export const generateMetadata = sectionMetadata('education');

export default function EducationPage() {
  return <SectionPage section="education"><Education /></SectionPage>;
}
