'use client'

import { useEffect, useLayoutEffect } from 'react'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/**
 * Scroll restoration for long lists.
 *
 * The App Router restores scroll on back/forward only when the page is as tall
 * at restore time as it was when the reader left it. That is why the works list
 * used to snap back to the top: it was fetched on the client, so the first
 * frame after "back" was an empty page. The list is server-rendered now, and
 * this hook makes the restore explicit instead of hoping the heights line up.
 *
 * The position is only re-applied on an actual back/forward navigation — a
 * fresh visit through the menu still starts at the top.
 */

let lastPopStateAt = 0
let documentBackForwardPending = true

if (typeof window !== 'undefined') {
  // Module scope on purpose: the listener has to survive unmounting of the
  // list, because `popstate` fires while the work page is still mounted.
  window.addEventListener('popstate', () => {
    lastPopStateAt = Date.now()
  })
}

function isBackNavigation(): boolean {
  if (typeof window === 'undefined') return false

  // In-app back/forward: popstate fires just before the router renders.
  if (Date.now() - lastPopStateAt < 3000) return true

  // Full document back/forward — e.g. the reader reloaded the work page and
  // then hit back. Honoured once per document, so a later in-app visit to the
  // list is not mistaken for a return.
  if (documentBackForwardPending) {
    documentBackForwardPending = false
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    return entry?.type === 'back_forward'
  }

  return false
}

function read(key: string): number {
  try {
    return Number(window.sessionStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}

function write(key: string, value: number) {
  try {
    window.sessionStorage.setItem(key, String(value))
  } catch {
    /* private mode / storage full — scrolling still works, just not restored */
  }
}

export function useScrollRestoration(id: string) {
  const storageKey = `kadaver:scroll:${id}`

  // Remember where the reader is. Throttled with a timer rather than
  // requestAnimationFrame, which is suspended while a tab is hidden.
  useEffect(() => {
    let timer = 0

    const persist = () => {
      if (timer) {
        window.clearTimeout(timer)
        timer = 0
      }
      write(storageKey, Math.round(window.scrollY))
    }

    const schedule = () => {
      if (!timer) timer = window.setTimeout(persist, 150)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    // A tab can be hidden or frozen before the trailing write lands.
    document.addEventListener('visibilitychange', persist)
    window.addEventListener('pagehide', persist)

    return () => {
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', persist)
      window.removeEventListener('pagehide', persist)
      // Deliberately no final write: by now the router may already have
      // scrolled the incoming page to the top, which would store a 0.
      if (timer) window.clearTimeout(timer)
    }
  }, [storageKey])

  // Put them back before the browser paints.
  useIsomorphicLayoutEffect(() => {
    if (!isBackNavigation()) return

    const target = read(storageKey)
    if (target <= 0) return

    let cancelled = false
    const apply = () => {
      if (!cancelled) {
        window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior })
      }
    }
    // The reader wins the moment they touch the page.
    const cancel = () => {
      cancelled = true
    }

    apply()
    const frame = window.requestAnimationFrame(apply)
    const timer = window.setTimeout(apply, 120)

    window.addEventListener('wheel', cancel, { passive: true })
    window.addEventListener('touchstart', cancel, { passive: true })
    window.addEventListener('keydown', cancel)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('keydown', cancel)
    }
  }, [storageKey])
}
