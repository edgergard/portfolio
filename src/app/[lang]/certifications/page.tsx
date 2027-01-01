import Certifications from '@/components/Certifications';
import SectionPage from '@/components/layout/SectionPage';
import { sectionMetadata } from '@/lib/metadata';

export const generateMetadata = sectionMetadata('certifications');

export default function CertificationsPage() {
  return <SectionPage section="certifications"><Certifications /></SectionPage>;
}
