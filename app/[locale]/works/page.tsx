import type { Metadata } from 'next'
import { getDictionary } from '@/lib/dictionary'
import type { Locale } from '@/i18n.config'
import { prisma } from '@/lib/db'
import Navigation from '@/components/navigation/Navigation'
import Footer from '@/components/layout/Footer'
import WorksExplorer, { type WorkListItem } from '@/components/works/WorksExplorer'
import { parseLanguageFilter, parseTypeFilter } from '@/lib/work-meta'
import { pageMetadata } from '@/lib/seo'

interface WorksPageProps {
  params: { locale: Locale }
  searchParams: { type?: string; lang?: string }
}

const pageTitle: Record<Locale, string> = {
  de: 'Alle Werke',
  en: 'All Works',
  ru: 'Все произведения',
  uk: 'Усі твори',
}

const pageSubtitle: Record<Locale, string> = {
  de: 'Eine Sammlung literarischer Werke',
  en: 'A collection of literary works',
  ru: 'Коллекция литературных произведений',
  uk: 'Збірка літературних творів',
}

const metaDescription: Record<Locale, string> = {
  de: 'Gedichte, Erzählungen und Romane auf Deutsch, Russisch und Englisch — die vollständige Sammlung der Kadaver-Gesellschaft.',
  en: 'Poems, tales and novels in German, Russian and English — the complete collection of the Kadaver society.',
  ru: 'Стихи, рассказы и романы на русском, немецком и английском — полное собрание общества «Кадавер».',
  uk: 'Вірші, оповідання та романи українською, німецькою, російською та англійською — повна збірка товариства «Кадавер».',
}

async function getWorks(): Promise<WorkListItem[]> {
  try {
    return await prisma.work.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        content: true,
        excerpt: true,
        language: true,
        type: true,
        status: true,
        author: { select: { name: true } },
        tags: {
          include: {
            tag: { select: { slug: true, nameEn: true, nameDe: true, nameRu: true } },
          },
        },
      },
    })
  } catch (error) {
    console.error('Failed to fetch works:', error)
    return []
  }
}

export async function generateMetadata({ params: { locale } }: WorksPageProps): Promise<Metadata> {
  return pageMetadata({
    locale,
    path: '/works',
    title: pageTitle[locale],
    description: metaDescription[locale],
  })
}

export default async function WorksPage({ params: { locale }, searchParams }: WorksPageProps) {
  const [dictionary, works] = await Promise.all([getDictionary(locale), getWorks()])

  const initialType = parseTypeFilter(searchParams.type)
  const initialLanguage = parseLanguageFilter(searchParams.lang)

  return (
    <main className="min-h-screen">
      <Navigation locale={locale} dictionary={dictionary} />

      {/* Hero */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-paper via-paper/95 to-paper/90" />

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-ink-black mb-6">
            {pageTitle[locale]}
          </h1>

          <div className="w-20 h-1 bg-blood-red mx-auto mb-8" />

          <p className="text-xl text-ink-black/70 font-sans">{pageSubtitle[locale]}</p>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-40 left-10 text-vertical-rl text-ink-black/10 font-serif text-6xl select-none hidden lg:block">
          WERKE
        </div>
        <div className="absolute bottom-10 right-10 text-vertical-rl text-ink-black/10 font-serif text-6xl select-none hidden lg:block">
          РАБОТЫ
        </div>
      </section>

      <WorksExplorer
        works={works}
        locale={locale}
        dictionary={dictionary}
        initialType={initialType}
        initialLanguage={initialLanguage}
      />

      <Footer dictionary={dictionary} />
    </main>
  )
}
