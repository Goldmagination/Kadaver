import { i18n, type Locale } from '@/i18n.config'

/**
 * Absolute origin of the deployment. Order of preference:
 *   1. NEXT_PUBLIC_SITE_URL      — set this to the custom domain in Vercel
 *   2. VERCEL_PROJECT_PRODUCTION_URL — the stable *.vercel.app production host
 *   3. VERCEL_URL                — the per-deployment preview host
 *   4. localhost                 — local development
 */
function resolveSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    'http://localhost:3000',
  ]

  const raw = candidates.find((value): value is string => Boolean(value))!
  const withProtocol = /^https?:\/\//.test(raw) ? raw : `https://${raw}`

  return withProtocol.replace(/\/+$/, '')
}

export const siteUrl = resolveSiteUrl()
export const siteName = process.env.NEXT_PUBLIC_SITE_NAME || 'Kadaver'

/** `/works` → `https://site.tld/works` */
export function absoluteUrl(path = '/'): string {
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`
}

/** `/works` for locale `ru` → `https://site.tld/ru/works` */
export function localeUrl(locale: Locale | string, path = ''): string {
  const suffix = path && path !== '/' ? (path.startsWith('/') ? path : `/${path}`) : ''
  return absoluteUrl(`/${locale}${suffix}`)
}

/**
 * hreflang map for a locale-agnostic path (`/works`, `/authors/rilke`, `''`).
 * `x-default` points at the default locale, which is what Google serves when
 * it cannot match the visitor's language.
 */
export function languageAlternates(path = ''): Record<string, string> {
  const alternates: Record<string, string> = {}

  for (const locale of i18n.locales) {
    alternates[locale] = localeUrl(locale, path)
  }
  alternates['x-default'] = localeUrl(i18n.defaultLocale, path)

  return alternates
}
