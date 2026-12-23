'use client'

import { useCallback, useSyncExternalStore } from 'react'

const EVENT = 'engine:url'

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

/**
 * A value kept in the page's query string, so a reload keeps it.
 * `null` removes the parameter. The server render always sees `null`.
 */
export function useUrlParam(name: string): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  )

  const set = useCallback(
    (next: string | null) => {
      const url = new URL(window.location.href)
      if (next === null) url.searchParams.delete(name)
      else url.searchParams.set(name, next)
      window.history.replaceState(window.history.state, '', url)
      window.dispatchEvent(new Event(EVENT))
    },
    [name],
  )

  return [value, set]
}
