import type { Metadata } from 'next'
import type { Locale } from '@/i18n.config'
import { getDictionary } from '@/lib/dictionary'
import { pageMetadata } from '@/lib/seo'

// The page itself is a client component, so its metadata lives here.
const description: Record<Locale, string> = {
  de: 'Reichen Sie Ihr Gedicht, Ihre Erzählung oder Ihren Roman ein — keine vorgegebenen Themen, keine Algorithmen, keine Zensur.',
  en: 'Submit your poem, tale or novel — no preselected topics, no algorithms, no censorship.',
  ru: 'Пришлите своё стихотворение, рассказ или роман — без заданных тем, алгоритмов и цензуры.',
  uk: 'Надішліть свій вірш, оповідання чи роман — без заданих тем, алгоритмів і цензури.',
}

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: Locale }
}): Promise<Metadata> {
  const dictionary = await getDictionary(locale)

  return pageMetadata({
    locale,
    path: '/submit',
    title: dictionary.submit.title,
    description: description[locale],
  })
}

export default function SubmitLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
