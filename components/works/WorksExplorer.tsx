'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { Locale } from '@/i18n.config'
import {
  WORK_LANGUAGES,
  WORK_TYPES,
  languageLabel,
  matchesFilters,
  typeLabel,
  type LanguageFilter,
  type TypeFilter,
} from '@/lib/work-meta'
import { useScrollRestoration } from '@/lib/use-scroll-restoration'

export interface WorkListItem {
  id: string
  slug: string
  title: string
  content: string | null
  excerpt: string | null
  language: string
  type: string
  status: string
  author: { name: string }
  tags: Array<{
    tag: { slug: string; nameEn: string; nameDe: string; nameRu: string }
  }>
}

interface WorksExplorerProps {
  works: WorkListItem[]
  locale: Locale
  dictionary: any
  initialType: TypeFilter
  initialLanguage: LanguageFilter
}

const PREVIEW_LENGTH = 200

function preview(work: WorkListItem): string {
  const text = work.excerpt || work.content || ''
  return text.length > PREVIEW_LENGTH ? `${text.substring(0, PREVIEW_LENGTH)}…` : text
}

export default function WorksExplorer({
  works,
  locale,
  dictionary,
  initialType,
  initialLanguage,
}: WorksExplorerProps) {
  const [type, setType] = useState<TypeFilter>(initialType)
  const [language, setLanguage] = useState<LanguageFilter>(initialLanguage)

  const router = useRouter()
  const pathname = usePathname()
  const mounted = useRef(false)

  // Puts the reader back where they were when they return from a work.
  useScrollRestoration(`works:${locale}`)

  // Mirror the filters into the URL, so a filtered view is shareable and comes
  // back intact on back/forward. It has to go through the router: a raw
  // history.replaceState is overwritten by the router's own popstate handling,
  // which drops the query and leaves a restored scroll on an unfiltered list.
  useEffect(() => {
    const params = new URLSearchParams()
    if (type !== 'all') params.set('type', type.toLowerCase())
    if (language !== 'all') params.set('lang', language)

    const query = params.toString()
    const next = `${pathname}${query ? `?${query}` : ''}`

    // Nothing to write on the first render — the URL is what produced it.
    if (!mounted.current) {
      mounted.current = true
      return
    }

    if (next !== `${window.location.pathname}${window.location.search}`) {
      router.replace(next, { scroll: false })
    }
  }, [type, language, pathname, router])

  const filtered = useMemo(
    () => works.filter((work) => matchesFilters(work, type, language)),
    [works, type, language],
  )

  // Faceted counts: each option shows what it would yield with the *other*
  // filter left as it is, so a chip labelled with a count is never a dead end.
  const typeCounts = useMemo(() => {
    const counts = new Map<TypeFilter, number>()
    counts.set('all', works.filter((w) => matchesFilters(w, 'all', language)).length)
    for (const key of WORK_TYPES) {
      counts.set(key, works.filter((w) => matchesFilters(w, key, language)).length)
    }
    return counts
  }, [works, language])

  const languageCounts = useMemo(() => {
    const counts = new Map<LanguageFilter, number>()
    counts.set('all', works.filter((w) => matchesFilters(w, type, 'all')).length)
    for (const key of WORK_LANGUAGES) {
      counts.set(key, works.filter((w) => matchesFilters(w, type, key)).length)
    }
    return counts
  }, [works, type])

  const filtersActive = type !== 'all' || language !== 'all'

  const chipClass = (active: boolean) =>
    `px-5 py-2 font-sans text-sm transition-all duration-300 ${
      active
        ? 'bg-ink-black text-paper'
        : 'bg-transparent text-ink-black border border-ink-black/30 hover:border-ink-black'
    }`

  return (
    <>
      {/* Filters */}
      <section className="py-8 px-6 border-b border-ink-black/10">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="w-full sm:w-auto text-center text-xs font-mono uppercase tracking-wider text-ink-black/40 sm:mr-2">
              {dictionary.works.filters.byType}
            </span>

            <button type="button" onClick={() => setType('all')} className={chipClass(type === 'all')}>
              {dictionary.works.filters.all}
              <span className="ml-2 text-xs opacity-50">{typeCounts.get('all') ?? 0}</span>
            </button>

            {WORK_TYPES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setType(key)}
                className={chipClass(type === key)}
                disabled={(typeCounts.get(key) ?? 0) === 0}
              >
                {typeLabel(key, locale)}
                <span className="ml-2 text-xs opacity-50">{typeCounts.get(key) ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="w-full sm:w-auto text-center text-xs font-mono uppercase tracking-wider text-ink-black/40 sm:mr-2">
              {dictionary.works.filters.byLanguage}
            </span>

            <button
              type="button"
              onClick={() => setLanguage('all')}
              className={chipClass(language === 'all')}
            >
              {dictionary.works.filters.all}
              <span className="ml-2 text-xs opacity-50">{languageCounts.get('all') ?? 0}</span>
            </button>

            {WORK_LANGUAGES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setLanguage(key)}
                className={chipClass(language === key)}
                disabled={(languageCounts.get(key) ?? 0) === 0}
              >
                {languageLabel(key)}
                <span className="ml-2 text-xs opacity-50">{languageCounts.get(key) ?? 0}</span>
              </button>
            ))}
          </div>

          {filtersActive && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setType('all')
                  setLanguage('all')
                }}
                className="text-xs font-mono uppercase tracking-wider text-ink-black/40 hover:text-blood-red transition-colors"
              >
                × {dictionary.works.filters.reset}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Grid */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          {works.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-ink-black/60 font-serif text-xl italic mb-4">
                {dictionary.works.empty.title}
              </p>
              <p className="text-ink-black/40 font-sans">{dictionary.works.empty.hint}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-ink-black/60 font-serif text-xl italic mb-4">
                {dictionary.works.noMatches.title}
              </p>
              <p className="text-ink-black/40 font-sans">{dictionary.works.noMatches.hint}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((work, index) => (
                <motion.article
                  key={work.id}
                  className="group"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  // Cascades across a row rather than the whole list: with 50+
                  // works a global stagger left the last cards blank for
                  // seconds, which is exactly what a restored scroll lands on.
                  transition={{ duration: 0.45, ease: 'easeOut', delay: (index % 3) * 0.06 }}
                >
                  <Link href={`/${locale}/works/${work.slug}`}>
                    <motion.div
                      className="brutalist-border p-8 bg-paper hover:bg-gold-leaf/5 transition-all duration-300 h-full"
                      whileHover={{ y: -5, boxShadow: '8px 8px 0 var(--ink-black)' }}
                    >
                      <div className="flex items-start justify-between mb-4 gap-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-2xl font-serif font-bold text-ink-black group-hover:text-blood-red transition-colors">
                            {work.title}
                          </h3>
                          {work.status === 'IN_PROGRESS' && (
                            <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-gold-leaf/20 text-gold-leaf border border-gold-leaf/40 animate-pulse">
                              {dictionary.works.inProgress}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-mono text-blood-red/60 uppercase">
                            {typeLabel(work.type, locale, 'singular')}
                          </span>
                          <span className="text-xs font-mono text-ink-black/50 uppercase">
                            {work.language}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm text-ink-black/70 mb-4">
                        {dictionary.works.by} {work.author.name}
                      </p>

                      <pre className="font-serif text-ink-black/90 mb-6 whitespace-pre-wrap text-sm leading-relaxed">
                        {preview(work)}
                      </pre>

                      {work.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {work.tags.map((t) => (
                            <span
                              key={t.tag.slug}
                              className="px-2 py-1 text-xs font-sans bg-ink-black/10 text-ink-black"
                            >
                              #{locale === 'de' ? t.tag.nameDe : locale === 'ru' ? t.tag.nameRu : t.tag.nameEn}
                            </span>
                          ))}
                        </div>
                      )}

                      <span className="inline-block text-sm font-medium text-blood-red group-hover:text-ink-black transition-colors">
                        {dictionary.works.readMore} →
                      </span>
                    </motion.div>
                  </Link>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
