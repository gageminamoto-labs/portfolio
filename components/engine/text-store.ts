'use client'

import { useSyncExternalStore } from 'react'

/*
 * Text edited on the page and not yet applied to the source, kept in this
 * browser so a reload doesn't lose it.
 */

type Edits = Record<string, string>

const KEY = 'engine:text-edits'
const EMPTY: Edits = {}
const listeners = new Set<() => void>()
let cache: Edits | null = null

function read(): Edits {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}')
    cache = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Edits) : EMPTY
  } catch {
    cache = EMPTY
  }
  return cache
}

export function setTextEdits(next: Edits) {
  cache = next
  try {
    if (Object.keys(next).length) window.localStorage.setItem(KEY, JSON.stringify(next))
    else window.localStorage.removeItem(KEY)
  } catch {
    // Storage can be full or blocked; the edits still hold for this visit.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useTextEdits(): Edits {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}
