import { getDictionary } from '@/lib/dictionary'
import type { Locale } from '@/i18n.config'
import HeroSection from '@/components/home/HeroSection'
import Navigation from '@/components/navigation/Navigation'
import FeaturedWorks, { type FeaturedWork } from '@/components/home/FeaturedWorks'
import Footer from '@/components/layout/Footer'
import { prisma } from '@/lib/db'
import { jsonLdScript } from '@/lib/seo'
import { localeUrl, siteName, siteUrl } from '@/lib/site'
import { instagramUrl } from '@/lib/social'

export const revalidate = 600

const FEATURED_SELECT = {
  id: true,
  slug: true,
  title: true,
  content: true,
  excerpt: true,
  language: true,
  author: { select: { name: true } },
  tags: {
    include: { tag: { select: { slug: true, nameEn: true, nameDe: true, nameRu: true } } },
  },
} as const

/** Editor-picked works, falling back to the most recent ones. */
async function getFeaturedWorks(): Promise<FeaturedWork[]> {
  try {
    const featured = await prisma.work.findMany({
      where: { published: true, featured: true },
      orderBy: { publishedAt: 'desc' },
      take: 3,
      select: FEATURED_SELECT,
    })

    if (featured.length > 0) return featured

    return await prisma.work.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
      take: 3,
      select: FEATURED_SELECT,
    })
  } catch (error) {
    console.error('Failed to fetch featured works:', error)
    return []
  }
}

export default async function HomePage({
  params: { locale }
}: {
  params: { locale: Locale }
}) {
  const [dictionary, works] = await Promise.all([getDictionary(locale), getFeaturedWorks()])

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: `${dictionary.common.title} — ${dictionary.common.subtitle}`,
      // Russian readers spell the name both ways; the site uses «Кадавр».
      alternateName: locale === 'ru' || locale === 'uk' ? [siteName, 'Кадавер'] : siteName,
      url: localeUrl(locale),
      inLanguage: locale,
      description: dictionary.common.description,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: siteName,
      alternateName: ['Кадавр', 'Кадавер'],
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      sameAs: [instagramUrl],
      description: dictionary.common.description,
    },
  ]

  return (
    <main className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(structuredData)} />

      <Navigation locale={locale} dictionary={dictionary} />
      <HeroSection dictionary={dictionary} />
      <FeaturedWorks locale={locale} dictionary={dictionary} works={works} />
      <Footer dictionary={dictionary} />
    </main>
  )
}
