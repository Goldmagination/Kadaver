/**
 * Slug generation with transliteration.
 *
 * The previous implementation stripped every non-ASCII character, so a Russian
 * or German title collapsed to an empty string and the slug became a bare
 * timestamp (`--1771798039733`). Those URLs carry no keywords and read as
 * broken to both users and crawlers.
 */

const TRANSLITERATION: Record<string, string> = {
  // Russian / Ukrainian
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  і: 'i', ї: 'yi', є: 'ye', ґ: 'g',
  // German
  ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss',
}

const COMBINING_MARKS = /[̀-ͯ]/g

export function slugify(input: string): string {
  const transliterated = input
    .toLowerCase()
    .split('')
    .map((char) => (char in TRANSLITERATION ? TRANSLITERATION[char] : char))
    .join('')

  return transliterated
    .normalize('NFKD')              // é → e + combining accent…
    .replace(COMBINING_MARKS, '')   // …then drop the accent
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

/**
 * Slug that is safe to insert into a `@unique` column. Falls back to a stable
 * prefix when the title transliterates to nothing (e.g. a title of emoji).
 */
export function uniqueSlug(input: string, suffix: string | number = Date.now()): string {
  const base = slugify(input)
  return base ? `${base}-${suffix}` : `${suffix}`
}

/**
 * The numeric suffix uniqueSlug appends. Rewriting a slug keeps it (the old
 * `--1771779781998` became `pereryv-na-kofe-1771779781998`), so it identifies
 * a work or author across renames and lets an old link find the current URL.
 */
export function slugId(slug: string): string | null {
  return slug.match(/(?:^|-)(\d{10,})$/)?.[1] ?? null
}

/** Prisma filter for the record whose slug carries this id. */
export function slugIdWhere(id: string) {
  return { OR: [{ slug: id }, { slug: { endsWith: `-${id}` } }] }
}
