import type { Metadata } from 'next';
import { PROJECT_LIST } from '@/data/projects';
import { getDictionary } from '@/lib/dictionaries';
import { T } from '@/lib/i18n-client';
import { DEFAULT_LANG, isLang } from '@/lib/locale';
import { pageMetadata } from '@/lib/metadata';
import ArchiveBreadcrumb from './ArchiveBreadcrumb';
import ArchiveFilters from './ArchiveFilters';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = isLang(raw) ? raw : DEFAULT_LANG;

  return pageMetadata(lang, 'projects', await getDictionary(lang));
}

const years = PROJECT_LIST.map(p => p.year);
const FROM = Math.min(...years);
const TO = Math.max(...years);

/**
 * Every project in a filterable table (the home page shows only the featured few). Prerendered
 * for each locale (generateStaticParams comes from the [lang] layout); the pills and rows are
 * the client part.
 */
export default function ProjectsPage() {
  return (
    // The list sits in a liquid glass panel over the page's colour pools.
    <div data-testid="archive-page" className="relative text-ink">
      <div className="mx-auto max-w-[1120px] px-6 pb-20 pt-16 min-[900px]:px-10 min-[900px]:pb-[112px] min-[900px]:pt-[88px]">
        <ArchiveBreadcrumb />
        <ArchiveFilters
          heading={(
            <div>
              <h1 className="text-[clamp(44px,6vw,64px)] font-semibold leading-none tracking-[-0.045em]">
                <T k="archive_title" />
              </h1>
              <p className="mt-3 text-base text-ink-2">
                <T k="archive_summary" vars={{ count: PROJECT_LIST.length, from: FROM, to: TO }} />
              </p>
            </div>
          )}
        />
      </div>
    </div>
  );
}
