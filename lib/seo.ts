import type { Metadata } from 'next'
import type { Locale } from '@/i18n.config'
import { languageAlternates, localeUrl, siteName } from '@/lib/site'

interface PageMetadataInput {
  locale: Locale
  /** Locale-agnostic path, e.g. `/works` or `/authors/rilke`. Empty for the home page. */
  path?: string
  title: string
  description: string
  /** Fixed canonical URL. Use for pages that consolidate several locale variants. */
  canonical?: string
  /** When false, no hreflang block is emitted (pages that canonicalise elsewhere). */
  alternates?: boolean
  type?: 'website' | 'article'
  publishedTime?: string
  authors?: string[]
  image?: string
}

/**
 * Canonical + hreflang + Open Graph + Twitter in one place, so every route
 * emits a consistent, crawlable head.
 */
export function pageMetadata({
  locale,
  path = '',
  title,
  description,
  canonical,
  alternates = true,
  type = 'website',
  publishedTime,
  authors,
  image = '/logo.png',
}: PageMetadataInput): Metadata {
  const url = canonical ?? localeUrl(locale, path)

  return {
    title,
    description,
    alternates: {
      canonical: url,
      ...(alternates ? { languages: languageAlternates(path) } : {}),
    },
    openGraph: {
      title,
      description,
      url,
      siteName,
      locale,
      type,
      images: [{ url: image }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(authors ? { authors } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}

/** Admin, login and other surfaces that must never reach the index. */
export const noIndex: Metadata = {
  robots: { index: false, follow: false, nocache: true },
}

/** Collapse a poem/tale body into a clean meta description. */
export function toDescription(text: string | null | undefined, fallback: string, max = 160): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim()
  if (!clean) return fallback
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).replace(/[\s.,;:!?-]+$/, '')}…`
}

/** Renders a JSON-LD block. Next escapes nothing here, so keep the input trusted. */
export function jsonLdScript(data: Record<string, unknown> | Record<string, unknown>[]) {
  return {
    __html: JSON.stringify(data).replace(/</g, '\\u003c'),
  }
}
