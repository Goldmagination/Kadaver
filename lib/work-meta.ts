import type { Locale } from '@/i18n.config'

/** Kinds of work a reader can filter by. Mirrors the `WorkType` enum in Prisma. */
export const WORK_TYPES = ['POEM', 'TALE', 'NOVEL'] as const
export type WorkTypeKey = (typeof WORK_TYPES)[number]

/** Languages a work can be written in. Mirrors the `Language` enum in Prisma. */
export const WORK_LANGUAGES = ['de', 'en', 'ru'] as const
export type WorkLanguageKey = (typeof WORK_LANGUAGES)[number]

const TYPE_LABELS: Record<WorkTypeKey, Record<Locale, string>> = {
  POEM: { en: 'Poems', de: 'Gedichte', ru: 'Стихи', uk: 'Вірші' },
  TALE: { en: 'Tales', de: 'Erzählungen', ru: 'Рассказы', uk: 'Оповідання' },
  NOVEL: { en: 'Novels', de: 'Romane', ru: 'Романы', uk: 'Романи' },
}

const TYPE_LABELS_SINGULAR: Record<WorkTypeKey, Record<Locale, string>> = {
  POEM: { en: 'Poem', de: 'Gedicht', ru: 'Стихотворение', uk: 'Вірш' },
  TALE: { en: 'Tale', de: 'Erzählung', ru: 'Рассказ', uk: 'Оповідання' },
  NOVEL: { en: 'Novel', de: 'Roman', ru: 'Роман', uk: 'Роман' },
}

const LANGUAGE_LABELS: Record<WorkLanguageKey, string> = {
  de: 'Deutsch',
  en: 'English',
  ru: 'Русский',
}

export function typeLabel(type: string, locale: Locale, form: 'plural' | 'singular' = 'plural'): string {
  const table = form === 'singular' ? TYPE_LABELS_SINGULAR : TYPE_LABELS
  return table[type as WorkTypeKey]?.[locale] ?? type
}

export function languageLabel(language: string): string {
  return LANGUAGE_LABELS[language as WorkLanguageKey] ?? language.toUpperCase()
}

/** schema.org type for a work, used by the JSON-LD block on a work page. */
export function schemaType(type: string): 'Poem' | 'ShortStory' | 'Book' {
  if (type === 'NOVEL') return 'Book'
  if (type === 'TALE') return 'ShortStory'
  return 'Poem'
}

// ============================================
// FILTERS (shared by the server page and the client list)
// ============================================

export type TypeFilter = 'all' | WorkTypeKey
export type LanguageFilter = 'all' | WorkLanguageKey

type QueryValue = string | string[] | undefined | null

function first(value: QueryValue): string {
  return (Array.isArray(value) ? value[0] : value ?? '').toLowerCase()
}

/** `?type=poem` → `POEM`. Anything unrecognised falls back to `all`. */
export function parseTypeFilter(value: QueryValue): TypeFilter {
  const candidate = first(value).toUpperCase()
  return (WORK_TYPES as readonly string[]).includes(candidate) ? (candidate as WorkTypeKey) : 'all'
}

/** `?lang=ru` → `ru`. Anything unrecognised falls back to `all`. */
export function parseLanguageFilter(value: QueryValue): LanguageFilter {
  const candidate = first(value)
  return (WORK_LANGUAGES as readonly string[]).includes(candidate) ? (candidate as WorkLanguageKey) : 'all'
}

export function matchesFilters(
  work: { type: string; language: string },
  type: TypeFilter,
  language: LanguageFilter,
): boolean {
  return (type === 'all' || work.type === type) && (language === 'all' || work.language === language)
}
