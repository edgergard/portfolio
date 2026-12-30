import type { Metadata } from 'next';
import Contact from '@/components/Contact';
import Hero from '@/components/Hero/Hero';
import Profile from '@/components/Profile';
import { Projects } from '@/components/Projects';
import PersonJsonLd from '@/components/seo/PersonJsonLd';
import { getDictionary } from '@/lib/dictionaries';
import { DEFAULT_LANG, isLang } from '@/lib/locale';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = isLang(raw) ? raw : DEFAULT_LANG;

  return pageMetadata(lang, 'home', await getDictionary(lang));
}

export default function HomePage() {
  return (
    <>
      <PersonJsonLd />
      <Hero />
      <Projects />
      <Profile />
      <Contact />
    </>
  );
}
