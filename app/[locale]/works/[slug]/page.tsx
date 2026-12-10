import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getDictionary } from '@/lib/dictionary'
import type { Locale } from '@/i18n.config'
import { prisma } from '@/lib/db'
import Navigation from '@/components/navigation/Navigation'
import Footer from '@/components/layout/Footer'
import Link from 'next/link'
import WorkReader from '@/components/works/WorkReader'
import ViewCounter from '@/components/works/ViewCounter'
import { jsonLdScript, pageMetadata, toDescription } from '@/lib/seo'
import { localeUrl, siteName } from '@/lib/site'
import { schemaType, typeLabel } from '@/lib/work-meta'
import { slugId, slugIdWhere } from '@/lib/slug'

interface WorkPageProps {
  params: {
    locale: Locale
    slug: string
  }
}

// `cache` keeps generateMetadata and the page itself down to a single query.
const getWork = cache(async (slug: string) => {
  try {
    const work = await prisma.work.findUnique({
      where: { slug },
      include: {
        author: true,
        chapters: {
          orderBy: { order: 'asc' }
        },
        tags: {
          include: {
            tag: true
          }
        }
      }
    })
    return work
  } catch (error) {
    console.error('Failed to fetch work:', error)
    return null
  }
})

// A link to a slug that has since been rewritten still carries the work's
// numeric id; find where the work lives now.
const getMovedSlug = cache(async (slug: string) => {
  const id = slugId(slug)
  if (!id) return null

  const work = await prisma.work.findFirst({
    where: { ...slugIdWhere(id), published: true },
    select: { slug: true },
  })
  return work && work.slug !== slug ? work.slug : null
})

export async function generateMetadata({ params: { locale, slug } }: WorkPageProps): Promise<Metadata> {
  const work = await getWork(slug)

  if (!work || !work.published) {
    // Redirect here as well as in the page, so it is a real 308 before any
    // HTML is streamed.
    const moved = await getMovedSlug(slug)
    if (moved) permanentRedirect(`/${locale}/works/${moved}`)
    return { title: 'Not found', robots: { index: false, follow: false } }
  }

  const body = work.excerpt || work.content || work.chapters[0]?.content || ''
  const author = work.author.name.trim()

  return pageMetadata({
    locale,
    path: `/works/${work.slug}`,
    title: `${work.title.trim()} — ${author}`,
    description: toDescription(body, `${typeLabel(work.type, locale, 'singular')} — ${author}`),
    // The text itself only exists in one language, so all four UI variants
    // consolidate onto the one served in the language the work is written in.
    canonical: localeUrl(work.language, `/works/${work.slug}`),
    alternates: false,
    type: 'article',
    publishedTime: (work.publishedAt ?? work.createdAt).toISOString(),
    authors: [author],
  })
}

export default async function WorkPage({ params: { locale, slug } }: WorkPageProps) {
  const dictionary = await getDictionary(locale)
  const work = await getWork(slug)

  if (!work || !work.published) {
    const moved = await getMovedSlug(slug)
    if (moved) permanentRedirect(`/${locale}/works/${moved}`)
    notFound()
  }

  const workUrl = localeUrl(work.language, `/works/${work.slug}`)

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': schemaType(work.type),
      name: work.title,
      headline: work.title,
      url: workUrl,
      inLanguage: work.language,
      datePublished: (work.publishedAt ?? work.createdAt).toISOString(),
      dateModified: work.updatedAt.toISOString(),
      isAccessibleForFree: true,
      author: {
        '@type': 'Person',
        name: work.author.name,
        url: localeUrl(locale, `/authors/${work.author.slug}`),
      },
      publisher: {
        '@type': 'Organization',
        name: siteName,
        url: localeUrl(locale),
      },
      ...(work.tags.length > 0 && { keywords: work.tags.map((t) => t.tag.nameEn).join(', ') }),
      ...(work.excerpt || work.content ? { abstract: toDescription(work.excerpt || work.content, work.title, 300) } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: dictionary.navigation.home, item: localeUrl(locale) },
        { '@type': 'ListItem', position: 2, name: dictionary.navigation.works, item: localeUrl(locale, '/works') },
        { '@type': 'ListItem', position: 3, name: work.title, item: workUrl },
      ],
    },
  ]

  const getTagName = (tag: { nameEn: string; nameDe: string; nameRu: string }) => {
    if (locale === 'de') return tag.nameDe
    if (locale === 'ru') return tag.nameRu
    return tag.nameEn
  }

  return (
    <main className="min-h-screen print:min-h-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(structuredData)} />

      <Navigation locale={locale} dictionary={dictionary} />

      {/* Work Header */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden print:p-0 print:pb-8 print:overflow-visible">
        <div className="absolute inset-0 bg-gradient-to-b from-paper via-paper/95 to-paper/90 print:hidden" />

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-4 mb-4 print:hidden">
            <span className="inline-block px-3 py-1 text-xs font-mono text-ink-black/60 uppercase border border-ink-black/20">
              {work.language}
            </span>
            <ViewCounter slug={work.slug} initialCount={work.viewCount} />
          </div>

          <h1 className="text-4xl md:text-6xl font-serif font-bold text-ink-black mb-6 print:text-[24pt] print:mb-3">
            {work.title}
          </h1>

          <div className="w-20 h-1 bg-blood-red mx-auto mb-6 print:mb-3" />

          <p className="text-xl text-ink-black/70 font-sans print:text-[12pt]">
            {dictionary.works.by}{' '}
            <Link
              href={`/${locale}/authors/${work.author.slug}`}
              className="text-blood-red hover:text-ink-black transition-colors print:text-ink-black"
            >
              {work.author.name}
            </Link>
          </p>

          {work.year && (
            <p className="text-sm text-ink-black/50 mt-2">{work.year}</p>
          )}
        </div>

        {/* Decorative elements */}
        <div className="absolute top-40 left-10 text-vertical-rl text-ink-black/5 font-serif text-8xl select-none hidden lg:block print:hidden">
          {work.title.substring(0, 10)}
        </div>
      </section>

      {/* Work in Progress Banner */}
      {work.status === 'IN_PROGRESS' && (
        <section className="px-6 print:hidden">
          <div className="max-w-3xl mx-auto">
            <div className="bg-gold-leaf/10 border-l-4 border-gold-leaf p-4 flex items-center gap-3">
              <span className="text-2xl">📝</span>
              <div>
                <p className="font-serif font-bold text-ink-black">
                  {locale === 'de' && 'In Arbeit'}
                  {locale === 'en' && 'Work in Progress'}
                  {locale === 'ru' && 'В процессе написания'}
                  {locale === 'uk' && 'У процесі написання'}
                </p>
                <p className="text-sm text-ink-black/60 font-sans">
                  {locale === 'de' && 'Dieses Werk wird noch fortgesetzt. Weitere Kapitel folgen.'}
                  {locale === 'en' && 'This work is still being written. More chapters coming soon.'}
                  {locale === 'ru' && 'Это произведение ещё пишется. Новые главы скоро появятся.'}
                  {locale === 'uk' && 'Цей твір ще пишеться. Нові розділи скоро з’являться.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Work Content */}
      <section className="py-16 px-6 print:p-0">
        <div className="max-w-3xl mx-auto">
          <WorkReader work={work} locale={locale} />

          {/* Tags */}
          {work.tags && work.tags.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-8 justify-center print:hidden">
              {work.tags.map((t) => (
                <span
                  key={t.tag.slug}
                  className="px-4 py-2 text-sm font-sans bg-ink-black/10 text-ink-black hover:bg-blood-red hover:text-paper transition-colors cursor-pointer"
                >
                  #{getTagName(t.tag)}
                </span>
              ))}
            </div>
          )}

          {/* Audio Player */}
          {work.audioUrl && (
            <div className="mt-12 brutalist-border p-6 bg-ink-black/5 print:hidden">
              <p className="text-sm text-ink-black/60 mb-4 font-sans">
                {dictionary.works.listenTo}
                {work.audioReader && ` • ${work.audioReader}`}
              </p>
              <audio controls className="w-full">
                <source src={work.audioUrl} type="audio/mpeg" />
              </audio>
            </div>
          )}

          {/* Source */}
          {work.source && (
            <p className="text-center text-sm text-ink-black/50 mt-8 italic">
              {work.source}
            </p>
          )}

          {/* A printout has no address bar: say where the text lives. */}
          <p className="hidden print:block mt-10 pt-3 border-t border-ink-black/20 text-center font-sans text-[9pt] text-ink-black/60">
            {dictionary.common.title} — {workUrl}
          </p>

          {/* Back Link */}
          <div className="text-center mt-12 print:hidden">
            <Link
              href={`/${locale}/works`}
              className="inline-block brutalist-border px-6 py-3 bg-ink-black text-paper hover:bg-blood-red transition-colors font-medium"
            >
              ← {dictionary.homepage.featured.viewAll}
            </Link>
          </div>
        </div>
      </section>

      {/* Author Info */}
      {work.author.bio && (
        <section className="py-16 px-6 bg-ink-black/5 print:hidden">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-serif font-bold text-ink-black mb-4">
              {locale === 'de' && 'Über den Autor'}
              {locale === 'en' && 'About the Author'}
              {locale === 'ru' && 'Об авторе'}
              {locale === 'uk' && 'Про автора'}
            </h2>
            <div className="brutalist-border bg-paper p-6">
              <h3 className="text-xl font-serif font-bold text-ink-black mb-2">
                {work.author.name}
                {work.author.nameOriginal && (
                  <span className="text-ink-black/60 ml-2">({work.author.nameOriginal})</span>
                )}
              </h3>
              {work.author.birthYear && (
                <p className="text-sm text-ink-black/60 mb-4">
                  {work.author.birthYear}{work.author.deathYear ? ` — ${work.author.deathYear}` : ''}
                </p>
              )}
              <p className="text-ink-black/80 font-sans">
                {locale === 'de' && work.author.bioDe ? work.author.bioDe :
                  locale === 'ru' && work.author.bioRu ? work.author.bioRu :
                    locale === 'en' && work.author.bioEn ? work.author.bioEn :
                      work.author.bio}
              </p>
            </div>
          </div>
        </section>
      )}

      <Footer dictionary={dictionary} />
    </main>
  )
}
