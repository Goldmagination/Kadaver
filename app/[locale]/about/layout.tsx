import type { Metadata } from 'next'
import type { Locale } from '@/i18n.config'
import { pageMetadata } from '@/lib/seo'

// The page itself is a client component, so its metadata lives here.
const title: Record<Locale, string> = {
  de: 'Über Kadaver',
  en: 'About Kadaver',
  ru: 'О Кадавере',
  uk: 'Про Кадавер',
}

const description: Record<Locale, string> = {
  de: 'Kadaver ist ein lebendiges Archiv der Literatur — eine mehrsprachige Gesellschaft für Lyrik, Erzählungen und Romane, gegründet in Hamburg.',
  en: 'Kadaver is a living archive of literature — a multilingual society for poetry, tales and novels, founded in Hamburg.',
  ru: '«Кадавер» — живой архив литературы: многоязычное общество поэтов, рассказчиков и романистов, основанное в Гамбурге.',
  uk: '«Кадавер» — живий архів літератури: багатомовне товариство поетів, оповідачів і романістів, засноване в Гамбурзі.',
}

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: Locale }
}): Promise<Metadata> {
  return pageMetadata({
    locale,
    path: '/about',
    title: title[locale],
    description: description[locale],
  })
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
