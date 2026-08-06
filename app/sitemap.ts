import type { MetadataRoute } from 'next'
import { i18n } from '@/i18n.config'
import { prisma } from '@/lib/db'
import { languageAlternates, localeUrl } from '@/lib/site'

// Re-crawled content changes when a work is approved, not on deploy.
export const revalidate = 3600

/** Pages that exist in every UI language and are genuinely different per locale. */
const LOCALISED_ROUTES: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }> = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  { path: '/works', priority: 0.9, changeFrequency: 'daily' },
  { path: '/authors', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/submit', priority: 0.5, changeFrequency: 'monthly' },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [works, authors] = await Promise.all([
    prisma.work
      .findMany({
        where: { published: true },
        select: { slug: true, language: true, updatedAt: true, publishedAt: true },
        orderBy: { publishedAt: 'desc' },
      })
      .catch(() => []),
    prisma.author
      .findMany({ select: { slug: true, updatedAt: true } })
      .catch(() => []),
  ])

  const now = new Date()

  const staticEntries: MetadataRoute.Sitemap = LOCALISED_ROUTES.flatMap((route) =>
    i18n.locales.map((locale) => ({
      url: localeUrl(locale, route.path),
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      alternates: { languages: languageAlternates(route.path) },
    })),
  )

  // A work is listed once, under the language it is written in — that URL is
  // also its canonical, so the four UI variants do not compete with each other.
  const workEntries: MetadataRoute.Sitemap = works.map((work) => ({
    url: localeUrl(work.language, `/works/${work.slug}`),
    lastModified: work.updatedAt ?? work.publishedAt ?? now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const authorEntries: MetadataRoute.Sitemap = authors.flatMap((author) =>
    i18n.locales.map((locale) => ({
      url: localeUrl(locale, `/authors/${author.slug}`),
      lastModified: author.updatedAt ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
      alternates: { languages: languageAlternates(`/authors/${author.slug}`) },
    })),
  )

  return [...staticEntries, ...workEntries, ...authorEntries]
}
