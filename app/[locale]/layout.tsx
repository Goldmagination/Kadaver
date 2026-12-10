import type { Metadata } from 'next'
import { getDictionary } from '@/lib/dictionary'
import { i18n, type Locale } from '@/i18n.config'
import { languageAlternates, localeUrl, siteName, siteUrl } from '@/lib/site'
import '../globals.css'

export function generateStaticParams() {
  return i18n.locales.map((locale) => ({ locale }))
}

const KEYWORDS: Record<Locale, string[]> = {
  en: ['poetry', 'poems', 'short stories', 'novels', 'literary society', 'Kadaver', 'contemporary poetry'],
  de: ['Lyrik', 'Gedichte', 'Erzählungen', 'Romane', 'Literaturgesellschaft', 'Kadaver', 'zeitgenössische Dichtung'],
  ru: ['стихи', 'поэзия', 'рассказы', 'романы', 'литературное общество', 'Кадавр', 'Кадавер', 'Kadaver', 'современная поэзия'],
  uk: ['вірші', 'поезія', 'оповідання', 'романи', 'літературне товариство', 'Кадавр', 'Кадавер', 'Kadaver', 'сучасна поезія'],
}

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: Locale }
}): Promise<Metadata> {
  const dictionary = await getDictionary(locale)
  const title = `${dictionary.common.title} — ${dictionary.common.subtitle}`

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s — ${dictionary.common.title}`,
    },
    description: dictionary.common.description,
    applicationName: siteName,
    keywords: KEYWORDS[locale],
    authors: [{ name: 'Kadaver Society' }],
    alternates: {
      canonical: localeUrl(locale),
      languages: languageAlternates(),
    },
    openGraph: {
      title,
      description: dictionary.common.description,
      url: localeUrl(locale),
      siteName,
      locale,
      type: 'website',
      images: [{ url: '/logo.png' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: dictionary.common.description,
      images: ['/logo.png'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    // Ownership tokens from Google Search Console and Yandex Webmaster
    // (most of the readers are Russian-speaking, so Yandex matters too).
    // They are public by design — every page prints them — so kadaver.art's
    // live in the code; the env vars override them for another deployment.
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '9H9LuC_WjdKppmLpmiaHw0eDgDCwfOUjjcF6wSCh5kA',
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
    },
  }
}

export default function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode
  params: { locale: Locale }
}) {
  return (
    <html lang={locale}>
      <body className="min-h-screen relative">
        <div className="noise-overlay" />
        <div className="paper-texture min-h-screen">{children}</div>
      </body>
    </html>
  )
}
